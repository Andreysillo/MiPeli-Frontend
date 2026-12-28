// Encuestas guardadas de cada cuenta, en el backend: /surveys con el token de Firebase (el backend saca el uid del token).
// Y las películas que hacen falta para dibujarlas o reabrirlas, por id de TMDB (GET /movies).
import { api } from './api';
import { idToken } from './auth';
import type { Movie } from './data';
import type { Lang } from './i18n';
import type { Answers } from './recommend';

// Las respuestas con que se hizo (las plataformas son una preferencia de hoy y no se guardan aquí) y cuántas películas se pidieron.
// `titles` es una foto de lo que se recomendó (ids de TMDB; el backend la llama así), para dibujar la tarjeta sin recalcular. `name` es el que le puso el usuario;
// sin él, la tarjeta se titula con el ánimo elegido.
export type Run = { id: string; at: number; name?: string; titles: string[]; answers: Omit<Answers, 'ownedPlatforms'> & { numMovies: number } };

export const MAX_RUNS = 30; // el backend guarda las 30 más recientes de cada cuenta
export const MAX_NAME = 50;

// Lo que llega puede venir de otra versión: sin la forma esperada se descarta. Las de la demo guardaban títulos en vez de ids de TMDB
const isId = (v: string) => /^\d+$/.test(v);
const isRun = (r: Partial<Run> | null): r is Run =>
  !!r && typeof r.id === 'string' && typeof r.at === 'number' && (r.name === undefined || typeof r.name === 'string')
  && Array.isArray(r.titles) && r.titles.every(isId) && Array.isArray(r.answers?.moods);

// Antes se guardaban en este navegador (mipeli:runs:…): se borran, ya no se usan.
// ponytail: limpieza de una versión vieja; quitarla cuando nadie la tenga
function dropLocalRuns() {
  try {
    Object.keys(localStorage).filter(k => k.startsWith('mipeli:runs:')).forEach(k => localStorage.removeItem(k));
  } catch { /* storage bloqueado */ }
}

type Saved = Omit<Run, 'name'> & { name?: string | null }; // el backend manda null cuando no tiene nombre
const path = (id: string) => `/surveys/${encodeURIComponent(id)}`;

export async function fetchRuns(): Promise<Run[]> {
  dropLocalRuns();
  const runs = await api<Saved[]>('/surveys', { token: await idToken() });
  return runs.map(({ name, ...r }) => ({ ...r, name: name ?? undefined })).filter(isRun);
}
// Crea o actualiza (mismo id). Sin `name` el backend conserva el que tenía: para quitarlo está renameRemote
export const saveRemote = async (run: Run) => api<Saved>('/surveys', { method: 'POST', body: run, token: await idToken() });
export const renameRemote = async (id: string, name: string) => api<Saved>(path(id), { method: 'PATCH', body: { name }, token: await idToken() });
export const deleteRemote = async (id: string) => api<void>(path(id), { method: 'DELETE', token: await idToken() });
// Todas las de la cuenta: se llama antes de borrar el usuario de Firebase
export const deleteAllRemote = async () => api<void>('/surveys', { method: 'DELETE', token: await idToken() });

// "¿Te sirvieron las recomendaciones?": anónima, no lleva la cuenta ni el token. El id es nuevo en cada encuesta; repetirlo la reemplaza
export type Rating = { id: string; useful: boolean };
export const sendRating = (rating: Rating & { movies: number[] } & Pick<Answers, 'moods' | 'company'>) => api<void>('/feedback', { method: 'POST', body: rating });

// Películas por id, guardadas en memoria por idioma: las miniaturas del perfil y las elegidas de una encuesta que se reabre.
// Se piden solo las que falten, en tandas de MAX_IDS (el tope del backend). Las que TMDB no encuentra no vuelven.
const MAX_IDS = 50;
const movies = new Map<string, Movie>();
const slot = (lang: Lang, id: string) => `${lang}:${id}`;

export const knownMovies = (ids: string[], lang: Lang): Record<string, Movie> =>
  Object.fromEntries(ids.flatMap(id => { const m = movies.get(slot(lang, id)); return m ? [[id, m]] : []; }));

export async function loadMovies(ids: string[], lang: Lang): Promise<Record<string, Movie>> {
  const missing = [...new Set(ids)].filter(id => isId(id) && !movies.has(slot(lang, id)));
  const batches: string[][] = [];
  for (let i = 0; i < missing.length; i += MAX_IDS) batches.push(missing.slice(i, i + MAX_IDS));
  const found = await Promise.all(batches.map(b => api<Movie[]>(`/movies?${new URLSearchParams({ ids: b.join(','), lang })}`)));
  found.flat().forEach(m => movies.set(slot(lang, String(m.id)), m));
  return knownMovies(ids, lang);
}

// Lo que se recomendó en una encuesta guardada (sus `titles`, hasta 10) o en una lista compartida, con dónde verlo hoy en CR y la nota: /movies?watch=true.
// En memoria por idioma y lista, para no volver a pedirla al cambiar de pantalla y regresar.
const snapshots = new Map<string, Movie[]>();
const snapKey = (ids: string[], lang: Lang) => `${lang}:${ids.join(',')}`;
export const readySnapshot = (ids: string[], lang: Lang) => snapshots.get(snapKey(ids, lang));
export async function loadSnapshot(ids: string[], lang: Lang): Promise<Movie[]> {
  const got = await api<Movie[]>(`/movies?${new URLSearchParams({ ids: ids.join(','), lang, watch: 'true' })}`);
  snapshots.set(snapKey(ids, lang), got);
  return got;
}
