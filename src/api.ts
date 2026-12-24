// Cliente del backend (FastAPI en Render): lo usan la búsqueda, los duelos, la recomendación y las encuestas guardadas.
// La URL sale de API_URL en .env (p. ej. un backend local); sin ella, la de producción. Contrato: docs/recomendacion.md.
export const API_URL = process.env.API_URL || 'https://mipeli-api.onrender.com';

// El plan gratis de Render tarda ~30 s en despertar la API: se espera un poco más antes de darla por caída
const TIMEOUT_MS = 45_000;

// rate: pasó el límite por IP (429; retryAfter en segundos). network: sin conexión o sin respuesta a tiempo. http: cualquier otro error
export type ApiErrorKind = 'rate' | 'network' | 'http';
export class ApiError extends Error {
  constructor(readonly kind: ApiErrorKind, readonly status = 0, readonly retryAfter = 0) {
    super(`api: ${kind}${status ? ` ${status}` : ''}`);
  }
}

type Options = { method?: string; body?: unknown; token?: string; signal?: AbortSignal };

// Si quien llama cancela (signal), la promesa se rechaza con el AbortError del navegador para que lo ignore; lo demás es ApiError
export async function api<T>(path: string, { method = 'GET', body, token, signal }: Options = {}): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError('network');
  }
  if (res.status === 429) throw new ApiError('rate', 429, Number(res.headers.get('Retry-After')) || 60);
  if (!res.ok) throw new ApiError('http', res.status);
  return res.status === 204 ? (undefined as T) : res.json();
}

export const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';
