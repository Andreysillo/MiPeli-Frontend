# Cómo recomienda MiPeli: contrato con el backend

El backend ([MiPeli-Backend](https://github.com/Andreysillo/MiPeli-Backend)) entrega las candidatas con TMDB y OMDb, y el frontend las ordena con `src/recommend.ts`. Este documento fija qué manda el frontend, qué devuelve el backend y cómo se arma con TMDB (base) y TasteDive (refuerzo opcional, sin hacer). Arquitectura y caché: sección 0. Cómo quedó conectado el frontend: sección 9.

## 0. Arquitectura mixta y caché

**Reparto (decidido):** el backend (FastAPI en Render, MongoDB Atlas) consulta TMDB, OMDb y, opcionalmente, TasteDive, y entrega **hasta 60 candidatas con todos sus datos**. El **puntaje, las razones y las marcas se quedan en el frontend** (`src/recommend.ts`): así afinar ("más como esta", "ya la vi") responde al instante sin otra llamada. Esto reemplaza lo que decía la sección 3 sobre calcular el puntaje en el backend: los pesos de esa sección son los de `recommend.ts`.

**Endpoints** (en `https://mipeli-api.onrender.com`; detalle en el README del backend):

| Endpoint | Acceso | Límite por IP |
|---|---|---|
| `POST /recommend` | Público, para que los invitados también reciban recomendaciones | 10 por minuto |
| `GET /search?q=&lang=` | Público | 60 por minuto |
| `GET /survey/duels?lang=&moods=&company=&avoid=&seed=`, `GET /survey/suggestions?lang=&seed=` | Público | 30 por minuto |
| `GET /movies?ids=&lang=&watch=` (hasta 50 ids, 10 con `watch=true`; sección 8) | Público | 30 por minuto |
| `GET`, `POST /surveys`, `PATCH`, `DELETE /surveys/{id}` (sección 8) | `Authorization: Bearer <idToken>` | |
| `POST /feedback` ("¿Te sirvieron las recomendaciones?"; sección 9) | Público y anónimo | 10 por minuto |
| `GET /health`, `GET /health/db` | Público (Render y el monitor externo) | |

Al pasar el límite responde `429` con `Retry-After` (expuesto por CORS): el frontend dice cuántos segundos esperar y no reintenta solo. El plan gratis de Render duerme la API tras 15 minutos sin uso y la primera llamada tarda ~30 s en despertarla; un monitor externo llama a `/health/db` para mantenerla despierta, y el frontend igual espera hasta 45 s y avisa a los 8 s que el servidor está despertando.

**Caché con vencimiento (no catálogo permanente):** el dato se pide a la API la primera vez, se guarda en Mongo con `fetched_at` y se sirve local hasta que vence. El vencimiento es **blando**: si el dato está viejo se vuelve a pedir y, si la API falla, se sirve la copia vieja. Un índice TTL de 90 días solo limpia lo abandonado.

| Dato | Vence a las |
|---|---|
| Detalle de la película (reparto, director, póster, títulos y sinopsis en es y en) | 30 días |
| Nota de IMDb (OMDb) | 14 días |
| Plataformas de cada película en CR y lista de proveedores | 12 h |
| Recomendaciones por ancla, `discover` y búsquedas | 12 h |
| Cruces nombre → id de TasteDive (si se agrega) | 30 días |

**Plataformas del usuario:** la encuesta abre con ellas (paso 1). "Recomiéndame donde sea" es la lista vacía (`ownedPlatforms = []`) y significa sin filtro de plataforma. Se eligen solo al empezar: los resultados ya no las cambian, así las encuestas guardadas no dependen de cambios posteriores.

## 1. Qué manda el frontend (`Answers` en `src/recommend.ts`)

| Campo | Qué es | De dónde sale | Cómo se usa en TMDB |
|---|---|---|---|
| `moods[]` | Hasta 2 sensaciones: `laugh`, `tension`, `feel`, `mind`, `epic`, `scare`, `cozy`, `real` | Paso 1 | Suben el puntaje; se traducen a `with_genres` (OR con `\|`) y `with_keywords`. La traducción vive en el backend (config), no en el frontend |
| `maxRuntime` | Minutos máximos o `null` | Paso 2 | `with_runtime.lte` |
| `company` | `solo`, `couple`, `friends`, `family` | Paso 2 | `family` excluye terror, thriller y crimen (`without_genres`); las demás suman géneros. `family` pide además clasificación de G a PG-13 (EE. UU.). Con `scare` no cuenta: solo sale terror |
| `avoid[]` | Géneros a evitar | Paso 2 (se guarda) | `without_genres`, salvo los que pide el ánimo: no se ofrecen y, si estaban guardados, no cuentan |
| `duelPicks[]` | Ganadoras de los duelos (una por duelo, las dos con "Legalmente, ambas" o ninguna) | Paso 4 | Anclas de peso 0,4 (si son más de 4, se reparten el peso de 4); para TMDB /recommendations solo completan hasta 3 anclas con las favoritas |
| `liked[]` | Favoritas escritas o tocadas (máx. 3) | Paso 4 | Anclas de peso 1 |
| `boosted[]` | "Más como esta" desde los resultados | Afinar | Anclas de peso 0,8; la película sigue en la lista |
| `seen[]`, `disliked[]` | "Ya la vi", "No me interesa" | Afinar | Se excluyen |
| `ownedPlatforms[]` | Plataformas de streaming del usuario (se guardan). Vacía = "Recomiéndame donde sea" | Paso 1 | `watch_region=CR`, `with_watch_providers` (ids separados por `\|`) y `with_watch_monetization_types=flatrate` |

Las películas se identifican por id de TMDB: `liked`, `duelPicks`, `boosted`, `seen` y `disliked` son listas de ids **como texto** (`"496243"`), los mismos que devuelven `/search` y `/survey/*`.

`POST /recommend` recibe `{ answers, ownedPlatforms, lang }`: `answers` es `Answers` sin `ownedPlatforms`, que va aparte porque no se guarda con la encuesta; `lang` es `es` o `en` y decide el idioma de títulos y sinopsis.

## 2. Qué debe devolver

`POST /recommend` devuelve **hasta 60 candidatas** (`Candidate`; con filtros normales, unas 30), con la forma de `Movie` de `src/data.tsx` y estos cambios:

- `id`: id de TMDB (número). Es lo que se manda de vuelta en `liked`, `boosted`, etc.
- `poster`: URL completa en `image.tmdb.org` (o `null`); reemplaza a `color` y a `poster()`.
- `title` y `overview` en el idioma pedido; `director` une a todos los directores ("Joel Coen y Ethan Coen").
- `genres`: siempre los nombres en español de `src/data.tsx`; el frontend los traduce como hoy.
- `imdbId` e `imdb` (nota de IMDb o `null` si OMDb no la tiene o está caído).
- `collection` (la saga en TMDB) y `votes` (votos en TMDB, cuán conocida es), o `null`; `tags`: las keywords de TMDB que importan, hoy `christmas` y `superhero` (vienen en el mismo detalle, `append_to_response=keywords`).
- `platforms`: nombres de `src/data.tsx` de las plataformas de streaming donde está en CR.
- `viaAnchors`: ids de las anclas que la recomendaron, para la razón `liked`.

El backend ya aplica los filtros duros: excluye anclas, vistas y descartadas, quita los géneros evitados o prohibidos por la compañía, y deja fuera lo que dura más que `maxRuntime` o no está en las plataformas elegidas. Por eso, con backend, `flags` casi nunca se va a activar.

El frontend las puntúa y las ordena (`recommend.ts`); de ahí salen `Rec` = `Movie` más:

- `reasons`: hasta 2 de `{ kind: 'director' | 'liked' | 'mood' | 'platform', ref }`. `ref` es el título de la película ancla, la clave del mood o el nombre de la plataforma.
- `flags`: `offPlatform` (no está en las plataformas del usuario) y `overRuntime` (dura más de `maxRuntime`).

Orden: primero las que cumplen todas las restricciones (sin `flags`), cada grupo por puntaje. Las que incumplen solo salen si no alcanzan las que sí cumplen, y siempre marcadas.

Además: los duelos, las sugerencias de favoritas y la búsqueda de títulos. Los da el backend: `GET /survey/duels` devuelve hasta 4 pares `[Candidate, Candidate]` armados con lo ya contestado (ánimo, compañía, lo que evita): películas muy conocidas de cada ánimo (3000 votos o más, nota 7 o más), sin superhéroes (`without_keywords`), emparejadas al azar con la que menos géneros comparte y una sola por saga, así cambian en cada encuesta (sin ánimo, los 4 fijos de `app/catalog.py`). `GET /survey/suggestions` da 12 `Candidate` al azar, una de cada grupo de una lista curada (con la misma `seed`, las mismas); `GET /search` devuelve hasta 8 `{ id, title, year, poster }`, ordenados por número de votos, buscando en español y en inglés.

## 3. Algoritmo propuesto (solo TMDB)

> Los pasos 1, 2 y 7 los hace el backend (candidatas y detalle). Los pasos 3 y 4 (puntaje y diversidad) corren en el frontend con `recommend.ts`; el backend solo entrega los datos que necesitan.

1. **Candidatas**, unión sin repetidas y sin las ya vistas, descartadas o elegidas:
   - `GET /3/movie/{id}/recommendations` de cada ancla (máx. 5 anclas; una ancla pesa más si es favorita). Una película recomendada desde varias anclas puntúa más (cuenta de coincidencias). Con el mismo piso de calidad que discover: 300 votos y nota 6,3 (1.500 votos si se estrenó en los últimos dos años, porque los estrenos llegan con notas infladas), y 70 minutos o más (ni cortos ni especiales).
   - Las de los directores de las favoritas: `GET /3/movie/{id}/credits` (30 días en caché) y `GET /3/person/{id}/movie_credits`, las 8 más votadas de cada director que pasan el piso de calidad.
   - `GET /3/discover/movie` con los filtros de arriba más un piso de calidad (`vote_count.gte` ≈ 300 y `vote_average.gte` ≈ 6,3), 1 o 2 páginas, `sort_by=popularity.desc` o `vote_average.desc`. Si entre los géneros pedidos está Animación ("acurrucarme"), una tanda más sin animación, para que haya de imagen real.
   - `/similar` solo como relleno: según la comunidad usa géneros y keywords y es más ruidoso (no es una garantía oficial; validar con pruebas).
2. **Detalle** de las primeras 60, 8 a la vez: `GET /3/movie/{id}?append_to_response=credits,translations` (30 días en caché) y `watch/providers` aparte (12 h). Las plataformas se revisan antes del detalle, para no pedirlo de lo que se va a descartar.
3. **Puntaje** (en `recommend.ts`): nota/10 (6,5 si no tiene), + 1,6 por cada género del mood (máx. 2), + afinidad con las anclas (género Jaccard × 1,5, mismo director +1,5, reparto compartido +0,5, época ±8 años +0,3, mismo país que no sea EE. UU. +0,8, +1 si TMDB la recomendó desde esa ancla según `viaAnchors`; tope 4), + 0,5 por género que suma la compañía, − 1,5 si es de antes de 1970 y no es un clásico (IMDb 8,2 o más), salvo que alguna favorita sea de esa época, y − 1,5 si es navideña o de superhéroes y ninguna favorita lo es (las navideñas no bajan con "acurrucarme" ni en familia). Con keywords y reparto reales, la afinidad mejora (Jaccard de keywords).
4. **Diversidad y directores** (`spread` y `withDirectors` en `recommend.ts`): como mucho 2 del mismo director y 1 por saga arriba (la saga es la colección de TMDB, `collection`, o sale del título si no tiene); las demás bajan al final, igual que las de IMDb menor a 6,5 y, si alguna favorita es de imagen real, las animadas pasadas las 6. Nada de la saga de una ganadora de los duelos (probablemente ya la vio). Y siempre algunas de los directores de las favoritas: la mejor de cada uno que comparta algún género con su favorita y vaya con el ánimo (con "feel", romance; con "cozy", animación o familia; si no, algún género del ánimo) entra como 3.ª, 6.ª y 9.ª (o queda donde estaba si iba más arriba). Si en el top 10 todas son muy conocidas (2.000 votos o más en TMDB, `votes`), la mejor poco conocida con IMDb 7,3 o más entra como 10.ª.
5. **Respuesta**: las N pedidas más unos extras, con `reasons` y `flags`, y la nota de IMDb solo de las que se devuelven (OMDb por `imdb_id`).
6. **Presupuesto**: ≈ 5 recomendaciones + 2 discover + ≤ 30 detalles ≈ 40 llamadas por encuesta, muchas menos con caché. TMDB no publica un límite fijo (hoy ≈ 40-50 req/s y puede cambiar): reintentar con espera ante `429`.
7. **Idioma y región**: `language=es-MX` o `en-US` según el idioma de la interfaz; géneros con `GET /3/genre/movie/list?language=es`; plataformas de `GET /3/watch/providers/movie?watch_region=CR` (cruzar por nombre con `platforms` en `src/data.tsx`).

## 4. TasteDive (opcional, después)

**Qué aporta**: con varios títulos que le gustan, `GET https://tastedive.com/api/similar?q=movie:Oldboy,movie:Parasite&type=movies&limit=20&k=KEY` devuelve similares que mezclan gustos de distintos géneros (`Similar.Results[].Name/Type`; `info=1` agrega teaser, Wikipedia y YouTube). Complementa a `/recommendations`, que va película por película.

**Qué no hace**: solo devuelve nombres (sin id, póster ni año) y no filtra por plataforma, duración ni año.

**Cómo usarlo**:
- Solo desde el backend (la key es secreta). Llamarlo con las anclas (`liked` + `duelPicks`) y sumar sus resultados a las candidatas.
- Convertir cada nombre a TMDB: `GET /3/search/movie?query=<nombre>`; quedarse con el que coincide exacto (sin mayúsculas) y tiene más popularidad; descartar si es ambiguo. Cachear el cruce nombre → id.
- Tratarlo como un bono en el puntaje (por su posición en la lista), nunca como filtro.
- Corte de circuito: si responde `429`, falla o tarda más de ~2 s, seguir sin él (el resultado es el de la sección 3).

**Límites y riesgos**: key gratis con 300 solicitudes por hora; API "legacy" desde que TasteDive se unió a Qloo (2019), sigue activa sin fecha pública de cierre. **Términos de uso comerciales sin verificar** (su página dio 403 al revisarla): leerlos en https://tastedive.com/read/api antes de depender de él.

**Decidir si se queda** con una prueba corta: 10 perfiles de 3 favoritas; para cada uno comparar A (solo TMDB) contra B (TMDB + TasteDive) en: porcentaje disponible en CR en las plataformas del perfil, solapamiento y relevancia puntuada a mano de 1 a 5. Se queda si B mejora la relevancia media en ≥ 0,5 y el cruce de nombres falla en menos del 5 %.

## 5. Datos, claves y atribuciones

- La key de TMDB (y la de TasteDive y OMDb) viven solo en el backend, nunca en el bundle.
- La CSP de `vercel.json` abre el host de imágenes de TMDB en `img-src` (`https://image.tmdb.org`) y la URL de la API en `connect-src`. Si cambia alguno, hay que actualizarla o el navegador bloquea pósters y llamadas.
- TMDB es gratis para uso no comercial con atribución (logo y aviso en Contacto, ya puestos); si MiPeli llega a generar ingresos hace falta licencia comercial.
- Las plataformas vienen de TMDB `watch/providers` y exigen atribuir a **JustWatch**; las notas de IMDb vienen de OMDb (CC BY-NC 4.0). Ambas atribuciones ya están en `src/components/Credits.tsx`, en el pie de página y en la ficha.
- El texto de privacidad (FAQ y Contacto) dice qué guarda el servidor: las encuestas de quien tiene sesión, no las respuestas de una recomendación. Si eso cambia, hay que actualizarlo.

## 6. Qué reemplazó qué en el frontend

| Antes (demo) | Ahora |
|---|---|
| `recommend()` sobre `catalog` | `recommend()` sobre las candidatas de `POST /recommend` (`loadCandidates` en `src/survey.ts`) |
| Búsqueda local | `searchMovies()` llama a `GET /search?q=` (TMDB `/search/movie`) |
| `duels`, `suggestions` en `src/survey.ts` | `loadDuels` y `loadSuggestions`: `GET /survey/duels` y `GET /survey/suggestions` |
| `catalog` en `src/data.tsx` | Eliminado. El póster es la imagen de TMDB (`posterOf` dibuja uno de reemplazo si falta) y la portada usa una lista fija de pósters (`showcase`) |
| `npm run check` sobre `catalog` | Sigue (el puntaje está en el frontend), con candidatas de muestra propias. Los filtros tienen pruebas en el backend |
| Marcas `'Cine'` en `catalog` | Eliminadas: TMDB no sirve para saber qué está en cartelera en CR (sección 7) |
| `loadRuns` y `storeRuns` (localStorage) en `src/history.ts` | `fetchRuns`, `saveRemote`, `renameRemote` y `deleteRemote` sobre `/surveys` (sección 8) |

## 7. Cine: se quitó

MiPeli tuvo "En cines" como una plataforma más: el backend marcaba `'Cine'` en las películas con estreno de tipo 2 o 3 (limitado o en cines) para `CR` en los últimos 45 días según TMDB (`discover/movie?region=CR&with_release_type=2|3` y `release_dates`). Antes de depender de eso se comparó con la cartelera real, y se quitó de la app y del backend.

**Medición del 25 de diciembre de 2026.** Se leyeron Cinépolis, CCM, Nova y Cine Magaly; Cinemark no se dejó leer. Había 11 películas en cartelera, sin contar preventas: 8 en las cadenas grandes y 3 de autor en Magaly.

| Regla | Encuentra de las 11 | Marca en total | De esas, no vistas en ninguna cartelera |
|---|---|---|---|
| Estreno en CR, 45 días (la que se usaba) | 2 (18 %) | 7 | 5 |
| CR, o estreno en 2 de MX/GT/PA/US, 60 días | 8 (73 %) | 38 | 30 |
| CR o Guatemala, 60 días | 8 | 47 | 39 |
| CR o México, 60 días | 8 | 129 | 121 |

**Por qué no alcanza:** TMDB casi no tiene fechas de estreno para Costa Rica. Avengers: Doomsday, Hechizo, Ebenezer o Amanecer en la cosecha tienen fecha en México, Guatemala, Panamá y Estados Unidos, pero no en CR. Usar países vecinos sube la cobertura, pero marca "En cines" en unas 3 de cada 4 películas que no están en cartelera, y un "En cines" falso es peor que no decir nada. Con 18 % no se llegaba al mínimo de ~70 % que se había fijado, y otra semana de medición no lo cambia: faltan los datos, no es cuestión de fechas.

**Para volver a ponerlo** hace falta una fuente de cartelera de Costa Rica que cubra a las cadenas grandes, con permiso de uso y sin scraping. Con esa fuente, se vuelve a medir con la misma tabla antes de mostrar la marca. Una preferencia `Cine` guardada en el navegador se descarta al cargar (`store.ts`), y el backend ignora `Cine` si un cliente viejo lo manda.

## 8. Encuestas guardadas (Mi perfil)

Cada cuenta guarda hasta 30 encuestas en el backend (MongoDB Atlas; al pasar el tope se borra la más antigua). Cada una es `{ id, at, name?, titles, answers }`: `answers` son las señales de la sección 1 (menos `ownedPlatforms`, que es preferencia de hoy) más `numMovies`, `titles` es una foto de lo recomendado (ids de TMDB) y `name` es el nombre que le puso el usuario (hasta 50 caracteres; sin él se muestra el ánimo elegido). Se crea al llegar a resultados y se actualiza al afinar. Al reabrirla se ven las películas que se recomendaron ese día, en su orden, con dónde verlas y la nota de hoy. "Recalcular con lo de hoy" (o afinar desde ahí) restaura las respuestas, pide candidatas nuevas y actualiza esa misma encuesta.

- `GET /surveys` (más recientes primero), `POST /surveys` (crea o actualiza por `id`; sin `name` conserva el que tenía), `PATCH /surveys/{id}` (solo `name`; vacío lo quita), `DELETE /surveys/{id}` y `DELETE /surveys` (todas las de la cuenta).
- Autenticación con `Authorization: Bearer <idToken>`; el backend lo verifica con Firebase Admin y usa el `uid` del token como dueño.
- El frontend no guarda nada hasta que llegan las encuestas de la cuenta, para no pisarlas (así funciona guardar desde los resultados de un invitado que inicia sesión). Si un guardado falla, avisa.
- `GET /movies?ids=` da los datos de esos ids: el perfil pide en una tanda las miniaturas de todas las tarjetas, y al reabrir una encuesta se piden sus elegidas (el título de la película ancla). Con `watch=true` agrega las plataformas en CR y la nota: así se dibuja lo recomendado de una encuesta reabierta. Las razones ("Parecida a…") no se guardan, así que la foto no las muestra.
- Las encuestas que se guardaban en el navegador se borran al cargar, y las que tenían títulos de la demo en vez de ids se descartan (no se migraron).
- **Borrar la cuenta** (Mi perfil): Firebase exige haber entrado hace poco, así que primero se confirma con la contraseña o eligiendo otra vez la cuenta de Google. Después se llama a `DELETE /surveys` y, solo si funcionó, se borra el usuario de Firebase desde el navegador (`deleteUser`). El backend no necesita credenciales de Firebase Admin para esto. Si falla el último paso, las encuestas ya no están y reintentar solo borra el usuario.

## 9. Cómo quedó conectado el frontend

- **Cliente:** `src/api.ts` (timeout de 45 s por el arranque en frío; errores `rate`, `network` y `http`). La URL sale de `API_URL` en `.env`; vacía, la de producción.
- **Búsqueda:** espera 300 ms después de la última tecla y cancela la llamada anterior (`AbortController`), para no llegar al límite de 60 por minuto.
- **Duelos y sugerencias:** las sugerencias se piden al abrir la encuesta: 12 al azar, una de cada grupo de `app/catalog.py`, otras en cada encuesta (misma semilla que los duelos); los duelos al terminar el contexto, con esas respuestas y una semilla nueva por encuesta (si después cambia el ánimo, los duelos empiezan de cero); con huecos de póster mientras cargan y un error con "Reintentar" (los duelos también se pueden saltar).
- **Recomendación:** la pantalla de carga espera `POST /recommend` (y al menos la animación). Las candidatas se guardan en memoria por idioma y filtros: afinar reordena sin llamar; cambiar el idioma o un filtro vuelve a pedir. Con `429` dice cuánto esperar; si la API no responde, "Reintentar".
- **Sin plataformas en CR:** con "Recomiéndame donde sea" muchas candidatas llegan con `platforms = []`; la ficha dice "No está en streaming en Costa Rica".
- **Valoración:** `POST /feedback` con `{ id, useful, movies, moods, company }`. El `id` es un UUID nuevo por encuesta, y repetirlo reemplaza la respuesta anterior. No lleva cuenta ni token. Si falla, el botón se desmarca y se avisa. En una encuesta guardada no se pregunta.
- **Compartir:** el enlace es `#lista-<id>-<id>…` (hasta 10 ids de TMDB) y abre `screens/Shared.tsx`, que pide `GET /movies?watch=true`. No lleva las respuestas de quien comparte.
- **Encuestas guardadas:** `/surveys` y `/movies` (sección 8). La privacidad de FAQ y Contacto ya lo cuenta.
