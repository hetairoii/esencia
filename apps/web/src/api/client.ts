/** HTTP de Esencia: JWT solo en memoria; refresh token en cookie httpOnly. */
import type { ApiErrorBody, AuthResponse } from './contracts';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const API = `${API_URL}/api/v1`;
let accessToken: string | null = null;
let pendingRefresh: Promise<AuthResponse | null> | null = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token: string | null) => { accessToken = token; };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); this.name = 'ApiError'; }
}

async function errorFor(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => ({})) as ApiErrorBody;
  return new ApiError(response.status, body.error?.code ?? 'HTTP_ERROR', body.error?.message ?? body.message ?? `Error HTTP ${response.status}`);
}

export async function refreshSession(): Promise<AuthResponse | null> {
  if (!pendingRefresh) {
    pendingRefresh = (async () => {
      let response: Response;
      try {
        response = await fetch(`${API}/auth/refresh`, { method: 'POST', credentials: 'include' });
      } catch { setAccessToken(null); return null; }
      if (!response.ok) { setAccessToken(null); return null; }
      const session = await response.json() as AuthResponse;
      setAccessToken(session.accessToken);
      return session;
    })().finally(() => { pendingRefresh = null; });
  }
  return pendingRefresh;
}

export async function publicRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      ...init,
      credentials: 'include',
      headers: { ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'No se pudo conectar con la API. Verifica que el backend esté encendido.');
  }
  if (!response.ok) throw await errorFor(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  if (!accessToken) {
    const session = await refreshSession();
    if (!session) throw new ApiError(401, 'UNAUTHORIZED', 'Tu sesión ha terminado. Vuelve a iniciar sesión.');
  }
  let response: Response;
  try {
    response = await fetch(`${API}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'No se pudo conectar con la API. Verifica que el backend esté encendido.');
  }
  if (response.status === 401 && retry) {
    const refreshed = await refreshSession();
    if (refreshed) return apiRequest<T>(path, init, false);
  }
  if (!response.ok) throw await errorFor(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export interface HealthResponse { status: 'ok' }
export interface ReadyResponse { status: 'ok' | 'degraded'; dependencies: { database: 'ok' | 'down'; redis: 'ok' | 'down' } }
export const getHealth = () => publicRequest<HealthResponse>('/health');
export const getReady = () => publicRequest<ReadyResponse>('/ready');