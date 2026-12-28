// Va en el <head>, antes de pintar nada: decide si hay telón. Solo al cargar la landing; quien abre un enlace a otra pantalla
// (o a una sección) entra directo, igual que quien pide menos movimiento. Es un archivo aparte porque la CSP no deja scripts en línea.
if (['', '#home', '#top'].includes(location.hash) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('intro');
}
