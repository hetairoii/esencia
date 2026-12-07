/**
 * Cliente de diagnóstico conservado del esqueleto original.
 * El resto de la experiencia utiliza `context/ExperienceContext.tsx` temporalmente.
 * Al integrar el backend se añadirá el cliente JWT + refresh httpOnly aquí.
 */
export const API_URL = import.meta.env.VITE_API_URL ?? '';

export interface HealthResponse { status: 'ok' }
export interface ReadyResponse {
  status: 'ok' | 'degraded';
  dependencies: { database: 'ok' | 'down'; redis: 'ok' | 'down' };
}
export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/api/v1/health`);
  if (!response.ok) throw new Error(`API respondió ${response.status}`);
  return response.json() as Promise<HealthResponse>;
}
export async function getReady(): Promise<ReadyResponse> {
  const response = await fetch(`${API_URL}/api/v1/ready`);
  return response.json() as Promise<ReadyResponse>;
}
