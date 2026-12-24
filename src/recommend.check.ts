// Comprobación rápida del recomendador con el catálogo de demo: `npm run check`. Falla con un error si alguna regla deja de cumplirse.
import { catalogIn, idOf, type Movie } from './data';
import { recommend, type Answers } from './recommend';

const catalog = catalogIn('es');
const base: Answers = { moods: ['tension'], maxRuntime: null, company: 'solo', avoid: [], duelPicks: [], liked: [], boosted: [], disliked: [], seen: [], ownedPlatforms: [] };
const ok = (cond: boolean, msg: string) => { if (!cond) throw new Error(`recommend: ${msg}`); };
const ids = (a: Partial<Answers>) => recommend({ ...base, ...a }, catalog).map(idOf);
const byId = (id: string) => catalog.find(m => idOf(m) === id)!;
// Ids de TMDB de las películas de demo que se usan abajo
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
ok(mubi.find(m => idOf(m) === PAST_LIVES)!.flags.includes('offPlatform'), 'lo que solo está en cines sale marcado si no eliges Cine');

const cine = recommend({ ...base, ownedPlatforms: ['Cine'] }, catalog);
const firstOffCine = cine.findIndex(m => m.flags.includes('offPlatform'));
ok(cine.slice(0, firstOffCine).every(m => m.platforms.includes('Cine')) && cine[0].reasons.some(r => r.kind === 'cinema'), 'las que están en cines van primero y lo dicen');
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

console.log('recommend: ok');
