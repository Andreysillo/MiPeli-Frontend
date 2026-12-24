import { useRef } from 'react';
import { Question } from '@phosphor-icons/react';
import gsap from 'gsap';
import Button from '../components/Button';
import { idOf, posterOf } from '../data';
import { duelsIn } from '../survey';
import { dotted } from '../components/Movie';
import { useApp } from '../store';
import StepHeader from './StepHeader';

// Paso 3: cuatro duelos de pósters, la señal más fuerte de la encuesta. La ganadora suma a duelPicks; "No conozco ninguna" no suma nada.
export default function DuelStep({ onDone }: Readonly<{ onDone: () => void }>) {
  const { st, set, t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const duels = duelsIn(st.lang);
  const pair = duels[Math.min(st.duelIdx, duels.length - 1)];

  const advance = (winner?: string) => {
    busy.current = false;
    const duelPicks = winner && !st.duelPicks.includes(winner) ? [...st.duelPicks, winner] : st.duelPicks;
    if (st.duelIdx < duels.length - 1) set({ duelPicks, duelIdx: st.duelIdx + 1 });
    else { set({ duelPicks }); onDone(); }
  };

  const choose = (idx: number) => {
    if (busy.current) return;
    busy.current = true;
    const winner = idOf(pair[idx]);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return advance(winner);
    // Feedback de la elección: la ganadora crece, la otra se apaga, y ambas salen
    const cards = ref.current!.querySelectorAll('.mp-poster-btn');
    gsap.timeline({ onComplete: () => advance(winner) })
      .to(cards[idx], { scale: 1.05, duration: 0.2, ease: 'power2.out' })
      .to(cards[1 - idx], { autoAlpha: 0.25, scale: 0.95, duration: 0.2, ease: 'power2.out' }, 0)
      .to(cards, { autoAlpha: 0, y: -16, duration: 0.2, ease: 'power2.in' }, '+=0.15');
  };

  return (
    <>
      <StepHeader kicker={t.duelOf(st.duelIdx + 1, duels.length)} title={t.duelQ} hint={t.duelHint} />
      <div data-reveal className="mp-duel-skip">
        <Button variant="secondary" icon={<Question size={20} weight="bold" aria-hidden />} onClick={() => { if (!busy.current) advance(); }}>{t.duelSkip}</Button>
      </div>
      <div className="mp-duel" ref={ref}>
        {[0, 1].map(i => (
          <button key={pair[i].id} data-reveal className="mp-poster-btn" onClick={() => choose(i)} aria-label={dotted(pair[i].title, pair[i].year, pair[i].director).replaceAll(' · ', ', ')} style={{ order: i * 2 }}>
            <img src={posterOf(pair[i])} alt="" />
          </button>
        ))}
        <span className="mp-label" style={{ order: 1 }} aria-hidden>{t.duelVs}</span>
      </div>
    </>
  );
}
