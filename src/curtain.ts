import type { Theme } from './store';

// El telón (referencia: icomat.co.uk): blanco con el logo al abrir la landing, y también al cambiar de tema. El dibujo está en index.html
// y el movimiento en global.css, para que se vea desde el primer instante; aquí se decide cuándo baja y sube.
let open: () => void;
/** Se cumple cuando la portada empieza a verse (al momento si no hay telón): el titular entra entonces, no detrás del blanco. */
export const curtainUp = new Promise<void>(resolve => { open = resolve; });

const page = document.documentElement;
const curtain = document.getElementById('curtain');
// Mientras el telón se mueve no se atiende otro cambio de tema, por más que se toque el botón o se deje la tecla apretada
let moving = page.classList.contains('intro');

const settled = () => Promise.allSettled(curtain!.getAnimations({ subtree: true }).map(a => a.finished));
const painted = () => new Promise(done => { requestAnimationFrame(() => requestAnimationFrame(done)); });

/** Al abrir la landing: sube con la página ya montada debajo y el logo ya mostrado. */
export async function raiseCurtain() {
  if (curtain && page.classList.contains('intro')) {
    await settled();
    page.classList.add('lift');
    setTimeout(open, 600);
    await settled();
    page.classList.remove('intro', 'lift');
    moving = false;
  }
  open();
}

/** Baja el telón con el color del tema `to`, hace `change` con todo tapado y lo vuelve a subir. Con menos movimiento, cambia sin telón. */
export async function changeBehindCurtain(to: Theme, change: () => void) {
  if (moving) return;
  if (!curtain || matchMedia('(prefers-reduced-motion: reduce)').matches) { change(); return; }
  moving = true;
  try {
    page.dataset.to = to;
    page.classList.add('swap');
    await settled();
    change();
    await painted();
    page.classList.add('lift');
    await settled();
  } finally {
    page.classList.remove('swap', 'lift');
    moving = false;
  }
}
