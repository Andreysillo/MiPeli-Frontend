<div align="center">

<img src="./src/assets/MiPeli_frontend_logo.png" alt="MiPeli Frontend" width="400">

### A movie recommender that asks you questions instead of making you search.

Answer a one-minute survey and find out what to watch tonight and on which streaming platform in Costa Rica.

<br>

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0B1F33)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![esbuild](https://img.shields.io/badge/esbuild-0.28-FFCF00?style=for-the-badge&logo=esbuild&logoColor=black)](https://esbuild.github.io/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)

<sub>Mood survey · Poster duels · Where to watch · Saved surveys</sub>

</div>

## The experience

MiPeli turns the nightly question, "what do we watch tonight?", into a short survey: where you watch, your mood (a feeling, never a "genre"), the context, four poster duels and your favorites. In return you get a gallery of framed posters where each movie explains why it showed up and where to watch it.

This repo is the **frontend**. The backend (FastAPI, on Render) lives in [MiPeli-Backend](https://github.com/Andreysillo/MiPeli-Backend): it finds the candidate movies in TMDB and OMDb and stores the saved surveys.

## Main features

- ~1 minute survey: platforms, mood, context (time, who with, what to avoid), poster duels and up to 3 favorites with search. It opens by asking where you want to watch.
- Results in a gallery of framed posters, with director, cast, IMDb rating, platforms and buttons to fine-tune (more like this, already seen, not interested).
- Sign in with Google, email and password, or as a guest.
- **My profile**: each survey of an account is saved automatically on the backend and can be renamed, reopened (showing what was recommended that day, with today's platforms, and a button to recalculate) or deleted from any device, and the account itself can be deleted there too, along with its surveys. Guests save nothing.
- Spanish and English, dark and light themes (switched behind the opening curtain and remembered), accessible interface, animations that respect `prefers-reduced-motion`.

## App flow

1. **Landing** (`Welcome`): informational page, where a wall of posters narrows down to one framed movie with its details (`Pick`), the steps and the streaming platforms. The red button at the top scrolls down through the page to the only entry point, at the bottom: "Let's go!" or, with an open session, "Continue as …".
2. **Login**: Google, email and password (sign up, reset) or guest, over the poster wall.
3. **Survey** (`Quest`): platforms (with "Recommend me anywhere"), mood, context, 4 duels and favorites. Each signal is detailed in [docs/recomendacion.md](docs/recomendacion.md).
4. **Loading** (`Loading`, waits for `POST /recommend`) and **Results** (`Results`). Fine-tuning reorders the same candidates without calling the backend again; changing the language or a filter fetches new ones. The number of movies is changed right there; platforms are only chosen at the start of the survey.
5. **My profile** (`Profile`, `#perfil`, signed-in only): saved surveys and sign out. Repeating the survey, starting over, deleting a saved one and opening one while another is half-done all ask for confirmation.

Sharing results sends a link (`#lista-<id>-<id>…`, TMDB ids) that opens those same movies (`Shared`) for anyone, without the answers of whoever sent it. "Were the recommendations useful?" is stored anonymously on the backend (`POST /feedback`).

FAQ and Contact are separate screens (`#faq`, `#contacto`). All text lives in `src/i18n.ts` in Spanish and English; any new text must carry both versions.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | React 19, TypeScript |
| Bundling | esbuild (`build.mjs`), no Vite |
| Animation | GSAP + ScrollTrigger |
| Icons and type | Phosphor, Geist, Lexend Giga for the sample title (`@fontsource-variable`) |
| Authentication | Firebase Authentication (Google, email and password) |
| Data | [MiPeli-Backend](https://github.com/Andreysillo/MiPeli-Backend): TMDB, OMDb, JustWatch (through TMDB) |

## Getting started

### Requirements

- Node.js 20.12 or newer (`build.mjs` uses `process.loadEnvFile`)
- npm

### Run locally

```bash
git clone https://github.com/Andreysillo/MiPeli-Frontend.git
cd MiPeli-Frontend
npm install
npm run dev
```

Open [http://localhost:8000](http://localhost:8000) (or the next free port). It reloads on save and Ctrl+C stops it.

## Configuration

Without a `.env` the app still works and sign-in just shows a notice. To enable it, copy `.env.example` to `.env`:

```dotenv
# Backend URL; empty uses production (https://mipeli-api.onrender.com)
API_URL=
# firebaseConfig values; build.mjs injects them with `define`
FIREBASE_API_KEY=...
FIREBASE_AUTH_DOMAIN=...
FIREBASE_PROJECT_ID=...
FIREBASE_APP_ID=...
```

1. In [console.firebase.google.com](https://console.firebase.google.com) create a project (Spark plan, free and no card).
2. **Authentication → Get started → Sign-in method**: enable **Google** and **Email/Password**.
3. **Project settings → Your apps → Web (`</>`)**: register the app and copy the `firebaseConfig` values.
4. Paste them into `.env` and restart `npm run dev` from `localhost`. For `127.0.0.1` or another domain, add it under **Authentication → Settings → Authorized domains**.

Passwords are stored (encrypted) by Firebase; MiPeli never sees them. For saved surveys the frontend sends the backend the Firebase ID token (`Authorization: Bearer`), which it verifies with Firebase Admin.

To test against a local backend, set `API_URL=http://localhost:8001` (any port but 8000, the one `npm run dev` uses) and add `http://localhost:8000` to the backend's `CORS_ORIGINS`.

## Quality

```bash
npm run build      # generates dist/
npm run typecheck  # tsc --noEmit
npm run check      # recommender rules (src/recommend.check.ts) and the API client (src/api.check.ts)
npm run smoke      # after the build: serves dist/ with the vercel.json headers and walks landing → login → survey → results, on desktop and phone
npm run eval > eval.md  # recommendation quality: top 10 for 11 fixed profiles against the API, to rate by hand (src/recommend.eval.ts)
```

`smoke` uses Chrome; `npm run smoke firefox`, `webkit` (Safari's engine) or `msedge` use another browser. Firefox and WebKit are installed once with `npx playwright-core install firefox webkit`. The API and the TMDB posters are mocked, so it does not check the backend.

GitHub Actions runs `npm audit` (critical only), `typecheck` and `check`, plus the build and `smoke` once per browser (Chrome, Firefox and WebKit). If a walk fails, the run keeps a screenshot of the screen where it stopped. Dependabot proposes updates every month.

## Security

- **XSS:** no `innerHTML`, `dangerouslySetInnerHTML` or `eval`; React escapes everything the user types. External links carry `rel="noopener noreferrer"`.
- **Headers** (`vercel.json`): restrictive CSP (`default-src 'self'`; only Google/Firebase for sign-in, the API in `connect-src` and TMDB posters in `img-src`), `nosniff`, `frame-ancestors 'none'`, `Referrer-Policy` and `Permissions-Policy`. `Cross-Origin-Opener-Policy: same-origin` is not used because it breaks the Google popup. All styling lives in CSS (no injected `<style>`); inline `style` is allowed only as an attribute. If the API or the image host changes, update the CSP; `npm run smoke` warns if something gets blocked.
- **No cookies or CSRF:** the session is Firebase's (IndexedDB) and the backend receives `Authorization: Bearer`. Passwords are stored by Firebase; repeated attempts are rate-limited by Firebase (`auth/too-many-requests`).
- **Backend:** validates everything with Pydantic, takes the `uid` only from the verified token, rate-limits the public endpoints by IP (429 with `Retry-After`, which the frontend reads to say how long to wait) and only allows CORS from the app's domains. Details in its README.

## Status and to-do

- Done: the whole interface, real sign-in (Firebase) and the backend connection: search, duels and suggestions, recommendations (`POST /recommend`, ranked in `src/recommend.ts`) and saved surveys (`/surveys`, `/movies`).
- "In theaters" was removed: TMDB found only 2 of the 11 movies showing in Costa Rica (measurement and what it would take to bring it back in the "Cine" section of `docs/recomendacion.md`).
- Pending: the TasteDive test described in `docs/recomendacion.md`.
- Privacy: the app uses no cookies (verified in the browser) and has no analytics. If analytics, ads or third-party content are added, a consent notice is needed before loading them, along with updating `privacyPoints` and the FAQ.
- The Firebase API key is restricted to the app's domains in Google Cloud: a new domain (or a preview URL) must be added there as well as in Firebase's authorized domains.

## Structure

```
index.html            entry HTML (esbuild copies it to dist/)
build.mjs             build and dev server (esbuild; reads .env and injects Firebase with define)
vercel.json           Vercel build and security headers (CSP, nosniff, frame-ancestors…)
scripts/smoke.mjs     smoke test with the vercel.json headers (npm run smoke)
src/
  main.tsx            mounts <App />
  intro.ts            runs in the <head>: decides whether the landing opens with the white curtain, and applies the saved theme
  curtain.ts          lifts that curtain once the page is mounted, and runs it again to change the theme, ignoring clicks meanwhile (markup in index.html, motion in global.css)
  App.tsx             shell: header (nav, My profile, language), current screen, confirmation notices, toast
  auth.ts             session: the functions the app uses; downloads firebase.ts separately so the landing doesn't wait for it
  firebase.ts         Firebase Authentication: Google, email/password, reset, sign out, session listener
  words.ts            splitWords: words with stable keys (animated headlines)
  useGoogleSignIn.ts  Google button hook (loading state and notices), shared by Welcome and Login
  assets/             MiPeli logos (frontend and backend) and, in platforms/, those of the streaming platforms (PNG/JPG, esbuild copies them with a hash to dist/)
  store.ts            global state (screen, answers, session, saved surveys, localStorage persistence, #hash routes)
  api.ts              backend client: timeout for Render's cold start, 429/network/http errors (api.check.ts tests it)
  useRemote.ts        hook to load something from the backend with loading, error and retry
  useFieldErrors.ts   form errors shown under each field, with a shake (rules come from the HTML attributes)
  history.ts          each account's saved surveys (/surveys with the ID token) and movies by id (/movies) to draw them and to reopen one as it was
  i18n.ts             es/en text
  data.tsx            Movie shape (the backend's Candidate), platforms, landing posters, placeholder poster art, contact and FAQ
  survey.ts           survey config (steps, moods, company, what to avoid) and its backend calls: duels, suggestions, search, candidates
  recommend.ts        ranks the backend's candidates: score, reasons and flags per movie (so fine-tuning is instant)
  recommend.eval.ts   quality run with 11 profiles against the API (npm run eval)
  recommend.check.ts  quick check of those rules (npm run check)
  steps/              one file per survey step, plus StepHeader
  screens/            one screen per file (Welcome, Login, Quest, Loading, Results, Shared, Profile, Faq, Contact)
  components/         Button, Reveal, PosterGallery, Movie, PosterWall, RuntimeSlider, ConfirmDialog, Field, SiteNav, Footer, MoviesById, Ambient, Rise, GoogleG,
                      Credits (TMDB, JustWatch and OMDb attributions), DriftWall (React Bits wall, .jsx)
  styles/global.css   design tokens (color, radii, type) and mp-* classes
```

## Project conventions

- I make the commits by hand, in English and with Conventional Commits (`feat(ui): …`, `fix(auth): …`).
- Code written to pass SonarQube: handlers only on native `<button>`s, no JSX inside arrays, no indexes as `key`, no nested ternaries and `Readonly<{…}>` props.
- A single visual system for all screens (same header, typography, cards and buttons).
- The TMDB, JustWatch and OMDb attributions are mandatory and are not removed.
- `graphify-out/` (code graph for navigating the repo) is local and not pushed; refresh it with `graphify update .`.

## Palette (60-30-10 rule)

- **60%** movie-theater background `#0F0F14` (light theme: `#F4F4F4`, with dark text and white cards).
- **30%** text `#F4F4F4`, grays, borders and cards `#1F1F2E`. Selection, focus and progress use the text color.
- **10%** red `#E50914`, only on the primary action button (`.btn-primary`); with white text it reaches 4.8:1 (WCAG AA).

The Google button follows the dark and light themes of the [Sign in with Google brand guidelines](https://developers.google.com/identity/branding-guidelines). Posters keep their colors: they are content, not interface.

## Data credits

TMDB requires showing its logo and the notice "This product uses the TMDB API but is not endorsed or certified by TMDB", plus crediting JustWatch for platform data; OMDb asks to cite its CC BY-NC 4.0 license. All of that is in the Credits section of Contact (`src/components/Credits.tsx`) and, in short form, in the footer of every other screen (`src/components/Footer.tsx`), and **must not be removed** when connecting the backend.

## Author

Andrey Jiménez, advanced Computer Engineering student at the Costa Rica Institute of Technology (TEC). [GitHub](https://github.com/Andreysillo)
