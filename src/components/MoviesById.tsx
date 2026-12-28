import { useEffect, useState, type ReactNode } from 'react';
import Button from './Button';
import { loadSnapshot, readySnapshot } from '../history';
import type { Rec } from '../recommend';
import { useApp } from '../store';
import { useRemote } from '../useRemote';

const SLOW_MS = 6000; // pasado esto, lo más probable es que la API estuviera dormida: se avisa

// Trae unas películas por id, con dónde verlas hoy, y dibuja `children` con ellas. Mientras cargan, o si falla, ocupa la pantalla
// con el aviso y "Reintentar" (más `action`). La usan las encuestas guardadas y las listas compartidas.
export default function MoviesById({ ids, loading, failed, action, children }: Readonly<{
  ids: string[]; loading: string; failed: string; action?: ReactNode; children: (movies: Rec[]) => ReactNode;
}>) {
  const { st, t } = useApp();
  const snap = useRemote(() => loadSnapshot(ids, st.lang), `${st.lang}:${ids.join(',')}`, () => readySnapshot(ids, st.lang));
  const waiting = !snap.data && !snap.failed;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!waiting) return;
    const late = setTimeout(() => setSlow(true), SLOW_MS);
    return () => { clearTimeout(late); setSlow(false); };
  }, [waiting]);

  if (snap.data) return children(snap.data.map(m => ({ ...m, reasons: [], flags: [] })));
  return (
    <section className="mp-screen">
      <div className="mp-content mp-container mp-page mp-stack" style={{ gap: 20, minHeight: '70vh', justifyContent: 'center' }}>
        {snap.failed ? (
          <>
            <h1 className="mp-title" role="alert">{failed}</h1>
            <div className="mp-row"><Button onClick={snap.retry}>{t.retry}</Button>{action}</div>
          </>
        ) : (
          <div role="status" className="mp-stack" style={{ gap: 10 }}>
            <p className="mp-lead">{loading}</p>
            {slow && <p className="mp-label">{t.wakingUp}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
