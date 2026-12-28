import { Fragment, useLayoutEffect, useMemo, useRef, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight } from '@phosphor-icons/react';
import Button from '../components/Button';
import { FramedPoster, Imdb, Reasons, WatchOn, countryName, dotted, genreName, runtime } from '../components/Movie';
import { idOf, platforms, sample, showcase, type Showcase } from '../data';
import { loadSnapshot, readySnapshot } from '../history';
import type { Rec } from '../recommend';
import { splitWords } from '../words';
import { useApp } from '../store';
import { useRemote } from '../useRemote';

gsap.registerPlugin(ScrollTrigger);

// Landing informativa. Referencia: 14islands.com (tipografía enorme y apretada con una línea gris de contrapunto, tira de pósters a sangre,
// secciones muy separadas, texto que se enciende al hacer scroll). Los colores son los de la app: la única nota de color es el botón rojo, al inicio (baja) y al final (entra).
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
    y: pos.y + target.getBoundingClientRect().top - header, duration: 3.5, ease: 'sine.inOut',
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
      gsap.from('.lp-line > span', { yPercent: 115, duration: 1.2, ease: 'power4.out', stagger: 0.12, delay: 0.15 });
      gsap.from('.lp-fade', { opacity: 0, y: 12, duration: 0.9, ease: 'power3.out', stagger: 0.1, delay: 0.75 });
    }, root);
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="lp-hero">
      <p className="lp-eyebrow lp-fade"><b>{t.landing.kicker}</b><span>{t.landing.intro}</span></p>
      <h1 className="lp-display">
        {lines.map((line, i) => {
          const cls = i === lines.length - 1 ? 'lp-line lp-dim' : 'lp-line';
          return <span key={line} className={cls}><span>{line}</span></span>;
        })}
      </h1>
      <div className="lp-hero-foot lp-fade">
        <div className="lp-hero-go">
          <a className="btn btn-primary lp-cta-btn" href="#start" onClick={tour}>{t.landing.cta}<ArrowDown size={20} weight="bold" aria-hidden /></a>
          <p>{t.landing.free}</p>
        </div>
        <p className="lp-scroll"><ArrowDown size={14} weight="bold" aria-hidden />{t.landing.scroll}</p>
      </div>
    </section>
  );
}

function PosterRow({ movies }: Readonly<{ movies: Showcase[] }>) {
  return (
    <ul className="lp-marquee-set">
      {movies.map(m => <li key={m.id}><img src={m.poster} alt="" width={400} height={600} draggable={false} /></li>)}
    </ul>
  );
}

const MARQUEE = showcase.filter((_, i) => i % 2 === 0); // 12 pósters

// Tira de pósters a sangre que avanza sola y se acelera con la velocidad del scroll
function Marquee() {
  const track = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const anim = track.current?.getAnimations()[0];
    if (!anim) return; // con movimiento reducido el CSS no la anima
    const speed = { rate: 1 };
    const trigger = ScrollTrigger.create({
      onUpdate: self => {
        speed.rate = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 8);
        anim.playbackRate = speed.rate;
        gsap.to(speed, { rate: 1, duration: 1.2, ease: 'power2.out', overwrite: true, onUpdate: () => { anim.playbackRate = speed.rate; } });
      },
    });
    return () => { trigger.kill(); gsap.killTweensOf(speed); };
  }, []);

  return (
    <div className="lp-marquee" aria-hidden>
      <div ref={track} className="lp-marquee-track">
        <PosterRow movies={MARQUEE} />
        <PosterRow movies={MARQUEE} />
      </div>
    </div>
  );
}

// Frase que se va encendiendo palabra por palabra mientras haces scroll
function Statement() {
  const { t } = useApp();
  const ref = useRef<HTMLParagraphElement>(null);
  const words = useMemo(() => splitWords(t.landing.statement), [t.landing.statement]);

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(ref.current!.querySelectorAll('.lp-w'), { opacity: 0.16 }, {
        opacity: 1, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: ref.current, start: 'top 82%', end: 'bottom 55%', scrub: true },
      });
    });
    return () => mm.revert();
  }, [words]);

  return (
    <section className="lp-sec lp-in">
      <p ref={ref} className="lp-statement">
        {words.map(({ word, key }) => <Fragment key={key}><span className="lp-w">{word}</span>{' '}</Fragment>)}
      </p>
    </section>
  );
}

function Steps() {
  const { t } = useApp();
  return (
    <section id="how" className="lp-sec lp-in" aria-labelledby="lp-how">
      <h2 id="lp-how" data-reveal className="lp-label">{t.landing.howLabel}</h2>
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

// Una ficha de verdad, con las mismas piezas de los resultados: lo que recibe quien hace la encuesta. Pedir las plataformas de hoy
// también despierta la API (en Render se duerme), así quien baja leyendo llega a la encuesta con el servidor listo
function Sample() {
  const { st, t } = useApp();
  const [title, dim] = t.landing.showTitle;
  const base = sample[st.lang];
  const ids = [idOf(base)];
  const today = useRemote(() => loadSnapshot(ids, st.lang), st.lang, () => readySnapshot(ids, st.lang)).data?.[0];
  const m: Rec = { ...base, platforms: today?.platforms ?? base.platforms, flags: [], reasons: [{ kind: 'mood', ref: 'tension' }, { kind: 'liked', ref: 'Oldboy' }] };
  return (
    <section className="lp-sec lp-in" aria-labelledby="lp-show">
      <h2 id="lp-show" data-reveal className="lp-h2"><span>{title}</span><span className="lp-dim">{dim}</span></h2>
      <article className="lp-sample">
        <div data-reveal className="lp-sample-poster"><FramedPoster m={m} /></div>
        <div data-reveal className="lp-sample-info">
          <p className="mp-cap tnum">{dotted(m.year, countryName(m.country, st.lang), runtime(m.runtime))}</p>
          <h3 className="mp-spec-title">{m.title}</h3>
          <p className="mp-label">{m.genres.map(g => genreName(g, st.lang)).join(' · ')}</p>
          <p className="lp-sample-text">{m.overview}</p>
          <Reasons m={m} />
          <WatchOn m={m} big label={t.watchNow} />
          <div className="lp-sample-foot"><Imdb m={m} /><span className="mp-label">{t.landing.sampleNote}</span></div>
        </div>
      </article>
    </section>
  );
}

function Platforms() {
  const { t } = useApp();
  return (
    <section id="platforms" className="lp-sec lp-in lp-logos" aria-labelledby="lp-plat">
      <h2 id="lp-plat" data-reveal className="lp-label">{t.landing.platformsLabel}</h2>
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
      <Marquee />
      <Statement />
      <Steps />
      <Sample />
      <Platforms />
      <Cta />
    </section>
  );
}
