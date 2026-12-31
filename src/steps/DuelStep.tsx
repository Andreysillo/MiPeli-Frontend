import { useEffect, useRef } from 'react';
import { Question, Scales } from '@phosphor-icons/react';
import Button from '../components/Button';
import { idOf, posterOf, preload, type Movie } from '../data';
import { duelsId, duelsPath, loadDuels, readyDuels, withoutPair } from '../survey';
import { dotted } from '../components/Movie';
import { useRemote } from '../useRemote';
import { useApp } from '../store';
import StepHeader from './StepHeader';

// Paso 4: cuatro duelos de pósters, la señal más fuerte de la encuesta. La ganadora suma a duelPicks; "Legalmente, ambas"
// suma las dos y "No sabría decir" ninguna.
// Los pares vienen del backend según el ánimo, la compañía y lo que evita: mientras llegan se ven dos pósters vacíos; si fallan,
// se puede reintentar o saltar el paso. Si las respuestas cambiaron desde los últimos duelos, se empieza de cero.
export default function DuelStep({ onDone }: Readonly<{ onDone: () => void }>) {
  const { st, set, t } = useApp();
  const id = duelsId(st);
  const { data: duels, failed, retry } = useRemote(() => loadDuels(st), duelsPath(st), () => readyDuels(st));
  useEffect(() => { if (st.duelsFor !== id) set({ duelsFor: id, duelIdx: 0, duelPicks: [] }); }, [id, st.duelsFor, set]);

  // Sin pares (el backend omite los que no pudo traer) es lo mismo que un error: no hay nada que elegir
  if (failed || duels?.length === 0) {
    return (
      <>
        <StepHeader title={t.duelQ} hint={t.duelsFailed} />
        <div data-reveal className="mp-duel-skip">
          <Button variant="secondary" onClick={retry}>{t.retry}</Button>
          <Button variant="secondary" onClick={onDone}>{t.skipDuels}</Button>
        </div>
      </>
    );
  }
  if (!duels) {
    return (
      <>
        <StepHeader title={t.duelQ} hint={t.duelHint} />
        <div className="mp-duel mp-duel-wait" aria-busy="true">
          <span className="mp-skel" /><span className="mp-label" aria-hidden>{t.duelVs}</span><span className="mp-skel" />
        </div>
      </>
    );
  }
  return <Duels duels={duels} onDone={onDone} />;
}

const PICK_MS = 550;

function Duels({ duels, onDone }: Readonly<{ duels: [Movie, Movie][]; onDone: () => void }>) {
  const { st, set, t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const pair = duels[Math.min(st.duelIdx, duels.length - 1)];

  // Las elegidas (una, las dos o ninguna) se guardan también en picked: la recomendación necesita sus datos para compararlas con las candidatas
  const advance = (winners: Movie[]) => {
    busy.current = false;
    // Si volvió a este duelo, lo que eligió antes en él se reemplaza
    const duelPicks = [...withoutPair(st.duelPicks, pair), ...winners.map(idOf)];
    const picked = { ...st.picked, ...Object.fromEntries(winners.map(m => [idOf(m), m])) };
    if (st.duelIdx < duels.length - 1) set({ duelPicks, picked, duelIdx: st.duelIdx + 1 });
    else { set({ duelPicks, picked }); onDone(); }
  };

  const choose = (winners: Movie[]) => {
    if (busy.current) return;
    busy.current = true;
    const animated = winners.length > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Feedback de la elección: las elegidas crecen, la otra se apaga, y salen. La anima el navegador y se avanza con un reloj, no al
    // terminar la animación: en el iPhone, si Safari deja de dibujar un momento, la encuesta no se queda esperando
    if (animated) {
      ref.current!.querySelectorAll('.mp-poster-btn').forEach((card, i) => {
        const won = winners.includes(pair[i]);
        const picked = { transform: `scale(${won ? 1.05 : 0.95})`, opacity: won ? 1 : 0.25 };
        card.animate([
          { transform: 'none', opacity: 1, easing: 'ease-out' },
          { ...picked, offset: 0.36 },
          { ...picked, offset: 0.64, easing: 'ease-in' },
          { transform: `translateY(-16px) ${picked.transform}`, opacity: 0 },
        ], { duration: PICK_MS, fill: 'forwards' });
      });
    }
    // El siguiente duelo entra cuando ya tiene sus pósters (casi siempre: se descargan mientras se elige)
    Promise.all([
      preload((duels[st.duelIdx + 1] ?? []).map(posterOf), 1500),
      new Promise(done => { setTimeout(done, animated ? PICK_MS : 0); }),
    ]).then(() => { if (ref.current) advance(winners); });
  };

  return (
    <>
      <StepHeader kicker={t.duelOf(st.duelIdx + 1, duels.length)} title={t.duelQ} hint={t.duelHint} />
      <div data-reveal className="mp-duel-skip">
        <Button variant="secondary" icon={<Question size={20} weight="bold" aria-hidden />} onClick={() => choose([])}>{t.duelSkip}</Button>
        <Button variant="secondary" icon={<Scales size={20} weight="bold" aria-hidden />} onClick={() => choose(pair)}>{t.duelBoth}</Button>
      </div>
      <div className="mp-duel" ref={ref}>
        {[0, 1].map(i => (
          <button key={pair[i].id} data-reveal className="mp-poster-btn" onClick={() => choose([pair[i]])} aria-label={dotted(pair[i].title, pair[i].year, pair[i].director).replaceAll(' · ', ', ')} style={{ order: i * 2 }}>
            <img src={posterOf(pair[i])} alt="" width={500} height={750} />
          </button>
        ))}
        <span className="mp-label" style={{ order: 1 }} aria-hidden>{t.duelVs}</span>
      </div>
    </>
  );
}
