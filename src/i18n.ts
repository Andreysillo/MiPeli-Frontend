// Qué pasa con los resultados que se ven cuando se pide otra ronda: se guardan (con sesión), se pierden (invitado) o no hay resultados (encuesta en curso)
export type Fate = 'survey' | 'saved' | 'unsaved';

const es = {
  langHint: 'Cambiar idioma', toLight: 'Cambiar a modo claro', toDark: 'Cambiar a modo oscuro', navHome: 'Inicio', navContact: 'Contacto', navSignIn: '¡Inicia sesión!',
  google: 'Continuar con Google', guest: 'Entrar como invitado', guestName: 'invitado', faq: 'Preguntas frecuentes',
  continueAs: (user: string) => `Continuar como ${user}`, signOut: 'Cerrar sesión',
  loginTitle: 'Inicia sesión', registerTitle: 'Crea tu cuenta', tabLogin: 'Iniciar sesión', tabRegister: 'Crear cuenta', submitLogin: 'Entrar', submitRegister: 'Crear cuenta',
  nameLabel: 'Nombre', emailLabel: 'Correo electrónico', passwordLabel: 'Contraseña', passwordHint: 'Mínimo 6 caracteres.', showPassword: 'Mostrar contraseña', hidePassword: 'Ocultar contraseña',
  forgot: '¿Olvidaste tu contraseña?', resetTitle: 'Restablece tu contraseña', resetLead: 'Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.', resetSubmit: 'Restablece tu contraseña', resetSentTitle: 'Revisa tu correo', resetSent: 'Si ese correo tiene una cuenta, te enviamos un enlace para cambiar la contraseña.', resetSpam: 'Si no lo ves en unos minutos, revisa tu carpeta de correo no deseado o spam. Llega de noreply@…firebaseapp.com.', backToLogin: 'Volver a iniciar sesión', or: 'o con tu correo',
  authErrors: {
    'auth/invalid-credential': 'Correo o contraseña incorrectos.', 'auth/invalid-email': 'Ese correo no es válido.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.', 'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.', 'auth/network-request-failed': 'No hay conexión. Revisa tu internet e inténtalo de nuevo.',
    'auth/operation-not-allowed': 'El acceso con correo no está habilitado en Firebase.', 'auth/user-disabled': 'Esta cuenta está deshabilitada.',
  },
  fieldErrors: {
    missing: { name: 'Escribe tu nombre.', email: 'Escribe tu correo.', password: 'Escribe tu contraseña.' },
    noAt: 'Al correo le falta el signo @.', badEmail: 'El correo está incompleto. Ejemplo: nombre@correo.com', short: (min: number) => `Usa al menos ${min} caracteres.`,
  },
  loginError: 'No pudimos iniciar sesión con Google. Inténtalo de nuevo.', popupBlocked: 'Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.',
  hi: (user: string) => `Hola, ${user}`,
  restart: 'Reiniciar', startNew: 'Empezar una nueva',
  // Avisos antes de acciones que no se deshacen; `user` es el nombre de quien tiene sesión (null para invitados)
  confirm: {
    signout: {
      title: (user: string | null) => user ? `${user}, ¿seguro que quieres cerrar sesión?` : '¿Seguro que quieres cerrar sesión?',
      text: () => 'Puedes volver en cualquier momento. Tus encuestas guardadas te esperan.', ok: 'Cerrar sesión', cancel: 'Quedarme',
    },
    restart: {
      title: (user: string | null) => user ? `${user}, ¿seguro que quieres empezar de nuevo?` : '¿Seguro que quieres empezar de nuevo?',
      text: (fate: Fate) => ({
        survey: 'Se borran tus respuestas hasta ahora y empiezas de nuevo desde la primera pregunta.',
        saved: 'Empiezas desde la primera pregunta. Estos resultados quedan guardados en Mi perfil.',
        unsaved: 'Empiezas desde la primera pregunta y estos resultados se pierden. Con una cuenta se guardarían.',
      })[fate],
      ok: 'Empezar de nuevo', cancel: 'Cancelar',
    },
    redo: {
      title: (user: string | null) => user ? `${user}, ¿seguro que quieres repetir la encuesta?` : '¿Seguro que quieres repetir la encuesta?',
      text: (fate: Fate) => ({
        survey: 'Vuelves a la primera pregunta con tus respuestas actuales, para cambiarlas.',
        saved: 'Vuelves a la primera pregunta con tus respuestas actuales, para cambiarlas. Estos resultados quedan guardados en Mi perfil.',
        unsaved: 'Vuelves a la primera pregunta con tus respuestas actuales, para cambiarlas. Estos resultados se pierden: con una cuenta se guardarían.',
      })[fate],
      ok: 'Repetir encuesta', cancel: 'Cancelar',
    },
  },

  // Mi perfil: las encuestas guardadas de la cuenta
  surveyTitle: 'Encuesta', resultsTitle: 'Tus películas', sharedTitle: 'Lista compartida', // títulos de la pestaña del navegador
  myProfile: 'Mi perfil', accountKick: 'Tu cuenta', accountLabel: 'Cuenta',
  deleteAccount: 'Borrar mi cuenta', deleteTitle: '¿Borrar tu cuenta?', deleteText: 'Se borran tu cuenta y todas tus encuestas guardadas. No se puede deshacer.',
  deletePassword: 'Escribe tu contraseña para confirmar', deleteGoogle: 'Para confirmar, elige otra vez tu cuenta de Google.', deleteWithGoogle: 'Confirmar con Google y borrar',
  deleteWrongPassword: 'La contraseña no es correcta.', deleteOtherAccount: 'Elegiste otra cuenta de Google. Elige la de esta sesión.',
  deleteFailed: 'No pudimos borrar tu cuenta. Inténtalo de nuevo.', accountDeleted: 'Listo: se borraron tu cuenta y tus encuestas.', cancel: 'Cancelar',
  myRuns: 'Mis encuestas', runsHint: 'Se guardan solas al terminar una. Ábrelas para volver a ver tus recomendaciones.',
  runsLoading: 'Cargando tus encuestas…', runsFailed: 'No pudimos cargar tus encuestas.', runSaveFailed: 'No pudimos guardar el cambio. Revisa tu conexión.',
  runsEmpty: 'Todavía no tienes encuestas guardadas.', runsEmptyHint: 'Cuando termines una, aparecerá aquí. Empieza con “Nueva encuesta”.', runStart: 'Nueva encuesta',
  runOpen: 'Ver resultados', runDelete: 'Borrar', runRename: 'Cambiar nombre', runNameLabel: 'Nombre de la encuesta', runSave: 'Guardar', runCancel: 'Cancelar', runMovies: (n: number) => (n === 1 ? '1 película' : `${n} películas`),
  runConfirm: {
    deleteRun: {
      title: (user: string | null) => user ? `${user}, ¿seguro que quieres borrar esta encuesta?` : '¿Seguro que quieres borrar esta encuesta?',
      text: 'Se elimina de Mi perfil y no se puede recuperar.', ok: 'Borrar', cancel: 'Cancelar',
    },
    openRun: {
      title: (user: string | null) => user ? `${user}, ¿abrir esta encuesta?` : '¿Abrir esta encuesta?',
      text: 'Tienes una encuesta a medias. Si abres esta, la que dejaste a medias se descarta.', ok: 'Abrir', cancel: 'Cancelar',
    },
  },
  // Qué se gana al iniciar sesión: se dice en el login, en los resultados y en el perfil sin sesión
  loginBenefit: 'Con tu cuenta guardas tus encuestas y vuelves a tus resultados cuando quieras.',
  guestNote: 'Como invitado, tus encuestas y resultados no se guardan.',
  saveTitle: 'Guarda tus encuestas y resultados', saveText: 'Con una cuenta, cada encuesta queda en Mi perfil para que vuelvas a verla cuando quieras.', saveCta: 'Iniciar sesión',
  savedNote: 'Guardada en Mi perfil', saveResults: 'Guardar resultados',
  savedOn: (date: string) => `Así quedó el ${date}. Dónde verlas es de hoy.`, recalc: 'Recalcular con lo de hoy',
  snapshotLoading: 'Cargando tu encuesta…', snapshotFailed: 'No pudimos cargar esta encuesta.',

  landing: {
    kicker: 'Recomendador de películas', intro: 'Respondes unas preguntas y te decimos qué ver y en qué plataforma está.',
    headline: ['Tu película', 'de esta noche', 'en dos minutos'], free: 'Gratis y sin crear cuenta.',
    pickTitle: ['Cuarenta minutos eligiendo qué ver', 'Cero minutos viéndolo'],
    sampleNote: 'Un ejemplo de las peliculas recomendadas, personalmente al creador de esta pagina le cuadró mucho :)',
    howLabel: 'Cómo funciona',
    steps: [
      { title: 'Responde', text: 'Tu ánimo, con quién la ves, cuatro duelos entre pósters y tus favoritas.' },
      { title: 'Recibe', text: 'De 1 a 10 películas, cada una con el motivo por el que salió.' },
      { title: 'Mira', text: 'Un toque y se abre la plataforma donde está.' },
    ],
    platformsLabel: 'Dónde verlas', platformsTitle: 'Solo lo que puedes ver hoy',
    platformsText: 'Marcas las plataformas que tienes en Costa Rica y te recomendamos solo de ahí.',
    ctaTitle: ['¿Listo para', 'elegir?'], ctaText: 'Entra con Google, con tu correo o como invitado. Con una cuenta, tus encuestas y resultados se guardan.', cta: '¡Entrémosle!',
    navLabel: 'Secciones', navStart: '¿Le entras a la recomendación?', navResume: '¡Continúa tu encuesta!', navResults: 'Ver mis resultados', menu: 'Menú', menuClose: 'Cerrar',
  },

  stepNames: { mood: 'Ánimo', context: 'Contexto', duel: 'Duelos', favorites: 'Favoritas', platforms: 'Plataformas' },
  stepOf: (i: number, n: number) => `Paso ${i} de ${n}`,
  moodQ: '¿Qué se te antoja esta noche?', moodHint: (max: number) => `Elige hasta ${max}.`,
  moodPick: 'Elegir', moodPicked: 'Elegido',
  moodNames: {
    laugh: { name: 'Reír', hint: 'Algo ligero que me saque una sonrisa.' },
    tension: { name: 'Tensión', hint: 'Que no pueda ni parpadear.' },
    feel: { name: 'Emocionarme', hint: 'Historias de amor que se sienten.' },
    mind: { name: 'Volar la cabeza', hint: 'Ciencia ficción, giros y preguntas grandes.' },
    epic: { name: 'Aventura', hint: 'Acción, mundos nuevos, algo épico.' },
    scare: { name: 'Un buen susto', hint: 'Luces apagadas y volumen alto.' },
    cozy: { name: 'Acurrucarme', hint: 'Cálida, familiar y sin estrés.' },
    real: { name: 'Algo profundo', hint: 'Dramas que te dejan pensando, y a veces llorando.' },
  },
  contextQ: 'Cuéntanos de tu noche', contextHint: 'Todo es opcional: nos ayuda a afinar.',
  timeLabel: '¿Cuánto tiempo tienes?', timeOption: (min: number | null) => (min ? `Hasta ${min} min` : 'Sin límite'),
  timeHint: 'Desliza para poner un máximo.', timeUpTo: (time: string) => `Hasta ${time}`, timeAny: 'Cualquier duración',
  companyLabel: '¿Con quién la ves?', companyNames: { solo: 'Para mí', couple: 'En pareja', friends: 'Con amigos', family: 'En familia' },
  avoidLabel: '¿Qué géneros NO quieres ver?', avoidHint: 'Toca los que quieras dejar fuera: los tachados no saldrán en tus recomendaciones.',
  avoidNone: 'No evitarás nada: te mostraremos de todo.', avoidSome: (list: string) => `Quedan fuera: ${list}.`,
  avoidMax: 'Deja al menos un género sin tachar: si no, no tendríamos qué recomendarte.',
  duelQ: '¿Con cuál te quedas?', duelHint: 'Toca tu favorita.', duelOf: (i: number, n: number) => `Duelo ${i} de ${n}`, duelVs: 'vs', duelSkip: 'No sabría decir', duelBoth: 'Legalmente, ambas', duelsFailed: 'No pudimos cargar los duelos.', skipDuels: 'Saltar los duelos', retry: 'Reintentar', suggestionsFailed: 'No pudimos cargar las sugerencias.',
  favoritesQ: '¿Cuáles son tus favoritas?', favoritesHint: (max: number) => `Agrega hasta ${max}. Si no se te ocurre ninguna, sáltalo.`,
  searchLabel: 'Busca una película', searchPh: 'Escribe un título…', noMatch: 'No encontramos ese título.', searching: 'Buscando…', searchFailed: 'No pudimos buscar ahora. Intenta de nuevo en un momento.', orTap: 'O toca una de estas',
  picked: (n: number) => (n === 1 ? '1 elegida' : `${n} elegidas`), remove: 'Quitar',
  platformsQ: '¿Dónde quieres verla?', platformsHint: 'Marca las que tengas y solo te mostraremos lo que puedas ver. Se guardan para la próxima vez.',
  platformsAny: 'Recomiéndame donde sea', platformsAnyHint: 'Me da igual dónde verla: mándame lo mejor.',
  numMoviesLabel: '¿Cuántas quieres ver?',
  next: 'Siguiente', skip: 'Omitir', seeResult: 'Ver mis resultados', back: 'Atrás',

  loadingTitle: 'Buscando tus películas…', loadingDone: (n: number) => (n === 1 ? 'Listo, encontramos tu película' : `Listo, encontramos ${n} películas`), loadingSteps: ['Analizando tus respuestas', 'Buscando películas parecidas', 'Comprobando dónde verlas'],
  wakingUp: 'Despertando el servidor: puede tardar hasta un minuto.', recFailed: 'No pudimos traer tus recomendaciones', recFailedHint: 'Revisa tu conexión y vuelve a intentarlo.',
  recRate: (s: number) => `Hubo muchas búsquedas seguidas. Vuelve a intentarlo en ${s} segundos.`,

  tonightKick: 'Tu película para esta noche', yourMovies: (n: number) => `Tus ${n} películas para esta noche`,
  because: (list: string, liked?: string) => {
    const extra = liked ? ` y lo que elegiste, como ${liked}` : '';
    return `Según tu ánimo (${list})${extra}.`;
  },
  reasons: {
    director: (ref: string) => `Del mismo director que ${ref}`,
    liked: (ref: string) => `Parecida a ${ref}`,
    mood: (name: string) => `Va con tu ánimo: ${name.toLowerCase()}`,
    platform: (p: string) => `Está en ${p}`,
  },
  flags: { offPlatform: 'Fuera de tus plataformas', overRuntime: 'Dura más de lo que pediste' },
  refineSeen: 'Ya la vi', refineNo: 'No me interesa', refineMore: 'Más como esta',
  refinedSeen: 'Listo, la cambiamos por otra.', refinedNo: 'Anotado, no te la volveremos a mostrar.', refinedMore: 'Anotado: buscaremos más así.',
  noResultsTitle: 'Con esos filtros no encontramos nada', noResultsText: 'Prueba quitando alguna restricción: plataformas, duración o géneros a evitar.', relax: 'Relajar filtros',
  galleryHint: (n: number): string => (n === 1 ? 'Toca el póster para ver su ficha.' : 'Desliza, arrastra o usa las flechas. Toca un póster para ver su ficha.'),
  seeDetails: 'Ver ficha', posterOf: (title: string) => `Ver ficha de ${title}`, prev: 'Anterior', close: 'Cerrar',
  directedBy: 'Dirigida por', starring: 'Reparto', yearL: 'Año', genresL: 'Géneros', watchNow: 'Ver ahora en',
  whereToWatch: 'Puedes verla en:', notStreaming: 'No está en streaming en Costa Rica', openIn: (p: string) => `Ver en ${p} (abre en otra pestaña)`, imdbOf: (n: number) => `Calificación en IMDb: ${n} de 10`, share: 'Compartir',
  moreForYou: 'Más para ti', moreHint: 'Extras que también encajan con tus respuestas.',
  usefulAsk: '¿Te sirvieron las recomendaciones?', useful: 'Sí, me sirvieron', notUseful: 'No mucho', thanksFeedback: 'Gracias, lo tendremos en cuenta.',
  redoTitle: '¿Otra ronda?', redoSame: 'Repetir la encuesta', redoFresh: 'Empezar de cero',

  continueSurvey: 'Continuar encuesta',

  faqTitle: 'Preguntas frecuentes', faqMore: '¿Te quedó otra duda?', faqMoreD: 'Escríbeme y te respondo lo antes posible.', faqWrite: 'Escríbeme', faqKick: 'Ayuda',
  aboutBrand: 'Sobre MiPeli', studioStatement: 'MiPeli es un recomendador de películas. Respondes unas preguntas y te decimos qué ver esta noche, y dónde verlo.',
  contactLabel: 'Escríbeme', creditsLabel: 'Créditos',
  privacyLabel: 'Privacidad y datos',
  privacyPoints: [
    'Si entras con Google, Firebase (de Google) recibe tu nombre, correo y foto de perfil para mantener tu sesión. Si creas una cuenta con correo, guarda tu correo, tu nombre y una versión cifrada de tu contraseña, que MiPeli nunca ve. MiPeli solo usa tu nombre, para saludarte.',
    'Para recomendarte, tus respuestas se envían al servidor de MiPeli, que las usa para buscar películas y no las guarda.',
    'Si contestas “¿Te sirvieron las recomendaciones?”, guardamos tu respuesta con el ánimo, la compañía y las películas de esa encuesta, para mejorar. Es anónima: no lleva tu nombre, tu cuenta ni tu IP.',
    'Si tienes sesión, tus encuestas guardadas (respuestas, películas recomendadas, nombre y fecha) se guardan en el servidor, ligadas a tu cuenta, para que las veas desde cualquier dispositivo. Se conservan las 30 más recientes, y al borrar una en Mi perfil se borra también del servidor.',
    'El servidor corre en Render (Estados Unidos) y las encuestas se guardan en MongoDB Atlas. Tu IP solo se usa, en memoria y durante un minuto, para limitar cuántas peticiones se hacen. Los datos de las películas salen de TMDB, y los pósters se cargan directamente desde TMDB, como cualquier imagen.',
    'No usamos cookies de publicidad ni de seguimiento, y no hay analítica. Para funcionar, MiPeli guarda en tu navegador (almacenamiento local) tu idioma, el modo claro u oscuro, tus plataformas y lo que prefieres evitar; el avance de tu encuesta se guarda solo hasta que cierras la pestaña. Firebase guarda ahí datos técnicos de su servicio y, si inicias sesión, tu sesión. Al entrar con Google, Google puede usar sus propias cookies en su ventana. Si borras los datos del sitio en tu navegador, todo esto desaparece.',
    'Las sugerencias se envían desde tu propia app de correo: MiPeli no las guarda.',
    'No vendemos ni compartimos tus datos, y no los usamos para publicidad.',
  ],
  privacyDelete: 'Puedes borrar tu cuenta desde Mi perfil, y con ella tus encuestas guardadas en el servidor. Si no puedes entrar a tu cuenta, escríbeme a', privacyNote: 'La borro yo, con tus encuestas.',
  colMovies: 'Datos de películas', colProviders: 'Dónde ver', colRatings: 'Calificaciones',
  creditProviders: 'Datos de disponibilidad en plataformas de', creditRatings: 'Notas de IMDb obtenidas con', creditLicense: ', licencia CC BY-NC 4.0.',
  tmdbNotice: 'This product uses the TMDB API but is not endorsed or certified by TMDB.', availability: 'Disponibilidad:',

  footerLabel: 'Pie de página', footerContact: 'Contacto y privacidad',
  aboutKick: 'Sobre el autor', authorName: 'Andrey Jiménez',
  authorBio: 'Estudiante avanzado de Ingeniería en Computación del Tecnológico de Costa Rica (TEC), con una gran pasión por las películas y el software. MiPeli surgió porque, honestamente, no sabía qué peli poner un día con mi mamá. Ahí empezó todo.',
  sugLabel: '¿Alguna sugerencia para MiPeli?', sugPh: 'Escríbela aquí…', send: 'Enviar por correo', sugSubject: 'Sugerencia para MiPeli',

  // Lista que alguien compartió desde sus resultados
  sharedKick: (n: number) => (n === 1 ? 'Te compartieron una película' : `Te compartieron ${n} películas`), sharedLead: 'Mira de qué van y dónde verlas hoy.',
  sharedLoading: 'Cargando la lista…', sharedFailed: 'No pudimos cargar esta lista.', sharedEmpty: 'No encontramos las películas de este enlace.',
  sharedCtaTitle: '¿Quieres las tuyas?', sharedCtaText: 'Respondes unas preguntas y en dos minutos tienes tus propias películas. No necesitas cuenta.', sharedCta: 'Encontrar mis películas',
  listCopied: 'Lista copiada', shareFallback: 'Comparte: ',
};

export type Strings = typeof es;
export type Lang = 'es' | 'en';

const en: Strings = {
  langHint: 'Switch language', toLight: 'Switch to light mode', toDark: 'Switch to dark mode', navHome: 'Home', navContact: 'Contact', navSignIn: 'Sign in!',
  google: 'Continue with Google', guest: 'Continue as guest', guestName: 'guest', faq: 'FAQ',
  continueAs: (user: string) => `Continue as ${user}`, signOut: 'Sign out',
  loginTitle: 'Sign in', registerTitle: 'Create your account', tabLogin: 'Sign in', tabRegister: 'Create account', submitLogin: 'Sign in', submitRegister: 'Create account',
  nameLabel: 'Name', emailLabel: 'Email', passwordLabel: 'Password', passwordHint: 'At least 6 characters.', showPassword: 'Show password', hidePassword: 'Hide password',
  forgot: 'Forgot your password?', resetTitle: 'Reset your password', resetLead: 'Enter your account’s email and we’ll send you a link to create a new password.', resetSubmit: 'Reset your password', resetSentTitle: 'Check your email', resetSent: 'If that email has an account, we sent you a link to reset the password.', resetSpam: 'If you don’t see it in a few minutes, check your junk or spam folder. It comes from noreply@…firebaseapp.com.', backToLogin: 'Back to sign in', or: 'or with your email',
  authErrors: {
    'auth/invalid-credential': 'Wrong email or password.', 'auth/invalid-email': 'That email isn’t valid.',
    'auth/email-already-in-use': 'An account with that email already exists. Try signing in.', 'auth/weak-password': 'The password must be at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.', 'auth/network-request-failed': 'No connection. Check your internet and try again.',
    'auth/operation-not-allowed': 'Email sign-in isn’t enabled in Firebase.', 'auth/user-disabled': 'This account is disabled.',
  },
  fieldErrors: {
    missing: { name: 'Enter your name.', email: 'Enter your email.', password: 'Enter your password.' },
    noAt: 'The email is missing the @ sign.', badEmail: 'The email is incomplete. Example: name@email.com', short: (min: number) => `Use at least ${min} characters.`,
  },
  loginError: 'We couldn’t sign you in with Google. Please try again.', popupBlocked: 'Your browser blocked the Google window. Allow pop-ups and try again.',
  hi: (user: string) => `Hi, ${user}`,
  restart: 'Restart', startNew: 'Start a new one',
  confirm: {
    signout: {
      title: (user: string | null) => user ? `${user}, are you sure you want to sign out?` : 'Are you sure you want to sign out?',
      text: () => 'You can come back any time. Your saved surveys will be waiting.', ok: 'Sign out', cancel: 'Stay signed in',
    },
    restart: {
      title: (user: string | null) => user ? `${user}, are you sure you want to start over?` : 'Are you sure you want to start over?',
      text: (fate: Fate) => ({
        survey: 'Your answers so far are cleared and you start over from the first question.',
        saved: 'You start over from the first question. These results stay saved in My profile.',
        unsaved: 'You start over from the first question and these results are lost. With an account they would be saved.',
      })[fate],
      ok: 'Start over', cancel: 'Cancel',
    },
    redo: {
      title: (user: string | null) => user ? `${user}, are you sure you want to redo the survey?` : 'Are you sure you want to redo the survey?',
      text: (fate: Fate) => ({
        survey: 'You go back to the first question with your current answers, to change them.',
        saved: 'You go back to the first question with your current answers, to change them. These results stay saved in My profile.',
        unsaved: 'You go back to the first question with your current answers, to change them. These results are lost: with an account they would be saved.',
      })[fate],
      ok: 'Redo survey', cancel: 'Cancel',
    },
  },

  // My profile: the account's saved surveys
  surveyTitle: 'Survey', resultsTitle: 'Your movies', sharedTitle: 'Shared list',
  myProfile: 'My profile', accountKick: 'Your account', accountLabel: 'Account',
  deleteAccount: 'Delete my account', deleteTitle: 'Delete your account?', deleteText: 'Your account and all your saved surveys will be deleted. This can’t be undone.',
  deletePassword: 'Enter your password to confirm', deleteGoogle: 'To confirm, choose your Google account again.', deleteWithGoogle: 'Confirm with Google and delete',
  deleteWrongPassword: 'That password isn’t right.', deleteOtherAccount: 'You chose a different Google account. Choose the one you’re signed in with.',
  deleteFailed: 'We couldn’t delete your account. Please try again.', accountDeleted: 'Done: your account and your surveys were deleted.', cancel: 'Cancel',
  myRuns: 'My surveys', runsHint: 'They save themselves when you finish one. Open them to see your recommendations again.',
  runsLoading: 'Loading your surveys…', runsFailed: 'We couldn’t load your surveys.', runSaveFailed: 'We couldn’t save the change. Check your connection.',
  runsEmpty: 'You don’t have any saved surveys yet.', runsEmptyHint: 'When you finish one, it will show up here. Start with “New survey”.', runStart: 'New survey',
  runOpen: 'See results', runDelete: 'Delete', runRename: 'Rename', runNameLabel: 'Survey name', runSave: 'Save', runCancel: 'Cancel', runMovies: (n: number) => (n === 1 ? '1 movie' : `${n} movies`),
  runConfirm: {
    deleteRun: {
      title: (user: string | null) => user ? `${user}, are you sure you want to delete this survey?` : 'Are you sure you want to delete this survey?',
      text: 'It is removed from My profile and can’t be recovered.', ok: 'Delete', cancel: 'Cancel',
    },
    openRun: {
      title: (user: string | null) => user ? `${user}, open this survey?` : 'Open this survey?',
      text: 'You have a survey in progress. If you open this one, the one you left halfway is discarded.', ok: 'Open', cancel: 'Cancel',
    },
  },
  // What signing in gets you: said on the login screen, in the results and on the signed-out profile
  loginBenefit: 'With your account you keep your surveys and come back to your results whenever you like.',
  guestNote: 'As a guest, your surveys and results are not saved.',
  saveTitle: 'Save your surveys and results', saveText: 'With an account, every survey stays in My profile so you can see it again whenever you like.', saveCta: 'Sign in',
  savedNote: 'Saved in My profile', saveResults: 'Save results',
  savedOn: (date: string) => `As it was on ${date}. Where to watch is today’s.`, recalc: 'Recalculate with today’s picks',
  snapshotLoading: 'Loading your survey…', snapshotFailed: 'We couldn’t load this survey.',

  landing: {
    kicker: 'Movie recommender', intro: 'Answer a few questions and we tell you what to watch and where it’s streaming.',
    headline: ['Your movie', 'for tonight', 'in two minutes'], free: 'Free, no account needed.',
    pickTitle: ['Forty minutes choosing what to watch', 'Zero minutes watching it'],
    sampleNote: 'An example of the recommended movies. The creator of this page personally enjoyed it a lot :)',
    howLabel: 'How it works',
    steps: [
      { title: 'Answer', text: 'Your mood, who you’re with, four poster duels and your favorites.' },
      { title: 'Get', text: 'From 1 to 10 movies, each with the reason it was picked.' },
      { title: 'Watch', text: 'One tap opens the platform that has it.' },
    ],
    platformsLabel: 'Where to watch', platformsTitle: 'Only what you can watch today',
    platformsText: 'Mark the platforms you have in Costa Rica and we only recommend from those.',
    ctaTitle: ['Ready to', 'choose?'], ctaText: 'Sign in with Google, with your email or as a guest. With an account, your surveys and results are saved.', cta: 'Let’s go!',
    navLabel: 'Sections', navStart: 'Up for a recommendation?', navResume: 'Continue your survey!', navResults: 'See my results', menu: 'Menu', menuClose: 'Close',
  },

  stepNames: { mood: 'Mood', context: 'Context', duel: 'Duels', favorites: 'Favorites', platforms: 'Platforms' },
  stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
  moodQ: 'What are you in the mood for tonight?', moodHint: (max: number) => `Pick up to ${max}.`,
  moodPick: 'Pick', moodPicked: 'Picked',
  moodNames: {
    laugh: { name: 'Laugh', hint: 'Something light that makes me smile.' },
    tension: { name: 'Tension', hint: 'Can’t even blink.' },
    feel: { name: 'Feel something', hint: 'Love stories that hit.' },
    mind: { name: 'Blow my mind', hint: 'Sci-fi, twists and big questions.' },
    epic: { name: 'Adventure', hint: 'Action, new worlds, something epic.' },
    scare: { name: 'A good scare', hint: 'Lights off, volume up.' },
    cozy: { name: 'Cozy up', hint: 'Warm, family-friendly, no stress.' },
    real: { name: 'Something deep', hint: 'Dramas that stay with you, and sometimes make you cry.' },
  },
  contextQ: 'Tell us about your night', contextHint: 'Everything is optional: it helps us fine-tune.',
  timeLabel: 'How much time do you have?', timeOption: (min: number | null) => (min ? `Up to ${min} min` : 'No limit'),
  timeHint: 'Slide to set a maximum.', timeUpTo: (time: string) => `Up to ${time}`, timeAny: 'Any length',
  companyLabel: 'Who are you watching with?', companyNames: { solo: 'Just me', couple: 'As a couple', friends: 'With friends', family: 'With family' },
  avoidLabel: 'Which genres do you NOT want to see?', avoidHint: 'Tap the ones to leave out: crossed-out genres won’t appear in your recommendations.',
  avoidNone: 'Nothing is excluded: we’ll show you everything.', avoidSome: (list: string) => `Left out: ${list}.`,
  avoidMax: 'Leave at least one genre uncrossed: otherwise we’d have nothing to recommend.',
  duelQ: 'Which one do you pick?', duelHint: 'Tap your favorite.', duelOf: (i: number, n: number) => `Duel ${i} of ${n}`, duelVs: 'vs', duelSkip: 'I couldn’t say', duelBoth: 'To be honest, both', duelsFailed: 'We couldn’t load the duels.', skipDuels: 'Skip the duels', retry: 'Try again', suggestionsFailed: 'We couldn’t load the suggestions.',
  favoritesQ: 'What are your favorites?', favoritesHint: (max: number) => `Add up to ${max}. If none comes to mind, skip it.`,
  searchLabel: 'Search for a movie', searchPh: 'Type a title…', noMatch: 'We couldn’t find that title.', searching: 'Searching…', searchFailed: 'We couldn’t search right now. Try again in a moment.', orTap: 'Or tap one of these',
  picked: (n: number) => `${n} picked`, remove: 'Remove',
  platformsQ: 'Where do you want to watch it?', platformsHint: 'Pick the ones you have and we’ll only show what you can watch. They’re saved for next time.',
  platformsAny: 'Recommend me anywhere', platformsAnyHint: 'I don’t mind where I watch it: just send me the best.',
  numMoviesLabel: 'How many do you want?',
  next: 'Next', skip: 'Skip', seeResult: 'See my results', back: 'Back',

  loadingTitle: 'Finding your movies…', loadingDone: (n: number) => (n === 1 ? 'Done, we found your movie' : `Done, we found ${n} movies`), loadingSteps: ['Analyzing your answers', 'Finding similar movies', 'Checking where to watch'],
  wakingUp: 'Waking up the server: this can take up to a minute.', recFailed: 'We couldn’t get your recommendations', recFailedHint: 'Check your connection and try again.',
  recRate: (s: number) => `Too many searches in a row. Try again in ${s} seconds.`,

  tonightKick: 'Your movie for tonight', yourMovies: (n: number) => `Your ${n} movies for tonight`,
  because: (list: string, liked?: string) => {
    const extra = liked ? ` and what you picked, like ${liked}` : '';
    return `Based on your mood (${list})${extra}.`;
  },
  reasons: {
    director: (ref: string) => `From the director of ${ref}`,
    liked: (ref: string) => `Similar to ${ref}`,
    mood: (name: string) => `Fits your mood: ${name.toLowerCase()}`,
    platform: (p: string) => `On ${p}`,
  },
  flags: { offPlatform: 'Outside your platforms', overRuntime: 'Longer than you asked' },
  refineSeen: 'Already seen it', refineNo: 'Not interested', refineMore: 'More like this',
  refinedSeen: 'Done, we swapped it for another one.', refinedNo: 'Noted, we won’t show it again.', refinedMore: 'Noted: we’ll look for more like it.',
  noResultsTitle: 'We found nothing with those filters', noResultsText: 'Try removing a restriction: platforms, runtime or genres to avoid.', relax: 'Relax filters',
  galleryHint: (n: number) => (n === 1 ? 'Tap the poster to see its details.' : 'Swipe, drag or use the arrows. Tap a poster to see its details.'),
  seeDetails: 'View details', posterOf: (title: string) => `View details for ${title}`, prev: 'Previous', close: 'Close',
  directedBy: 'Directed by', starring: 'Starring', yearL: 'Year', genresL: 'Genres', watchNow: 'Watch now on',
  whereToWatch: 'You can watch it on:', notStreaming: 'Not streaming in Costa Rica', openIn: (p: string) => `Watch on ${p} (opens in a new tab)`, imdbOf: (n: number) => `IMDb rating: ${n} out of 10`, share: 'Share',
  moreForYou: 'More for you', moreHint: 'Extras that also fit your answers.',
  usefulAsk: 'Were the recommendations useful?', useful: 'Yes, they helped', notUseful: 'Not really', thanksFeedback: 'Thanks, we’ll keep it in mind.',
  redoTitle: 'Another round?', redoSame: 'Redo the survey', redoFresh: 'Start from scratch',

  continueSurvey: 'Continue survey',

  faqTitle: 'Frequently asked questions', faqMore: 'Still have a question?', faqMoreD: 'Write me and I’ll get back to you soon.', faqWrite: 'Write to me', faqKick: 'Help',
  aboutBrand: 'About MiPeli', studioStatement: 'MiPeli is a movie recommender. Answer a few questions and we tell you what to watch tonight, and where to stream it.',
  contactLabel: 'Get in touch', creditsLabel: 'Credits',
  privacyLabel: 'Privacy and data',
  privacyPoints: [
    'If you sign in with Google, Firebase (by Google) receives your name, email and profile photo to keep you signed in. If you create an account with email, it stores your email, your name and an encrypted version of your password, which MiPeli never sees. MiPeli only uses your name, to greet you.',
    'To recommend movies, your answers are sent to MiPeli’s server, which uses them to search and doesn’t store them.',
    'If you answer “Were the recommendations useful?”, we store your answer with the mood, the company and the movies of that survey, to improve. It is anonymous: it doesn’t carry your name, your account or your IP.',
    'If you are signed in, your saved surveys (answers, recommended movies, name and date) are stored on the server, tied to your account, so you can see them from any device. The 30 most recent are kept, and deleting one in My profile deletes it from the server too.',
    'The server runs on Render (United States) and surveys are stored in MongoDB Atlas. Your IP is only used, in memory and for one minute, to limit how many requests are made. Movie data comes from TMDB, and posters load straight from TMDB, like any image.',
    'We don’t use advertising or tracking cookies, and there is no analytics. To work, MiPeli keeps your language, light or dark mode, your platforms and what you prefer to avoid in your browser (local storage); your survey progress is kept only until you close the tab. Firebase keeps technical data of its service there and, if you sign in, your session. When you sign in with Google, Google may use its own cookies in its window. If you clear the site’s data in your browser, all of this disappears.',
    'Suggestions are sent from your own email app: MiPeli doesn’t store them.',
    'We don’t sell or share your data, and we don’t use it for advertising.',
  ],
  privacyDelete: 'You can delete your account from My profile, which also deletes your saved surveys on the server. If you can’t sign in, write to me at', privacyNote: 'I’ll delete it for you, surveys included.',
  colMovies: 'Movie data', colProviders: 'Where to watch', colRatings: 'Ratings',
  creditProviders: 'Streaming availability data from', creditRatings: 'IMDb scores fetched with', creditLicense: ', CC BY-NC 4.0 license.',
  tmdbNotice: 'This product uses the TMDB API but is not endorsed or certified by TMDB.', availability: 'Availability:',

  footerLabel: 'Footer', footerContact: 'Contact and privacy',
  aboutKick: 'About the author', authorName: 'Andrey Jiménez',
  authorBio: 'Advanced Computer Engineering student at the Costa Rica Institute of Technology (TEC), with a deep passion for film and software. MiPeli is born out of the simple need to decide what movie to watch one evening with my mom, and that’s how it all started.',
  sugLabel: 'Any suggestion for MiPeli?', sugPh: 'Write it here…', send: 'Send by email', sugSubject: 'Suggestion for MiPeli',

  sharedKick: (n: number) => (n === 1 ? 'Someone shared a movie with you' : `Someone shared ${n} movies with you`), sharedLead: 'See what they’re about and where to watch them today.',
  sharedLoading: 'Loading the list…', sharedFailed: 'We couldn’t load this list.', sharedEmpty: 'We couldn’t find the movies in this link.',
  sharedCtaTitle: 'Want your own?', sharedCtaText: 'Answer a few questions and get your own movies in two minutes. No account needed.', sharedCta: 'Find my movies',
  listCopied: 'List copied', shareFallback: 'Share: ',
};

export const L: Record<Lang, Strings> = { es, en };
