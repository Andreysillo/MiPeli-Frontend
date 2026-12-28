// Comprobación rápida del recomendador con candidatas de muestra: `npm run check`. Falla con un error si alguna regla deja de cumplirse.
import { idOf, type Movie, type Platform } from './data';
import { recommend, type Answers } from './recommend';

// Candidatas de muestra con la forma que entrega POST /recommend (datos reales de TMDB, recortados a lo que usa el puntaje)
const mk = (id: number, title: string, director: string, year: number, runtime: number, genres: string[], platforms: Platform[], imdb: number, cast: string[] = []): Movie =>
  ({ id, title, director, year, runtime, genres, platforms, imdb, cast, country: 'US', overview: '', poster: null, viaAnchors: [] });
const catalog: Movie[] = [
  mk(496243, 'Parasite', 'Bong Joon-ho', 2019, 132, ['Comedia', 'Thriller', 'Drama'], ['Netflix', 'Prime Video'], 8.5, ['Song Kang-ho']),
  mk(30018, 'Mother', 'Bong Joon-ho', 2009, 128, ['Drama', 'Crimen', 'Misterio', 'Thriller'], ['Mubi'], 7.8),
  mk(670, 'Oldboy', 'Park Chan-wook', 2003, 120, ['Thriller', 'Drama', 'Misterio'], ['Mubi', 'Prime Video'], 8.3),
  mk(807, 'Seven', 'David Fincher', 1995, 127, ['Crimen', 'Misterio', 'Thriller'], ['Netflix'], 8.6),
  mk(64690, 'Drive', 'Nicolas Winding Refn', 2011, 100, ['Drama', 'Thriller', 'Crimen'], ['Prime Video'], 7.8),
  mk(493922, 'Hereditary', 'Ari Aster', 2018, 127, ['Terror', 'Misterio', 'Thriller'], ['HBO Max'], 7.3),
  mk(8363, 'Superbad', 'Greg Mottola', 2007, 113, ['Comedia'], ['Netflix'], 7.6),
  mk(354912, 'Coco', 'Lee Unkrich', 2017, 105, ['Animación', 'Comedia', 'Familia'], ['Disney+'], 8.4),
  mk(843, 'In the Mood for Love', 'Wong Kar-wai', 2000, 98, ['Drama', 'Romance'], ['Mubi'], 8.1),
  mk(157336, 'Interstellar', 'Christopher Nolan', 2014, 169, ['Aventura', 'Drama', 'Ciencia ficción'], ['Paramount+'], 8.7),
  mk(666277, 'Past Lives', 'Celine Song', 2023, 106, ['Drama', 'Romance'], [], 7.8),
];
const base: Answers = { moods: ['tension'], maxRuntime: null, company: 'solo', avoid: [], duelPicks: [], liked: [], boosted: [], disliked: [], seen: [], ownedPlatforms: [] };
const ok = (cond: boolean, msg: string) => { if (!cond) throw new Error(`recommend: ${msg}`); };
const ids = (a: Partial<Answers>) => recommend({ ...base, ...a }, catalog).map(idOf);
const byId = (id: string) => catalog.find(m => idOf(m) === id)!;
// Ids de TMDB de las candidatas que se usan abajo
const OLDBOY = '670', SEVEN = '807', PARASITE = '496243', DRIVE = '64690', MOTHER = '30018', PAST_LIVES = '666277';

ok(ids({}).length === catalog.length, 'sin filtros salen todas');
ok(ids({ avoid: ['Terror'] }).every(id => !byId(id).genres.includes('Terror')), 'evitar un género lo excluye');
ok(!ids({ liked: [OLDBOY] }).includes(OLDBOY) && !ids({ duelPicks: [SEVEN] }).includes(SEVEN), 'las elegidas no se repiten');
ok(!ids({ seen: [PARASITE], disliked: [DRIVE] }).some(id => id === PARASITE || id === DRIVE), 'vistas y descartadas no salen');
ok(ids({ boosted: [OLDBOY] }).includes(OLDBOY), '"más como esta" no la saca de la lista');
ok(ids({ company: 'family' }).every(id => !byId(id).genres.some(g => ['Terror', 'Thriller', 'Crimen'].includes(g))), 'en familia no sale terror, thriller ni crimen');

const mubi = recommend({ ...base, ownedPlatforms: ['Mubi'] }, catalog);
const firstOff = mubi.findIndex(m => m.flags.includes('offPlatform'));
ok(mubi[0].platforms.includes('Mubi') && mubi.slice(0, firstOff).every(m => m.platforms.includes('Mubi')), 'las de tus plataformas van primero');
ok(mubi.find(m => idOf(m) === PAST_LIVES)!.flags.includes('offPlatform'), 'lo que no está en streaming sale marcado si elegiste plataformas');

ok(recommend({ ...base, maxRuntime: 100 }, catalog).filter(m => m.flags.includes('overRuntime')).every(m => m.runtime !== null && m.runtime > 100), 'la marca de duración solo va en las que se pasan');
ok(recommend({ ...base, liked: [PARASITE] }, catalog).find(m => idOf(m) === MOTHER)!.reasons[0]?.kind === 'director', 'mismo director explica la recomendación');

// Lo que TMDB u OMDb no tienen llega como null: no rompe el puntaje ni marca la duración
const unknown: Movie = { ...byId(SEVEN), id: 1, imdb: null, runtime: null, director: null, year: null };
const withUnknown = recommend({ ...base, maxRuntime: 100, liked: [SEVEN] }, [...catalog, unknown]).find(m => m.id === 1)!;
ok(withUnknown.flags.length === 0 && !withUnknown.reasons.some(r => r.kind === 'director'), 'sin duración, nota ni director no se marca ni se inventa una razón');

// Dos películas iguales: la que TMDB recomienda a partir de la favorita (viaAnchors) sube y lo explica
const twin = (id: number, viaAnchors: number[]): Movie => ({ ...byId(DRIVE), id, viaAnchors });
const via = recommend({ ...base, liked: [PARASITE] }, [byId(PARASITE), twin(2, []), twin(3, [Number(PARASITE)])]);
ok(via[0].id === 3 && via[0].reasons[0]?.kind === 'liked' && via[0].reasons[0].ref === byId(PARASITE).title, 'la recomendada desde una favorita sube y lo dice');

// Del mismo director, como mucho dos arriba: la tercera baja al final aunque tenga mejor puntaje
const byBong = (id: number): Movie => ({ ...byId(PARASITE), id, viaAnchors: [] });
const weak: Movie = { ...byId(DRIVE), id: 7, director: 'Otro', genres: ['Romance'], imdb: 1 }; // peor puntaje que las tres
const spread = recommend({ ...base, liked: [OLDBOY] }, [byId(OLDBOY), byBong(4), byBong(5), byBong(6), weak]).map(m => m.id);
const bong = (id: number) => id >= 4 && id <= 6;
ok(spread.length === 4 && bong(spread.at(-1)!) && spread[2] === 7, 'la tercera del mismo director baja al final');

console.log('recommend: ok');
