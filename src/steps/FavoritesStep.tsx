import { useEffect, useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { idOf, posterAt, type Movie } from '../data';
import { isAbort } from '../api';
import Button from '../components/Button';
import { MAX_FAVORITES, MIN_QUERY, SEARCH_DELAY_MS, loadSuggestions, readySuggestions, searchMovies, suggestionsPath } from '../survey';
import { useRemote } from '../useRemote';
import { dotted } from '../components/Movie';
import { useApp } from '../store';
import StepHeader from './StepHeader';

type Search = 'idle' | 'loading' | 'done' | 'error';

// Huecos que se ven mientras llegan las sugerencias
const WAITING = [1, 2, 3, 4, 5, 6];

// Un póster para tocar: igual en los resultados de la búsqueda y en las sugerencias
function PosterPick({ m, label, disabled, onPick }: Readonly<{ m: Movie; label: string; disabled?: boolean; onPick: (m: Movie) => void }>) {
  const { st } = useApp();
  return (
    <button className="mp-poster-btn mp-sug" aria-pressed={st.liked.includes(idOf(m))} aria-label={label} disabled={disabled} onClick={() => onPick(m)}>
      <img src={posterAt(m, 342)} alt="" width={342} height={513} />
      <span className="mp-check"><Check size={14} weight="bold" aria-hidden /></span>
    </button>
  );
}

// Paso 5: hasta tres películas que ama (las que pesan más en el resultado). Buscador de TMDB (vía backend) y sugerencias para tocar.
export default function FavoritesStep() {
  const { st, set, t } = useApp();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Movie[]>([]);
  const [status, setStatus] = useState<Search>('idle');
  const suggestions = useRemote(() => loadSuggestions(st), suggestionsPath(st), () => readySuggestions(st));
  const full = st.liked.length >= MAX_FAVORITES;
  const matches = results.filter(m => !st.liked.includes(idOf(m)));
  // Los chips de las elegidas
  const chosen = st.liked.flatMap(id => st.picked[id] ?? []); // sin datos todavía (se reabrió una encuesta y no llegaron) no se dibuja

  // Busca 300 ms después de la última tecla y cancela la búsqueda anterior: así no se pisan resultados viejos
  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY) { setResults([]); setStatus('idle'); return; }
    setStatus('loading');
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      searchMovies(q, st.lang, ctl.signal)
        .then(found => { setResults(found); setStatus('done'); })
        .catch((e: unknown) => { if (!isAbort(e)) setStatus('error'); });
    }, SEARCH_DELAY_MS);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [query, st.lang]);

  const toggle = (m: Movie) => {
    const id = idOf(m);
    if (st.liked.includes(id)) set({ liked: st.liked.filter(x => x !== id) });
    else if (!full) set({ liked: [...st.liked, id], picked: { ...st.picked, [id]: m } });
  };
  const add = (m: Movie) => { toggle(m); setQuery(''); };

  return (
    <>
      <StepHeader title={t.favoritesQ} hint={t.favoritesHint(MAX_FAVORITES)} />
      <div className="mp-stack" style={{ gap: 28, marginTop: 32 }}>
        <div data-reveal className="mp-stack" style={{ gap: 12 }}>
          <label htmlFor="fav-search" className="mp-kicker">{t.searchLabel}</label>
          <input id="fav-search" type="search" className="mp-input mp-search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder={t.searchPh} autoComplete="off" spellCheck={false} disabled={full} />
          <p className="mp-label" role="status">
            {status === 'loading' && t.searching}
            {status === 'error' && t.searchFailed}
            {status === 'done' && matches.length === 0 && t.noMatch}
          </p>
          {matches.length > 0 && (
            <ul className="mp-sugs mp-hits">
              {matches.map(m => (
                <li key={m.id}>
                  <PosterPick m={m} label={dotted(m.title, m.year)} onPick={add} />
                  {/* Hay muchas con el mismo nombre: el título y el año las distinguen (el botón ya los dice) */}
                  <p aria-hidden>{m.title}<span className="mp-label tnum">{m.year}</span></p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sin elegidas no ocupa sitio (:empty), pero la región sigue ahí para que se anuncie la primera */}
        <div className="mp-picked" aria-live="polite">
          {st.liked.length > 0 && <span className="mp-kicker tnum">{t.picked(st.liked.length)}</span>}
          {chosen.map(m => (
            <button key={m.id} className="mp-chip" onClick={() => toggle(m)} aria-label={`${t.remove} ${m.title}`}>
              {m.title}<X size={14} weight="bold" aria-hidden />
            </button>
          ))}
        </div>

        <div data-reveal className="mp-stack" style={{ gap: 12 }}>
          <span className="mp-kicker">{t.orTap}</span>
          {suggestions.failed && (
            <p className="mp-label" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              {t.suggestionsFailed}<Button variant="secondary" size="sm" onClick={suggestions.retry}>{t.retry}</Button>
            </p>
          )}
          {!suggestions.data && !suggestions.failed && (
            <div className="mp-sugs" aria-busy="true">{WAITING.map(n => <span key={n} className="mp-skel" />)}</div>
          )}
          <div className="mp-sugs">
            {suggestions.data?.map(m => (
              <PosterPick key={m.id} m={m} label={m.title} disabled={full && !st.liked.includes(idOf(m))} onPick={toggle} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
