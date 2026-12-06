import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { io as ioClient, type Socket as ClientSocket } from "socket.io-client";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { redis } from "../src/lib/redis.js";
import { createChatServer, type ChatServerHandle } from "../src/modules/chat/chat.gateway.js";

const app = createApp();

interface TestUser {
  id: string;
  email: string;
  accessToken: string;
}

async function registerUser(email: string): Promise<TestUser> {
  const res = await request(app).post("/api/v1/auth/register").send({
    email,
    password: "clave1234",
    birthDate: "1997-04-10",
  });
  expect(res.status).toBe(201);
  return {
    id: res.body.user.id as string,
    email,
    accessToken: res.body.accessToken as string,
  };
}

async function createMatch(userAId: string, userBId: string): Promise<string> {
  const [first, second] = userAId < userBId ? [userAId, userBId] : [userBId, userAId];
  const match = await prisma.match.create({
    data: { userAId: first, userBId: second },
  });
  return match.id;
}

function connectChatSocket(baseUrl: string, token?: string): Promise<ClientSocket> {
  return new Promise((resolve, reject) => {
    const socket = ioClient(`${baseUrl}/chat`, {
      auth: token ? { token } : undefined,
      transports: ["websocket"],
      reconnection: false,
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (err) => {
      socket.close();
      reject(err);
    });
  });
}

function waitForEvent<T>(socket: ClientSocket, event: string, timeoutMs = 4000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout esperando evento ${event}`)), timeoutMs);
    socket.once(event, (payload: T) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe("Módulo chat (Socket.IO /chat + Redis adapter + POST read)", () => {
  let httpServer: HttpServer;
  let chatHandle: ChatServerHandle;
  let baseUrl: string;
  const openSockets: ClientSocket[] = [];

  beforeEach(async () => {
    await prisma.$executeRawUnsafe('TRUNCATE TABLE "users" CASCADE');
    const keys = await redis.keys("rl:chat:msg:*");
    if (keys.length > 0) await redis.del(...keys);

    httpServer = createServer(app);
    chatHandle = await createChatServer(httpServer, { enableRateLimitInTests: true });
    await new Promise<void>((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    const port = (httpServer.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    for (const socket of openSockets.splice(0)) {
      socket.close();
    }
    await chatHandle.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await redis.quit().catch(() => undefined);
  });

  it("notifica a ambos usuarios cuando se genera un match recíproco", async () => {
    const alice = await registerUser("match-alice@example.com");
    const bob = await registerUser("match-bob@example.com");

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    openSockets.push(aliceSocket);

    const bobSocket = await connectChatSocket(baseUrl, bob.accessToken);
    openSockets.push(bobSocket);

    await request(app)
      .post("/api/v1/likes")
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .send({
        toUserId: bob.id,
        type: "LIKE",
      })
      .expect(200);

    const aliceNotification = waitForEvent<{
      matchId: string;
      userId: string;
    }>(aliceSocket, "match:new");

    const bobNotification = waitForEvent<{
      matchId: string;
      userId: string;
    }>(bobSocket, "match:new");

    const response = await request(app)
      .post("/api/v1/likes")
      .set("Authorization", `Bearer ${bob.accessToken}`)
      .send({
        toUserId: alice.id,
        type: "LIKE",
      })
      .expect(200);

    expect(response.body.match).toBe(true);

    const [aliceEvent, bobEvent] = await Promise.all([
      aliceNotification,
      bobNotification,
    ]);

    expect(aliceEvent).toEqual({
      matchId: response.body.matchId,
      userId: bob.id,
    });

    expect(bobEvent).toEqual({
      matchId: response.body.matchId,
      userId: alice.id,
    });
  });

  it("solo notifica matches reales a sus participantes y evita duplicados", async () => {
    const alice = await registerUser("notify-alice@example.com");
    const bob = await registerUser("notify-bob@example.com");
    const charlie = await registerUser("notify-charlie@example.com");

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    openSockets.push(aliceSocket);

    const bobSocket = await connectChatSocket(baseUrl, bob.accessToken);
    openSockets.push(bobSocket);

    const charlieSocket = await connectChatSocket(baseUrl, charlie.accessToken);
    openSockets.push(charlieSocket);

    const aliceEvents: unknown[] = [];
    const bobEvents: unknown[] = [];
    const charlieEvents: unknown[] = [];

    aliceSocket.on("match:new", (event) => aliceEvents.push(event));
    bobSocket.on("match:new", (event) => bobEvents.push(event));
    charlieSocket.on("match:new", (event) => charlieEvents.push(event));

    const react = (token: string, toUserId: string, type: string) =>
      request(app)
        .post("/api/v1/likes")
        .set("Authorization", `Bearer ${token}`)
        .send({ toUserId, type });

    // Un LIKE sin reciprocidad no genera notificaciones.
    await react(alice.accessToken, bob.id, "LIKE").expect(200);

    // Un PASS tampoco genera notificaciones.
    await react(charlie.accessToken, alice.id, "PASS").expect(200);

    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(aliceEvents).toHaveLength(0);
    expect(bobEvents).toHaveLength(0);
    expect(charlieEvents).toHaveLength(0);

    // El LIKE recíproco genera un match.
    const aliceNotification = waitForEvent(aliceSocket, "match:new");
    const bobNotification = waitForEvent(bobSocket, "match:new");

    const response = await react(
      bob.accessToken,
      alice.id,
      "LIKE",
    ).expect(200);

    expect(response.body.match).toBe(true);

    await Promise.all([aliceNotification, bobNotification]);

    // Una reacción duplicada no debe generar otro evento.
    await react(bob.accessToken, alice.id, "LIKE").expect(409);

    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(aliceEvents).toEqual([
      { matchId: response.body.matchId, userId: bob.id },
    ]);

    expect(bobEvents).toEqual([
      { matchId: response.body.matchId, userId: alice.id },
    ]);

    expect(charlieEvents).toHaveLength(0);
  });

  it("conecta el adaptador de Redis en Socket.IO y rechaza handshakes sin JWT válido", async () => {
    expect(chatHandle.redisAdapterEnabled).toBe(true);

    await expect(connectChatSocket(baseUrl)).rejects.toThrow();
    await expect(connectChatSocket(baseUrl, "token-invalido")).rejects.toThrow();

    const user = await registerUser("eliminada@example.com");
    await prisma.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } });
    await expect(connectChatSocket(baseUrl, user.accessToken)).rejects.toThrow();
  });

  it("entrega mensajes en tiempo real, persiste en BD, notifica presencia y marca leído", async () => {
    const alice = await registerUser("alice@example.com");
    const bob = await registerUser("bob@example.com");
    const matchId = await createMatch(alice.id, bob.id);

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    openSockets.push(aliceSocket);

    const bobOnlinePromise = waitForEvent<{ userId: string; online: boolean }>(aliceSocket, "presence:update");
    const bobSocket = await connectChatSocket(baseUrl, bob.accessToken);
    openSockets.push(bobSocket);

    const bobOnline = await bobOnlinePromise;
    expect(bobOnline).toEqual({ userId: bob.id, online: true });

    const bobNewMsgPromise = waitForEvent<{
      id: string;
      matchId: string;
      senderId: string;
      body: string;
      createdAt: string;
    }>(bobSocket, "message:new");

    const ack = await new Promise<{ ok: boolean; data?: { id: string } }>((resolve) => {
      aliceSocket.emit("message:send", { matchId, body: "Hola Bob, me encantó tu respuesta" }, resolve);
    });
    expect(ack.ok).toBe(true);

    const received = await bobNewMsgPromise;
    expect(received).toMatchObject({
      matchId,
      senderId: alice.id,
      body: "Hola Bob, me encantó tu respuesta",
    });

    const inDb = await prisma.message.findUniqueOrThrow({ where: { id: received.id } });
    expect(inDb.readAt).toBeNull();

    const aliceReadPromise = waitForEvent<{ matchId: string; readerId: string; readAt: string }>(
      aliceSocket,
      "message:read",
    );
    bobSocket.emit("message:read", { matchId });
    const readEvt = await aliceReadPromise;
    expect(readEvt.matchId).toBe(matchId);
    expect(readEvt.readerId).toBe(bob.id);

    const afterRead = await prisma.message.findUniqueOrThrow({ where: { id: received.id } });
    expect(afterRead.readAt).not.toBeNull();

    const bobOfflinePromise = waitForEvent<{ userId: string; online: boolean }>(aliceSocket, "presence:update");
    bobSocket.close();
    const bobOffline = await bobOfflinePromise;
    expect(bobOffline).toEqual({ userId: bob.id, online: false });
  });

  it("impide enviar mensajes a matches ajenos, usuarios bloqueados o con payload inválido", async () => {
    const alice = await registerUser("alice2@example.com");
    const bob = await registerUser("bob2@example.com");
    const charlie = await registerUser("charlie@example.com");
    const matchId = await createMatch(alice.id, bob.id);

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    const charlieSocket = await connectChatSocket(baseUrl, charlie.accessToken);
    openSockets.push(aliceSocket, charlieSocket);

    const intruderErrPromise = waitForEvent<{ code: string }>(charlieSocket, "error");
    charlieSocket.emit("message:send", { matchId, body: "Intruso" });
    expect((await intruderErrPromise).code).toBe("FORBIDDEN");

    const invalidErrPromise = waitForEvent<{ code: string }>(aliceSocket, "error");
    aliceSocket.emit("message:send", { matchId, body: "   " });
    expect((await invalidErrPromise).code).toBe("VALIDATION_ERROR");

    await prisma.block.create({ data: { blockerId: bob.id, blockedId: alice.id } });
    const blockedErrPromise = waitForEvent<{ code: string }>(aliceSocket, "error");
    aliceSocket.emit("message:send", { matchId, body: "Hola?" });
    expect((await blockedErrPromise).code).toBe("FORBIDDEN");
  });

  it("impide acceder por ID al historial y marcar como leído en ambos sentidos de un bloqueo", async () => {
    const alice = await registerUser("alice-block@example.com");
    const bob = await registerUser("bob-block@example.com");
    const matchId = await createMatch(alice.id, bob.id);
    const message = await prisma.message.create({
      data: { matchId, senderId: alice.id, body: "Mensaje anterior al bloqueo" },
    });
    const block = await prisma.block.create({ data: { blockerId: alice.id, blockedId: bob.id } });
    const path = `/api/v1/matches/${matchId}/messages`;

    for (const { accessToken } of [alice, bob]) {
      await request(app).get(path).set("Authorization", `Bearer ${accessToken}`).expect(403);
      await request(app).post(`${path}/read`).set("Authorization", `Bearer ${accessToken}`).expect(403);
    }

    const bobSocket = await connectChatSocket(baseUrl, bob.accessToken);
    openSockets.push(bobSocket);
    const rejected = waitForEvent<{ code: string }>(bobSocket, "error");
    bobSocket.emit("message:read", { matchId });
    expect((await rejected).code).toBe("FORBIDDEN");
    expect((await prisma.message.findUniqueOrThrow({ where: { id: message.id } })).readAt).toBeNull();

    await prisma.block.delete({ where: { id: block.id } });
    await request(app).get(path).set("Authorization", `Bearer ${bob.accessToken}`).expect(200);
    const read = await request(app).post(`${path}/read`).set("Authorization", `Bearer ${bob.accessToken}`).expect(200);
    expect(read.body.updatedCount).toBe(1);
  });

  it("marca mensajes como leídos vía POST /matches/:matchId/messages/read y emite por socket", async () => {
    const alice = await registerUser("alice3@example.com");
    const bob = await registerUser("bob3@example.com");
    const matchId = await createMatch(alice.id, bob.id);

    await prisma.message.create({
      data: { matchId, senderId: alice.id, body: "Mensaje sin leer" },
    });

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    openSockets.push(aliceSocket);

    const readEventPromise = waitForEvent<{ matchId: string; readerId: string }>(aliceSocket, "message:read");

    const res = await request(app)
      .post(`/api/v1/matches/${matchId}/messages/read`)
      .set("Authorization", `Bearer ${bob.accessToken}`);

    expect(res.status).toBe(200);
    expect(res.body.updatedCount).toBe(1);
    expect(await readEventPromise).toMatchObject({ matchId, readerId: bob.id });
  });

  it("aplica rate limit de 30 mensajes por minuto por usuario en message:send", async () => {
    const alice = await registerUser("alice4@example.com");
    const bob = await registerUser("bob4@example.com");
    const matchId = await createMatch(alice.id, bob.id);

    const aliceSocket = await connectChatSocket(baseUrl, alice.accessToken);
    openSockets.push(aliceSocket);

    for (let i = 1; i <= 30; i += 1) {
      const ack = await new Promise<{ ok: boolean }>((resolve) => {
        aliceSocket.emit("message:send", { matchId, body: `msg ${i}` }, resolve);
      });
      expect(ack.ok).toBe(true);
    }

    const rateErrPromise = waitForEvent<{ code: string }>(aliceSocket, "error");
    aliceSocket.emit("message:send", { matchId, body: "msg 31" });
    expect((await rateErrPromise).code).toBe("RATE_LIMITED");
  }, 15_000);

  it("opera en instancia única cuando el adaptador de Redis está deshabilitado o degrada", async () => {
    const localServer = createServer(app);
    const localChat = await createChatServer(localServer, { attachRedisAdapter: false });
    await new Promise<void>((resolve) => localServer.listen(0, "127.0.0.1", resolve));
    const localPort = (localServer.address() as AddressInfo).port;
    const localUrl = `http://127.0.0.1:${localPort}`;

    try {
      expect(localChat.redisAdapterEnabled).toBe(false);
      const alice = await registerUser("alice5@example.com");
      const bob = await registerUser("bob5@example.com");
      const matchId = await createMatch(alice.id, bob.id);

      const sAlice = await connectChatSocket(localUrl, alice.accessToken);
      const sBob = await connectChatSocket(localUrl, bob.accessToken);
      openSockets.push(sAlice, sBob);

      const msgPromise = waitForEvent<{ body: string }>(sBob, "message:new");
      sAlice.emit("message:send", { matchId, body: "Mensaje sin Redis adapter" });
      expect((await msgPromise).body).toBe("Mensaje sin Redis adapter");
    } finally {
      await localChat.close();
      await new Promise<void>((resolve) => localServer.close(() => resolve()));
    }
  });
  it("lista el historial paginado por cursor con GET /matches/:matchId/messages", async () => {
    const alice = await registerUser("alice6@example.com");
    const bob = await registerUser("bob6@example.com");
    const matchId = await createMatch(alice.id, bob.id);

    const t0 = Date.now();
    const createdIds: string[] = [];
    for (let i = 1; i <= 5; i += 1) {
      const msg = await prisma.message.create({
        data: {
          matchId,
          senderId: i % 2 === 1 ? alice.id : bob.id,
          body: `Mensaje ${i}`,
          createdAt: new Date(t0 + i * 1000),
        },
      });
      createdIds.push(msg.id);
    }

    // Primera página (limit=2 -> Mensaje 5, Mensaje 4)
    const page1 = await request(app)
      .get(`/api/v1/matches/${matchId}/messages?limit=2`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .expect(200);

    expect(page1.body.messages.map((m: { body: string }) => m.body)).toEqual([
      "Mensaje 5",
      "Mensaje 4",
    ]);
    expect(page1.body.nextCursor).toBe(createdIds[3]);

    // Segunda página usando nextCursor (Mensaje 3, Mensaje 2)
    const page2 = await request(app)
      .get(`/api/v1/matches/${matchId}/messages?limit=2&cursor=${page1.body.nextCursor}`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .expect(200);

    expect(page2.body.messages.map((m: { body: string }) => m.body)).toEqual([
      "Mensaje 3",
      "Mensaje 2",
    ]);
    expect(page2.body.nextCursor).toBe(createdIds[1]);

    // Última página (Mensaje 1 -> nextCursor null)
    const page3 = await request(app)
      .get(`/api/v1/matches/${matchId}/messages?limit=2&cursor=${page2.body.nextCursor}`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .expect(200);

    expect(page3.body.messages.map((m: { body: string }) => m.body)).toEqual(["Mensaje 1"]);
    expect(page3.body.nextCursor).toBeNull();
  });

  it("rechaza GET /matches/:matchId/messages si no pertenece al match o si el cursor es inválido", async () => {
    const alice = await registerUser("alice7@example.com");
    const bob = await registerUser("bob7@example.com");
    const charlie = await registerUser("charlie7@example.com");
    const matchId = await createMatch(alice.id, bob.id);
    const otherMatchId = await createMatch(alice.id, charlie.id);

    const foreignMsg = await prisma.message.create({
      data: { matchId: otherMatchId, senderId: alice.id, body: "Otro chat" },
    });

    await request(app).get(`/api/v1/matches/${matchId}/messages`).expect(401);

    await request(app)
      .get(`/api/v1/matches/${matchId}/messages`)
      .set("Authorization", `Bearer ${charlie.accessToken}`)
      .expect(403);

    await request(app)
      .get(`/api/v1/matches/${matchId}/messages?cursor=${foreignMsg.id}`)
      .set("Authorization", `Bearer ${alice.accessToken}`)
      .expect(400);
  });
});
