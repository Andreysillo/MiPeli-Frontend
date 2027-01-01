// Ordena las películas candidatas según las respuestas de la encuesta: puntaje, razones y marcas.
// El backend entrega las candidatas ya filtradas (docs/recomendacion.md); el puntaje se calcula aquí, así afinar responde al instante.
import { idOf, type Movie, type Platform } from './data';
import { companyRules, genresOf, settle, type Company, type Mood } from './survey';

// Por qué sale una película: parecida a una que eligió (o del mismo director), va con su mood, o está en su plataforma
export type Reason = { kind: 'director' | 'liked' | 'mood' | 'platform'; ref: string };
// Qué restricción incumple (se muestran al final de la lista y marcadas, solo si no alcanzan las que sí cumplen)
export type Flag = 'offPlatform' | 'overRuntime';
export type Rec = Movie & { reasons: Reason[]; flags: Flag[] };

// duelPicks, liked, boosted, disliked y seen son ids de TMDB en texto (idOf)
export type Answers = {
  moods: Mood[]; maxRuntime: number | null; company: Company; avoid: string[];
  duelPicks: string[]; liked: string[]; boosted: string[]; disliked: string[]; seen: string[]; ownedPlatforms: Platform[];
};

// Lo que un ánimo exige de verdad, como MOOD_REQUIRED en el backend: "feel" son historias de amor (el drama solo suma)
const REQUIRED: Partial<Record<Mood, string[]>> = { feel: ['Romance'], cozy: ['Animación', 'Familia'] };

// Mismo país que una elegida suma, salvo EE. UU. (es casi todo el catálogo y no dice nada): quien elige Oldboy quiere cine coreano
const SAME_COUNTRY = 0.8;

// Cuánto se parece una película a otra que el usuario eligió: géneros en común, mismo director, reparto compartido, época cercana y país
function affinity(m: Movie, a: Movie) {
  const shared = m.genres.filter(g => a.genres.includes(g)).length;
  let s = (shared / new Set([...m.genres, ...a.genres]).size) * 1.5;
  if (m.director && m.director === a.director) s += 1.5;
  if (m.cast.some(c => a.cast.includes(c))) s += 0.5;
  if (m.year !== null && a.year !== null && Math.abs(m.year - a.year) <= 8) s += 0.3;
  if (m.country && m.country !== 'US' && m.country === a.country) s += SAME_COUNTRY;
  return s;
}

// Lo que pesa la ganadora de un duelo (una favorita pesa 1). Son cuatro duelos; con "Legalmente, ambas" salen más elegidas y se
// reparten ese mismo peso, para que hasta ocho películas de duelos no tapen a las favoritas
const DUEL_WEIGHT = 0.4;
const DUELS = 4;

// Sin nota de IMDb, una película cuenta como una del montón (ni la premia ni la hunde)
const NO_RATING = 6.5;
// Las de antes de 1970 bajan salvo que sean clásicos (Psicosis, Vértigo) o que alguna favorita sea de esa época
const OLD_YEAR = 1970;
const CLASSIC = 8.2;
const OLD_PENALTY = 1.5;
// Navideñas y de superhéroes son nicho: bajan si ninguna favorita lo es (Last Christmas en romance, Avengers en épica).
// Las navideñas no bajan con "acurrucarme" ni en familia: ahí Mi pobre angelito y Elf sí van
const NICHE_PENALTY = 1.5;
const COZY_TAGS = ['christmas'];
// TMDB la recomienda a partir de esa elegida (viaAnchors): pesa como tener mucho en común
const VIA_ANCHOR = 1;

// La saga por el título, como en el backend (duels.py): "Batman: Hush", "El Padrino II" y "Toy Story 4" son de la de su primera.
// ponytail: heurística por título; si se cuelan sagas con otros nombres, que el backend mande belongs_to_collection de TMDB
export const saga = (title: string) => title.split(':')[0].trim().replace(/(\s+(\d+|[IVX]+))+$/, '').toLowerCase();
// La colección de TMDB si la tiene ("A todos los chicos" y su secuela no se parecen por el título); si no, el título
const sagaOf = (m: Movie) => (m.collection ? `c${m.collection}` : saga(m.title));

// Variedad: como mucho 2 del mismo director (el backend trae las de los directores de las favoritas: sin tope, con Interestelar
// y El Origen sería todo Nolan) y 1 por saga (que no sea todo Batman). Las que sobran bajan al final, en su orden
// Si alguna favorita es de imagen real (Paddington 2 junto a Coco), no todo es animación: hasta 6, y entra Mi pobre angelito.
// Las de nota baja en IMDb (Clifford, 5,9) también bajan: mejor otra animada buena que rellenar con una floja
const MAX_PER_DIRECTOR = 2;
const MAX_PER_SAGA = 1;
const MAX_ANIMATED = 6;
const WEAK = 6.5;
const animated = (m: Movie) => m.genres.includes('Animación');
function spread(recs: Rec[], maxAnimated: number) {
  const directors = new Map<string, number>(), sagas = new Map<string, number>();
  const first: Rec[] = [], later: Rec[] = [];
  let cartoons = 0;
  for (const r of recs) {
    const s = sagaOf(r);
    const byDirector = r.director ? directors.get(r.director) ?? 0 : 0;
    if (byDirector >= MAX_PER_DIRECTOR || (sagas.get(s) ?? 0) >= MAX_PER_SAGA || (animated(r) && cartoons >= maxAnimated) || (r.imdb ?? WEAK) < WEAK) {
      later.push(r);
      continue;
    }
    if (r.director) directors.set(r.director, byDirector + 1);
    sagas.set(s, (sagas.get(s) ?? 0) + 1);
    if (animated(r)) cartoons++;
    first.push(r);
  }
  return { first, later };
}

// Variedad: si en el top no hay ninguna poco conocida, la mejor con pocos votos en TMDB y buena nota entra como 10.ª
// (`dated`: las antiguas que bajan tampoco entran por aquí)
const TOP = 10;
const GEM_VOTES = 2000;
const GEM_RATING = 7.3;
function withGem(recs: Rec[], dated: (m: Movie) => boolean) {
  const known = (r: Rec) => r.votes == null || r.votes >= GEM_VOTES;
  if (!recs.slice(0, TOP).every(known)) return recs;
  const at = recs.findIndex((r, i) => i >= TOP && !known(r) && (r.imdb ?? 0) >= GEM_RATING && r.flags.length === 0 && !dated(r));
  if (at < 0) return recs;
  const out = [...recs];
  out.splice(TOP - 1, 0, ...out.splice(at, 1));
  return out;
}

// Siempre algunas de los directores de las favoritas, aunque el ánimo empuje otros géneros (quien elige El viaje de Chihiro
// quiere algo de Miyazaki): la mejor de cada uno entra como 3.ª, 6.ª y 9.ª, o queda donde estaba si ya iba más arriba.
// Tiene que compartir algún género con la favorita (de Orgullo y prejuicio sí Expiación, no Hanna, acción del mismo director)
// y ir con el ánimo (`fitsMood`: con "feel", Babylon de Chazelle no entra por La La Land)
const DIRECTOR_SLOTS = [2, 5, 8];
function withDirectors(recs: Rec[], favorites: Movie[], fitsMood: (m: Movie) => boolean) {
  const out = [...recs];
  const picks: Rec[] = [];
  for (const f of favorites) {
    const fits = (r: Rec) => r.director === f.director && r.flags.length === 0 && r.genres.some(g => f.genres.includes(g)) && fitsMood(r);
    const best = f.director ? out.find(fits) : undefined;
    if (best && !picks.includes(best)) picks.push(best);
  }
  picks.slice(0, DIRECTOR_SLOTS.length).forEach((p, k) => {
    const at = out.indexOf(p);
    if (at > DIRECTOR_SLOTS[k]) out.splice(DIRECTOR_SLOTS[k], 0, ...out.splice(at, 1));
  });
  return out;
}

// `movies`: las candidatas y las películas elegidas que se conozcan (las anclas se buscan aquí por id)
export function recommend(answers: Answers, movies: Movie[]): Rec[] {
  const a = settle(answers);
  // Las favoritas pesan más que las ganadoras de los duelos (que son contra otra al azar y dicen menos del gusto);
  // "más como esta" (boosted) suma sin sacar la película de la lista
  const duelWeight = DUEL_WEIGHT * Math.min(1, DUELS / a.duelPicks.length);
  const anchors = [...a.liked.map(id => ({ id, w: 1 })), ...a.boosted.map(id => ({ id, w: 0.8 })), ...a.duelPicks.map(id => ({ id, w: duelWeight }))]
    .flatMap(({ id, w }) => { const m = movies.find(x => idOf(x) === id); return m ? [{ m, w }] : []; });
  const known = new Set([...a.liked, ...a.duelPicks, ...a.seen, ...a.disliked]); // ya elegidas, vistas o descartadas: no se repiten
  // Quien elige El señor de los anillos en un duelo probablemente ya vio la saga: no se recomienda nada de ella
  const duelSagas = new Set(anchors.filter(x => a.duelPicks.includes(idOf(x.m))).map(x => sagaOf(x.m)));
  const moodGenres = new Set(a.moods.flatMap(genresOf));
  const rules = companyRules[a.company];
  const banned = new Set([...a.avoid, ...rules.ban]);
  const favorites = anchors.filter(x => a.liked.includes(idOf(x.m))).map(x => x.m);
  const isOld = (m: Movie) => m.year !== null && m.year < OLD_YEAR;
  const likesOld = favorites.some(isOld);
  const fitsMood = (m: Movie) => a.moods.length === 0
    || a.moods.some(k => (REQUIRED[k] ?? genresOf(k)).some(g => m.genres.includes(g)));
  const dated = (m: Movie) => isOld(m) && !likesOld && (m.imdb ?? 0) < CLASSIC;
  const cozy = a.company === 'family' || a.moods.includes('cozy');
  const wanted = (tag: string) => favorites.some(f => f.tags?.includes(tag)) || (cozy && COZY_TAGS.includes(tag));
  const niche = (m: Movie) => (m.tags ?? []).some(t => !wanted(t));

  const rank = (m: Movie) => {
    const hits = anchors.filter(x => x.m.id !== m.id)
      .map(({ m: other, w }) => ({ other, w, s: w * (affinity(m, other) + (m.viaAnchors.includes(other.id) ? VIA_ANCHOR : 0)) }));
    const best = hits.reduce<(typeof hits)[number] | undefined>((top, h) => (!top || h.s > top.s ? h : top), undefined);
    const taste = Math.min(4, hits.reduce((n, h) => n + h.s, 0));
    const own = m.platforms.filter(p => a.ownedPlatforms.includes(p));
    const score = (m.imdb ?? NO_RATING) / 10
      + Math.min(2, m.genres.filter(g => moodGenres.has(g)).length) * 1.6
      + taste
      + m.genres.filter(g => rules.boost.includes(g)).length * 0.5
      - (dated(m) ? OLD_PENALTY : 0)
      - (niche(m) ? NICHE_PENALTY : 0);

    const reasons: Reason[] = [];
    if (best && m.director && m.director === best.other.director) reasons.push({ kind: 'director', ref: best.other.title });
    else if (best && best.s >= 0.5 * best.w) reasons.push({ kind: 'liked', ref: best.other.title });
    const mood = a.moods.find(k => genresOf(k).some(g => m.genres.includes(g)));
    if (mood) reasons.push({ kind: 'mood', ref: mood });
    if (own.length) reasons.push({ kind: 'platform', ref: own[0] });

    const flags: Flag[] = [];
    if (a.ownedPlatforms.length > 0 && own.length === 0) flags.push('offPlatform');
    if (a.maxRuntime !== null && m.runtime !== null && m.runtime > a.maxRuntime) flags.push('overRuntime');
    return { rec: { ...m, reasons: reasons.slice(0, 2), flags }, score };
  };

  // Primero las que cumplen todo lo pedido (plataformas y duración) y, entre ellas, las del ánimo: con Toy Story de favorita y
  // en familia, "algo de tensión" era todo Pixar. Cada grupo va por puntaje; luego variedad y directores
  const { first, later } = spread(movies
    // Un susto es de terror aunque las favoritas tiren para otro lado: con Toy Story de favorita salía Toy Story 3
    .filter(m => !a.moods.includes('scare') || m.genres.includes('Terror'))
    .filter(m => !known.has(idOf(m)) && !m.genres.some(g => banned.has(g)) && !duelSagas.has(sagaOf(m)))
    .map(rank)
    .sort((x, y) => x.rec.flags.length - y.rec.flags.length || Number(fitsMood(y.rec)) - Number(fitsMood(x.rec)) || y.score - x.score)
    .map(r => r.rec), favorites.some(m => !animated(m)) ? MAX_ANIMATED : Infinity);
  return withGem([...withDirectors(first, favorites, fitsMood), ...later], dated);
}
