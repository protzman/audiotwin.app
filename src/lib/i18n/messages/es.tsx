/** Spanish (informal "tú", with Latin American "ustedes" for "you two"). Keys mirror en.tsx. */
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Messages } from "@/lib/i18n";

const es: Messages = {
  common: {
    tryAgain: "Reintentar",
    cancel: "Cancelar",
    deleting: "Borrando…",
    saving: "Guardando…",
    loading: "Cargando…",
    close: "Cerrar",
    howMatchingWorks: "Cómo funciona el emparejamiento",
    age: "Edad",
  },
  header: {
    home: "Inicio de AudioTwin",
    tip: "Propina",
    language: "Idioma",
  },
  footer: {
    faq: "FAQ",
    compare: "Comparar",
    safety: "Seguridad",
    privacy: "Privacidad",
    terms: "Términos",
    cookieSettings: "Cookies",
    coffee: "Invítame un café ☕",
  },
  tip: {
    title: "¿Te gusta AudioTwin?",
    body: "Es gratis y lo hace una sola persona. Un café mantiene los servidores encendidos.",
  },
  landing: {
    tasteTitle: "Emparejamiento por gustos",
    tasteBody:
      "Añade tus 5 artistas y canciones top para conocer a tu gemelo Top-5 y unirte a pequeños chats de grupo con gente que comparte tus favoritos menos conocidos.",
    title: "En algún lugar está tu Audio Twin.",
    subtitle: "Spotify te dijo que existe. Ahora te ayudamos a encontrarle.",
    cta: "Encontrar a mi twin",
    steps: [
      {
        title: "Sube tus pantallas de Audio Twin",
        body: "Sube una captura o escribe los datos. La captura se lee en tu móvil y nunca sale de él.",
      },
      {
        title: "Encontramos a tu twin",
        body: "Cuando tu twin suba su pantalla, los datos coinciden y quedan emparejados. Solo ustedes dos.",
      },
      {
        title: "Saluda",
        body: "Un chat privado solo para ustedes. Sigue en el anonimato el tiempo que quieras.",
      },
    ],
    whatIsTitle: "¿Qué es el Audio Twin de Spotify Wrapped?",
    whatIsBody:
      "Spotify Wrapped 2026 te dice que hay una persona en el mundo que escucha música como tú: tu Audio Twin. Te muestra la ciudad cerca de la que vive, su edad, su signo y los dos artistas entre los que ambos saltan, pero no quién es. AudioTwin empareja tu pantalla de Audio Twin con la suya para que por fin puedan conocerse. Es gratis y no necesitas entrar con Spotify.",
  },
  login: {
    title: "Una cuenta, un twin.",
    body: "Iniciar sesión hace que cada emparejamiento sea uno a uno. Tu twin nunca ve tu correo ni tu foto, solo un nombre si decides mostrarlo.",
    google: "Continuar con Google",
    failed: "No se pudo iniciar sesión. ¿Lo intentas de nuevo?",
  },
  notFound: {
    message: "Esta página no existe.",
    chat: "Este chat no existe o no es tuyo.",
    home: "Ir al inicio",
  },
  connecting: {
    slowTitle: "Seguimos conectando…",
    slowBody:
      "No podemos conectar con AudioTwin ahora mismo. Revisa tu conexión o pausa tu bloqueador de anuncios en este sitio.",
  },
  account: {
    label: (who: string) => `Cuenta: ${who}`,
    signedIn: "Sesión iniciada",
    switch: "Cambiar de cuenta",
    signOut: "Cerrar sesión",
    deleteData: "Borrar mis datos",
    switchFailed: "No se pudo cambiar de cuenta. Inténtalo de nuevo.",
    deleted: "Se borraron tus datos y tu cuenta.",
    deleteFailed: "No se pudo terminar de borrar. Inténtalo de nuevo.",
    deleteTitle: "¿Borrar todos tus datos?",
    deleteBody:
      "Esto borra para siempre tu tarjeta, tus mensajes y tu acceso a AudioTwin. Si tienes un twin, tu chat con esa persona se cierra para siempre. No se puede deshacer.",
    deleteConfirm: "Borrar todo",
  },
  consent: {
    label: "Configuración de cookies",
    title: "Tus cookies, tu decisión",
    body: "Solo usamos cookies de analítica y publicidad si nos das permiso. La app funciona sin ellas.",
    privacyLink: "Política de privacidad",
    reject: "Rechazar las no esenciales",
    accept: "Aceptar todas",
    choose: "Elegir",
    analytics: "Analítica",
    ads: "Publicidad",
    save: "Guardar",
  },
  share: {
    button: "Cuéntaselo a tus amigos",
    title: "Cuéntaselo a tus amigos",
    body: "Todo el mundo recibió un Audio Twin en su Wrapped. Mándales aquí para que encuentren el suyo. Cuanta más gente haya, más probable es que aparezca el tuyo.",
    native: "Compartir con amigos",
    copy: "Copiar enlace",
    copied: "Enlace copiado. Pégalo donde quieras.",
    copyFailed: "No se pudo copiar.",
    shareFailed: "No se pudo abrir el menú de compartir. Copia el enlace.",
    posterAlt: "Cartel de búsqueda de tu Audio Twin",
    posterPitch:
      "O publica un cartel de «Se busca» en tu historia, por si tu twin sigue a la misma gente.",
    sharePoster: "Compartir cartel",
    savePoster: "Guardar cartel",
    invite:
      "Spotify Wrapped también te dio un Audio Twin. Acabo de poner el mío en AudioTwin para descubrir quién es. Encuentra el tuyo:",
    posterText: (place: string, a: string, b: string, url: string) =>
      `Busco a mi Audio Twin de Spotify cerca de ${place}. Los dos saltamos entre ${a} y ${b}. ¿Eres tú? Encuentra el tuyo en ${url}`,
    siteTitle: "AudioTwin: Encuentra a tu Audio Twin de Spotify",
    linkCopied: "Enlace copiado",
    siteShareFailed: (url: string) => `No se pudo compartir. El enlace es ${url}`,
    houseAd: "¿Conoces a alguien que busca a su Audio Twin?",
    houseAdButton: "Compartir",
    advertisement: "Publicidad",
  },
  poster: {
    missing: "Se busca",
    subtitle: "mi Audio Twin de Spotify",
    lastSeen: "Visto por última vez cerca de",
    hop: "Los dos saltamos entre",
    listeningAge: "Edad musical",
    cta: "¿Eres tú? Encuentra a tu twin en",
  },
  upload: {
    pageTitle: "Tus pantallas de Wrapped",
    title: "Sube tus capturas de Wrapped",
    slide1: "La pantalla de tu Audio Twin (su ciudad, edad y signo)",
    slide2: "La pantalla de cómo están conectados (los dos artistas)",
    languages:
      "Las capturas pueden estar en español, inglés o alemán. También puedes tocar «Escribirlo a mano» abajo.",
    chooseLabel: "Elegir capturas de Wrapped",
    tap: "Toca para subir capturas",
    tapAgain: "Elegir otras capturas",
    reading: (n: number, pct: number) =>
      `Leyendo ${n} ${n > 1 ? "capturas" : "captura"} en tu dispositivo… ${pct}%`,
    readingLabel: "Leyendo capturas",
    firstTime: "La primera vez tarda un poco más mientras se descarga el lector.",
    notImages: "Elige capturas de tus pantallas de Wrapped.",
    unreadable:
      "No pudimos leer esa captura. Escribe los datos a mano. El emparejamiento funciona igual.",
    failed: "No pudimos leer estas imágenes. Inténtalo de nuevo o escríbelo a mano.",
    private: "Tus capturas se leen en tu móvil y nunca se suben.",
    manual: "Escribirlo a mano",
  },
  submit: {
    checkTitle: "Revisa cada dato",
    checkBody:
      "Asegúrate de que coincide exactamente con tu pantalla. La tarjeta de tu twin se compara con ella.",
    screenshotAlt: "Tu captura",
    slideSays: "Según tu pantalla, tu twin",
    yearsOld: (n: number) => `tiene ${n} años`,
    listens: (when: string) => `suele escuchar: ${when.toLowerCase()}`,
    joined: (when: string) => `se unió en ${when}`,
    yourSlide: "Tu pantalla",
    hopFrom: "Ustedes dos saltan de…",
    artistA: "Artista A",
    artistB: "Artista B",
    artistsHint:
      "Escríbelos exactamente como en tu pantalla. Con un error, tu twin no podrá encontrarte.",
    didYouMean: (name: string) => `¿Quisiste decir ${name}?`,
    listeningAge: "Edad musical",
    listeningAgeHint: "Aparece en la pantalla de cómo están conectados o en la de tu edad musical.",
    decade: (d: number) => `${d}s`,
    topGenre: "Género principal",
    genrePlaceholder: "p. ej. Indie Pop",
    optional: "Opcional.",
    yourTwin: "Tu twin",
    copyFromSlide: "Cópialos de tu pantalla.",
    theirCity: "Su ciudad",
    theirCityPlaceholder: "¿Dónde está tu twin?",
    slideSaysPlace: (place: string) => `Tu pantalla dice: «${place}»`,
    theirAge: "Su edad",
    theirSign: "Su signo",
    aboutYou: "Sobre ti",
    ageHint:
      "Usa la edad que tenías el 2 de diciembre, aunque hayas cumplido años después. Solo nuestro servidor de emparejamiento puede leerla.",
    yourAge: "Tu edad el 2 de dic.",
    yourSign: "Tu signo",
    spotifyBirthdayHint:
      "Si tu cuenta de Spotify tiene otra fecha de nacimiento, usa la de Spotify.",
    tooYoung: (min: number) =>
      `Lo sentimos, necesitas tener al menos ${min} años para usar AudioTwin.`,
    yourCity: "Tu ciudad",
    yourCityPlaceholder: "¿Dónde estás?",
    yourCityHint: "Donde vives de verdad. Emparejamos cualquier lugar a unos 100 km.",
    displayName: "Nombre visible",
    anonymous: "Anónimo",
    nameHint: "Opcional. Solo se muestra si decides revelarlo.",
    agree: (terms: (text: string) => ReactNode, privacy: (text: string) => ReactNode) => (
      <>
        Tengo 16 años o más y acepto los {terms("Términos")} y la{" "}
        {privacy("Política de privacidad")} (en inglés).
      </>
    ),
    review: "Revisar y confirmar",
    useScreenshot: "Usar una captura",
    missingFields: "Aún faltan algunos datos.",
    saveFailed: "No se pudo guardar tu tarjeta. Revisa tu conexión e inténtalo de nuevo.",
    lockTitle: "¿Confirmar tu tarjeta?",
    lockBody:
      "Asegúrate de que coincide con tu pantalla. Puedes empezar de nuevo hasta que llegue tu twin, pero una vez emparejados tu tarjeta es definitiva.",
    spellingTitle: "El emparejamiento depende de la ortografía.",
    spellingBody:
      "Tu twin solo puede encontrarte si estos artistas están escritos exactamente igual que en su tarjeta.",
    genre: "Género",
    you: "Tú",
    twin: "Twin",
    checkAgain: "Revisar otra vez",
    locking: "Confirmando…",
    lock: "Confirmar",
  },
  cityPicker: {
    label: "Ciudad",
    placeholder: "Elige una ciudad",
    search: (label: string) => `Buscar ${label.toLowerCase()}`,
    searchPlaceholder: "Ciudad, o ciudad, región / país",
    startTyping: "Empieza a escribir una ciudad",
    keepTyping: "Sigue escribiendo…",
    searching: "Buscando…",
    noMatch: "Sin resultados. Prueba con la ciudad grande más cercana.",
    loadFailed: "No se pudieron cargar las ciudades.",
  },
  zodiacPicker: { pick: "Elige uno" },
  zodiac: {
    aries: "Aries",
    taurus: "Tauro",
    gemini: "Géminis",
    cancer: "Cáncer",
    leo: "Leo",
    virgo: "Virgo",
    libra: "Libra",
    scorpio: "Escorpio",
    sagittarius: "Sagitario",
    capricorn: "Capricornio",
    aquarius: "Acuario",
    pisces: "Piscis",
  },
  me: {
    opening: "Abriendo tu chat…",
    match: (self: string, twin: string) => `¡Coincidencia! · ${self} ⟷ ${twin}`,
    namedHere: (name: string) => `${name} está aquí.`,
    twinHere: (city: string) => `Tu Audio Twin de ${city} está aquí.`,
    matchedBody:
      "Tu twin confirmó una tarjeta que coincide con la tuya. ¡Saluda! Puedes seguir en el anonimato el tiempo que quieras.",
    tasteMatches: (n: number) =>
      `También tienes ${n} ${n === 1 ? "match" : "matches"} por gustos →`,
    viewChat: "Ver chat",
    cardLocked: "Tarjeta confirmada",
    waiting: "esperando",
    notYet: (city: string) => `Tu twin en ${city} todavía no ha llegado.`,
    waitingBody:
      "Puedes salir de esta página. Tu chat se abre en cuanto confirme una tarjeta que coincida.",
    conflictTitle: "El lugar de tu twin ya está ocupado.",
    conflictBody:
      "Alguien ya se emparejó con una tarjeta idéntica a la tuya. Si crees que no es tu twin de verdad, avísanos. Revisamos cada reporte.",
    reportThanks: "Gracias, lo revisaremos.",
    reportPlaceholder: "¿Algo que debamos saber? (opcional)",
    sendFailed: "No se pudo enviar. Inténtalo de nuevo.",
    reportIt: "Reportar",
    updateLabel: "Cambio en el emparejamiento",
    reenterTitle: "Actualiza tu tarjeta.",
    reenterBody:
      "Cambiamos cómo funciona el emparejamiento para encontrar a tu twin más rápido, y añadimos el emparejamiento por gustos: conoce a tu twin de top 5 y a gente con tus gustos. Vuelve a subir tus pantallas de Audio Twin una vez para mantener tu lugar. Tu tarjeta y tus chats se quedan como están.",
    reenter: "Actualizar mi tarjeta",
    spellingCheckBody:
      "No guardamos tus datos personales, como tu edad o tu signo, así que no podemos corregir tu tarjeta por ti. Tu twin solo puede encontrarte si tus artistas están escritos exactamente igual que en su tarjeta. Si algo no está bien, vuelve a introducir tu tarjeta.",
    youEntered: "Escribiste",
    spellingLooksRight: "Está bien",
    mistakeTitle: "¿Te equivocaste en tu tarjeta?",
    mistakeBody:
      "Empieza de nuevo para volver a introducirla. Tu cuenta se queda; solo se borra tu tarjeta.",
    startOver: "Empezar de nuevo",
    twinFound: "¡Tu twin acaba de encontrarte!",
    startOverFailed: "No se pudo empezar de nuevo. Revisa tu conexión e inténtalo otra vez.",
    startOverTitle: "¿Empezar de nuevo?",
    startOverBody:
      "Tu tarjeta actual se borra y la vuelves a rellenar. Si tu twin aún no ha llegado, no lo pierdes: encontrará tu nueva tarjeta siempre que coincida con su pantalla.",
    keepCard: "Mantener mi tarjeta",
    deleteAndStart: "Borrar y empezar de nuevo",
  },
  notices: {
    title: "Mensaje del equipo de AudioTwin",
    gotIt: "Entendido",
  },
  name: {
    show: "Mostrar mi nombre a mi twin",
    label: "Nombre visible",
    saved: "Guardado",
    saveFailed: "No se pudo guardar tu nombre. Revisa tu conexión.",
    toggleFailed: "No se pudo guardar. Inténtalo de nuevo.",
  },
  onboard: {
    slide3: "«Mis artistas top» (opcional, para el emparejamiento por gustos)",
    slide4: "«Tus canciones top» (opcional)",
    tasteTitle: "Tu top 5",
    tasteBody:
      "Opcional. Añade tus artistas y canciones top para conocer también a tu twin de top 5 y a grupos con tus gustos.",
    tasteAdd: "Añadir mi top 5 ahora",
    addLater: "Más tarde",
    stored:
      "Guardamos los datos de arriba para que nuestro servidor de emparejamiento encuentre a tu twin, aunque alguno de los dos haya cometido una pequeña errata. Solo el servidor puede leerlos, y puedes borrarlos cuando quieras. Tus capturas nunca salen de tu dispositivo.",
    upgradeTitle: "Vuelve a subir tu tarjeta",
    upgradeBody:
      "Añade otra vez tus dos pantallas de Audio Twin. Tu tarjeta y tu lugar se quedan como están, y el emparejamiento se vuelve más flexible: una pequeña errata o una ciudad cercana siguen coincidiendo.",
    upgradeTasteBody:
      "Si quieres, añade también tus artistas y canciones top para conseguir emparejamientos por gustos.",
    upgradeReview: "Revisar y guardar",
    upgradeLockTitle: "¿Guardar tus pantallas?",
    upgradeLockBody:
      "Comprueba que todo coincide con tu pantalla. Puedes volver a subirlas más tarde.",
    upgradeSave: "Guardar",
    upgradeSaving: "Guardando…",
    upgradeSaved: "Guardado. Estamos buscando a tu twin.",
    upgradeFailed: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.",
    nudgeTitle: "Hicimos algunos cambios.",
    nudgeBody: "Si quieres un emparejamiento más rápido, vuelve a subir tu tarjeta una última vez.",
    nudgeCta: "Volver a subir mi tarjeta",
  },
  profile: {
    title: "Tu perfil",
    twinTitle: "Match de Audio Twin",
    updateBadge: "Actualizar",
    twinOld:
      "Vuelve a subirlas para un emparejamiento más rápido. Las pequeñas erratas y las ciudades cercanas siguen coincidiendo.",
    twinSaved: "Guardadas para el emparejamiento. Actualízalas si algo no está bien.",
    twinLocked: "Tu twin te encontró, así que son definitivas.",
    matched: "Emparejado",
    update: "Actualizar",
    tasteTitle: "Match de gustos top 5",
    tasteSaved: "Te emparejamos con tu twin de top 5 y con grupos de tus gustos.",
    add: "Añadir",
    change: "Cambiar",
    startOver: "Empezar de cero",
  },
  banner: {
    taste: "Lo pedisteis: ya llegó el match por gustos.",
    tasteMore: "Es totalmente nuevo, así que tened paciencia.",
    try: "Pruébalo →",
    dismiss: "Cerrar aviso",
  },
  taste: {
    badge: "Nuevo",
    entryCta: "Añadir mi top 5",
    uploadTitle: "Añade capturas de tus Artistas top y Canciones top",
    uploadSlide1: `"Mis artistas top" (la lista numerada)`,
    uploadSlide2: `"Tus canciones top"`,
    uploadChoose: "Elegir capturas de Artistas top y Canciones top",
    uploadNotImages: "Elige capturas de tus diapositivas de Artistas top y Canciones top.",
    prefilled: "Rellenamos lo que pudimos leer. Revisa cada nombre y completa lo que falte.",
    entry: "Encuentra gente con tus gustos",
    entryBody:
      "Añade tus 5 artistas y canciones top de Wrapped para conseguir tu Top-5 twin y grupos de gustos.",
    profileSaved: "Perfil de gustos guardado. Ya estamos buscando a tu gente.",
    label: "Emparejamiento por gustos",
    title: "Tus gustos de Wrapped",
    intro: "Copia tus diapositivas de Artistas top y Canciones top de Spotify Wrapped, en orden.",
    artistsTitle: "Tus artistas top",
    artist: (n: number) => `Artista n.º ${n}`,
    songsTitle: "Tus canciones top",
    song: (n: number) => `Canción n.º ${n}`,
    by: "de",
    songArtists: "Artista(s), separados por comas",
    wantTitle: "¿Cómo quieres que te emparejemos?",
    wantOne: "Top-5 twin",
    wantOneBody: "Uno a uno con alguien que tiene exactamente tus mismos 5 artistas top.",
    wantGroups: "Grupos",
    wantGroupsBody:
      "Grupos de 3 a 5 personas que comparten tus artistas menos conocidos. Hasta 3 grupos.",
    wantBoth: "Ambos",
    wantBothBody: "Tu Top-5 twin y hasta 3 grupos.",
    consent:
      "Tu perfil se guarda solo para encontrar coincidencias. Nadie puede explorarlo y puedes eliminarlo cuando quieras.",
    save: "Guardar mis gustos",
    saving: "Guardando…",
    missing: "Rellena los 5 artistas y las 5 canciones con sus artistas.",
    distinct: "Tus 5 artistas top deben ser 5 artistas distintos.",
    saveFailed: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.",
    savedTitle: "Ya estás dentro.",
    savedBody:
      "Estamos buscando a tu gente. Cada vez que alguien nuevo añade su top 5, lo comparamos contigo, así que los gustos poco comunes pueden tardar. Tus coincidencias aparecerán en Chats.",
    remove: "Cambiar o eliminar mis gustos",
    removeTitle: "¿Cambiar tus gustos?",
    removeBody:
      "Esto elimina tu perfil de gustos, te saca del chat con tu gemelo de top 5 y de tus grupos, y borra todos los mensajes que enviaste en ellos. El chat con tu gemelo musical se queda. Puedes volver a añadir tu top 5 justo después.",
    removeConfirm: "Eliminar y empezar de nuevo",
    removing: "Eliminando…",
    removeFailed: "No se pudo eliminar. Revisa tu conexión e inténtalo de nuevo.",
    back: "Volver a mi tarjeta",
  },
  inbox: {
    addTaste: "Añade tu top 5 en la página de tu tarjeta para unirte",
    notChosen: "No elegido",
    lookingOne: "Buscando a alguien con exactamente tu top 5…",
    lookingGroup: "Buscando a tu gente…",
    leftGroup: "Saliste de este grupo",
    people: (n: number) => `${n} personas`,
    title: "Chats",
    twin: "Gemelo musical",
    topFive: "Gemelo de top 5",
    group: (number: number) => `Grupo ${number}`,
    waitingTwin: "Esperando a tu gemelo musical",
    soon: "Próximamente",
    openConversation: "Abrir tu conversación",
    emptyTitle: "Tus conversaciones",
    emptyBody: "Elige un chat para empezar a hablar. Tus coincidencias aparecerán aquí.",
    back: "Volver a los chats",
    myCard: "Mi tarjeta",
    createCard: "Crear tu tarjeta",
    settings: "Nombre y ajustes del chat",
    loadFailed: "No se pudieron cargar tus chats. Comprueba tu conexión y recarga la página.",
  },
  chat: {
    leaveGroup: "Salir del grupo",
    leaveTitle: "¿Salir de este grupo?",
    leaveBody: "No recibirás mensajes nuevos y te buscaremos un grupo nuevo.",
    leftNote: "Saliste de este grupo.",
    endedNote: "Este chat ha terminado.",
    groupHi: "Saluda a tu grupo 👋",
    groupHiBody: (shared: string) => `Todos tenéis a ${shared} entre vuestros artistas top.`,
    oneHi: "Saluda a tu Top-5 twin 👋",
    oneHiBody: "Exactamente los mismos cinco artistas top. Eso casi nunca pasa.",
    yourTwin: "Tu Audio Twin",
    icebreakers: [
      "¿Cuál es tu canción número 1 de este año?",
      "¿Qué artista merece más cariño?",
      "¿Cuál sería tu concierto soñado?",
    ],
    slowDown: "Más despacio",
    sendFailed: "No se pudo enviar el mensaje. Inténtalo de nuevo.",
    blockedToast: "Chat bloqueado",
    reported: "Reporte recibido. Gracias.",
    reportWho: "¿De quién se trata? (opcional)",
    actionFailed: "No se pudo guardar. Inténtalo de nuevo.",
    with: (name: string) => `Chat con ${name}`,
    options: "Opciones del chat",
    blockedNote: "Este chat está bloqueado. No tienes que hacer nada más.",
    notJoined: "Tu twin aún no ha llegado. La conversación empieza cuando llegue.",
    loadFailed: "No se pudo cargar esta conversación. Vuelve a abrir el chat para reintentarlo.",
    tuningIn: "Sintonizando…",
    sayHi: "Saluda a tu Audio Twin 👋",
    sayHiBody: "Sus gustos ya conectaron. Empieza hablando un poco de música.",
    blockTitle: "¿Bloquear este chat?",
    reportTitle: "Reportar este chat",
    menuBody: "Haz que este espacio sea cómodo para ti.",
    blockBody: "Ninguno de los dos podrá enviar más mensajes en esta conversación.",
    reportBody: "Cuéntanos qué pasó. Tu reporte se enviará a revisión.",
    block: "Bloquear",
    report: "Reportar",
    reason: "Motivo",
    blockChat: "Bloquear chat",
    sendReport: "Enviar reporte",
    safety: "Cuídate: no compartas datos personales ni abras enlaces raros. Reporta lo sospechoso.",
    messageLabel: "Escribe a tu Audio Twin",
    unavailable: "El chat no está disponible",
    placeholder: "Encuentra tu frecuencia…",
    send: "Enviar mensaje",
    sendingMessage: "Enviando mensaje",
    conversation: "Conversación",
    you: "Tú",
    twin: "Tu twin",
    sending: "enviando…",
    newMessages: "Mensajes nuevos ↓",
    unreadDivider: "Mensajes nuevos",
    unread: "Sin leer",
  },
  legal: {
    englishOnly: "Esta página solo está disponible en inglés.",
  },
  faq: {
    title: "Preguntas sobre el Audio Twin de Spotify Wrapped",
    subtitle: "Cómo AudioTwin encuentra a tu twin.",
    items: [
      {
        q: "¿Qué es el Audio Twin de Spotify Wrapped?",
        a: (
          <>
            Tu Audio Twin es la persona que, según Spotify Wrapped 2026, escucha música más parecido
            a ti. Tu Wrapped muestra la ciudad cerca de la que vive, su edad, su signo y los dos
            artistas entre los que ambos saltan, pero no su nombre ni su perfil.
          </>
        ),
      },
      {
        q: "¿Cómo encuentro a mi Audio Twin de Spotify?",
        a: (
          <>
            Spotify no te dice quién es, así que los dos tienen que estar en AudioTwin. Inicia
            sesión, añade tus pantallas de Audio Twin (sube capturas o escribe lo que dicen) y
            confirma tu tarjeta. Cuando tu twin haga lo mismo, los datos coinciden y quedan
            emparejados en un chat privado. Compartir AudioTwin con tus amigos aumenta las
            posibilidades de que tu twin se entere.
          </>
        ),
      },
      {
        q: "¿Puede Spotify decirme quién es mi Audio Twin?",
        a: (
          <>
            No. Spotify solo muestra algunos datos de tu twin, no su nombre ni su cuenta, y no hay
            forma de escribirle desde la app. AudioTwin es una forma creada por fans para que se
            encuentren, y no tiene relación con Spotify.
          </>
        ),
      },
      {
        q: "¿Puedo chatear con mi Audio Twin?",
        a: (
          <>
            Sí. Cuando tu twin añade una tarjeta que coincide, se abre un chat privado uno a uno,
            con mensajes en tiempo real. También puedes chatear con tu{" "}
            <Link to="/taste">gemelo de top 5</Link> (alguien con exactamente tus 5 artistas) y en
            grupos pequeños de gente que comparte tus gustos.
          </>
        ),
      },
      {
        q: "¿AudioTwin es anónimo?",
        a: (
          <>
            Sí. Nadie en un chat ve tu correo, tu foto ni tu cuenta de Spotify, y no hay inicio de
            sesión con Spotify. Tu twin solo ve un nombre si decides compartirlo, y en los chats de
            gustos se usan nombres inventados como «Vinyl Fox». Puedes salir de un chat o bloquearlo
            cuando quieras.
          </>
        ),
      },
      {
        q: "¿Es seguro chatear con desconocidos en AudioTwin?",
        a: (
          <>
            Cada chat empieza con un recordatorio de seguridad: no compartas datos personales que no
            le darías a un desconocido. Desde el menú del chat puedes bloquearlo o denunciar un
            mensaje, y las denuncias nos llegan directamente. Salir o bloquear tiene efecto de
            inmediato.
          </>
        ),
      },
      {
        q: "¿Mi Audio Twin es una persona real?",
        a: (
          <>
            Sí, Spotify te empareja con otra persona real que escucha música. Solo la conocerás aquí
            si también añade su pantalla, así que puede tardar un poco.
          </>
        ),
      },
      {
        q: "¿Qué cuenta para un emparejamiento?",
        a: (
          <>
            <p>Todo tiene que coincidir entre tu tarjeta y la de tu twin:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                Los dos artistas entre los que «saltan» (en cualquier orden; una pequeña errata en
                uno de ellos no importa)
              </li>
              <li>Su edad musical (la década)</li>
              <li>Tu signo y el de tu twin</li>
              <li>Tu edad y la de tu twin, con un año de margen</li>
              <li>Sus ciudades, a menos de unos 100 km</li>
            </ul>
            <p className="mt-2">
              Tu pantalla describe a tu twin y la suya te describe a ti, así que cada uno introduce
              sus propios datos más lo que su pantalla dice de la otra persona. Solo la tarjeta de
              tu twin de verdad encaja.
            </p>
          </>
        ),
      },
      {
        q: "¿Por qué necesitan mi edad y mi signo?",
        a: (
          <>
            Así sabemos que de verdad son twins: la pantalla de tu twin muestra tu edad y tu signo,
            así que tu tarjeta tiene que coincidir. Sin ellos, cualquiera con los mismos dos
            artistas podría quedarse con el lugar.
          </>
        ),
      },
      {
        q: "¿Se guardan mi edad y mi signo?",
        a: (
          <>
            Sí, para las tarjetas añadidas o subidas de nuevo desde el 4 de diciembre de 2026: los
            artistas, la edad musical, el género, las edades, los signos y las ciudades de tus
            pantallas se guardan para que nuestro servidor de emparejamiento encuentre a tu twin,
            aunque haya una pequeña errata. Solo el servidor puede leerlos. Tu twin nunca ve tu edad
            ni tu signo, nadie puede buscar nada, y puedes borrarlo todo cuando quieras con{" "}
            <strong>Borrar mis datos</strong>. Tus capturas nunca salen de tu dispositivo. Consulta
            la <Link to="/privacy">política de privacidad</Link> (en inglés) para más detalles.
          </>
        ),
      },
      {
        q: "¿Qué edad debo poner?",
        a: (
          <>
            Tu edad el 2 de diciembre, el día antes de que saliera Wrapped. Si cumpliste años
            después, pon igualmente la edad que tenías el 2 de diciembre, porque es la que muestra
            la pantalla de tu twin y tiene que coincidir exactamente. Si le diste a Spotify una
            fecha de nacimiento inventada, pon esa edad y ese signo.
          </>
        ),
      },
      {
        q: "Mi pantalla no menciona edad musical ni género",
        a: (
          <>
            Spotify muestra distintas versiones de la pantalla de cómo están conectados. Para la
            edad musical, usa la década de tu pantalla de edad musical en Wrapped. El género es
            opcional, así que déjalo en blanco si tu pantalla no lo muestra.
          </>
        ),
      },
      {
        q: "Mi Wrapped no está en español",
        a: (
          <>
            La lectura de capturas funciona en español, inglés y alemán. Para otros idiomas, toca
            «Escribirlo a mano» en la pantalla de subida e introduce tus datos. El emparejamiento
            funciona exactamente igual, aunque el Wrapped de tu twin esté en otro idioma.
          </>
        ),
      },
      {
        q: "Me equivoqué en mi tarjeta",
        a: (
          <>
            Mientras tu twin no haya llegado, abre tu tarjeta y toca{" "}
            <strong>Empezar de nuevo</strong>. Tu tarjeta se borra y puedes rellenarla otra vez. Tu
            cuenta se queda.
          </>
        ),
      },
      {
        q: "Mi twin todavía no ha aparecido",
        a: (
          <>
            También tiene que encontrar AudioTwin. No hay forma de buscarle. Tu tarjeta le espera, y
            en cuanto confirme una tarjeta que coincida, se abre tu chat. Compartir AudioTwin es la
            mejor forma de ayudarle a encontrarlo. Todavía no enviamos notificaciones, así que
            vuelve de vez en cuando.
          </>
        ),
      },
      {
        q: "¿Puedo encontrar gente con el mismo top 5 de Spotify Wrapped?",
        a: (
          <>
            Sí. Abre <Link to="/taste">Encuentra gente con tus gustos</Link> y sube tus capturas de
            Wrapped con tus artistas y canciones más escuchados. Quien tenga exactamente los mismos
            5 artistas, en cualquier orden, será tu <strong>gemelo de top 5</strong>, con un chat
            uno a uno. También puedes entrar en grupos pequeños de 3 a 5 personas que comparten tus
            artistas menos conocidos. Los chats son anónimos y llegan nuevas coincidencias a medida
            que más gente añade su top 5.
          </>
        ),
      },
      {
        q: "¿Cómo cambio o elimino mi perfil de gustos?",
        a: (
          <>
            Abre <Link to="/taste">Encuentra gente con tus gustos</Link> y elige{" "}
            <strong>Cambiar o eliminar mis gustos</strong>. Sales del chat con tu gemelo de top 5 y
            de tus grupos, y se borran tus mensajes allí. El chat con tu gemelo musical se queda.
          </>
        ),
      },
      {
        q: "¿Cómo borro mis datos?",
        a: (
          <>
            Abre el menú de tu cuenta arriba en la pantalla y elige{" "}
            <strong>Borrar mis datos</strong>. Elimina tu tarjeta, tus mensajes y tu cuenta.
          </>
        ),
      },
    ],
  },
};

export default es;
