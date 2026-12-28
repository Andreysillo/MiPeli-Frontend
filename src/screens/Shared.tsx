import { ArrowRight } from '@phosphor-icons/react';
import Button from '../components/Button';
import MoviesById from '../components/MoviesById';
import PosterGallery from '../components/PosterGallery';
import { useApp } from '../store';

// Las películas que alguien compartió desde sus resultados (enlace #lista-…), con dónde verlas hoy. No muestra las respuestas de quien
// las mandó: el enlace solo lleva los ids. Al final invita a hacer la encuesta propia
export default function Shared() {
  const { st, go, enterSurvey, t } = useApp();
  const start = () => (st.loggedIn || st.questActive ? enterSurvey() : go('login'));
  const startBtn = <Button onClick={start}>{st.questActive ? t.continueSurvey : t.sharedCta}<ArrowRight size={18} weight="bold" aria-hidden /></Button>;
  return (
    <MoviesById ids={st.shared} loading={t.sharedLoading} failed={t.sharedFailed}>
      {movies => (
        <section className="mp-screen">
          <div className="mp-content mp-page">
            <div className="mp-container mp-results-head">
              <h1 className="mp-title">{movies.length > 0 ? t.sharedKick(movies.length) : t.sharedEmpty}</h1>
              {movies.length > 0 && <p className="mp-lead">{t.sharedLead}</p>}
            </div>
            {movies.length > 0 && <PosterGallery key={st.shared.join('-')} movies={movies} readOnly />}
            <div className="mp-container" style={{ marginTop: 56 }}>
              <div className="mp-card mp-cta-card">
                <div className="mp-stack" style={{ gap: 6, maxWidth: '52ch' }}>
                  <h2 className="mp-h3">{t.sharedCtaTitle}</h2>
                  <p className="mp-label">{t.sharedCtaText}</p>
                </div>
                {startBtn}
              </div>
            </div>
          </div>
        </section>
      )}
    </MoviesById>
  );
}
