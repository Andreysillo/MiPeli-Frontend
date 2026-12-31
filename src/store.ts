import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { L, type Lang } from './i18n';
import { platforms, type Movie, type Platform } from './data';
import { avoidOptions, buildSteps, type Company, type Mood, type Step } from './survey';
import { authEnabled, confirmIdentity, deleteCurrentUser, firstName, onUserChange } from './auth';
import { MAX_NAME, MAX_RUNS, deleteAllRemote, deleteRemote, fetchRuns, loadMovies, renameRemote, saveRemote, sendRating, type Rating, type Run } from './history';

export type Screen = 'welcome' | 'login' | 'quest' | 'loading' | 'results' | 'shared' | 'profile' | 'faq' | 'contacto';
export type Theme = 'dark' | 'light';
export type Confirm = 'signout' | 'restart' | 'redo'; // aviso abierto antes de una acción que no se deshace

export type State = {
  screen: Screen;
  loggedIn: boolean; user: string; lang: Lang; theme: Theme;
  // Sesión de Firebase: uid y correo. authReady dice que Firebase ya respondió si hay sesión (hasta entonces no se sabe)
  uid: string; email: string; authReady: boolean;
  numMovies: number;
  // Respuestas de la encuesta (ver survey.ts). avoid y ownedPlatforms son preferencias estables y se guardan; el resto es de esta noche
  moods: Mood[]; maxRuntime: number | null; company: Company; avoid: string[];
  duelPicks: string[]; liked: string[]; boosted: string[]; disliked: string[]; seen: string[]; ownedPlatforms: Platform[];
  // Las películas elegidas (favoritas y ganadoras de los duelos), por id: los chips y las razones necesitan su título y datos
  picked: Record<string, Movie>;
  rating: Rating | null; // "¿Te sirvieron las recomendaciones?" de esta encuesta (null: sin contestar)
  shared: string[]; // ids de la lista que alguien compartió (enlace #lista-…)
  questSteps: Step[]; qi: number; duelIdx: number; questActive: boolean;
  // Los duelos de esta encuesta (survey.ts): duelSeed los cambia en cada una; duelsFor es la clave de los que se contestaron,
  // y si las respuestas cambian (volvió y cambió el ánimo), los duelos se rehacen desde cero
  duelSeed: number; duelsFor: string;
  // Encuestas guardadas de la cuenta (history.ts, en el backend) y la que se está viendo (null: todavía sin guardar).
  // runsStatus: idle sin sesión; mientras no estén 'ready' no se guarda nada, para no pisar las del backend
  runs: Run[]; runId: string | null; runsStatus: 'idle' | 'loading' | 'ready' | 'failed';
  snapshot: boolean; // los resultados son la foto guardada de runId, no un cálculo de hoy
  returnTo: Screen | null; // adónde volver tras iniciar sesión, p. ej. los resultados de un invitado que quiere guardarlos
  toast: string | null;
  confirm: Confirm | null;
};

// Avance de la encuesta en blanco: lo que se limpia al empezar de nuevo o al cerrar sesión (avoid y ownedPlatforms se conservan).
// runId: la encuesta nueva todavía no está guardada.
export const blankSurvey = () => ({
  questSteps: [] as Step[], qi: 0, duelIdx: 0, questActive: false, runId: null as string | null, snapshot: false,
  duelSeed: Math.random(), duelsFor: '', rating: null as Rating | null,
  moods: [] as Mood[], maxRuntime: null as number | null, company: 'solo' as Company,
  duelPicks: [] as string[], liked: [] as string[], boosted: [] as string[], disliked: [] as string[], seen: [] as string[],
});

const freshQuest = (s: State): State => ({ ...s, ...blankSurvey(), questSteps: buildSteps(), questActive: true, screen: 'quest' });

// Lo que se guarda de una encuesta para poder reabrirla
const answersOf = (s: State): Run['answers'] => ({
  numMovies: s.numMovies, moods: s.moods, maxRuntime: s.maxRuntime, company: s.company, avoid: s.avoid,
  duelPicks: s.duelPicks, liked: s.liked, boosted: s.boosted, disliked: s.disliked, seen: s.seen,
});

const KEY = 'mipeli:v1';
// Avance de la encuesta en esta pestaña: sobrevive a una recarga y se borra al cerrarla
const QUEST_KEY = 'mipeli:quest:v1';
const routes: Record<string, Screen> = {
  '#home': 'welcome', '#faq': 'faq', '#contacto': 'contacto', '#perfil': 'profile', '#entrar': 'login', '#encuesta': 'quest', '#resultados': 'results',
};
// La sesión (loggedIn, user) no se guarda aquí: la restaura Firebase
const PERSISTED = ['numMovies', 'lang', 'theme', 'avoid', 'ownedPlatforms'] as const;

const QUEST_PERSISTED = [
  'questSteps', 'qi', 'duelIdx', 'questActive', 'runId', 'snapshot', 'duelSeed', 'duelsFor', 'rating',
  'moods', 'maxRuntime', 'company', 'duelPicks', 'liked', 'boosted', 'disliked', 'seen', 'picked',
] as const;
const pick = (s: State, keys: readonly (keyof State)[]) => JSON.stringify(Object.fromEntries(keys.map(k => [k, s[k]])));

const SECTION = /^#(top|how|platforms|start)$/; // secciones de la landing: enlaces dentro de la página, no pantallas

// Enlace que abre una lista de películas: '#lista-496243-670', hasta 10 ids de TMDB (el tope de GET /movies con watch=true)
const LIST = /^#lista((?:-\d{1,9}){1,10})$/;
export const listHash = (ids: string[]) => `#lista-${ids.join('-')}`;

// Pantalla y paso que dice el hash. '#encuesta-3' es el tercer paso; sin hash o con uno desconocido, la landing. También va a la
// landing lo que no se puede mostrar: una encuesta sin empezar (enlace viejo, pestaña nueva) o resultados con otra encuesta a medias
function fromHash(hash: string, s: Pick<State, 'questSteps' | 'moods' | 'questActive'>): Pick<State, 'screen'> & Partial<State> {
  const list = LIST.exec(hash);
  if (list) return { screen: 'shared', shared: list[1].slice(1).split('-') };
  const step = /^#encuesta-(\d)$/.exec(hash);
  const screen = step ? 'quest' : routes[hash] ?? 'welcome';
  if (screen === 'results' && (s.moods.length === 0 || s.questActive)) return { screen: 'welcome' };
  if (screen !== 'quest') return { screen };
  if (s.questSteps.length === 0) return { screen: 'welcome' };
  const last = s.moods.length > 0 ? s.questSteps.length - 1 : s.questSteps.indexOf('mood'); // el ánimo es obligatorio: sin él no se pasa de ahí
  return { screen, qi: Math.max(0, Math.min(step ? Number(step[1]) - 1 : 0, last)) };
}
const toHash = (s: State) => {
  if (s.screen === 'quest') return s.qi > 0 ? `#encuesta-${s.qi + 1}` : '#encuesta';
  if (s.screen === 'welcome') return '';
  if (s.screen === 'shared') return listHash(s.shared);
  return Object.keys(routes).find(h => routes[h] === s.screen) ?? null; // la carga no tiene dirección propia
};

function initialState(): State {
  let saved: Partial<State> = {};
  let quest = blankSurvey();
  let picked: State['picked'] = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* storage bloqueado o corrupto */ }
  try {
    const { picked: chosen, ...rest } = JSON.parse(sessionStorage.getItem(QUEST_KEY) || '{}');
    quest = { ...quest, ...rest };
    picked = chosen ?? {};
  } catch { /* igual: se empieza sin encuesta */ }
  // La foto de una encuesta guardada necesita la lista de la cuenta, que al recargar todavía no llegó: se vuelve a abrir desde el perfil
  const start = quest.snapshot && location.hash === '#resultados' ? { screen: 'profile' as Screen } : fromHash(location.hash, quest);
  return {
    loggedIn: false, user: '', lang: saved.lang || 'es', theme: saved.theme === 'light' ? 'light' : 'dark',
    uid: '', email: '', authReady: !authEnabled, // sin Firebase configurado nadie va a responder: no hay nada que esperar
    numMovies: saved.numMovies || 5,
    avoid: Array.isArray(saved.avoid) ? saved.avoid.filter(g => avoidOptions.includes(g)).slice(0, avoidOptions.length - 1) : [],
    // Una plataforma guardada que ya no existe en la lista se descarta (también el antiguo "Cine")
    ownedPlatforms: Array.isArray(saved.ownedPlatforms) ? saved.ownedPlatforms.filter(p => p in platforms) : [],
    shared: [],
    picked,
    ...quest,
    ...start, // enlaces directos a /#faq, /#contacto, /#perfil… y la encuesta o los resultados donde estaban
    runs: [], runsStatus: 'idle', returnTo: null,
    toast: null, confirm: null,
  };
}

export function useStore() {
  const [st, setSt] = useState(initialState);
  const set = useCallback((partial: Partial<State>) => setSt(s => ({ ...s, ...partial })), []);
  const go = useCallback((screen: Screen) => set({ screen, returnTo: null }), [set]);
  // Empieza una encuesta desde cero (las preferencias guardadas se conservan) y entra al primer paso
  const startSurvey = useCallback(() => setSt(freshQuest), []);
  // Entra a la encuesta: vuelve adonde se quedó antes de iniciar sesión (returnTo) o retoma la que está a medias o, si no hay, empieza una
  const enterSurvey = useCallback(() => setSt(s => {
    if (s.returnTo) return { ...s, screen: s.returnTo, returnTo: null };
    return s.questActive ? { ...s, screen: 'quest' } : freshQuest(s);
  }), []);
  // Repite la encuesta con las mismas respuestas desde la primera pregunta; la anterior sigue guardada tal como quedó
  const redoSurvey = useCallback(() => setSt(s => ({ ...s, qi: 0, duelIdx: 0, duelPicks: [], screen: 'quest', questActive: true, runId: null, rating: null })), []);

  const toastTimer = useRef<number>(undefined);
  const flash = useCallback((toast: string) => {
    clearTimeout(toastTimer.current);
    set({ toast });
    toastTimer.current = window.setTimeout(() => set({ toast: null }), 2400);
  }, [set]);

  // Las acciones sobre encuestas guardadas cambian la lista aquí y luego se mandan al backend (la ref da el estado de este render).
  // Si el backend falla, se avisa: lo de la pantalla sigue, pero no quedó guardado.
  const live = useRef(st);
  live.current = st;
  const failed = useCallback((e: unknown) => { console.error(e); flash(L[live.current.lang].runSaveFailed); }, [flash]);

  // Con sesión, la encuesta que se ve se guarda al llegar y se actualiza cada vez que se afina; sin runId es una nueva
  const saveRun = useCallback((titles: string[]) => {
    const s = live.current;
    if (!s.uid || s.runsStatus !== 'ready' || titles.length === 0) return;
    const prev = s.runs.find(r => r.id === s.runId);
    const run: Run = { id: prev?.id ?? crypto.randomUUID(), at: prev?.at ?? Date.now(), name: prev?.name, titles, answers: answersOf(s) };
    setSt(x => ({ ...x, runId: run.id, runs: prev ? x.runs.map(r => (r.id === run.id ? run : r)) : [run, ...x.runs].slice(0, MAX_RUNS) }));
    saveRemote(run).catch(failed);
  }, [failed]);
  // Los datos de las elegidas en el idioma de ahora; si mientras llegaban volvió a cambiar, esa respuesta ya no sirve
  const loadPicked = useCallback((ids: string[]) => {
    const { lang } = live.current;
    loadMovies(ids, lang).then(
      found => setSt(s => (s.lang === lang ? { ...s, picked: { ...s.picked, ...found } } : s)),
      () => { /* sin títulos no hay "Parecida a…" ni ancla, el resto sí */ },
    );
  }, []);
  // Al cambiar de idioma (no al abrir), los títulos ya elegidos también cambian
  const pickedLang = useRef(st.lang);
  useEffect(() => {
    if (pickedLang.current === st.lang) return;
    pickedLang.current = st.lang;
    loadPicked(Object.keys(live.current.picked));
  }, [st.lang, loadPicked]);
  // Reabre una encuesta guardada: restaura sus respuestas y muestra lo que se recomendó ese día (snapshot), con dónde verlo hoy.
  // Recalcular o afinar desde ahí la vuelve a calcular con las candidatas de hoy. Sus elegidas se piden aparte (el título del ancla)
  const openRun = useCallback((id: string) => {
    const run = live.current.runs.find(r => r.id === id);
    if (!run) return;
    setSt(s => ({ ...s, ...run.answers, runId: id, snapshot: true, questActive: false, rating: null, screen: 'results' }));
    loadPicked([...run.answers.liked, ...run.answers.duelPicks]);
  }, [loadPicked]);
  // Valora las recomendaciones que se están viendo; volver a contestar cambia la misma valoración. Si no se pudo mandar, se desmarca
  const rate = useCallback((useful: boolean, movies: number[]) => {
    const { rating: prev, moods, company } = live.current;
    if (prev?.useful === useful) return;
    const rating: Rating = { id: prev?.id ?? crypto.randomUUID(), useful };
    set({ rating });
    sendRating({ ...rating, movies, moods, company }).catch(e => {
      setSt(s => (s.rating === rating ? { ...s, rating: prev } : s));
      failed(e);
    });
  }, [set, failed]);
  const deleteRun = useCallback((id: string) => {
    setSt(s => ({ ...s, runs: s.runs.filter(r => r.id !== id), runId: s.runId === id ? null : s.runId }));
    deleteRemote(id).catch(failed);
  }, [failed]);
  // Borra la cuenta: confirma quién es (Firebase lo exige), borra sus encuestas en el backend y después el usuario.
  // Si algo falla, el error sube al diálogo; si ya se borraron las encuestas, reintentar solo borra el usuario
  const deleteAccount = useCallback(async (password?: string) => {
    await confirmIdentity(password);
    await deleteAllRemote();
    setSt(s => ({ ...s, runs: [], runId: null }));
    await deleteCurrentUser();
    setSt(s => ({ ...s, ...blankSurvey(), screen: 'welcome' }));
    flash(L[live.current.lang].accountDeleted);
  }, [flash]);
  // Le pone nombre a una encuesta guardada; vacío (o sin cambios) vuelve al título automático
  const renameRun = useCallback((id: string, name: string) => {
    const clean = name.trim().slice(0, MAX_NAME);
    setSt(s => ({ ...s, runs: s.runs.map(r => (r.id === id ? { ...r, name: clean || undefined } : r)) }));
    renameRemote(id, clean).catch(failed);
  }, [failed]);

  // Trae las encuestas de la cuenta; si la sesión cambió mientras tanto, la respuesta se ignora
  const loadRuns = useCallback((uid: string) => {
    set({ runsStatus: 'loading' });
    fetchRuns().then(
      runs => setSt(s => (s.uid === uid ? { ...s, runs, runsStatus: 'ready' } : s)),
      e => { console.error(e); setSt(s => (s.uid === uid ? { ...s, runsStatus: 'failed' } : s)); },
    );
  }, [set]);
  const retryRuns = useCallback(() => { if (live.current.uid) loadRuns(live.current.uid); }, [loadRuns]);

  useEffect(() => {
    try { localStorage.setItem(KEY, pick(st, PERSISTED)); sessionStorage.setItem(QUEST_KEY, pick(st, QUEST_PERSISTED)); } catch { /* sin storage: no se guarda */ }
  }, [st]);

  // Firebase avisa al iniciar o cerrar sesión, y al recargar si ya había una sesión abierta. Con sesión se traen sus encuestas
  useEffect(() => onUserChange(u => {
    set({ loggedIn: !!u, user: u ? firstName(u) : '', email: u?.email ?? '', uid: u?.uid ?? '', runs: [], runsStatus: 'idle', authReady: true });
    if (u) loadRuns(u.uid);
  }), [set, loadRuns]);

  useEffect(() => {
    const onHash = () => {
      const next = fromHash(location.hash, live.current);
      const hash = toHash({ ...live.current, ...next });
      // Si no se pudo mostrar lo que decía el hash (o es #home), se corrige sin sumar una entrada al historial
      if (hash !== null && hash !== location.hash && !SECTION.test(location.hash)) history.replaceState(null, '', hash || location.pathname + location.search);
      set({ returnTo: null, ...next });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [set]);

  // Cada pantalla y cada paso de la encuesta es una entrada del historial: Atrás vuelve a lo anterior en vez de salir del sitio.
  // El inicio de sesión se reemplaza al salir de él: con la sesión abierta no tiene sentido volver al formulario
  const lastScreen = useRef<Screen | null>(null);
  useEffect(() => {
    const leaving = lastScreen.current;
    lastScreen.current = st.screen;
    const hash = toHash(st);
    if (hash === null || location.hash === hash || (hash === '' && SECTION.test(location.hash))) return;
    const url = hash || location.pathname + location.search;
    if (leaving === null || leaving === 'login') history.replaceState(null, '', url);
    else history.pushState(null, '', url);
  }, [st.screen, st.qi]);

  // El tema va en <html> (global.css); intro.ts lo pone antes de pintar al cargar. El navegador del teléfono toma el color de su barra del <meta>
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = st.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', st.theme === 'light' ? '#f4f4f4' : '#0f0f14');
  }, [st.theme]);

  // El idioma y el título del documento siguen a la app (lectores de pantalla, traductor del navegador, pestañas)
  useEffect(() => {
    const x = L[st.lang];
    const titles: Partial<Record<Screen, string>> = {
      login: x.loginTitle, quest: x.surveyTitle, results: x.resultsTitle, shared: x.sharedTitle, profile: x.myProfile, faq: x.faqTitle, contacto: x.navContact,
    };
    document.documentElement.lang = st.lang;
    document.title = titles[st.screen] ? `${titles[st.screen]} · MiPeli` : `MiPeli · ${x.landing.kicker}`;
  }, [st.screen, st.lang]);

  const t = L[st.lang];
  return { st, set, go, startSurvey, enterSurvey, redoSurvey, saveRun, openRun, rate, deleteRun, renameRun, retryRuns, deleteAccount, flash, t, name: st.loggedIn && st.user ? st.user : t.guestName };
}

export type Store = ReturnType<typeof useStore>;
export const StoreContext = createContext<Store | null>(null);
export const useApp = () => useContext(StoreContext)!;
