// Comprobación del cliente de la API sin red (fetch falso): `npm run check`.
import { API_URL, ApiError, api, isAbort } from './api';

const ok = (cond: boolean, msg: string) => { if (!cond) throw new Error(`api: ${msg}`); };
let last: { url: string; init: RequestInit } | undefined;
const answer = (res: () => Response | Promise<Response>) => {
  globalThis.fetch = (async (url: string, init: RequestInit) => { last = { url, init }; return res(); }) as typeof fetch;
};
const failure = (p: Promise<unknown>) => p.then(() => undefined, (e: unknown) => e);

answer(() => Response.json([{ id: 1 }]));
ok((await api<{ id: number }[]>('/search?q=x'))[0].id === 1, 'devuelve el JSON');
ok(last!.url === `${API_URL}/search?q=x` && last!.init.method === 'GET' && last!.init.body === undefined, 'GET sin cuerpo a la URL de la API');

answer(() => new Response(null, { status: 204 }));
ok((await api('/surveys/a', { method: 'DELETE', token: 'tok' })) === undefined, '204 no tiene cuerpo');
ok((last!.init.headers as Record<string, string>).Authorization === 'Bearer tok', 'manda el token');

answer(() => Response.json([]));
await api('/recommend', { method: 'POST', body: { lang: 'es' } });
ok(last!.init.body === '{"lang":"es"}' && (last!.init.headers as Record<string, string>)['Content-Type'] === 'application/json', 'el cuerpo va en JSON');

answer(() => new Response(null, { status: 429, headers: { 'Retry-After': '42' } }));
const rate = await failure(api('/recommend'));
ok(rate instanceof ApiError && rate.kind === 'rate' && rate.retryAfter === 42, '429 dice cuánto esperar');

answer(() => new Response(null, { status: 503 }));
const down = await failure(api('/search'));
ok(down instanceof ApiError && down.kind === 'http' && down.status === 503, 'otro error lleva su código');

answer(() => Promise.reject(new TypeError('Failed to fetch')));
const offline = await failure(api('/search'));
ok(offline instanceof ApiError && offline.kind === 'network', 'sin conexión es un error de red');

const ctl = new AbortController();
answer(() => { ctl.abort(); return Promise.reject(new DOMException('aborted', 'AbortError')); });
ok(isAbort(await failure(api('/search', { signal: ctl.signal }))), 'cancelar no se confunde con un error');

console.log('api: ok');
