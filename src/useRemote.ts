import { useCallback, useEffect, useState } from 'react';

// Carga algo del backend al montar y cada vez que cambia `key` (p. ej. el idioma). Mientras carga, data es undefined;
// si falla, failed es true (error dice por qué) y retry() lo vuelve a intentar. Si el componente se desmonta antes, la respuesta se ignora.
// `ready` devuelve lo que ya se tenga: así lo ya cargado se dibuja de una vez, sin pasar por el estado de carga.
export function useRemote<T>(load: () => Promise<T>, key: string, ready: () => T | undefined) {
  const [state, setState] = useState<{ data?: T; failed: boolean; error?: unknown }>(() => ({ data: ready(), failed: false }));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ data: ready(), failed: false });
    load().then(data => { if (live) setState({ data, failed: false }); }, error => { if (live) setState({ failed: true, error }); });
    return () => { live = false; };
  }, [key, attempt]); // `load` cambia en cada render: lo que decide volver a cargar es `key`
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  return { ...state, retry };
}
