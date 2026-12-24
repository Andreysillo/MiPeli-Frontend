// Configuración de la encuesta: qué se pregunta, en qué orden y qué implica cada respuesta.
// Los textos (nombres de moods, compañías, etc.) viven en i18n.ts; aquí van las claves y las reglas.
// La búsqueda de títulos va al backend (GET /search); los duelos y las sugerencias pasarán a servirse desde él (docs/recomendacion.md).
import { Alien, Camera, Compass, Couch, Eye, Ghost, Heart, Smiley, type Icon } from '@phosphor-icons/react';
import { api } from './api';
import { catalogIn, fromSearch, type Movie, type Platform, type SearchResult } from './data';
import type { Lang } from './i18n';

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
  { key: 'feel', Icon: Heart, genres: ['Drama', 'Romance'] },
  { key: 'mind', Icon: Alien, genres: ['Ciencia ficción', 'Misterio', 'Fantasía'] },
  { key: 'epic', Icon: Compass, genres: ['Acción', 'Aventura', 'Fantasía'] },
  { key: 'scare', Icon: Ghost, genres: ['Terror'] },
  { key: 'cozy', Icon: Couch, genres: ['Animación', 'Familia', 'Comedia', 'Aventura'] },
  { key: 'real', Icon: Camera, genres: ['Documental'] },
];

export const companies: Company[] = ['solo', 'couple', 'friends', 'family'];
// Qué suma y qué descarta cada compañía (en TMDB: without_genres y with_genres)
export const companyRules: Record<Company, { boost: string[]; ban: string[] }> = {
  solo: { boost: [], ban: [] },
  couple: { boost: ['Romance', 'Comedia'], ban: [] },
  friends: { boost: ['Comedia', 'Acción', 'Aventura', 'Terror'], ban: [] },
  family: { boost: ['Animación', 'Familia', 'Aventura', 'Comedia'], ban: ['Terror', 'Thriller', 'Crimen'] },
};

// Géneros que se pueden evitar (en TMDB: without_genres) y duraciones máximas en minutos (with_runtime.lte; null = sin límite)
export const avoidOptions = [
  'Terror', 'Romance', 'Animación', 'Documental', 'Ciencia ficción', 'Acción', 'Comedia', 'Drama', 'Thriller', 'Crimen',
  'Misterio', 'Aventura', 'Fantasía', 'Familia', 'Música', 'Western', 'Bélica', 'Historia',
];
export const runtimeOptions: (number | null)[] = [100, 130, null];

// La encuesta siempre abre con las plataformas (ya marcadas las de la última vez) y sigue con el ánimo
export const buildSteps = (): Step[] => ['platforms', 'mood', 'context', 'duel', 'favorites'];

// Cuatro duelos curados con contrastes de tono, época y estilo: así cada elección dice algo distinto.
// Ids de TMDB, los mismos que sirve el backend (app/catalog.py): Seven–Amélie, Inception–The Big Lebowski, Parasite–Spirited Away, Heat–Before Sunrise
const DUELS: [number, number][] = [[807, 194], [27205, 115], [496243, 129], [949, 76]];
// Películas para tocar si no se les ocurre una favorita (también como en app/catalog.py)
const SUGGESTIONS = [496243, 27205, 157336, 354912, 419430, 313369, 244786, 129, 670, 545611, 120467, 807];

const demoById = (id: number, lang: Lang) => catalogIn(lang).find(m => m.id === id)!;
export const duelsIn = (lang: Lang): [Movie, Movie][] => DUELS.map(([a, b]) => [demoById(a, lang), demoById(b, lang)]);
export const suggestionsIn = (lang: Lang) => SUGGESTIONS.map(id => demoById(id, lang));

// Búsqueda de títulos en TMDB a través del backend (hasta 8, en español y en inglés). Quien llama la cancela con `signal`
// cuando se sigue escribiendo, y espera SEARCH_DELAY_MS tras la última tecla para no llegar al límite de 60 por minuto.
export const MIN_QUERY = 2;
export const SEARCH_DELAY_MS = 300;
export const searchMovies = (query: string, lang: Lang, signal: AbortSignal) =>
  api<SearchResult[]>(`/search?${new URLSearchParams({ q: query.trim(), lang })}`, { signal }).then(rs => rs.map(fromSearch));
