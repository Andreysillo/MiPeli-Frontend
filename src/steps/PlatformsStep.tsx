import { Check, Shuffle } from '@phosphor-icons/react';
import { platforms, type Platform, type PlatformInfo } from '../data';
import { useApp } from '../store';
import StepHeader from './StepHeader';

const allPlatforms = Object.keys(platforms) as Platform[];

// Los logos apaisados se muestran enteros sobre su color; los demás llenan el cuadrado
const RowLogo = ({ logo, bg }: Readonly<PlatformInfo>) => (
  <span className="mp-prow-logo" style={{ background: bg }}>
    <img src={logo} alt="" width={56} height={56} style={{ objectFit: bg ? 'contain' : 'cover' }} draggable={false} />
  </span>
);

// Paso 1: dónde ve películas. Lista tipográfica al estilo de fontsinmovies.com: el número de cada fila se abre
// y deja ver el logo en su mismo sitio (al pasar el mouse, con el teclado o al elegirla; el movimiento está en global.css).
// "Recomiéndame donde sea" es la lista vacía: sin filtro de plataforma. Se guarda en el navegador y la próxima vez llega ya marcada.
export default function PlatformsStep() {
  const { st, set, t, name } = useApp();
  const anywhere = st.ownedPlatforms.length === 0;
  const toggle = (p: Platform) => set({ ownedPlatforms: st.ownedPlatforms.includes(p) ? st.ownedPlatforms.filter(x => x !== p) : [...st.ownedPlatforms, p] });

  return (
    <>
      <StepHeader kicker={t.hi(name)} title={t.platformsQ} hint={t.platformsHint} />
      <div className="mp-stack" style={{ gap: 28, marginTop: 36 }}>
        <button data-reveal className="mp-any" aria-pressed={anywhere} onClick={() => set({ ownedPlatforms: [] })}>
          <span className="mp-any-icon" aria-hidden>{anywhere ? <Check size={22} weight="bold" /> : <Shuffle size={22} weight="bold" />}</span>
          <span className="mp-any-text">
            <span className="mp-any-name">{t.platformsAny}</span>
            <span className="mp-any-hint">{t.platformsAnyHint}</span>
          </span>
        </button>
        <ul data-reveal className="mp-plist" aria-label={t.platformsQ}>
          {allPlatforms.map((p, i) => (
            <li key={p}>
              <button className="mp-prow" aria-pressed={st.ownedPlatforms.includes(p)} onClick={() => toggle(p)}>
                <span className="mp-prow-idx tnum" aria-hidden>
                  <span>{Math.floor((i + 1) / 10)}</span><span>{(i + 1) % 10}</span>
                  <RowLogo {...platforms[p]} />
                </span>
                <span className="mp-prow-name" translate="no">{p}</span>
                <span className="mp-check"><Check size={14} weight="bold" aria-hidden /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
