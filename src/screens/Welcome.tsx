import { Fragment, useLayoutEffect, useRef, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from '@phosphor-icons/react';
import Button from '../components/Button';
import { curtainUp } from '../curtain';
import { FramedPoster, Imdb, WatchOn, countryName, dotted, genreName, runtime } from '../components/Movie';
import { idOf, platforms, sample, showcase, type Movie } from '../data';
import { loadSnapshot, readySnapshot } from '../history';
import { useApp } from '../store';
import { useRemote } from '../useRemote';

gsap.registerPlugin(ScrollTrigger);

// Landing informativa. Referencia: 14islands.com (tipografía enorme y apretada con una línea gris de contrapunto, secciones
// muy separadas). Los colores son los de la app: la única nota de color es el botón rojo, al inicio (baja) y al final (entra).
// Todo el movimiento va dentro de gsap.matchMedia: con prefers-reduced-motion queda la página estática.

// El botón de la portada baja hasta el acceso sin prisa, para que se vea lo que hay en medio (el navegador lo recorre todo en 1 s).
// Cualquier gesto de la persona lo detiene. Con movimiento reducido es un enlace normal: salta directo
const tour = (e: MouseEvent) => {
  const target = document.getElementById('start');
  if (!target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault();
  const header = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const pos = { y: window.scrollY };
  const listening = new AbortController();
  const tween = gsap.to(pos, {
    y: pos.y + target.getBoundingClientRect().top - header, duration: 4.5, ease: 'sine.inOut',
    onUpdate: () => window.scrollTo({ top: pos.y, behavior: 'instant' }),
    onComplete: () => { listening.abort(); location.hash = 'start'; },
  });
  const stop = () => { tween.kill(); listening.abort(); };
  for (const gesture of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange']) {
    window.addEventListener(gesture, stop, { passive: true, signal: listening.signal });
  }
};

// Titular gigante: cada línea sube desde una máscara. La última va en gris, como el "&" de la referencia.
function Hero() {
  const { t } = useApp();
  const root = useRef<HTMLElement>(null);
  const lines = t.landing.headline;

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const rise = gsap.from('.lp-line > span', { yPercent: 115, duration: 0.9, ease: 'power4.out', stagger: 0.08, paused: true });
      curtainUp.then(() => rise.play());
    }, root);
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="lp-hero">
      <p className="lp-intro">{t.landing.intro}</p>
      <h1 className="lp-display">
        {lines.map((line, i) => {
          const cls = i === lines.length - 1 ? 'lp-line lp-dim' : 'lp-line';
          return <span key={line} className={cls}><span>{line}</span></span>;
        })}
      </h1>
      <div className="lp-hero-go">
        <a className="btn btn-primary lp-cta-btn" href="#start" onClick={tour}>{t.landing.cta}<ArrowDown size={20} weight="bold" aria-hidden /></a>
        <p>{t.landing.free}</p>
      </div>
    </section>
  );
}

// El muro: los pósters de la portada en tres filas, con la película de la ficha en el centro de la segunda. Aquí se ven chicos: basta w342
const small = showcase.map(m => ({ id: m.id, poster: m.poster.replace('/w500/', '/w342/') }));
const CHOSEN = { id: sample.es.id, poster: small[0].poster }; // solo guarda el sitio: encima va el póster enmarcado de la ficha
const WALL = [0, 1, 2].map(row => {
  const posters = small.filter((_, i) => i % 3 === row);
  return row === 1 ? [...posters.slice(0, 6), CHOSEN, ...posters.slice(6)] : posters;
});

// Sitio de un elemento dentro de otro. offset* no cuenta las transformaciones, así que vale aunque la animación vaya por la mitad
const within = (el: HTMLElement, root: HTMLElement) => {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = el; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
};

// El título, a la manera del logo de la película: primera palabra pequeña, el resto grande y las A como triángulos.
// El logo usa Cindie Mono (de pago); Lexend Giga es la más parecida con licencia libre
function LogoTitle({ title }: Readonly<{ title: string }>) {
  const [first, ...rest] = title.toUpperCase().split(' ');
  const last = rest.pop();
  return (
    <h3 className="lp-logo">
      <span className="lp-logo-first">{first}</span>{' '}
      <LogoLine text={rest.join(' ')} />{' '}
      <LogoLine text={last ?? ''} />
    </h3>
  );
}

const LogoLine = ({ text }: Readonly<{ text: string }>) => {
  const [head, ...tails] = text.split('A');
  return <span>{head}{tails.map(tail => <Fragment key={tail}><span className="lp-logo-a">A</span>{tail}</Fragment>)}</span>;
};

// De un muro de opciones a una sola: al bajar, los demás pósters se apagan y el elegido se enmarca y abre su ficha. Es lo que hace MiPeli.
// La ficha usa las mismas piezas que un resultado real. Pedir las plataformas de hoy también despierta la API (en Render se duerme).
// Sin movimiento (o en pantallas muy bajas) queda quieto: una fila de pósters, la frase y la ficha
function Pick() {
  const { st, t } = useApp();
  const root = useRef<HTMLElement>(null);
  const [line, dim] = t.landing.pickTitle;
  const base = sample[st.lang];
  const ids = [idOf(base)];
  const today = useRemote(() => loadSnapshot(ids, st.lang), st.lang, () => readySnapshot(ids, st.lang)).data?.[0];
  const m: Movie = { ...base, platforms: today?.platforms ?? base.platforms };

  const facts = dotted(m.year, countryName(m.country, st.lang), runtime(m.runtime), m.genres.map(g => genreName(g, st.lang)).join(', '));

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add({ move: '(prefers-reduced-motion: no-preference) and (min-height: 560px)', wide: '(min-width: 900px)' }, ctx => {
      const { move, wide } = ctx.conditions!;
      if (!move) return;
      const section = root.current!;
      const find = (selector: string) => section.querySelector<HTMLElement>(selector)!;
      const pin = find('.lp-pick-pin');
      const frame = find('.mp-frame');
      const img = find('.mp-frame img');
      // El póster enmarcado sale del hueco del muro: se mide cuánto hay que moverlo, y se recorta el marco para que al inicio sea un póster más.
      // Son funciones para que ScrollTrigger las vuelva a medir si cambia el tamaño de la ventana
      const gap = () => {
        const a = within(img, pin);
        const b = within(find('.lp-wall-chosen'), pin);
        return { x: b.x + b.w / 2 - a.x - a.w / 2, y: b.y + b.h / 2 - a.y - a.h / 2, scale: b.w / a.w };
      };
      const inFrame = () => within(img, frame.parentElement!);
      const origin = () => { const i = inFrame(); return `${i.x + i.w / 2 - frame.offsetLeft}px ${i.y + i.h / 2 - frame.offsetTop}px`; };
      const crop = () => {
        const i = inFrame();
        const left = i.x - frame.offsetLeft + 1; // 1px hacia adentro: por el redondeo asomaría el paspartú
        const top = i.y - frame.offsetTop + 1;
        return `inset(${top}px ${frame.offsetWidth - left - i.w + 2}px ${frame.offsetHeight - top - i.h + 2}px ${left}px)`;
      };

      // Al entrar, el muro pasa de encendido a fondo de la frase
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section, start: 'top 75%', end: 'top top', scrub: true } })
        .fromTo('.lp-wall', { opacity: 1 }, { opacity: 0.3 }, 0)
        .fromTo(frame, { opacity: 1 }, { opacity: 0.3 }, 0)
        .fromTo('.lp-pick-line > span', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.25);

      // Con la escena fija: se va la frase, se enciende la elegida, se apagan las demás, se enmarca y aparece su ficha
      const scene = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${section.offsetHeight - pin.offsetHeight}`, scrub: true, invalidateOnRefresh: true },
      });
      scene
        .fromTo(frame, { opacity: 0.3 }, { opacity: 1, duration: 0.16, immediateRender: false }, 0.08)
        .to('.lp-pick-line', { autoAlpha: 0, y: -40, duration: 0.16 }, 0.1)
        .to('.lp-wall ul', { opacity: 0, duration: 0.28 }, 0.2)
        .fromTo(frame, { x: () => gap().x, y: () => gap().y, scale: () => gap().scale, transformOrigin: origin }, { x: 0, y: 0, scale: 1, duration: 0.4, ease: 'power2.inOut' }, 0.28)
        .fromTo(frame, { clipPath: crop }, { clipPath: 'inset(-70px -70px -70px -70px)', duration: 0.2 }, 0.5)
        .fromTo('.lp-sample', { '--glow': 0 }, { '--glow': 1, duration: 0.25 }, 0.55)
        .to({}, { duration: 0.12 }, 0.88); // un respiro con la ficha completa
      // En teléfono la ficha va debajo del póster y se lee bajando
      if (wide) {
        gsap.set('.lp-sample-info > *', { autoAlpha: 0, y: 24 });
        scene.to('.lp-sample-info > *', { autoAlpha: 1, y: 0, duration: 0.14, stagger: 0.02, ease: 'power2.out' }, 0.62);
      }
    }, root);
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="lp-pick" aria-labelledby="lp-pick-line">
      <div className="lp-pick-pin">
        <div className="lp-wall" aria-hidden>
          {WALL.map(row => (
            <ul key={row[0].id}>
              {row.map(p => (
                <li key={p.id} className={p === CHOSEN ? 'lp-wall-chosen' : undefined}>
                  <img src={p.poster} alt="" width={342} height={513} loading="lazy" decoding="async" draggable={false} />
                </li>
              ))}
            </ul>
          ))}
        </div>
        <h2 id="lp-pick-line" className="lp-pick-line"><span>{line}</span><span className="lp-dim">{dim}</span></h2>
        <article className="lp-sample">
          <div className="lp-sample-poster"><FramedPoster m={m} /></div>
          <div className="lp-sample-info">
            <p className="lp-sample-note">{t.landing.sampleNote}</p>
            <LogoTitle title={m.title} />
            <p className="mp-label tnum">{facts}</p>
            <p className="lp-sample-text">{m.overview}</p>
            <WatchOn m={m} big label={t.watchNow} />
            <div><Imdb m={m} /></div>
          </div>
        </article>
      </div>
    </section>
  );
}

function Steps() {
  const { t } = useApp();
  return (
    <section id="how" className="lp-sec lp-in" aria-labelledby="lp-how">
      <h2 id="lp-how" data-reveal className="lp-head">{t.landing.howLabel}</h2>
      <ol className="lp-steps">
        {t.landing.steps.map((s, i) => (
          <li key={s.title} data-reveal className="lp-step">
            <span className="lp-n tnum">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="lp-step-t">{s.title}</h3>
            <p className="lp-step-p">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Platforms() {
  const { t } = useApp();
  return (
    <section id="platforms" className="lp-sec lp-in lp-logos" aria-labelledby="lp-plat">
      <h2 id="lp-plat" data-reveal className="lp-h2">{t.landing.platformsTitle}</h2>
      <p data-reveal className="lp-logos-text">{t.landing.platformsText}</p>
      <ul data-reveal>
        {Object.entries(platforms).map(([name, { logo }]) => <li key={name}><img src={logo} alt={name} height={56} loading="lazy" /></li>)}
      </ul>
    </section>
  );
}

// Aquí está el único acceso: sin sesión lleva a la pantalla de inicio; con sesión abierta, directo a la encuesta
// (o a retomarla si había una a medias). Un invitado con la encuesta a medias también puede volver a ella.
function Cta() {
  const { st, set, go, enterSurvey, t, name } = useApp();
  const [title, dim] = t.landing.ctaTitle;
  const root = useRef<HTMLElement>(null);
  let onMain = () => go('login');
  let label = t.landing.cta;
  if (st.loggedIn && st.questActive) { onMain = () => go('quest'); label = t.continueSurvey; }
  else if (st.loggedIn) { onMain = enterSurvey; label = t.continueAs(name); }
  // Con una encuesta a medias hay una segunda opción: quien tiene sesión puede empezar una nueva; un invitado puede volver a la suya
  const second = st.loggedIn
    ? { label: t.startNew, run: () => set({ confirm: 'restart' }) }
    : { label: t.continueSurvey, run: () => go('quest') };

  // El titular sube desde su máscara cuando el scroll llega hasta él
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.lp-line > span', { yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: 0.12, scrollTrigger: { trigger: root.current, start: 'top 75%', once: true } });
    }, root);
    return () => mm.revert();
  }, []);

  return (
    <section id="start" ref={root} className="lp-cta lp-in">
      <h2 className="lp-display"><span className="lp-line"><span>{title}</span></span><span className="lp-line lp-dim"><span>{dim}</span></span></h2>
      <p data-reveal className="lp-cta-text">{t.landing.ctaText}</p>
      <div data-reveal className="lp-cta-actions">
        <Button className="lp-cta-btn" onClick={onMain}>
          {label}<ArrowRight size={20} weight="bold" aria-hidden />
        </Button>
        {st.questActive && <Button variant="secondary" className="lp-cta-btn" onClick={second.run}>{second.label}</Button>}
      </div>
    </section>
  );
}

export default function Welcome() {
  return (
    <section className="mp-screen lp">
      <Hero />
      <Pick />
      <Steps />
      <Platforms />
      <Cta />
    </section>
  );
}
