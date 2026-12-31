import { useEffect, useRef } from 'react';
import { Question } from '@phosphor-icons/react';
import gsap from 'gsap';
import Button from '../components/Button';
import { idOf, posterOf, preload, type Movie } from '../data';
import { duelsKey, loadDuels, readyDuels, withoutPair } from '../survey';
import { dotted } from '../components/Movie';
import { useRemote } from '../useRemote';
import { useApp } from '../store';
import StepHeader from './StepHeader';

// Paso 4: cuatro duelos de pósters, la señal más fuerte de la encuesta. La ganadora suma a duelPicks; "No conozco ninguna" no suma nada.
// Los pares vienen del backend según el ánimo, la compañía y lo que evita: mientras llegan se ven dos pósters vacíos; si fallan,
// se puede reintentar o saltar el paso. Si las respuestas cambiaron desde los últimos duelos, se empieza de cero.
export default function DuelStep({ onDone }: Readonly<{ onDone: () => void }>) {
  const { st, set, t } = useApp();
  const key = duelsKey(st);
  const { data: duels, failed, retry } = useRemote(() => loadDuels(st), key, () => readyDuels(st));
  useEffect(() => { if (st.duelsFor !== key) set({ duelsFor: key, duelIdx: 0, duelPicks: [] }); }, [key, st.duelsFor, set]);

  // Sin pares (el backend omite los que no pudo traer) es lo mismo que un error: no hay nada que elegir
  if (failed || duels?.length === 0) {
    return (
      <>
        <StepHeader title={t.duelQ} hint={t.duelsFailed} />
        <div data-reveal className="mp-duel-skip" style={{ gap: 10 }}>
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

function Duels({ duels, onDone }: Readonly<{ duels: [Movie, Movie][]; onDone: () => void }>) {
  const { st, set, t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const pair = duels[Math.min(st.duelIdx, duels.length - 1)];

  // La ganadora se guarda también en picked: la recomendación necesita sus datos para compararla con las candidatas
  const advance = (winner?: Movie) => {
    busy.current = false;
    const id = winner && idOf(winner);
    // Si volvió a este duelo, lo que eligió antes en él se reemplaza
    const others = withoutPair(st.duelPicks, pair);
    const duelPicks = id ? [...others, id] : others;
    const picked = winner ? { ...st.picked, [idOf(winner)]: winner } : st.picked;
    if (st.duelIdx < duels.length - 1) set({ duelPicks, picked, duelIdx: st.duelIdx + 1 });
    else { set({ duelPicks, picked }); onDone(); }
  };

  // El siguiente duelo entra cuando ya tiene sus pósters (casi siempre: se descargan mientras se elige)
  const leave = (winner?: Movie) => preload((duels[st.duelIdx + 1] ?? []).map(posterOf), 1500).then(() => { if (ref.current) advance(winner); });

  const choose = (idx: number) => {
    if (busy.current) return;
    busy.current = true;
    const winner = pair[idx];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { leave(winner); return; }
    // Feedback de la elección: la ganadora crece, la otra se apaga, y ambas salen
    const cards = ref.current!.querySelectorAll('.mp-poster-btn');
    gsap.timeline({ onComplete: () => { leave(winner); } })
      .to(cards[idx], { scale: 1.05, duration: 0.2, ease: 'power2.out' })
      .to(cards[1 - idx], { autoAlpha: 0.25, scale: 0.95, duration: 0.2, ease: 'power2.out' }, 0)
      .to(cards, { autoAlpha: 0, y: -16, duration: 0.2, ease: 'power2.in' }, '+=0.15');
  };

  return (
    <>
      <StepHeader kicker={t.duelOf(st.duelIdx + 1, duels.length)} title={t.duelQ} hint={t.duelHint} />
      <div data-reveal className="mp-duel-skip">
        <Button variant="secondary" icon={<Question size={20} weight="bold" aria-hidden />} onClick={() => { if (!busy.current) { busy.current = true; leave(); } }}>{t.duelSkip}</Button>
      </div>
      <div className="mp-duel" ref={ref}>
        {[0, 1].map(i => (
          <button key={pair[i].id} data-reveal className="mp-poster-btn" onClick={() => choose(i)} aria-label={dotted(pair[i].title, pair[i].year, pair[i].director).replaceAll(' · ', ', ')} style={{ order: i * 2 }}>
            <img src={posterOf(pair[i])} alt="" width={500} height={750} />
          </button>
        ))}
        <span className="mp-label" style={{ order: 1 }} aria-hidden>{t.duelVs}</span>
      </div>
    </>
  );
}
