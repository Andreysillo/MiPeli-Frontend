import type { ChangeEvent, CSSProperties } from 'react';
import { CaretLeft, CaretRight, Infinity as NoLimit } from '@phosphor-icons/react';
import { runtimeRange } from '../survey';
import { useApp } from '../store';
import { runtime } from './Movie';

const { min, max, step } = runtimeRange;
const end = max + step; // una parada más, después del máximo: sin límite
const stops = Array.from({ length: (end - min) / step + 1 }, (_, i) => min + i * step);

// Duración máxima: un <input type="range"> transparente (teclado, táctil y lectores de pantalla ya vienen con él) sobre una regla propia.
// Cada rayita es una parada: las que entran en el tiempo elegido se encienden y las cercanas al control se levantan. Todo se calcula en
// global.css a partir de --at, la parada actual; --p es la misma posición de 0 a 1
export default function RuntimeSlider({ labelledBy }: Readonly<{ labelledBy: string }>) {
  const { st, set, t } = useApp();
  const value = st.maxRuntime ?? end;
  const free = value > max;
  const at = (value - min) / step;
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    set({ maxRuntime: next > max ? null : next });
  };

  return (
    <div className="mp-time" style={{ '--at': at, '--p': at / (stops.length - 1) } as CSSProperties}>
      <div className="mp-time-ends" aria-hidden><span>{min} min</span><span>{t.timeOption(null)}</span></div>
      <div className="mp-time-track">
        <input type="range" min={min} max={end} step={step} value={value} onChange={change} aria-labelledby={labelledBy} aria-valuetext={t.timeOption(st.maxRuntime)} />
        <div className="mp-time-rule" aria-hidden>
          {stops.map((minute, i) => <span key={minute} style={{ '--i': i } as CSSProperties} />)}
        </div>
        <div className="mp-time-carrier" aria-hidden>
          <span className="mp-time-knob" data-free={free}>
            <span><CaretLeft size={14} weight="bold" /><CaretRight size={14} weight="bold" /></span>
            <NoLimit size={24} weight="bold" />
          </span>
        </div>
      </div>
      <div className="mp-time-read" aria-hidden>
        <p key={free ? 'free' : 'limit'}>
          <strong className="tnum">{free ? t.timeOption(null) : `${value} min`}</strong>
          <span>{free ? t.timeAny : t.timeUpTo(runtime(value))}</span>
        </p>
      </div>
    </div>
  );
}
