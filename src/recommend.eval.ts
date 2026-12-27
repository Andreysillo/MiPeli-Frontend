// Prueba de calidad de la recomendación con 10 perfiles fijos: `npm run eval > eval.md` (usa API_URL o la API de producción).
// Sigue el mismo camino que la app (favoritas de /search, loadCandidates, recommend) y saca el top 10 de cada perfil con unas
// métricas; la relevancia la puntúa una persona de 1 a 5 en la columna vacía. Sirve para comparar antes y después de cada cambio.
import { api } from './api';
import { fromSearch, idOf, type Movie, type Platform, type SearchResult } from './data';
import { recommend, type Answers, type Rec } from './recommend';
import { loadCandidates, type Company, type Mood } from './survey';

type Profile = {
  name: string; moods: Mood[]; company: Company; favorites: [string, number][]; duel: (0 | 1)[];
  ownedPlatforms?: Platform[]; maxRuntime?: number; avoid?: string[];
};

// Gustos distintos entre sí; favoritas como [título, año] para encontrarlas con /search
const profiles: Profile[] = [
  { name: 'Ciencia ficción cerebral', moods: ['mind'], company: 'solo', duel: [0, 1, 0, 1], favorites: [['Interstellar', 2014], ['Arrival', 2016], ['Inception', 2010]] },
  { name: 'Comedia con amigos', moods: ['laugh'], company: 'friends', duel: [1, 1, 0, 0], favorites: [['Superbad', 2007], ['The Hangover', 2009], ['Step Brothers', 2008]], ownedPlatforms: ['Netflix', 'Prime Video'] },
  { name: 'Familia', moods: ['cozy'], company: 'family', duel: [0, 0, 1, 1], favorites: [['Coco', 2017], ['Paddington 2', 2017], ['Toy Story', 1995]], ownedPlatforms: ['Disney+'] },
  { name: 'Terror', moods: ['scare'], company: 'friends', duel: [1, 0, 1, 0], favorites: [['Hereditary', 2018], ['Get Out', 2017], ['The Conjuring', 2013]] },
  { name: 'Thriller coreano', moods: ['tension'], company: 'solo', duel: [1, 0, 0, 1], favorites: [['Parasite', 2019], ['Oldboy', 2003], ['Memories of Murder', 2003]] },
  { name: 'Romance en pareja', moods: ['feel'], company: 'couple', duel: [0, 1, 1, 0], favorites: [['Before Sunrise', 1995], ['La La Land', 2016], ['Pride & Prejudice', 2005]], ownedPlatforms: ['HBO Max', 'Netflix'] },
  { name: 'Épica', moods: ['epic'], company: 'friends', duel: [1, 1, 1, 1], favorites: [['Mad Max: Fury Road', 2015], ['Gladiator', 2000], ['The Lord of the Rings: The Fellowship of the Ring', 2001]] },
  { name: 'Mezcla rara', moods: ['feel', 'laugh'], company: 'couple', duel: [0, 0, 0, 0], favorites: [['Amélie', 2001], ['Spirited Away', 2001], ['The Grand Budapest Hotel', 2014]] },
  { name: 'Algo profundo', moods: ['real'], company: 'solo', duel: [1, 0, 1, 0], favorites: [['Requiem for a Dream', 2000], ['City of God', 2002], ['American History X', 1998]] },
  { name: 'Suspenso corto', moods: ['tension', 'epic'], company: 'solo', duel: [0, 1, 0, 0], favorites: [['The Dark Knight', 2008], ['Se7en', 1995], ['Zodiac', 2007]], maxRuntime: 130, avoid: ['Terror'] },
];

const TOP = 10;
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const q = (o: Record<string, string>) => new URLSearchParams(o).toString();

async function find([title, year]: [string, number]): Promise<Movie> {
  const rs = await api<SearchResult[]>(`/search?${q({ q: title, lang: 'es' })}`);
  const hit = rs.find(r => r.year === year) ?? rs[0];
  if (!hit) throw new Error(`eval: no encontré "${title}"`);
  return fromSearch(hit);
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)} %` : '-');
const reasonText = (r: Rec) => r.reasons.map(x => `${x.kind}: ${x.ref}`).join('; ');

async function run(p: Profile, duels: [Movie, Movie][]) {
  const favs = await Promise.all(p.favorites.map(find));
  const picks = duels.map((pair, i) => pair[p.duel[i] ?? 0]);
  const answers: Answers = {
    moods: p.moods, maxRuntime: p.maxRuntime ?? null, company: p.company, avoid: p.avoid ?? [],
    duelPicks: picks.map(idOf), liked: favs.map(idOf), boosted: [], disliked: [], seen: [], ownedPlatforms: p.ownedPlatforms ?? [],
  };
  const candidates = await loadCandidates({ ...answers, lang: 'es', numMovies: TOP });
  const top = recommend(answers, [...candidates, ...favs, ...picks]).slice(0, TOP);
  const favIds = new Set(favs.map(m => m.id));

  const lines = [
    `## ${p.name}`, '',
    `Favoritas: ${favs.map(m => m.title).join(', ')} · Duelos: ${picks.map(m => m.title).join(', ')}`,
    `Ánimo: ${p.moods.join(', ')} · Compañía: ${p.company} · Plataformas: ${answers.ownedPlatforms.join(', ') || 'donde sea'}`, '',
    `Candidatas: ${candidates.length - favs.length} · Desde una favorita: ${pct(top.filter(m => m.viaAnchors.some(a => favIds.has(a))).length, top.length)}`
      + ` · Con razón "parecida a": ${pct(top.filter(m => m.reasons.some(r => r.kind !== 'mood' && r.kind !== 'platform')).length, top.length)}`
      + ` · IMDb medio: ${(top.reduce((s, m) => s + (m.imdb ?? 0), 0) / Math.max(1, top.filter(m => m.imdb).length)).toFixed(1)}`
      + ` · Con marcas: ${top.filter(m => m.flags.length).length}`, '',
    '| # | Película | IMDb | Géneros | Por qué | Relevancia (1-5) |', '|---|---|---|---|---|---|',
    ...top.map((m, i) => `| ${i + 1} | ${m.title} (${m.year ?? '?'}) | ${m.imdb ?? '-'} | ${m.genres.join(', ')} | ${reasonText(m)} | |`), '',
  ];
  console.log(lines.join('\n'));
}

const duels = await api<[Movie, Movie][]>('/survey/duels?lang=es');
console.log('# Prueba de recomendación\n');
for (const p of profiles) {
  await run(p, duels);
  await sleep(6500); // POST /recommend admite 10 por minuto
}
