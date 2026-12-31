import { useEffect, useState, type CSSProperties } from 'react';
import { Check } from '@phosphor-icons/react';
import Button from '../components/Button';
import { ApiError } from '../api';
import { deckPosters, posterOf, preload, tintOf } from '../data';
import { recommend } from '../recommend';
import { useApp } from '../store';
import { candidatesKey, loadCandidates, readyCandidates } from '../survey';
import { useRemote } from '../useRemote';

// Fases: barajar un mazo de pósters al azar mientras el backend busca las candidatas (al menos SHUFFLE_MS, para que se alcancen a leer los pasos)
// → abrirlo en abanico, donde cada carta pasa a ser una de tus primeras recomendaciones → desvanecerse y pasar a resultados.
const TICK_MS = 520, SHUFFLE_MS = 3450, FAN_MS = 1250, EXIT_MS = 420;
// Tanto tiempo sin respuesta suele ser la API despertando (plan gratis de Render): se avisa para que nadie piense que se colgó
const SLOW_MS = 8000;
// Las cartas del mazo
const SLOTS = ['a', 'b', 'c', 'd', 'e'];

const stepState = (i: number, current: number) => {
  if (i < current) return 'done';
  return i === current ? 'active' : '';
};

export default function Loading() {
  const { st, go, t } = useApp();
  const candidates = useRemote(() => loadCandidates(st), candidatesKey(st), () => readyCandidates(st));
  // El mazo son tus primeras recomendaciones: el abanico final adelanta lo que verás en resultados
  const ranked = candidates.data ? recommend(st, [...candidates.data, ...Object.values(st.picked)]) : [];
  const deck = ranked.slice(0, SLOTS.length);
  const found = Math.min(st.numMovies, ranked.length);
  const shown = Math.min(found, deck.length);
  const arrived = candidates.data !== undefined;

  const [tick, setTick] = useState(0);
  const [phase, setPhase] = useState<'shuffle' | 'fan' | 'exit'>('shuffle');
  const [dealt, setDealt] = useState(false); // los pósters de tus recomendaciones ya se descargaron
  const [minDone, setMinDone] = useState(false);
  const [slow, setSlow] = useState(false);
  const shuffling = phase === 'shuffle';

  useEffect(() => {
    preload(deckPosters, 0);
    const min = setTimeout(() => setMinDone(true), SHUFFLE_MS);
    const late = setTimeout(() => setSlow(true), SLOW_MS);
    return () => { clearTimeout(min); clearTimeout(late); };
  }, []);
  useEffect(() => {
    if (!shuffling || candidates.failed) return;
    const id = setInterval(() => setTick(n => n + 1), TICK_MS);
    return () => clearInterval(id);
  }, [shuffling, candidates.failed]);
  useEffect(() => {
    if (!arrived) return;
    let live = true;
    preload(deck.map(posterOf), 2500).then(() => { if (live) setDealt(true); });
    return () => { live = false; };
  }, [arrived]);
  useEffect(() => {
    if (!dealt || !minDone) return;
    setPhase('fan');
    const exit = setTimeout(() => setPhase('exit'), FAN_MS);
    const done = setTimeout(() => go('results'), FAN_MS + EXIT_MS);
    return () => { clearTimeout(exit); clearTimeout(done); };
  }, [dealt, minDone, go]);

  if (candidates.failed) {
    const e = candidates.error;
    return (
      <section className="mp-screen mp-loading">
        <div className="mp-content mp-loading-inner">
          <h1 className="mp-title">{t.recFailed}</h1>
          <p className="mp-lead" role="alert">{e instanceof ApiError && e.kind === 'rate' ? t.recRate(e.retryAfter) : t.recFailedHint}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button onClick={candidates.retry}>{t.retry}</Button>
            <Button variant="secondary" onClick={() => go('welcome')}>{t.navHome}</Button>
          </div>
        </div>
      </section>
    );
  }

  const n = SLOTS.length;
  const step = shuffling ? Math.min(t.loadingSteps.length - 1, Math.floor(tick / 2)) : t.loadingSteps.length;
  const mid = (shown - 1) / 2;

  // Una carta cambia de póster cuando ya está al fondo, donde no se ve: así salen los diez
  const cover = (i: number) => deckPosters[(i + n * Math.max(0, Math.floor((tick - i - 2) / n) + 1)) % deckPosters.length];
  const cardStyle = (i: number): CSSProperties => {
    if (shuffling) {
      // Cada tick la carta de adelante se va al fondo (animación mp-deck-tuck)
      const slot = (i - (tick % n) + n) % n;
      const pose = `translateY(${slot * -10}px) scale(${1 - slot * 0.06})`;
      return { '--pose': pose, transform: pose, zIndex: n - slot, filter: `brightness(${1 - slot * 0.14})`,
        animation: slot === n - 1 && tick > 0 ? `mp-deck-tuck ${TICK_MS}ms var(--ease-out)` : undefined } as CSSProperties;
    }
    if (i >= shown) return { transform: 'translateY(30px) scale(.8)', opacity: 0, zIndex: 0 };
    const k = i - mid;
    return { transform: `translateX(calc(${k} * var(--fan-step))) translateY(${Math.abs(k) * 12}px) rotate(${k * 6}deg)${shown === 1 ? ' scale(1.08)' : ''}`, zIndex: 10 - Math.abs(k) };
  };

  return (
    <section className={`mp-screen mp-loading${phase === 'exit' ? ' exit' : ''}`}>
      <div className="mp-aura" aria-hidden>{deck.slice(0, 3).map(m => <span key={m.id} style={{ background: tintOf(m) }} />)}</div>
      <div className="mp-content mp-loading-inner">
        <div className={`mp-deck${shuffling ? '' : ' fanned'}`} aria-hidden>
          {SLOTS.map((k, i) => (
            <span key={k} className="mp-deck-card" style={cardStyle(i)}>
              <img src={cover(i)} alt="" />
              {!shuffling && deck[i] && <img src={posterOf(deck[i])} alt="" style={{ animationDelay: `${i * 70}ms` }} />}
            </span>
          ))}
        </div>
        <h1 className="mp-title" aria-live="polite">{shuffling || found === 0 ? t.loadingTitle : t.loadingDone(found)}</h1>
        <ol className="mp-load-steps">
          {t.loadingSteps.map((s, i) => (
            <li key={s} className={stepState(i, step)}>
              <span className="mp-load-dot">{i < step && <Check size={12} weight="bold" aria-hidden />}</span>{s}
            </li>
          ))}
        </ol>
        {/* Mientras no llegan, la barra se queda antes del final */}
        <progress className="mp-progress" max={1} value={shuffling ? Math.min(0.9, (tick * TICK_MS) / SHUFFLE_MS) : 1} aria-label={t.loadingTitle} />
        {slow && !arrived && <p className="mp-label" role="status">{t.wakingUp}</p>}
      </div>
    </section>
  );
}
