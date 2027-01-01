// Configuración de la encuesta: qué se pregunta, en qué orden y qué implica cada respuesta.
// Los textos (nombres de moods, compañías, etc.) viven en i18n.ts; aquí van las claves y las reglas.
// Los duelos, las sugerencias y la búsqueda de títulos vienen del backend (GET /survey/duels, /survey/suggestions y /search).
import { Alien, Compass, Couch, Drop, Eye, Ghost, Heart, Smiley, type Icon } from '@phosphor-icons/react';
import { api } from './api';
import { fromSearch, idOf, posterAt, posterOf, preload, type Movie, type Platform, type SearchResult } from './data';
import type { Lang } from './i18n';
import type { Answers } from './recommend';

export type Step = 'mood' | 'context' | 'duel' | 'favorites' | 'platforms';
export type Mood = 'laugh' | 'tension' | 'feel' | 'mind' | 'epic' | 'scare' | 'cozy' | 'real';
export type Company = 'solo' | 'couple' | 'friends' | 'family';

export const MAX_MOODS = 2;
export const MAX_FAVORITES = 3;

// Géneros del catálogo (nombres de TMDB en español) que implica cada mood. Nunca se le pregunta al usuario por géneros: elige una sensación.
// En TMDB equivale a with_genres (con "|" = OR) más with_keywords.
export const moods: { key: Mood; Icon: Icon; genres: string[] }[] = [
  { key: 'laugh', Icon: Smiley, genres: ['Comedia'] },
  { key: 'tension', Icon: Eye, genres: ['Thriller', 'Misterio', 'Crimen'] },
  { key: 'feel', Icon: Heart, genres: ['Romance', 'Drama'] }, // historias de amor: el backend busca romance y el drama suma
  { key: 'mind', Icon: Alien, genres: ['Ciencia ficción', 'Misterio', 'Fantasía'] },
  { key: 'epic', Icon: Compass, genres: ['Acción', 'Aventura', 'Fantasía'] },
  { key: 'scare', Icon: Ghost, genres: ['Terror'] },
  { key: 'cozy', Icon: Couch, genres: ['Animación', 'Familia', 'Comedia', 'Aventura'] },
  { key: 'real', Icon: Drop, genres: ['Drama'] }, // dramas que pesan (Requiem for a Dream, Ciudad de Dios); la clave sigue siendo 'real' por las encuestas guardadas
];

export const companies: Company[] = ['solo', 'couple', 'friends', 'family'];
// Qué suma y qué descarta cada compañía (en TMDB: without_genres y with_genres)
export const companyRules: Record<Company, { boost: string[]; ban: string[] }> = {
  solo: { boost: [], ban: [] },
  couple: { boost: ['Romance', 'Comedia'], ban: [] },
  friends: { boost: ['Comedia', 'Acción', 'Aventura', 'Terror'], ban: [] },
  family: { boost: ['Animación', 'Familia', 'Aventura', 'Comedia'], ban: ['Terror', 'Thriller', 'Crimen'] },
};

export const genresOf = (key: Mood) => moods.find(x => x.key === key)!.genres;
// El ánimo manda: los géneros que pide no se pueden evitar (tampoco si quedaron guardados de otra vez) y con "Un buen susto"
// no cuenta con quién se ve. Igual en el backend (settle en filters.py)
export const settle = <T extends { moods: Mood[]; company: Company; avoid: string[] }>(a: T): T => {
  const wanted = a.moods.flatMap(genresOf);
  return { ...a, company: a.moods.includes('scare') ? 'solo' : a.company, avoid: a.avoid.filter(g => !wanted.includes(g)) };
};

// Géneros que se pueden evitar (en TMDB: without_genres) y duraciones máximas en minutos (with_runtime.lte; null = sin límite)
export const avoidOptions = [
  'Terror', 'Romance', 'Animación', 'Ciencia ficción', 'Acción', 'Comedia', 'Drama', 'Thriller', 'Crimen',
  'Misterio', 'Aventura', 'Fantasía', 'Familia', 'Música', 'Western', 'Bélica', 'Historia',
];
export const runtimeRange = { min: 90, max: 200, step: 5 }; // en minutos; más allá del máximo, sin límite (null)

// La encuesta siempre abre con las plataformas (ya marcadas las de la última vez) y sigue con el ánimo
export const buildSteps = (): Step[] => ['platforms', 'mood', 'context', 'duel', 'favorites'];

// Los duelos (cuatro pares curados con contrastes de tono, época y estilo) y las sugerencias para tocar si no se les ocurre
// una favorita. Las listas viven en el backend (app/catalog.py). Se piden una vez por idioma y encuesta (al abrirla,
// antes de llegar al paso) y lo ya recibido se lee sin esperar; si falla, se olvida para que "Reintentar" pida de nuevo.
// ponytail: las respuestas quedan en memoria toda la sesión (unos KB por idioma o encuesta); un tope si algún día crecen
const pending = new Map<string, Promise<unknown>>();
const ready = new Map<string, unknown>();
function once<T>(key: string, fetch: () => Promise<T> = () => api<T>(key)): Promise<T> {
  let p = pending.get(key) as Promise<T> | undefined;
  if (!p) {
    p = fetch();
    pending.set(key, p);
    p.then(data => ready.set(key, data), () => pending.delete(key));
  }
  return p;
}
// Los duelos salen de lo ya contestado (ánimo, compañía, lo que evita) y cambian en cada encuesta: duelSeed es nuevo en cada
// una (blankSurvey), así una encuesta nueva con las mismas respuestas pide otros. duelsId dice para qué se armaron (st.duelsFor)
// y no lleva el idioma: con otro son los mismos duelos, traducidos.
type DuelAsk = Pick<Answers, 'moods' | 'company' | 'avoid'> & { lang: Lang; duelSeed: number };
export const duelsId = (s: Omit<DuelAsk, 'lang'>) => {
  const q = new URLSearchParams({ company: s.company, seed: String(s.duelSeed) });
  for (const m of s.moods) q.append('moods', m);
  for (const g of s.avoid) q.append('avoid', g);
  return q.toString();
};
export const duelsPath = (s: DuelAsk) => `/survey/duels?lang=${s.lang}&${duelsId(s)}`;
// Los duelos no se dan por listos hasta tener los pósters del primero; los demás se descargan mientras se elige
export const loadDuels = (s: DuelAsk) => once<[Movie, Movie][]>(duelsPath(s), async () => {
  const duels = await api<[Movie, Movie][]>(duelsPath(s));
  const [first, ...rest] = duels.map(pair => pair.map(posterOf));
  if (first) await preload(first, 2500);
  preload(rest.flat(), 0);
  return duels;
});
// Recién cambiado el idioma valen los del otro (son los mismos): se siguen viendo mientras llega la traducción
export const readyDuels = (s: DuelAsk) => (ready.get(duelsPath(s)) ?? ready.get(duelsPath({ ...s, lang: s.lang === 'es' ? 'en' : 'es' }))) as [Movie, Movie][] | undefined;
// Las elegidas en los duelos sin las de este par: para cambiar de opinión al volver a un duelo
export const withoutPair = (picks: string[], pair: [Movie, Movie]) => picks.filter(id => !pair.some(m => idOf(m) === id));
// Las sugerencias son otras en cada encuesta (duelSeed) y las mismas al recargar o cambiar de idioma. Sus pósters se adelantan
type SuggestionsAsk = { lang: Lang; duelSeed: number };
export const suggestionsPath = (s: SuggestionsAsk) => `/survey/suggestions?lang=${s.lang}&seed=${s.duelSeed}`;
export const loadSuggestions = (s: SuggestionsAsk) => once<Movie[]>(suggestionsPath(s), async () => {
  const movies = await api<Movie[]>(suggestionsPath(s));
  preload(movies.map(m => posterAt(m, 342)), 0);
  return movies;
});
export const readySuggestions = (s: SuggestionsAsk) => ready.get(suggestionsPath(s)) as Movie[] | undefined;

// Las candidatas de la recomendación (POST /recommend): el backend las filtra y recommend.ts las ordena.
// La clave es lo que cambia qué candidatas hay: afinar (más como esta, ya la vi, no me interesa, cuántas) no vuelve a pedir,
// recommend.ts reordena las mismas; cambiar el idioma o los filtros sí. boosted no se manda: el backend sacaría esa película.
// Junto a las candidatas van las favoritas completas (GET /movies): las de la búsqueda llegan sin géneros, director ni reparto,
// y sin eso recommend.ts no puede compararlas (con ellas el top 10 sube de 6,9 a 7,3 de nota media: npm run eval).
// Van antes que `picked`, así recommend.ts las encuentra primero; si fallan, se ordena con lo que haya.
type Ask = Answers & { lang: Lang; numMovies: number };
export const candidatesKey = (s: Ask) => JSON.stringify([s.lang, s.moods, s.maxRuntime, s.company, s.avoid, s.duelPicks, s.liked, s.ownedPlatforms]);
const loadFavorites = (s: Ask) => (s.liked.length
  ? api<Movie[]>(`/movies?${new URLSearchParams({ ids: s.liked.join(','), lang: s.lang })}`).catch((): Movie[] => [])
  : Promise.resolve([]));
export const loadCandidates = (s: Ask) => once<Movie[]>(candidatesKey(s), () => Promise.all([api<Movie[]>('/recommend', {
  method: 'POST',
  body: {
    answers: { moods: s.moods, maxRuntime: s.maxRuntime, company: s.company, avoid: s.avoid, duelPicks: s.duelPicks, liked: s.liked,
      boosted: [], disliked: s.disliked, seen: s.seen, numMovies: s.numMovies },
    ownedPlatforms: s.ownedPlatforms, lang: s.lang,
  },
}), loadFavorites(s)]).then(([candidates, favorites]) => [...candidates, ...favorites]));
export const readyCandidates = (s: Ask) => ready.get(candidatesKey(s)) as Movie[] | undefined;

// Búsqueda de títulos en TMDB a través del backend (hasta 8, en español y en inglés). Quien llama la cancela con `signal`
// cuando se sigue escribiendo, y espera SEARCH_DELAY_MS tras la última tecla para no llegar al límite de 60 por minuto.
export const MIN_QUERY = 2;
export const SEARCH_DELAY_MS = 300;
export const searchMovies = (query: string, lang: Lang, signal: AbortSignal) =>
  api<SearchResult[]>(`/search?${new URLSearchParams({ q: query.trim(), lang })}`, { signal }).then(rs => rs.map(fromSearch));
