// Forma de las películas, plataformas, pósters de la portada, contacto y FAQ.
import netflix from './assets/platforms/netflix.jpg';
import primeVideo from './assets/platforms/amazon prime.png';
import disney from './assets/platforms/Disney+.png';
import max from './assets/platforms/Max.jpg';
import appleTv from './assets/platforms/apple TV.jpg';
import paramount from './assets/platforms/paramount+.png';
import mubi from './assets/platforms/mubi.jpg';
import crunchyroll from './assets/platforms/crunchyroll.jpg';
import vix from './assets/platforms/Vix.jpg';
import claroVideo from './assets/platforms/Claro Video.png';
import pluto from './assets/platforms/Pluto tv.png';
import type { Lang } from './i18n';

// Una película como la entrega el backend (`Candidate`, ver docs/recomendacion.md): id de TMDB, título y sinopsis en el idioma
// pedido, póster en image.tmdb.org e imdb, la nota de IMDb sobre 10. Lo que TMDB u OMDb no tengan llega como null.
// viaAnchors: ids de las películas elegidas que la recomendaron.
export type Movie = {
  id: number; title: string; year: number | null; director: string | null; cast: string[]; genres: string[];
  runtime: number | null; country: string | null; overview: string; poster: string | null; imdb: number | null;
  platforms: Platform[]; viaAnchors: number[];
  collection?: number | null; // la saga en TMDB (El Padrino I, II y III comparten la misma); las guardadas antes no la traen
  votes?: number | null; // votos en TMDB, cuán conocida es; las guardadas antes no los traen
  tags?: string[]; // keywords de TMDB que importan: 'christmas', 'superhero'
};
// Las respuestas de la encuesta (liked, duelPicks, seen…) guardan el id de TMDB como texto, como lo recibe el backend
export const idOf = (m: Movie) => String(m.id);

// Un resultado de GET /search trae lo justo para elegirla; se completa con vacíos para usarlo como cualquier película
export type SearchResult = Pick<Movie, 'id' | 'title' | 'year' | 'poster'>;
export const fromSearch = (r: SearchResult): Movie => ({
  ...r, director: null, cast: [], genres: [], runtime: null, country: null, overview: '', imdb: null, platforms: [], viaAnchors: [],
});

// Plataformas disponibles en Costa Rica, con su logo (src/assets/platforms) y la página de inicio a la que lleva cada botón.
// Qué película está en cuál lo dirá el backend (TMDB watch/providers, region=CR).
// `bg`: fondo de los logos apaisados que no caben recortados en un cuadrado (paso 1 de la encuesta).
export type PlatformInfo = { url: string; logo: string; bg?: string };
export const platforms = {
  'Netflix': { url: 'https://www.netflix.com/', logo: netflix },
  'Prime Video': { url: 'https://www.primevideo.com/', logo: primeVideo },
  'Disney+': { url: 'https://www.disneyplus.com/', logo: disney },
  'HBO Max': { url: 'https://www.hbomax.com/', logo: max, bg: '#0127e0' },
  'Apple TV': { url: 'https://tv.apple.com/', logo: appleTv, bg: '#000' },
  'Paramount+': { url: 'https://www.paramountplus.com/', logo: paramount },
  'Mubi': { url: 'https://mubi.com/', logo: mubi },
  'Crunchyroll': { url: 'https://www.crunchyroll.com/', logo: crunchyroll },
  'ViX': { url: 'https://vix.com/', logo: vix, bg: 'linear-gradient(#ef7172 50%, #ef6b44 50%)' },
  'Claro video': { url: 'https://www.clarovideo.com/', logo: claroVideo },
  'Pluto TV': { url: 'https://pluto.tv/', logo: pluto },
} satisfies Record<string, PlatformInfo>;

export type Platform = keyof typeof platforms;

// Pósters de la portada y del mural del login: una lista fija, para que la portada cargue al instante aunque la API esté despertando.
// Las 24 primeras hacen también el mural del login; las demás solo completan el de la portada.
// Es decorativa (título original, nota de IMDb del día en que se armó); las recomendaciones salen siempre del backend.
export type Showcase = { id: number; title: string; year: number; imdb: number; genre: string; poster: string };
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
export const showcase: Showcase[] = [
  { id: 496243, title: 'Parasite', year: 2019, imdb: 8.5, genre: 'Comedia', poster: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' },
  { id: 670, title: 'Oldboy', year: 2003, imdb: 8.3, genre: 'Thriller', poster: '/pWDtjs568ZfOTMbURQBYuT4Qxka.jpg' },
  { id: 491584, title: 'Burning', year: 2018, imdb: 7.5, genre: 'Misterio', poster: '/kXiF80o74fE9gf3Utf9moAI7ar0.jpg' },
  { id: 11423, title: 'Memories of Murder', year: 2003, imdb: 8.1, genre: 'Crimen', poster: '/jcgUjx1QcupGzjntTVlnQ15lHqy.jpg' },
  { id: 64690, title: 'Drive', year: 2011, imdb: 7.8, genre: 'Drama', poster: '/602vevIURmpDfzbnv5Ubi6wIkQm.jpg' },
  { id: 244786, title: 'Whiplash', year: 2014, imdb: 8.5, genre: 'Drama', poster: '/7fn624j5lj3xTme2SgiLCeuedmO.jpg' },
  { id: 1949, title: 'Zodiac', year: 2007, imdb: 7.7, genre: 'Crimen', poster: '/6YmeO4pB7XTh8P8F960O1uA14JO.jpg' },
  { id: 807, title: 'Seven', year: 1995, imdb: 8.6, genre: 'Crimen', poster: '/191nKfP0ehp3uIvWqgPbFmI4lv9.jpg' },
  { id: 146233, title: 'Prisoners', year: 2013, imdb: 8.1, genre: 'Drama', poster: '/uhviyknTT5cEQXbn6vWIqfM4vGm.jpg' },
  { id: 843, title: 'In the Mood for Love', year: 2000, imdb: 8.1, genre: 'Drama', poster: '/8BgGbbWiLNhPtkMkN0gGTnbtvBv.jpg' },
  { id: 949, title: 'Heat', year: 1995, imdb: 8.3, genre: 'Crimen', poster: '/umSVjVdbVwtx5ryCA2QXL44Durm.jpg' },
  { id: 13855, title: 'The Chaser', year: 2008, imdb: 7.8, genre: 'Thriller', poster: '/hy49xJiKN1nakkN1ZmKuOf6vQYR.jpg' },
  { id: 242582, title: 'Nightcrawler', year: 2014, imdb: 7.8, genre: 'Crimen', poster: '/j9HrX8f7GbZQm1BrBiR40uFQZSb.jpg' },
  { id: 30018, title: 'Mother', year: 2009, imdb: 7.8, genre: 'Drama', poster: '/8oBnSkZE6GDVugAbLPO6uJd4GcS.jpg' },
  { id: 49797, title: 'I Saw the Devil', year: 2010, imdb: 7.8, genre: 'Thriller', poster: '/zp5NrmYp80axIGiEiYPmm1CW6uH.jpg' },
  { id: 120467, title: 'The Grand Budapest Hotel', year: 2014, imdb: 8.1, genre: 'Comedia', poster: '/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg' },
  { id: 8363, title: 'Superbad', year: 2007, imdb: 7.6, genre: 'Comedia', poster: '/ek8e8txUyUwd2BNqj6lFEerJfbq.jpg' },
  { id: 4638, title: 'Hot Fuzz', year: 2007, imdb: 7.8, genre: 'Comedia', poster: '/zPib4ukTSdXvHP9pxGkFCe34f3y.jpg' },
  { id: 115, title: 'The Big Lebowski', year: 1998, imdb: 8.1, genre: 'Comedia', poster: '/3bv6WAp6BSxxYvB5ozKFUYuRA8C.jpg' },
  { id: 194, title: 'Amélie', year: 2001, imdb: 8.3, genre: 'Comedia', poster: '/nSxDa3M9aMvGVLoItzWTepQ5h5d.jpg' },
  { id: 545611, title: 'Everything Everywhere All at Once', year: 2022, imdb: 7.8, genre: 'Acción', poster: '/u68AjlvlutfEIcpmbYpKcdi09ut.jpg' },
  { id: 493922, title: 'Hereditary', year: 2018, imdb: 7.3, genre: 'Terror', poster: '/4GFPuL14eXi66V96xBWY73Y9PfR.jpg' },
  { id: 419430, title: 'Get Out', year: 2017, imdb: 7.8, genre: 'Terror', poster: '/tFXcEccSQMf3lfhfXKSU9iRBpa3.jpg' },
  { id: 694, title: 'The Shining', year: 1980, imdb: 8.4, genre: 'Terror', poster: '/uAR0AWqhQL1hQa69UDEbb2rE5Wx.jpg' },
  { id: 157336, title: 'Interstellar', year: 2014, imdb: 8.7, genre: 'Ciencia ficción', poster: '/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg' },
  { id: 438631, title: 'Dune', year: 2021, imdb: 8, genre: 'Ciencia ficción', poster: '/v1tRXZ4JtD2Iv6fjkPvT4GiwslV.jpg' },
  { id: 129, title: 'Spirited Away', year: 2001, imdb: 8.6, genre: 'Animación', poster: '/jUo8cNmU400WtZiJss45HNXlQ2e.jpg' },
  { id: 313369, title: 'La La Land', year: 2016, imdb: 8, genre: 'Romance', poster: '/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg' },
  { id: 76341, title: 'Mad Max: Fury Road', year: 2015, imdb: 8.1, genre: 'Acción', poster: '/ulcAi4dKpAjHwYGS08vNyx9H6I9.jpg' },
  { id: 546554, title: 'Knives Out', year: 2019, imdb: 7.9, genre: 'Misterio', poster: '/pThyQovXQrw2m0s9x82twj48Jq4.jpg' },
  { id: 324857, title: 'Spider-Man: Into the Spider-Verse', year: 2018, imdb: 8.4, genre: 'Animación', poster: '/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg' },
  { id: 37165, title: 'The Truman Show', year: 1998, imdb: 8.2, genre: 'Comedia', poster: '/vuza0WqY239yBXOadKlGwJsZJFE.jpg' },
  { id: 152601, title: 'Her', year: 2013, imdb: 7.9, genre: 'Romance', poster: '/eCOtqtfvn7mxGl6nfmq4b1exJRc.jpg' },
  { id: 335984, title: 'Blade Runner 2049', year: 2017, imdb: 8, genre: 'Ciencia ficción', poster: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg' },
  { id: 376867, title: 'Moonlight', year: 2016, imdb: 7.4, genre: 'Drama', poster: '/qLnfEmPrDjJfPyyddLJPkXmshkp.jpg' },
  { id: 105, title: 'Back to the Future', year: 1985, imdb: 8.5, genre: 'Aventura', poster: '/vN5B5WgYscRGcQpVhHl6p9DDTP0.jpg' },
].map(m => ({ ...m, poster: TMDB_IMG + m.poster }));

// La ficha de ejemplo de la portada, con la forma de siempre para dibujarla con las mismas piezas que un resultado real. También va fija
// (datos de TMDB) para que esté desde el primer momento; las plataformas se actualizan cuando responde la API
const hailMary = {
  id: 687163, year: 2026, cast: ['Ryan Gosling', 'Sandra Hüller', 'James Ortiz'], genres: ['Ciencia ficción', 'Aventura', 'Comedia'],
  runtime: 157, country: 'US', poster: TMDB_IMG + '/kWZ7RkvFqxjgmSzveIF4NwOG9qW.jpg', imdb: 8.2, viaAnchors: [157336], platforms: ['Prime Video'] as Platform[],
};
export const sample: Record<Lang, Movie> = {
  es: {
    ...hailMary, title: 'Proyecto Fin del Mundo', director: 'Phil Lord y Christopher Miller',
    overview: 'El profesor de ciencias Ryland Grace despierta en una nave espacial a años luz de su hogar sin recordar quién es ni cómo llegó allí. A medida que recupera la memoria, comienza a descubrir su misión: resolver el enigma de la misteriosa sustancia que está causando la extinción del sol.',
  },
  en: {
    ...hailMary, title: 'Project Hail Mary', director: 'Phil Lord and Christopher Miller',
    overview: 'Science teacher Ryland Grace wakes up on a spaceship light years from home with no recollection of who he is or how he got there. As his memory returns, he begins to uncover his mission: solve the riddle of the mysterious substance causing the sun to die out.',
  },
};

// Color de la luz de sala (el halo detrás del póster). TMDB no da el color del póster: se elige uno fijo por película
const TINTS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#6366f1', '#0ea5e9'];
export const tintOf = (m: Movie) => TINTS[m.id % TINTS.length];

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};

// El póster de TMDB o, si TMDB no tiene, uno de reemplazo: degradado del color de la película + título tipográfico
const posterCache = new Map<number, string>();
export function posterOf(m: Movie): string {
  if (m.poster) return m.poster;
  const hit = posterCache.get(m.id);
  if (hit) return hit;
  const W = 400, H = 600, pad = 30;
  const [c, ctx] = canvas(W, H);
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, tintOf(m)); bg.addColorStop(0.62, '#1a1a26'); bg.addColorStop(1, '#0f0f14');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.8, H * 0.12, 0, W * 0.8, H * 0.12, W * 0.9);
  glow.addColorStop(0, 'rgba(255,255,255,.28)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  const font = (weight: number, size: number) => `${weight} ${size}px "Geist Variable", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(255,255,255,.78)';
  ctx.font = font(600, 17);
  ctx.fillText((m.director ?? '').toUpperCase(), pad, pad + 14);

  // Título: ajusta tamaño y corta en líneas para que quepa en el ancho
  const words = m.title.toUpperCase().split(' ');
  let size = 62, lines: string[] = [];
  for (; size >= 30; size -= 4) {
    ctx.font = font(760, size);
    lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > W - pad * 2 && line) { lines.push(line); line = w; } else line = next;
    }
    lines.push(line);
    if (lines.length <= 3 && lines.every(l => ctx.measureText(l).width <= W - pad * 2)) break;
  }
  ctx.fillStyle = '#ffffff';
  const lh = size * 0.98, base = H - pad - 34;
  lines.forEach((l, i) => ctx.fillText(l, pad, base - (lines.length - 1 - i) * lh));
  ctx.font = font(500, 18); ctx.fillStyle = 'rgba(255,255,255,.7)';
  ctx.fillText(m.year === null ? '' : String(m.year), pad, H - pad);

  const url = c.toDataURL('image/jpeg', 0.86);
  posterCache.set(m.id, url);
  return url;
}

// El mismo póster en otro ancho de TMDB, para miniaturas (el de reemplazo se queda igual)
export const posterAt = (m: Movie, width: 92 | 185 | 342) => posterOf(m).replace('/t/p/w500/', `/t/p/w${width}/`);

// Descarga pósters antes de mostrarlos. Se cumple cuando están listos o, si la red no da, al pasar `max` ms: nadie se queda esperando
export const preload = (urls: string[], max: number) => Promise.race([
  Promise.allSettled(urls.map(url => { const img = new Image(); img.src = url; return img.decode(); })),
  new Promise(done => { setTimeout(done, max); }),
]);

// El mazo de la pantalla de carga mientras no llegan las recomendaciones: diez pósters al azar de la portada, otros en cada visita
export const deckPosters = showcase.map(m => ({ url: m.poster.replace('/w500/', '/w342/'), at: Math.random() }))
  .sort((a, b) => a.at - b.at).slice(0, 10).map(p => p.url);

// Formato que espera el mural de React Bits
export const driftItem = (m: Showcase) => ({ title: m.title, year: m.year, rating: String(m.imdb), subtitle: `${m.year} · IMDb ${m.imdb}`, image: m.poster });

export const contactInfo = { email: 'jimenezzzandrey@gmail.com', github: 'https://github.com/Andreysillo', linkedin: 'https://www.linkedin.com/in/andrey-jim%C3%A9nez-n%C3%BA%C3%B1ez-a20402322' };

export const faqData: Record<Lang, { q: string; a: string }[]> = {
  es: [{ q: '¿De dónde salen las recomendaciones?', a: 'De TMDB: buscamos películas parecidas a las que elegiste y que vayan con tu ánimo, y las ordenamos según tus respuestas. Dónde verlas sale de JustWatch y la nota, de IMDb.' }, { q: '¿Necesito cuenta?', a: 'No para probar. Con una cuenta (Google o correo) tus encuestas y resultados se guardan en Mi perfil, para que vuelvas a verlos cuando quieras. Como invitado no se guardan.' }, { q: '¿De dónde sale la calificación?', a: 'Es la nota de IMDb, sobre 10.' }, { q: '¿Dónde veo la peli?', a: 'Cada recomendación muestra en qué plataformas está en Costa Rica, con un botón que te lleva directo a cada una. Si no está en streaming, también te lo decimos.' }, { q: '¿Qué datos guardan de mí?', a: 'Si entras con Google o con correo, Firebase guarda tu nombre y correo para mantener tu sesión, y MiPeli solo usa tu nombre para saludarte. Tus respuestas se usan para recomendarte y no se guardan; con sesión, tus encuestas guardadas viven en el servidor de MiPeli, ligadas a tu cuenta. Puedes borrar tu cuenta y tus encuestas desde Mi perfil. No vendemos tus datos. Hay más detalle en Contacto.' }, { q: '¿Usan cookies?', a: 'No usamos cookies de publicidad ni de seguimiento, ni analítica. Solo guardamos en tu navegador lo necesario para que la app funcione: idioma, modo claro u oscuro, plataformas, lo que prefieres evitar, el avance de tu encuesta (hasta que cierras la pestaña) y tu sesión. Hay más detalle en Contacto.' }],
  en: [{ q: 'Where do recommendations come from?', a: 'From TMDB: we look for movies similar to the ones you picked that fit your mood, and rank them by your answers. Where to watch comes from JustWatch and the rating from IMDb.' }, { q: 'Do I need an account?', a: 'Not to try. With an account (Google or email) your surveys and results are saved in My profile, so you can see them again whenever you like. As a guest they are not saved.' }, { q: 'Where does the rating come from?', a: 'It is the IMDb score, out of 10.' }, { q: 'Where can I watch it?', a: 'Every recommendation shows which platforms have it in Costa Rica, with a button that takes you straight to each one. If it isn’t streaming, we tell you that too.' }, { q: 'What data do you keep about me?', a: 'If you sign in with Google or email, Firebase keeps your name and email to maintain your session, and MiPeli only uses your name to greet you. Your answers are used to recommend movies and aren’t stored; when signed in, your saved surveys live on MiPeli’s server, tied to your account. You can delete your account and your surveys from My profile. We don’t sell your data. See Contact for details.' }, { q: 'Do you use cookies?', a: 'We don’t use advertising or tracking cookies, and there is no analytics. We only keep in your browser what the app needs to work: language, light or dark mode, platforms, what you prefer to avoid, your survey progress (until you close the tab) and your session. See Contact for details.' }],
};
