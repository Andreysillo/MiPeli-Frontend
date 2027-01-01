// Comprobación rápida del recomendador con candidatas de muestra: `npm run check`. Falla con un error si alguna regla deja de cumplirse.
import { idOf, type Movie, type Platform } from './data';
import { recommend, saga, type Answers } from './recommend';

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
const COCO = '354912', OLDBOY = '670', SEVEN = '807', PARASITE = '496243', DRIVE = '64690', MOTHER = '30018', PAST_LIVES = '666277', SUPERBAD = '8363';

ok(ids({}).length === catalog.length, 'sin filtros salen todas');
ok(ids({ avoid: ['Terror'] }).every(id => !byId(id).genres.includes('Terror')), 'evitar un género lo excluye');
ok(!ids({ liked: [OLDBOY] }).includes(OLDBOY) && !ids({ duelPicks: [SEVEN] }).includes(SEVEN), 'las elegidas no se repiten');
ok(!ids({ seen: [PARASITE], disliked: [DRIVE] }).some(id => id === PARASITE || id === DRIVE), 'vistas y descartadas no salen');
ok(ids({ boosted: [OLDBOY] }).includes(OLDBOY), '"más como esta" no la saca de la lista');
ok(ids({ company: 'family' }).every(id => !byId(id).genres.some(g => ['Terror', 'Thriller', 'Crimen'].includes(g))), 'en familia no sale terror, thriller ni crimen');
const scare: Movie = { ...byId(OLDBOY), id: 900, title: 'Susto', genres: ['Terror', 'Thriller'] };
const scared = (a: Partial<Answers>) => recommend({ ...base, moods: ['scare'], ...a }, [...catalog, scare]).map(idOf);
ok(scared({ company: 'family', avoid: ['Terror'] }).join() === scared({}).join() && scared({}).includes('900') && scared({ liked: [COCO] }).every(id => id === '900' || byId(id).genres.includes('Terror')), 'con "un buen susto", ni la familia ni las favoritas ni un "evitar terror" guardado cambian nada');
ok(ids({ moods: ['laugh'], avoid: ['Comedia'] }).includes(SUPERBAD), 'lo que pide el ánimo no se puede evitar');
const pixar = [900, 901].map((n): Movie => ({ ...byId(COCO), id: n, title: `Dibujos ${'ab'[n - 900]}`, genres: ['Animación', 'Familia', 'Comedia'], director: null }));
const mystery: Movie = { ...byId(COCO), id: 902, title: 'Misterio', genres: ['Misterio'], director: null, cast: [], country: 'FR' };
ok(recommend({ ...base, company: 'family', liked: ['900'] }, [...pixar, mystery])[0].id === 902, 'el ánimo va antes que parecerse a una favorita');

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
const byBong = (id: number): Movie => ({ ...byId(PARASITE), id, title: `Bong ${'ABC'[id - 4]}`, viaAnchors: [] });
const weak: Movie = { ...byId(DRIVE), id: 7, director: 'Otro', genres: ['Romance'], imdb: 7 }; // peor puntaje que las tres (Romance no va con tension)
const spread = recommend({ ...base, liked: [OLDBOY] }, [byId(OLDBOY), byBong(4), byBong(5), byBong(6), weak]).map(m => m.id);
const bong = (id: number) => id >= 4 && id <= 6;
ok(spread.length === 4 && bong(spread.at(-1)!) && spread[2] === 7, 'la tercera del mismo director baja al final');

// De la misma saga, una sola arriba: las otras bajan al final
const batman = (id: number, title: string): Movie => ({ ...byId(SEVEN), id, title, director: `D${id}`, imdb: 9 });
const sagaIds = recommend(base, [batman(20, 'Batman'), batman(21, 'Batman: Hush'), batman(22, 'Batman 2'), weak]).map(m => m.id);
ok(sagaIds[0] === 20 && sagaIds[1] === 7, 'una película por saga arriba');
ok(saga('El Padrino II') === saga('El Padrino') && saga('Toy Story 4') === 'toy story' && saga('Se7en') !== saga('Seven'), 'la saga sale del título');

// Mismo país que una favorita (salvo EE. UU.) sube: quien elige Oldboy recibe cine coreano
const korean = (id: number, country: string): Movie => ({ ...byId(DRIVE), id, title: `K${id}`, director: `K${id}`, country });
const kr = recommend({ ...base, liked: [OLDBOY] }, [{ ...byId(OLDBOY), country: 'KR' }, korean(30, 'FR'), korean(31, 'KR')]).map(m => m.id);
ok(kr[0] === 31, 'mismo país que una favorita sube');
const us = recommend({ ...base, liked: [SEVEN] }, [byId(SEVEN), korean(32, 'FR'), korean(33, 'US')]).map(m => m.id);
ok(us[0] === 32, 'EE. UU. no cuenta como mismo país');

// La mejor del director de una favorita entra como 3.ª aunque su puntaje la deje más abajo
const filler = (id: number): Movie => ({ ...byId(SEVEN), id, title: `F${id}`, director: `F${id}`, imdb: 9 });
// Las de relleno comparten reparto con Coco y van con "tension": ganan por puntaje a la del director, que entra por su puesto
const coco: Movie = { ...byId(COCO), cast: ['Gael García Bernal'] };
const ghibli: Movie = { ...byId(COCO), id: 40, title: 'El castillo ambulante', director: byId(COCO).director, genres: ['Familia', 'Misterio'], imdb: 7, cast: [], year: 1990 };
const withCoco = (m: Movie) => recommend({ ...base, liked: [COCO] }, [coco, ...[50, 51, 52, 53, 54].map(id => ({ ...filler(id), cast: coco.cast })), m]).map(x => x.id);
ok(withCoco(ghibli)[2] === 40, 'la del director de una favorita entra como tercera');
ok(withCoco({ ...ghibli, genres: ['Acción'] }).at(-1) === 40, 'si no comparte género con la favorita, no entra por el director');
ok(withCoco({ ...ghibli, genres: ['Familia'] }).at(-1) === 40, 'si no va con el ánimo ("tension"), no entra por el director');
// Con "feel" hace falta romance: el drama del mismo director no basta (Babylon por La La Land)
const lalaland: Movie = { ...byId(PAST_LIVES), id: 120, director: 'DC', genres: ['Comedia', 'Drama', 'Romance'] };
const babylon: Movie = { ...lalaland, id: 121, title: 'Babylon', genres: ['Drama', 'Comedia'], imdb: 7 };
const romances = [130, 131, 132, 133, 134].map(id => ({ ...byId(PAST_LIVES), id, title: `R${id}`, director: `R${id}`, imdb: 9 }));
const feelIds = (m: Movie) => recommend({ ...base, moods: ['feel'], liked: ['120'] }, [lalaland, ...romances, m]).map(x => x.id);
ok(feelIds(babylon).at(-1) === 121 && feelIds({ ...babylon, genres: ['Drama', 'Romance'] }).indexOf(121) <= 2, 'con "feel", el del director tiene que ser romance');

// La colección de TMDB manda sobre el título: dos de la misma colección con títulos distintos son una saga
const boys = (id: number, title: string): Movie => ({ ...byId(SEVEN), id, title, director: `B${id}`, imdb: 9, collection: 99 });
const coll = recommend(base, [boys(60, 'A todos los chicos de los que me enamoré'), boys(61, 'A todos los chicos: P. D.'), weak]).map(m => m.id);
ok(coll[0] === 60 && coll[1] === 7, 'la colección de TMDB cuenta como saga');

// Lo que es de la saga de una ganadora de los duelos no se recomienda (probablemente ya la vio)
const fellowship: Movie = { ...byId(SEVEN), id: 70, title: 'La comunidad del anillo', collection: 119 };
const kingReturn: Movie = { ...byId(SEVEN), id: 71, title: 'El retorno del rey', director: 'PJ', collection: 119 };
const afterDuel = recommend({ ...base, duelPicks: ['70'] }, [fellowship, kingReturn, weak]).map(m => m.id);
ok(!afterDuel.includes(71) && afterDuel.includes(7), 'no se recomienda la saga de una ganadora de los duelos');
ok(recommend(base, [kingReturn, weak]).some(m => m.id === 71), 'sin ese duelo, sí');

// "Legalmente, ambas" en los cuatro duelos: ocho comedias no pesan más que dos favoritas románticas
const like = (id: number, genres: string[]): Movie => ({ ...byId(SEVEN), id, title: `L${id}`, director: `L${id}`, genres });
const loved = [80, 81].map(id => like(id, ['Drama', 'Romance']));
const duelled = [82, 83, 84, 85, 86, 87, 88, 89].map(id => like(id, ['Comedia']));
const both = recommend({ ...base, moods: [], liked: loved.map(idOf), duelPicks: duelled.map(idOf) }, [...loved, ...duelled, like(90, ['Comedia']), like(91, ['Drama', 'Romance'])]);
ok(both[0].id === 91, 'elegir las dos en los duelos no tapa a las favoritas');

// Antes de 1970 baja si no es un clásico, salvo que alguna favorita sea de esa época
const old = (id: number, year: number, imdb: number): Movie => ({ ...byId(SEVEN), id, title: `O${id}`, director: `O${id}`, year, imdb });
const oldIds = recommend(base, [old(80, 1940, 8), old(81, 2004, 7.6), old(82, 1960, 8.5)]).map(m => m.id);
ok(oldIds[0] === 82 && oldIds.at(-1) === 80, 'una antigua que no es clásico baja; un clásico no');
ok(recommend({ ...base, liked: ['83'] }, [old(83, 1942, 8.5), old(80, 1940, 8), old(81, 2004, 7.6)])[0].id === 80, 'con una favorita antigua no baja');

// Con una favorita de imagen real, como mucho 6 animadas arriba; si todas las favoritas son animadas, sin tope
const toon = (id: number): Movie => ({ ...byId(COCO), id, title: `T${id}`, director: `T${id}`, imdb: 9 });
const live: Movie = { ...byId(COCO), id: 99, title: 'Mi pobre angelito', director: 'CC', genres: ['Comedia', 'Familia'], imdb: 7 };
const pool = [byId(COCO), { ...byId(SUPERBAD), genres: ['Comedia', 'Familia'] }, ...[90, 91, 92, 93, 94, 95, 96].map(toon), live];
ok(recommend({ ...base, moods: ['cozy'], liked: [COCO, SUPERBAD] }, pool).slice(0, 7).some(m => m.id === 99), 'entra una de imagen real');
ok(recommend({ ...base, moods: ['cozy'], liked: [COCO] }, pool).slice(0, 7).every(m => m.id !== 99), 'todas animadas: sin tope');
ok(recommend({ ...base, moods: ['cozy'], liked: [COCO, SUPERBAD] }, [...pool.slice(0, -1), { ...live, imdb: 5.9 }]).at(-1)!.id === 99, 'una floja no rellena el tope');

// Si el top 10 es todo muy conocido, la mejor poco conocida con buena nota entra como 10.ª
const famous = (id: number): Movie => ({ ...filler(id), votes: 20000 });
const gem: Movie = { ...filler(110), votes: 900, imdb: 7.5, genres: ['Romance'] };
const famous11 = [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 111].map(famous);
ok(recommend(base, [...famous11, gem])[9].id === 110, 'una poco conocida entra en el top 10');
ok(recommend(base, [...famous11, { ...gem, imdb: 6 }]).at(-1)!.id === 110, 'si su nota es baja, no');
ok(recommend(base, [...famous11, { ...gem, year: 1947 }]).at(-1)!.id === 110, 'si es antigua y no es un clásico, tampoco');

// Navideñas y superhéroes bajan si ninguna favorita lo es; las navideñas no en familia
const comedy = (id: number): Movie => ({ ...filler(id), genres: ['Comedia'] }); // la familia no admite crimen ni thriller
const xmas: Movie = { ...comedy(140), tags: ['christmas'] };
const plain: Movie = { ...comedy(141), imdb: 8 };
const order = (a: Partial<Answers>, extra: Movie[] = []) => recommend({ ...base, ...a }, [xmas, plain, ...extra]).map(m => m.id);
ok(order({})[0] === 141, 'una navideña baja');
ok(order({ company: 'family', moods: [] })[0] === 140, 'en familia, no');
const hero: Movie = { ...comedy(142), tags: ['superhero'] };
const fan: Movie = { ...comedy(143), tags: ['superhero'] };
ok(order({ liked: ['143'] }, [{ ...hero, imdb: 9.5 }, fan])[0] === 142, 'si una favorita es de superhéroes, no bajan');
ok(order({ company: 'family', moods: [] }, [{ ...hero, imdb: 9.5 }])[0] !== 142, 'superhéroes bajan también en familia');

console.log('recommend: ok');
