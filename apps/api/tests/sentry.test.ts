import { expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { initSentry } from "../src/lib/sentry.js";

it("atiende peticiones con Sentry desactivado", async () => {
  const client = await initSentry("");
  expect(client).toBeUndefined();
  await request(createApp(undefined, undefined, client)).get("/api/v1/health").expect(200);
});

it("genera un evento para un error inesperado y excluye los errores de validación", async () => {
  const client = await initSentry("http://public@127.0.0.1/1");
  if (!client) throw new Error("El SDK no se inicializó con el DSN de prueba");
  // Inspeccionar el evento producido por el SDK antes del transporte de red.
  const sendEvent = vi.spyOn(client, "sendEvent").mockResolvedValue({});
  try {
    const app = createApp((router) => {
      router.get("/fallo-de-prueba", () => { throw new Error("Fallo controlado de prueba"); });
    }, undefined, client);

    await request(app).post("/api/v1/auth/register").send({}).expect(400);
    await request(app).post("/api/v1/auth/register")
      .set("Content-Type", "application/json").send("{").expect(400);
    await client.flush(2000);
    expect(sendEvent).not.toHaveBeenCalled();

    const response = await request(app).get("/fallo-de-prueba").expect(500);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
    await client.flush(2000);
    expect(sendEvent).toHaveBeenCalledTimes(1);
    expect(sendEvent.mock.calls[0]?.[0]).toMatchObject({
      exception: { values: [{ value: "Fallo controlado de prueba" }] },
      tags: { requestId: response.headers["x-request-id"] },
    });
  } finally {
    await client.close(2000);
    sendEvent.mockRestore();
  }
});
