
import { io, type Socket } from 'socket.io-client';
import { getAccessToken, refreshSession } from '../api/client';
import type { ApiMessage, MatchCreated } from '../api/contracts';

export type MessageRead = {
  matchId: string;
  readerId: string;
  readAt: string;
};

export type ChatAck = {
  ok: boolean;
  data?: ApiMessage;
  error?: {
    code: string;
    message: string;
  };
};

type ChatHandlers = {
  onMatch: (payload: MatchCreated) => void;
  onMessage: (payload: ApiMessage) => void;
  onRead: (payload: MessageRead) => void;
  onConnected: () => void;
  onError: (message: string) => void;
};

/**
 * Conexión persistente con el namespace /chat.
 *
 * ADR-0005:
 * - Socket.IO
 * - Transporte WebSocket
 * - Reconexión automática
 * - Autenticación mediante JWT
 *
 * En desarrollo utiliza el proxy de Vite.
 */
export function openChatSocket(handlers: ChatHandlers): Socket {
  const base = (
    import.meta.env.VITE_WS_URL || window.location.origin
  ).replace(/\/$/, '');

  const socket = io(`${base}/chat`, {
    autoConnect: false,

    // Comunicación en tiempo real por WebSocket.
    transports: ['websocket'],

    // Recuperación automática de la conexión.
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 12000,

    // Consultar el token vigente en cada intento.
    auth: callback => {
      callback({
        token: getAccessToken(),
      });
    },
  });

  let refreshingToken = false;
  let refreshedAfterFailure = false;

  socket.on('connect', () => {
    refreshedAfterFailure = false;
    handlers.onConnected();
  });

  // Eventos recibidos desde el servidor.
  socket.on('match:new', handlers.onMatch);
  socket.on('message:new', handlers.onMessage);
  socket.on('message:read', handlers.onRead);

  socket.on('connect_error', (error: Error) => {
    const message =
      error.message ||
      'No se pudo establecer la conexión en tiempo real.';

    // Renovar el JWT usando la cookie httpOnly
    // solamente cuando el fallo sea de autenticación.
    if (
      /token|jwt|auth|unauthor|expirad|no autenticad/i.test(message) &&
      !refreshingToken &&
      !refreshedAfterFailure
    ) {
      refreshingToken = true;
      refreshedAfterFailure = true;

      void refreshSession()
        .then(session => {
          if (session && !socket.connected) {
            socket.connect();
          }

          if (!session) {
            handlers.onError(
              'Tu sesión ha expirado. Vuelve a iniciar sesión.',
            );
          }
        })
        .catch(() => {
          handlers.onError(
            'No se pudo renovar la sesión del chat.',
          );
        })
        .finally(() => {
          refreshingToken = false;
        });

      return;
    }

    handlers.onError(message);
  });

  socket.on(
    'error',
    (payload: { message?: string } | string) => {
      handlers.onError(
        typeof payload === 'string'
          ? payload
          : payload?.message ?? 'Error del chat.',
      );
    },
  );

  socket.connect();

  return socket;
}

/**
 * Envía un mensaje mediante Socket.IO y espera
 * la confirmación del servidor (ACK).
 *
 * El backend devuelve el mensaje que ya guardó
 * en PostgreSQL.
 */
export async function sendSocketMessage(
  socket: Socket | null,
  matchId: string,
  body: string,
): Promise<ApiMessage> {
  if (!socket?.connected) {
    throw new Error(
      'El chat está desconectado. Comprueba la API e inténtalo de nuevo.',
    );
  }

  return new Promise<ApiMessage>((resolve, reject) => {
    socket
      .timeout(12000)
      .emit(
        'message:send',
        { matchId, body },
        (error: Error | null, ack?: ChatAck) => {
          if (error) {
            reject(
              new Error(
                'No recibimos confirmación del envío. Revisa la conversación antes de reintentar.',
              ),
            );
            return;
          }

          if (!ack?.ok || !ack.data) {
            reject(
              new Error(
                ack?.error?.message ||
                  'No se pudo enviar el mensaje.',
              ),
            );
            return;
          }

          resolve(ack.data);
        },
      );
  });
}
