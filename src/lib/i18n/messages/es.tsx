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
    pageTitle: "Tu pantalla de Audio Twin",
    title: "Sube tus capturas de Audio Twin",
    slide1: "La pantalla de tu Audio Twin (su ciudad, edad y signo)",
    slide2: "La pantalla de cómo están conectados (los dos artistas)",
    languages:
      "Las capturas pueden estar en español, inglés o alemán. También puedes tocar «Escribirlo a mano» abajo.",
    chooseLabel: "Elegir capturas de Audio Twin",
    tap: "Toca para subir capturas",
    tapAgain: "Elegir otras capturas",
    reading: (n: number, pct: number) =>
      `Leyendo ${n} ${n > 1 ? "capturas" : "captura"} en tu dispositivo… ${pct}%`,
    readingLabel: "Leyendo capturas",
    firstTime: "La primera vez tarda un poco más mientras se descarga el lector.",
    notImages: "Elige capturas de tus pantallas de Audio Twin.",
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
      "Usa la edad que tenías el 2 de diciembre, aunque hayas cumplido años después. Nunca se guarda.",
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
    reenterTitle: "Vuelve a introducir tu tarjeta.",
    reenterBody:
      "Hicimos el emparejamiento más simple y exacto para que tu twin te encuentre enseguida. Vuelve a introducir tu tarjeta una vez para seguir esperando. Usa la edad que tenías el 2 de diciembre, aunque hayas cumplido años después.",
    reenter: "Volver a introducir mi tarjeta",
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
  poll: {
    badge: "Nuevo",
    cardTitle: "Ayúdanos a decidir qué viene",
    cardBody:
      "Miles de personas están esperando a su gemelo. Estamos planeando nuevas formas de conectarte con gente que escucha como tú. Dinos cómo debería funcionar.",
    cardCta: "Vota, son 30 segundos",
    votedTitle: "¡Gracias por votar!",
    votedBody: "Usaremos tus respuestas para decidir qué hacer primero.",
    changeVote: "Cambiar mi voto",
    title: "¿Cómo deberíamos emparejarte?",
    intro:
      "Estamos recibiendo miles de registros, así que planeamos un par de formas nuevas de conocer gente con gustos como los tuyos, usando tus diapositivas de top 5 artistas y top 5 canciones. Tu voto decide qué hacemos primero.",
    matchQ: "Emparéjame con gente que comparta…",
    match: {
      artists5: {
        label: "Exactamente mis top 5 artistas",
        hint: "Un match al 100 %: más raro, pero el más cercano",
      },
      mix: {
        label: "3 de mis top 5 artistas y canciones",
        hint: "Una mezcla de artistas y canciones en común",
      },
      songs3: { label: "3 de mis top 5 canciones", hint: "Las canciones que más escuchaste" },
    },
    groupQ: "Si chatearas en grupo, ¿cuántas personas querrías?",
    group: {
      one: "Solo 1 (cara a cara)",
      small: "3–5 personas",
      medium: "6–10 personas",
      large: "Más de 10",
    },
    ideaLabel: "¿Alguna otra idea? (opcional)",
    ideaPlaceholder: "¿Cómo te gustaría conocer a gente que escucha como tú?",
    later: "Quizás luego",
    send: "Enviar mi voto",
    sending: "Enviando…",
    thanks: "¡Gracias! Tu voto se ha enviado.",
    failed: "No se pudo enviar tu voto. Revisa tu conexión e inténtalo otra vez.",
  },
  name: {
    show: "Mostrar mi nombre a mi twin",
    label: "Nombre visible",
    saved: "Guardado",
    saveFailed: "No se pudo guardar tu nombre. Revisa tu conexión.",
    toggleFailed: "No se pudo guardar. Inténtalo de nuevo.",
  },
  chat: {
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
    safety:
      "Cuídate: no abras enlaces ni compartas datos personales como tu teléfono, dirección o contraseñas. Reporta cualquier cosa sospechosa desde el menú ⋯.",
    dismissSafety: "Ocultar consejo de seguridad",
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
              <li>Los dos artistas entre los que «saltan» (en cualquier orden)</li>
              <li>Su edad musical (la década)</li>
              <li>Tu edad y tu signo, y los de tu twin</li>
              <li>Sus países, y sus ciudades a menos de unos 100 km</li>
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
            No. Tu móvil mezcla tus datos en un <em>código de emparejamiento</em>, una cadena larga
            y revuelta, antes de enviar nada. El código no contiene tu edad ni tu signo de forma
            legible, y solo tú y tu twin pueden verlo. El móvil de tu twin genera el mismo código
            desde su lado, y así detectamos la coincidencia. Tus artistas, edad musical, género y
            ciudades se guardan con tu tarjeta; otras personas no pueden verlos, solo tu twin
            emparejado. Consulta la <Link to="/privacy">política de privacidad</Link> (en inglés)
            para más detalles.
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
