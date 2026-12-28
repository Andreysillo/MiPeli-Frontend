import { Ext, TmdbLogo } from './Credits';
import { contactInfo } from '../data';
import { useApp } from '../store';

// Pie de todas las pantallas (menos la carga): enlaces y, en corto, las atribuciones que exigen TMDB, JustWatch y OMDb.
// En Contacto no se repiten, porque allí están completas (Credits). En la landing cierra con el nombre en grande.
export default function Footer() {
  const { st, t } = useApp();
  return (
    <footer className="mp-footer">
      <nav aria-label={t.footerLabel}>
        <a href="#home">{t.navHome}</a>
        <a href="#faq">{t.faq}</a>
        <a href="#contacto">{t.footerContact}</a>
        <a href={`mailto:${contactInfo.email}`} translate="no">{contactInfo.email}</a>
      </nav>
      {st.screen !== 'contacto' && (
        <div className="mp-footer-credits">
          <p><a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" aria-label="TMDB"><TmdbLogo /></a><span lang="en">{t.tmdbNotice}</span></p>
          <p>{t.creditProviders} <Ext href="https://www.justwatch.com">JustWatch</Ext>. {t.creditRatings} <Ext href="https://www.omdbapi.com">OMDb API</Ext>{t.creditLicense}</p>
        </div>
      )}
      {st.screen === 'welcome' && <p className="lp-wordmark" aria-hidden translate="no">MiPeli</p>}
    </footer>
  );
}
