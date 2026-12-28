import { useEffect } from 'react';
import { ArrowsClockwise, BookmarkSimple, ClockCounterClockwise, ShareNetwork, ThumbsDown, ThumbsUp } from '@phosphor-icons/react';
import Button from '../components/Button';
import PosterGallery from '../components/PosterGallery';
import { Imdb, Reasons, WatchOn, dotted, genreName, runtime } from '../components/Movie';
import { idOf, posterAt } from '../data';
import { loadSnapshot, readySnapshot, type Run } from '../history';
import { recommend, type Rec } from '../recommend';
import { useApp } from '../store';
import { readyCandidates } from '../survey';
import { useRemote } from '../useRemote';

// Extra en formato índice: compacto, sin animación de ficha, pero con lo necesario para decidir
function IndexRow({ m }: Readonly<{ m: Rec }>) {
  const { st, t } = useApp();
  return (
    <li data-reveal className="mp-index-row">
      <img className="mp-index-thumb" src={posterAt(m, 185)} alt="" width={400} height={600} loading="lazy" />
      <div className="mp-stack" style={{ gap: 6, minWidth: 0 }}>
        <h3 className="mp-index-title">{m.title}</h3>
        <p className="mp-label tnum">{dotted(m.year, runtime(m.runtime), m.genres.map(g => genreName(g, st.lang)).join(', '))}</p>
        <p className="mp-label">
          {m.director && <><span className="mp-cap">{t.directedBy}</span> {m.director} </>}
          {m.cast.length > 0 && <><span className="mp-cap">{t.starring}</span> {m.cast.slice(0, 2).join(', ')}</>}
        </p>
        {m.overview && <p className="mp-index-overview">{m.overview}</p>}
        <Reasons m={m} />
      </div>
      <div className="mp-index-side">
        <Imdb m={m} />
        <WatchOn m={m} label={null} />
      </div>
    </li>
  );
}

// Si pidió menos de 10, se añaden hasta 4 extras al final del feed
const MAX_EXTRAS = 4;
const NUMBERS = [1, 3, 5, 8, 10];

export default function Results() {
  const { st } = useApp();
  return st.snapshot ? <SavedResults /> : <LiveResults />;
}

// Lo de hoy. Las candidatas las trajo la pantalla de carga; si faltan (cambió el idioma o un filtro, o se recalcula una
// encuesta guardada), se vuelve a ella para pedirlas. Afinar no cambia la clave y reordena aquí mismo, sin llamar al backend.
function LiveResults() {
  const { st, set, saveRun } = useApp();
  const candidates = readyCandidates(st);
  const ranked = candidates ? recommend(st, [...candidates, ...Object.values(st.picked)]) : [];
  const recs = ranked.slice(0, st.numMovies);
  const extras = st.numMovies < 10 ? ranked.slice(st.numMovies, st.numMovies + MAX_EXTRAS) : [];
  const titles = recs.map(idOf); // la foto que se guarda con la encuesta: ids de TMDB

  // Con sesión, la encuesta se guarda al llegar y se actualiza cada vez que se afina (más como esta, ya la vi, no me interesa, cuántas).
  // runsStatus: quien inicia sesión desde aquí la guarda en cuanto llegan sus encuestas del backend
  useEffect(() => { saveRun(titles); }, [saveRun, st.uid, st.runsStatus, titles.join('|'), st.boosted, st.seen, st.disliked, st.numMovies]);
  useEffect(() => { if (!candidates) set({ screen: 'loading' }); }, [candidates, set]);
  if (!candidates) return null;
  return <ResultsView recs={recs} extras={extras} />;
}

// Una encuesta guardada, tal como se recomendó ese día (sus titles en orden), con dónde verlas y la nota de hoy.
// No guarda nada: recalcular o afinar pasa a LiveResults y actualiza esa encuesta. Si se borró, se calcula lo de hoy.
function SavedResults() {
  const { st, set, t } = useApp();
  const run = st.runs.find(r => r.id === st.runId);
  const ids = run?.titles ?? [];
  const snap = useRemote(() => loadSnapshot(ids, st.lang), `${st.lang}:${ids.join(',')}`, () => readySnapshot(ids, st.lang));
  useEffect(() => { if (!run) set({ snapshot: false }); }, [run, set]);
  if (!run) return null;
  if (snap.data) return <ResultsView recs={snap.data.map(m => ({ ...m, reasons: [], flags: [] }))} extras={[]} saved={run} />;
  return (
    <section className="mp-screen">
      <div className="mp-content mp-container mp-page mp-stack" style={{ gap: 20, minHeight: '70vh', justifyContent: 'center' }}>
        {snap.failed ? (
          <>
            <h1 className="mp-title" role="alert">{t.snapshotFailed}</h1>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Button onClick={snap.retry}>{t.retry}</Button>
              <Button variant="secondary" icon={<ArrowsClockwise size={18} aria-hidden />} onClick={() => set({ snapshot: false })}>{t.recalc}</Button>
            </div>
          </>
        ) : <p className="mp-label" role="status">{t.snapshotLoading}</p>}
      </div>
    </section>
  );
}

function ResultsView({ recs, extras, saved }: Readonly<{ recs: Rec[]; extras: Rec[]; saved?: Run }>) {
  const { st, set, go, flash, redoSurvey, t } = useApp();
  const titles = recs.map(idOf);

  // Los filtros dejaron la lista vacía: se ofrece quitarlos en lugar de mostrar una pantalla rota
  if (recs.length === 0) {
    return (
      <section className="mp-screen">
        <div className="mp-content mp-container mp-page mp-stack" style={{ gap: 20, minHeight: '70vh', justifyContent: 'center' }}>
          <h1 data-reveal className="mp-title">{t.noResultsTitle}</h1>
          <p data-reveal className="mp-lead">{t.noResultsText}</p>
          <div data-reveal style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Button onClick={() => set({ snapshot: false, avoid: [], maxRuntime: null, company: 'solo', ownedPlatforms: [] })}>{t.relax}</Button>
            <Button variant="secondary" icon={<ArrowsClockwise size={18} aria-hidden />} onClick={redoSurvey}>{t.redoSame}</Button>
          </div>
        </div>
      </section>
    );
  }

  // Lo que explica la selección: el ánimo que eligió y, si hay, una película que marcó
  const moodList = new Intl.ListFormat(st.lang, { style: 'long', type: 'conjunction' }).format(st.moods.map(k => t.moodNames[k].name.toLowerCase()));
  const anchor = st.liked[0] ?? st.duelPicks[0];
  const lead = moodList ? t.because(moodList, anchor && st.picked[anchor]?.title) : '';
  // Se comparte la lista (títulos y año) y no solo el enlace: la dirección lleva a la portada, no a estos resultados
  const share = () => {
    const url = location.origin;
    const text = `${recs.length === 1 ? t.tonightKick : t.yourMovies(recs.length)}:\n${recs.map(m => '• ' + dotted(m.title, m.year)).join('\n')}`;
    if (navigator.share) navigator.share({ title: 'MiPeli', text, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(`${text}\n${url}`).then(() => flash(t.listCopied), () => flash(t.shareFallback + url));
    else flash(t.shareFallback + url);
  };
  const rate = (v: 'up' | 'down') => set({ useful: st.useful === v ? null : v });

  return (
    <section className="mp-screen">
      <div className="mp-content mp-page">
        <div className="mp-container mp-results-head">
          <h1 data-reveal className="mp-title">{recs.length === 1 ? t.tonightKick : t.yourMovies(recs.length)}</h1>
          {lead && <p data-reveal className="mp-lead">{lead}</p>}
          {/* Una sola fila de controles, para que los pósters se vean sin bajar. Cuántas ver: cambiar el número no pide volver a
              responder; una encuesta guardada muestra las que se recomendaron ese día */}
          <div data-reveal className="mp-results-bar">
            {saved ? (
              <p className="mp-label">{t.savedOn(new Intl.DateTimeFormat(st.lang, { dateStyle: 'long' }).format(saved.at))}</p>
            ) : (
              <div className="mp-results-nums">
                <span id="num-label" className="mp-label">{t.numMoviesLabel}</span>
                <div className="mp-nums mp-nums-sm tnum" role="group" aria-labelledby="num-label">
                  {NUMBERS.map(n => <button key={n} aria-pressed={st.numMovies === n} onClick={() => set({ numMovies: n })}>{n}</button>)}
                </div>
              </div>
            )}
            <div className="mp-row">
              {saved && <Button variant="secondary" size="sm" icon={<ArrowsClockwise size={18} aria-hidden />} onClick={() => set({ snapshot: false })}>{t.recalc}</Button>}
              {st.uid ? (
                <a href="#perfil" className="mp-saved"><BookmarkSimple size={16} weight="fill" aria-hidden />{t.savedNote}</a>
              ) : (
                <Button variant="secondary" size="sm" icon={<BookmarkSimple size={18} aria-hidden />} onClick={() => set({ returnTo: 'results', screen: 'login' })}>{t.saveResults}</Button>
              )}
              <Button variant="secondary" size="sm" icon={<ShareNetwork size={18} aria-hidden />} onClick={share}>{t.share}</Button>
            </div>
          </div>
        </div>

        <PosterGallery key={titles.join('|')} movies={recs} />

        <div className="mp-container mp-stack" style={{ gap: 72, marginTop: 72 }}>
          {extras.length > 0 && (
            <div className="mp-stack" style={{ gap: 16 }}>
              <div data-reveal className="mp-stack" style={{ gap: 6 }}>
                <h2 className="mp-title">{t.moreForYou}</h2>
                <p className="mp-label">{t.moreHint}</p>
              </div>
              <ul className="mp-index">{extras.map(m => <IndexRow key={m.id} m={m} />)}</ul>
            </div>
          )}

          <div data-reveal className="mp-card mp-stack" style={{ padding: 24, gap: 24 }}>
            <div className="mp-stack" style={{ gap: 12 }}>
              <h2 className="mp-h3">{t.usefulAsk}</h2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <Button variant="secondary" size="sm" aria-pressed={st.useful === 'up'} icon={<ThumbsUp size={18} weight={st.useful === 'up' ? 'fill' : 'regular'} aria-hidden />} onClick={() => rate('up')}>{t.useful}</Button>
                <Button variant="secondary" size="sm" aria-pressed={st.useful === 'down'} icon={<ThumbsDown size={18} weight={st.useful === 'down' ? 'fill' : 'regular'} aria-hidden />} onClick={() => rate('down')}>{t.notUseful}</Button>
                {st.useful && <span className="mp-label" role="status">{t.thanksFeedback}</span>}
              </div>
            </div>
            <div style={{ height: 1, background: 'var(--border)' }} />
            <div className="mp-stack" style={{ gap: 12 }}>
              <h2 className="mp-h3">{t.redoTitle}</h2>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Button variant="secondary" size="sm" icon={<ArrowsClockwise size={18} aria-hidden />} onClick={() => set({ confirm: 'redo' })}>{t.redoSame}</Button>
                <Button variant="secondary" size="sm" onClick={() => set({ confirm: 'restart' })}>{t.redoFresh}</Button>
                {st.uid && <Button variant="secondary" size="sm" icon={<ClockCounterClockwise size={18} aria-hidden />} onClick={() => go('profile')}>{t.myRuns}</Button>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
