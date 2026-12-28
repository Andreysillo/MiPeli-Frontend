// El telón blanco de la entrada (referencia: icomat.co.uk). El dibujo está en index.html y el movimiento en global.css, para que se vea
// desde el primer instante; aquí solo se decide cuándo sube: con la página ya montada debajo y el logo ya mostrado.
let open: () => void;
/** Se cumple cuando la portada empieza a verse (al momento si no hay telón): el titular entra entonces, no detrás del blanco. */
export const curtainUp = new Promise<void>(resolve => { open = resolve; });

export async function raiseCurtain() {
  const page = document.documentElement;
  const curtain = document.getElementById('curtain');
  if (curtain && page.classList.contains('intro')) {
    const settled = () => Promise.allSettled(curtain.getAnimations({ subtree: true }).map(a => a.finished));
    await settled();
    page.classList.add('lift');
    setTimeout(open, 600);
    await settled();
    page.classList.remove('intro', 'lift');
  }
  curtain?.remove();
  open();
}
