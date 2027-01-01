// Prueba de humo: sirve dist/ con las mismas cabeceras de vercel.json (CSP incluida) y recorre la app en computadora y en celular:
// landing → login → encuesta como invitado → resultados → ficha → lista compartida. Falla si algo no responde, se sale de la
// pantalla o deja errores en la consola (la API y los pósters de TMDB se simulan).
// Requiere un build previo (`npm run build`). `npm run smoke` usa Chrome; `npm run smoke firefox`, `webkit` (el motor de Safari)
// o `msedge` usan otro. Firefox y WebKit se instalan una vez: `npx playwright-core install firefox webkit`.
// `node scripts/smoke.mjs --serve` solo deja el servidor abierto para probar a mano.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { chromium, devices, firefox, webkit } from 'playwright-core';

const root = resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const { headers } = JSON.parse(await readFile('vercel.json', 'utf8'));
const secure = Object.fromEntries(headers[0].headers.map(h => [h.key, h.value]));

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const file = resolve(join(root, pathname === '/' ? 'index.html' : decodeURIComponent(pathname)));
  try {
    if (!file.startsWith(root + sep)) throw new Error('fuera de dist');
    const body = await readFile(file);
    res.writeHead(200, { ...secure, 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, secure).end('not found');
  }
});
await new Promise(ok => server.listen(Number(process.env.SMOKE_PORT ?? 0), ok));
const base = `http://localhost:${server.address().port}/`;

if (process.argv.includes('--serve')) {
  console.log(`dist con cabeceras de vercel.json en ${base}  ·  Ctrl+C para cerrar`);
} else {
  const name = process.argv[2] ?? 'chrome';
  const engine = { firefox, webkit }[name];
  const browser = await (engine ? engine.launch() : chromium.launch({ channel: name }));
  const { isMobile, ...touch } = devices[name === 'webkit' ? 'iPhone 15' : 'Pixel 7'];
  // Firefox no acepta isMobile: se prueba con pantalla táctil del mismo tamaño
  const phone = name === 'firefox' ? { viewport: touch.viewport, hasTouch: true } : { ...touch, isMobile };
  const problems = [];
  try {
    await walk('computadora', { viewport: { width: 1366, height: 768 } });
    await walk('celular', phone);
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`smoke ok en ${name}, computadora y celular: landing → login → encuesta → resultados y lista compartida, sin errores ni violaciones de CSP`);

  async function walk(device, options) {
    const context = await browser.newContext({ locale: 'es-CR', ...options });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    let step = 'landing';
    const report = text => problems.push(`${name}, ${device}, ${step}: ${text}`);
    const press = target => (options.hasTouch ? target.tap() : target.click());
    const see = async (label, selector) => {
      step = label;
      await page.locator(selector).first().waitFor();
      // Se espera a que terminen las animaciones de entrada: solo cuenta lo que se queda fuera
      await page.waitForFunction(cutOff, null, { timeout: 3000 }).catch(() => {});
      const out = await page.evaluate(cutOff);
      if (out !== true) report(`se sale de la pantalla: ${out}`);
    };
    const next = () => press(page.locator('.mp-actionbar .btn-primary'));
    page.on('pageerror', e => report(`pageerror: ${e.message}`));
    page.on('console', m => {
      // cleardot.gif: a veces el SDK de Google prueba así la conexión; la CSP lo bloquea y no afecta el inicio de sesión
      if (m.type() === 'error' && !m.text().includes('cleardot.gif')) report(`console: ${m.text()} (${m.location().url})`);
    });
    await mockApi(page);

    try {
      await page.goto(base);
      await see('landing', '.lp-cta');
      const cta = page.locator('.lp-cta .lp-cta-btn').first();
      await cta.scrollIntoViewIfNeeded();
      await press(cta);
      await see('login', '#auth-email');
      await press(page.getByRole('button', { name: /invitado/i }));
      await see('plataformas', '.mp-prow');
      await next();
      await see('ánimo', '.mp-mood');
      // Atrás vuelve al paso anterior (no saca del sitio) y recargar no pierde la encuesta
      await page.goBack();
      await see('Atrás', '.mp-prow');
      await page.goForward();
      await press(page.locator('.mp-mood').first());
      await page.reload();
      await see('recarga', '.mp-mood[aria-pressed="true"]');
      await next();
      await page.locator('.mp-mood').first().waitFor({ state: 'detached' });
      step = 'contexto';
      // El ánimo elegido es "Reír": la comedia no se puede evitar
      await page.locator('.mp-pills-avoid .mp-pill').first().waitFor();
      if (await page.locator('.mp-pills-avoid').getByText('Comedia').count()) report('deja evitar el género del ánimo');
      await next();
      await see('duelos', '.mp-duel .mp-poster-btn');
      // Primero "Legalmente, ambas" y después un póster: los dos caminos tienen que avanzar solos
      await press(page.locator('.mp-duel-skip .btn').nth(1));
      await page.getByRole('button', { name: /Duelo C/ }).waitFor();
      // Cambiar el idioma traduce el duelo en el que va, no vuelve al primero
      step = 'idioma en los duelos';
      const language = page.locator('.mp-lang[title]:not(.mp-theme, .mp-profile)');
      await press(language);
      await page.getByRole('button', { name: /Duel C/ }).waitFor();
      await press(language);
      await press(page.getByRole('button', { name: /Duelo C/ }));
      await see('favoritas', '#fav-search');
      await page.locator('#fav-search').fill('buscada');
      await press(page.locator('.mp-hits .mp-sug').first());
      await page.locator('.mp-chip').first().waitFor();
      await next();
      await see('resultados', '.mp-spec .btn-primary');
      await press(page.locator('.mp-spec .btn-primary'));
      await see('ficha', '.mp-dlg .mp-watch');
      await press(page.locator('.mp-dlg-close'));
      await page.locator('.mp-dlg').waitFor({ state: 'detached' });
      // Un enlace compartido abre esa misma lista, sin encuesta y sin botones de afinar
      await page.goto(`${base}#lista-496243-670`);
      await page.reload();
      await see('lista compartida', '.mp-gp >> nth=1');
      await press(page.locator('.mp-gp').first());
      await see('ficha de la lista compartida', '.mp-dlg .mp-watch');
      if (await page.locator('.mp-refine').count()) report('se puede afinar');
    } catch (e) {
      report(e.message.split('\n')[0]);
      page.removeAllListeners('console'); // la captura en WebKit deja un aviso de CSP que no es de la app
      await page.screenshot({ path: `node_modules/.cache/mipeli-smoke/${name}-${device}.png` });
    }
    await context.close();
  }
}

// Corre en la página: true si todos los textos y controles caben a lo ancho, o cuál no. .mp-screen recorta lo que sobra, así que el
// ancho de la página no lo delata. Lo que vive en un carrusel u otra caja que recorta, y lo decorativo (aria-hidden), no cuenta.
function cutOff() {
  const width = document.documentElement.clientWidth;
  const boxed = e => {
    for (let p = e.parentElement; p && !p.matches('.mp-screen, body'); p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true;
    return false;
  };
  const bad = [...document.querySelectorAll('h1, h2, h3, p, a, button, input, label, dd')].find(e => {
    const { left, right, width: w } = e.getBoundingClientRect();
    return w > 1 && (left < -1 || right > width + 1) && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && !boxed(e);
  });
  return bad ? `<${bad.localName} class="${bad.className}"> ${bad.textContent.trim().slice(0, 40)}` : true;
}

// La prueba no depende del backend ni de TMDB: las películas son de mentira y sin póster (la app dibuja uno)
async function mockApi(page) {
  // "n.º" pegado al número: "Película 1" y "Película 2" serían de la misma saga y recommend.ts las descartaría
  // Los duelos cambian de título según el idioma
  const duel = (id, letter, url) => movie(id, `${url.searchParams.get('lang') === 'en' ? 'Duel' : 'Duelo'} ${letter}`);
  const movie = (id, title = `Película n.º${id}`) => ({ id, title, year: 2000, director: null, cast: [], genres: [], runtime: 100,
    country: null, overview: '', poster: null, imdb: null, platforms: ['Netflix'], viaAnchors: [] });
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  const answers = {
    '/survey/duels': url => [[duel(1, 'A', url), duel(2, 'B', url)], [duel(3, 'C', url), duel(4, 'D', url)]],
    '/survey/suggestions': () => [5, 6, 7, 8].map(id => movie(id)),
    '/search': () => [{ id: 9, title: 'Buscada', year: 2000, poster: null }],
    '/recommend': () => Array.from({ length: 12 }, (_, i) => movie(20 + i)),
    '/movies': url => url.searchParams.get('ids').split(',').map(id => movie(Number(id))),
  };
  await page.route(url => url.pathname in answers, route => {
    const url = new URL(route.request().url());
    return route.fulfill({ headers, json: answers[url.pathname](url) });
  });
  await page.route('https://image.tmdb.org/**', route => route.fulfill({ path: 'favicon.svg' }));
}
