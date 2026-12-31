import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useApp, type Screen } from '../store';

type Item = { href: string; label: string; to?: Screen; signin?: boolean };

// Un enlace del menú; "to" vuelve a la encuesta a medias o a los resultados y "signin" lleva a iniciar sesión y volver a ella (son botones, no enlaces de la página)
function NavItem({ item, onPick }: Readonly<{ item: Item; onPick?: () => void }>) {
  const { st, set, go } = useApp();
  if (item.signin) return <button onClick={() => { onPick?.(); set({ returnTo: 'quest', screen: 'login' }); }}>{item.label}</button>;
  const { to } = item;
  if (to) return <button onClick={() => { onPick?.(); go(to); }}>{item.label}</button>;
  return <a href={item.href} onClick={onPick} aria-current={item.href === `#${st.screen}` ? 'page' : undefined}>{item.label}</a>;
}

// Header de todo el sitio (referencias: 14islands y Velour): "MiPeli" a la izquierda, enlaces en mayúsculas pequeñas y las acciones a la derecha.
// En la landing los enlaces bajan a sus secciones y "MiPeli" sube al inicio; en el resto llevan a Inicio, FAQ y Contacto, y "MiPeli" a la landing.
// Con una encuesta a medias aparece "¡Continúa tu encuesta!": en la landing ocupa el lugar del último enlace; en el resto se suma al final.
// Un invitado que ya la terminó ve ahí "Ver mis resultados": sin cuenta no tiene otro sitio desde donde volver a ellos.
// En pantallas angostas los enlaces pasan a un menú a pantalla completa (<dialog> modal: atrapa el foco y Esc lo cierra).
// `children` son las acciones del header (cerrar sesión, idioma), que van entre los enlaces y el botón de menú.
export default function SiteNav({ children }: Readonly<{ children: ReactNode }>) {
  const { st, t } = useApp();
  const menu = useRef<HTMLDialogElement>(null);
  const landing = st.screen === 'welcome';
  const { howLabel, platformsLabel, navStart, navResume, navResults, navLabel, menu: menuLabel, menuClose } = t.landing;
  let pending: Item | null = null;
  if (st.questActive) pending = { href: '#quest', label: navResume, to: 'quest' };
  else if (st.authReady && !st.loggedIn && st.moods.length > 0) pending = { href: '#results', label: navResults, to: 'results' };
  if (pending?.to === st.screen) pending = null;
  const links: Item[] = landing
    ? [{ href: '#how', label: howLabel }, { href: '#platforms', label: platformsLabel }, pending ?? { href: '#start', label: navStart }]
    : [{ href: '#home', label: t.navHome }, { href: '#faq', label: 'FAQ' }, { href: '#contacto', label: t.navContact }];
  if (!landing && pending) links.push(pending);
  // Un invitado a media encuesta ve, tras Contacto, cómo iniciar sesión sin perder lo respondido
  if (st.screen === 'quest' && !st.loggedIn) links.push({ href: '#login', label: t.navSignIn, signin: true });
  const home = landing ? '#top' : '#home';
  const close = () => menu.current?.close();

  return (
    <>
      <a className="mp-wordmark" href={home} translate="no">MiPeli</a>
      <nav className="mp-nav" data-landing={landing ? '' : undefined} aria-label={navLabel}>
        {links.map(l => <NavItem key={l.href} item={l} />)}
      </nav>
      {children}
      <button className="mp-lang mp-menu-btn" onClick={() => menu.current?.showModal()}>{menuLabel}</button>
      {createPortal(
        <dialog ref={menu} className="mp-menu" aria-label={menuLabel}>
          <div className="mp-menu-top">
            <a className="mp-wordmark" href={home} onClick={close} translate="no">MiPeli</a>
            <button className="mp-lang" onClick={close}>{menuClose}</button>
          </div>
          <nav aria-label={navLabel}>
            {links.map(l => <NavItem key={l.href} item={l} onPick={close} />)}
          </nav>
        </dialog>,
        document.body,
      )}
    </>
  );
}
