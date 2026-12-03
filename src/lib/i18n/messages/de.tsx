/** German (informal "du", like Spotify's own German). Keys mirror en.tsx. */
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Messages } from "@/lib/i18n";

const de: Messages = {
  common: {
    tryAgain: "Nochmal versuchen",
    cancel: "Abbrechen",
    deleting: "Wird gelöscht…",
    saving: "Wird gespeichert…",
    loading: "Lädt…",
    close: "Schließen",
    howMatchingWorks: "So funktioniert das Matching",
    age: "Alter",
  },
  header: {
    home: "AudioTwin Startseite",
    tip: "Spende",
    language: "Sprache",
  },
  footer: {
    faq: "FAQ",
    privacy: "Datenschutz",
    terms: "AGB",
    cookieSettings: "Cookies",
    coffee: "Spendier mir einen Kaffee ☕",
  },
  tip: {
    title: "Gefällt dir AudioTwin?",
    body: "Es ist kostenlos und von einer einzigen Person gemacht. Ein Kaffee hält die Server am Laufen.",
  },
  landing: {
    title: "Irgendwo da draußen ist dein Audio Twin.",
    subtitle: "Spotify hat dir verraten, dass es ihn gibt. Jetzt helfen wir dir, ihn zu finden.",
    cta: "Meinen Twin finden",
    steps: [
      {
        title: "Füge deine Audio-Twin-Seiten hinzu",
        body: "Lade einen Screenshot hoch oder tipp die Angaben ein. Der Screenshot wird auf deinem Handy gelesen und verlässt es nie.",
      },
      {
        title: "Wir finden deinen Twin",
        body: "Sobald dein Twin seine Seite hinzufügt, passen die Angaben zusammen und ihr werdet gematcht. Nur ihr zwei.",
      },
      {
        title: "Sag Hallo",
        body: "Euer eigener privater Chat. Bleib anonym, so lange du willst.",
      },
    ],
    whatIsTitle: "Was ist der Audio Twin aus Spotify Wrapped?",
    whatIsBody:
      "Spotify Wrapped 2026 verrät dir, dass irgendwo eine Person genauso hört wie du: dein Audio Twin. Du siehst die Stadt, in deren Nähe sie wohnt, ihr Alter, ihr Sternzeichen und die zwei Artists, zwischen denen ihr beide hin- und herspringt, aber nicht, wer sie ist. AudioTwin bringt deine Audio-Twin-Seite mit ihrer zusammen, damit ihr euch endlich kennenlernt. Kostenlos und ohne Spotify-Login.",
  },
  login: {
    title: "Ein Konto, ein Twin.",
    body: "Die Anmeldung sorgt dafür, dass jedes Match eins zu eins ist. Dein Twin sieht nie deine E-Mail oder dein Foto, nur einen Namen, wenn du ihn zeigen willst.",
    google: "Weiter mit Google",
    failed: "Anmeldung hat nicht geklappt. Nochmal versuchen?",
  },
  notFound: {
    message: "Diese Seite gibt es nicht.",
    chat: "Diesen Chat gibt es nicht, oder er gehört nicht dir.",
    home: "Zur Startseite",
  },
  connecting: {
    slowTitle: "Verbindung wird noch hergestellt…",
    slowBody:
      "Wir erreichen AudioTwin gerade nicht. Prüf deine Verbindung oder pausiere deinen Werbeblocker für diese Seite.",
  },
  account: {
    label: (who: string) => `Konto: ${who}`,
    signedIn: "Angemeldet",
    switch: "Konto wechseln",
    signOut: "Abmelden",
    deleteData: "Meine Daten löschen",
    switchFailed: "Konto konnte nicht gewechselt werden. Versuch es nochmal.",
    deleted: "Deine Daten und dein Konto wurden gelöscht.",
    deleteFailed: "Löschen konnte nicht abgeschlossen werden. Bitte versuch es nochmal.",
    deleteTitle: "Alle deine Daten löschen?",
    deleteBody:
      "Damit werden deine Karte, deine Nachrichten und dein AudioTwin-Login endgültig gelöscht. Wenn du einen Twin hast, wird euer Chat für immer geschlossen. Das kann nicht rückgängig gemacht werden.",
    deleteConfirm: "Alles löschen",
  },
  consent: {
    label: "Cookie-Einstellungen",
    title: "Deine Cookies, deine Wahl",
    body: "Wir nutzen Cookies für Statistik und Werbung nur mit deiner Erlaubnis. Die App funktioniert auch ohne.",
    privacyLink: "Datenschutzerklärung",
    reject: "Nicht notwendige ablehnen",
    accept: "Alle akzeptieren",
    choose: "Auswählen",
    analytics: "Statistik",
    ads: "Werbung",
    save: "Speichern",
  },
  share: {
    button: "Erzähl es deinen Freunden",
    title: "Erzähl es deinen Freunden",
    body: "Alle haben in ihrem Wrapped einen Audio Twin bekommen. Schick sie hierher, damit sie ihren finden. Je mehr Leute hier sind, desto besser stehen die Chancen, dass deiner auftaucht.",
    native: "Mit Freunden teilen",
    copy: "Link kopieren",
    copied: "Link kopiert. Füg ihn überall ein.",
    copyFailed: "Kopieren hat nicht geklappt.",
    shareFailed: "Teilen konnte nicht geöffnet werden. Kopier stattdessen den Link.",
    posterAlt: "Vermisst-Plakat für deinen Audio Twin",
    posterPitch:
      "Oder poste ein Vermisst-Plakat in deine Story, falls dein Twin denselben Leuten folgt.",
    sharePoster: "Plakat teilen",
    savePoster: "Plakat speichern",
    invite:
      "Spotify Wrapped hat dir auch einen Audio Twin gegeben. Ich hab meinen gerade bei AudioTwin eingetragen, um herauszufinden, wer es ist. Finde deinen:",
    posterText: (place: string, a: string, b: string, url: string) =>
      `Ich suche meinen Spotify Audio Twin in der Nähe von ${place}. Wir springen beide zwischen ${a} und ${b} hin und her. Bist du es? Finde deinen auf ${url}`,
    siteTitle: "AudioTwin: Finde deinen Spotify Audio Twin",
    linkCopied: "Link kopiert",
    siteShareFailed: (url: string) => `Teilen hat nicht geklappt. Der Link ist ${url}`,
    houseAd: "Kennst du jemanden, der seinen Audio Twin sucht?",
    houseAdButton: "Teilen",
    advertisement: "Werbung",
  },
  poster: {
    missing: "Vermisst",
    subtitle: "mein Spotify Audio Twin",
    lastSeen: "Zuletzt gesehen bei",
    hop: "Wir springen beide zwischen",
    listeningAge: "Höralter",
    cta: "Bist du es? Finde deinen Twin auf",
  },
  upload: {
    pageTitle: "Deine Audio-Twin-Seite",
    title: "Füge deine Audio-Twin-Screenshots hinzu",
    slide1: "Die Seite mit deinem Audio Twin (Stadt, Alter, Sternzeichen)",
    slide2: "Die Seite, wie ihr verbunden seid (die zwei Artists)",
    languages:
      "Screenshots können auf Deutsch, Englisch oder Spanisch sein. Du kannst auch unten auf „Selbst eintippen“ tippen.",
    chooseLabel: "Audio-Twin-Screenshots auswählen",
    tap: "Tippen, um Screenshots hochzuladen",
    tapAgain: "Andere Screenshots auswählen",
    reading: (n: number, pct: number) =>
      `${n} Screenshot${n > 1 ? "s werden" : " wird"} auf deinem Gerät gelesen… ${pct}%`,
    readingLabel: "Screenshots werden gelesen",
    firstTime: "Beim ersten Mal dauert es etwas länger, weil der Leser heruntergeladen wird.",
    notImages: "Wähle Screenshots deiner Audio-Twin-Seiten aus.",
    unreadable:
      "Wir konnten den Screenshot nicht lesen. Tipp die Angaben stattdessen selbst ein. Das Match funktioniert trotzdem.",
    failed: "Wir konnten diese Bilder nicht lesen. Versuch es nochmal oder tipp es selbst ein.",
    private: "Deine Screenshots werden auf deinem Handy gelesen und nie hochgeladen.",
    manual: "Selbst eintippen",
  },
  submit: {
    checkTitle: "Prüf jede Angabe",
    checkBody:
      "Achte darauf, dass alles genau mit deiner Seite übereinstimmt. Die Karte deines Twins wird damit abgeglichen.",
    screenshotAlt: "Dein Screenshot",
    slideSays: "Laut deiner Seite ist dein Twin",
    yearsOld: (n: number) => `${n} Jahre alt`,
    listens: (when: string) => `hört meistens: ${when}`,
    joined: (when: string) => `dabei seit ${when}`,
    yourSlide: "Deine Seite",
    hopFrom: "Ihr springt von…",
    artistA: "Artist A",
    artistB: "Artist B",
    artistsHint:
      "Schreib sie genau so wie auf deiner Seite. Bei einem Tippfehler findet dich dein Twin nicht.",
    didYouMean: (name: string) => `Meintest du ${name}?`,
    listeningAge: "Höralter",
    listeningAgeHint:
      "Steht auf der Seite, wie ihr verbunden seid, oder auf deiner Höralter-Seite.",
    decade: (d: number) => `${d}er`,
    topGenre: "Top-Genre",
    genrePlaceholder: "z. B. Indie Pop",
    optional: "Optional.",
    yourTwin: "Dein Twin",
    copyFromSlide: "Übernimm das von deiner Seite.",
    theirCity: "Stadt deines Twins",
    theirCityPlaceholder: "Wo ist dein Twin?",
    slideSaysPlace: (place: string) => `Auf deiner Seite steht: „${place}“`,
    theirAge: "Alter",
    theirSign: "Sternzeichen",
    aboutYou: "Über dich",
    ageHint:
      "Gib dein Alter am 2. Dezember an, auch wenn du seitdem Geburtstag hattest. Wird nie gespeichert.",
    yourAge: "Dein Alter am 2.12.",
    yourSign: "Dein Sternzeichen",
    spotifyBirthdayHint: "Hat dein Spotify-Konto ein anderes Geburtsdatum, nimm das von Spotify.",
    tooYoung: (min: number) => `Sorry, du musst mindestens ${min} sein, um AudioTwin zu nutzen.`,
    yourCity: "Deine Stadt",
    yourCityPlaceholder: "Wo bist du?",
    yourCityHint: "Wo du wirklich wohnst. Wir matchen alles im Umkreis von etwa 100 km.",
    displayName: "Anzeigename",
    anonymous: "Anonym",
    nameHint: "Optional. Wird nur gezeigt, wenn du ihn freigibst.",
    agree: (terms: (text: string) => ReactNode, privacy: (text: string) => ReactNode) => (
      <>
        Ich bin mindestens 16 und stimme den {terms("Nutzungsbedingungen")} und der{" "}
        {privacy("Datenschutzerklärung")} (auf Englisch) zu.
      </>
    ),
    review: "Prüfen & festlegen",
    useScreenshot: "Lieber einen Screenshot nutzen",
    missingFields: "Ein paar Felder fehlen noch.",
    saveFailed:
      "Deine Karte konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es nochmal.",
    lockTitle: "Karte festlegen?",
    lockBody:
      "Achte darauf, dass sie mit deiner Seite übereinstimmt. Bis dein Twin da ist, kannst du neu anfangen, aber sobald ihr gematcht seid, ist deine Karte endgültig.",
    spellingTitle: "Das Matching hängt von der Schreibweise ab.",
    spellingBody:
      "Dein Twin findet dich nur, wenn diese Artists bei euch beiden genau gleich geschrieben sind.",
    genre: "Genre",
    you: "Du",
    twin: "Twin",
    checkAgain: "Nochmal prüfen",
    locking: "Wird festgelegt…",
    lock: "Festlegen",
  },
  cityPicker: {
    label: "Stadt",
    placeholder: "Stadt auswählen",
    search: (label: string) => `${label} suchen`,
    searchPlaceholder: "Stadt, oder Stadt, Bundesland / Land",
    startTyping: "Fang an, eine Stadt einzutippen",
    keepTyping: "Weitertippen…",
    searching: "Suche…",
    noMatch: "Kein Treffer. Versuch die nächste größere Stadt.",
    loadFailed: "Städte konnten nicht geladen werden.",
  },
  zodiacPicker: { pick: "Auswählen" },
  zodiac: {
    aries: "Widder",
    taurus: "Stier",
    gemini: "Zwillinge",
    cancer: "Krebs",
    leo: "Löwe",
    virgo: "Jungfrau",
    libra: "Waage",
    scorpio: "Skorpion",
    sagittarius: "Schütze",
    capricorn: "Steinbock",
    aquarius: "Wassermann",
    pisces: "Fische",
  },
  me: {
    opening: "Dein Chat wird geöffnet…",
    match: (self: string, twin: string) => `Match! · ${self} ⟷ ${twin}`,
    namedHere: (name: string) => `${name} ist da.`,
    twinHere: (city: string) => `Dein Audio Twin aus ${city} ist da.`,
    matchedBody:
      "Dein Twin hat eine passende Karte festgelegt. Sag Hallo! Du kannst anonym bleiben, so lange du willst.",
    viewChat: "Zum Chat",
    cardLocked: "Karte festgelegt",
    waiting: "wartet",
    notYet: (city: string) => `Dein Twin in ${city} ist noch nicht aufgetaucht.`,
    waitingBody:
      "Du kannst die Seite verlassen. Euer Chat öffnet sich, sobald dein Twin eine passende Karte festlegt.",
    conflictTitle: "Der Platz deines Twins ist schon vergeben.",
    conflictBody:
      "Jemand hat sich schon mit einer Karte gematcht, die genau wie deine ist. Wenn du glaubst, dass das nicht dein echter Twin ist, sag uns Bescheid. Wir prüfen jede Meldung.",
    reportThanks: "Danke, wir schauen es uns an.",
    reportPlaceholder: "Sollen wir noch etwas wissen? (optional)",
    sendFailed: "Senden hat nicht geklappt. Versuch es nochmal.",
    reportIt: "Melden",
    updateLabel: "Matching-Update",
    reenterTitle: "Bitte gib deine Karte nochmal ein.",
    reenterBody:
      "Wir haben das Matching einfacher und genauer gemacht, damit dein Twin dich sofort findet. Gib deine Karte einmal neu ein, um weiter auf ihn zu warten. Nimm dein Alter am 2. Dezember, auch wenn du seitdem Geburtstag hattest.",
    reenter: "Karte neu eingeben",
    spellingCheckBody:
      "Wir speichern keine persönlichen Daten wie dein Alter oder Sternzeichen, deshalb können wir deine Karte nicht für dich korrigieren. Dein Twin findet dich nur, wenn eure Artists genau gleich geschrieben sind. Wenn etwas nicht stimmt, gib deine Karte neu ein.",
    youEntered: "Du hast eingegeben",
    spellingLooksRight: "Passt so",
    mistakeTitle: "Fehler auf deiner Karte?",
    mistakeBody:
      "Fang neu an, um sie nochmal einzugeben. Dein Konto bleibt, nur deine Karte wird entfernt.",
    startOver: "Neu anfangen",
    twinFound: "Dein Twin hat dich gerade gefunden!",
    startOverFailed:
      "Neu anfangen hat nicht geklappt. Prüf deine Verbindung und versuch es nochmal.",
    startOverTitle: "Neu anfangen?",
    startOverBody:
      "Deine aktuelle Karte wird gelöscht und du füllst sie neu aus. Wenn dein Twin noch nicht da ist, verlierst du ihn nicht. Er findet deine neue Karte, solange sie zu seiner Seite passt.",
    keepCard: "Karte behalten",
    deleteAndStart: "Löschen und neu anfangen",
  },
  notices: {
    title: "Nachricht vom AudioTwin-Team",
    gotIt: "Alles klar",
  },
  poll: {
    badge: "Neu",
    cardTitle: "Hilf uns zu entscheiden, was als Nächstes kommt",
    cardBody:
      "Tausende von euch warten auf ihren Twin. Wir planen neue Wege, dich mit Leuten zu matchen, die so hören wie du. Sag uns, wie das funktionieren soll.",
    cardCta: "Abstimmen, dauert 30 Sekunden",
    votedTitle: "Danke fürs Abstimmen!",
    votedBody: "Mit deinen Antworten entscheiden wir, was wir zuerst bauen.",
    changeVote: "Meine Stimme ändern",
    title: "Wie sollen wir dich matchen?",
    intro:
      "Wir bekommen Tausende Anmeldungen und planen deshalb ein paar neue Wege, Leute mit deinem Geschmack zu treffen – anhand deiner Top-5-Künstler- und Top-5-Songs-Slides. Deine Stimme entscheidet, was wir zuerst bauen.",
    matchQ: "Matche mich mit Leuten, die … teilen",
    match: {
      artists5: {
        label: "Genau meine Top-5-Künstler",
        hint: "Ein 100-%-Match: seltener, aber am engsten",
      },
      mix: {
        label: "3 meiner Top-5-Künstler und -Songs",
        hint: "Eine Mischung aus gemeinsamen Künstlern und Songs",
      },
      songs3: { label: "3 meiner Top-5-Songs", hint: "Die Songs, die du am meisten gehört hast" },
    },
    groupQ: "Wenn du in einer Gruppe chatten würdest: Wie viele Leute sollten drin sein?",
    group: {
      one: "Nur 1 (zu zweit)",
      small: "3–5 Leute",
      medium: "6–10 Leute",
      large: "Mehr als 10",
    },
    ideaLabel: "Noch andere Ideen? (optional)",
    ideaPlaceholder: "Wie würdest du gern Leute treffen, die so hören wie du?",
    later: "Vielleicht später",
    send: "Stimme abschicken",
    sending: "Wird gesendet…",
    thanks: "Danke! Deine Stimme ist angekommen.",
    failed:
      "Deine Stimme konnte nicht gesendet werden. Prüf deine Verbindung und versuch es nochmal.",
  },
  name: {
    show: "Meinem Twin meinen Namen zeigen",
    label: "Anzeigename",
    saved: "Gespeichert",
    saveFailed: "Dein Name konnte nicht gespeichert werden. Prüf deine Verbindung.",
    toggleFailed: "Speichern hat nicht geklappt. Versuch es nochmal.",
  },
  chat: {
    yourTwin: "Dein Audio Twin",
    icebreakers: [
      "Was ist dein Song Nr. 1 dieses Jahr?",
      "Welcher Artist verdient mehr Liebe?",
      "Was wäre dein Traumkonzert?",
    ],
    slowDown: "Nicht so schnell",
    sendFailed: "Nachricht konnte nicht gesendet werden. Versuch es nochmal.",
    blockedToast: "Chat blockiert",
    reported: "Meldung erhalten. Danke.",
    actionFailed: "Speichern hat nicht geklappt. Bitte versuch es nochmal.",
    with: (name: string) => `Chat mit ${name}`,
    options: "Chat-Optionen",
    blockedNote: "Dieser Chat ist blockiert. Du musst nichts weiter tun.",
    notJoined: "Dein Twin ist noch nicht da. Euer Gespräch kann beginnen, sobald er ankommt.",
    loadFailed:
      "Dieses Gespräch konnte nicht geladen werden. Öffne den Chat neu, um es nochmal zu versuchen.",
    tuningIn: "Wird eingestellt…",
    sayHi: "Sag Hallo zu deinem Audio Twin 👋",
    sayHiBody: "Euer Geschmack passt schon. Fang mit ein bisschen Musik-Smalltalk an.",
    blockTitle: "Diesen Chat blockieren?",
    reportTitle: "Diesen Chat melden",
    menuBody: "Mach diesen Ort angenehm für dich.",
    blockBody: "Ihr könnt beide keine Nachrichten mehr in diesem Gespräch senden.",
    reportBody: "Erzähl uns, was passiert ist. Deine Meldung wird geprüft.",
    block: "Blockieren",
    report: "Melden",
    reason: "Grund",
    blockChat: "Chat blockieren",
    sendReport: "Meldung senden",
    safety:
      "Pass auf dich auf: Klick keine Links an und teile keine persönlichen Daten wie Telefonnummer, Adresse oder Passwörter. Melde Verdächtiges über das ⋯-Menü.",
    dismissSafety: "Sicherheitshinweis ausblenden",
    messageLabel: "Schreib deinem Audio Twin",
    unavailable: "Chat ist nicht verfügbar",
    placeholder: "Finde eure Frequenz…",
    send: "Nachricht senden",
    sendingMessage: "Nachricht wird gesendet",
    conversation: "Gespräch",
    you: "Du",
    twin: "Dein Twin",
    sending: "wird gesendet…",
    newMessages: "Neue Nachrichten ↓",
  },
  legal: {
    englishOnly: "Diese Seite gibt es nur auf Englisch.",
  },
  faq: {
    title: "FAQ zum Audio Twin aus Spotify Wrapped",
    subtitle: "So findet AudioTwin deinen Twin.",
    items: [
      {
        q: "Was ist der Audio Twin aus Spotify Wrapped?",
        a: (
          <>
            Dein Audio Twin ist die Person, die laut Spotify Wrapped 2026 am ähnlichsten hört wie
            du. Dein Wrapped zeigt die Stadt, in deren Nähe sie wohnt, ihr Alter, ihr Sternzeichen
            und die zwei Artists, zwischen denen ihr beide hin- und herspringt, aber nicht ihren
            Namen oder ihr Profil.
          </>
        ),
      },
      {
        q: "Wie finde ich meinen Spotify Audio Twin?",
        a: (
          <>
            Spotify verrät dir nicht, wer es ist, also müsst ihr beide auf AudioTwin sein. Melde
            dich an, füge deine Audio-Twin-Seiten hinzu (Screenshots hochladen oder abtippen, was
            draufsteht) und leg deine Karte fest. Wenn dein Twin dasselbe macht, passen die Angaben
            zusammen und ihr landet in einem privaten Chat. Wenn du AudioTwin mit Freunden teilst,
            steigt die Chance, dass dein Twin davon erfährt.
          </>
        ),
      },
      {
        q: "Kann Spotify mir sagen, wer mein Audio Twin ist?",
        a: (
          <>
            Nein. Spotify zeigt nur ein paar Angaben zu deinem Twin, nicht den Namen oder das Konto,
            und in der App kannst du ihm nicht schreiben. AudioTwin ist ein Fan-Projekt, damit ihr
            euch findet, und hat nichts mit Spotify zu tun.
          </>
        ),
      },
      {
        q: "Ist mein Audio Twin eine echte Person?",
        a: (
          <>
            Ja, Spotify matcht dich mit einer anderen echten Person. Hier triffst du sie aber nur,
            wenn sie ihre Seite auch hinzufügt, das kann also etwas dauern.
          </>
        ),
      },
      {
        q: "Was gehört zu einem Match?",
        a: (
          <>
            <p>Alles muss zwischen deiner Karte und der deines Twins übereinstimmen:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Die zwei Artists, zwischen denen ihr „springt“ (egal in welcher Reihenfolge)</li>
              <li>Euer Höralter (das Jahrzehnt)</li>
              <li>Dein Alter und Sternzeichen und die deines Twins</li>
              <li>Eure Länder, und eure Städte im Umkreis von etwa 100 km</li>
            </ul>
            <p className="mt-2">
              Deine Seite beschreibt deinen Twin und seine beschreibt dich. Deshalb gibt jeder seine
              eigenen Angaben ein und dazu, was die eigene Seite über die andere Person sagt. Nur
              die Karte deines echten Twins passt.
            </p>
          </>
        ),
      },
      {
        q: "Warum braucht ihr mein Alter und Sternzeichen?",
        a: (
          <>
            Daran erkennen wir, dass ihr wirklich Twins seid: Die Seite deines Twins zeigt dein
            Alter und dein Sternzeichen, also muss deine Karte dazu passen. Ohne sie könnte jeder
            mit denselben zwei Artists den Platz beanspruchen.
          </>
        ),
      },
      {
        q: "Werden mein Alter und Sternzeichen gespeichert?",
        a: (
          <>
            Nein. Dein Handy mischt deine Angaben zu einem <em>Match-Code</em>, einer langen,
            verwürfelten Zeichenfolge, bevor irgendetwas gesendet wird. Der Code enthält dein Alter
            oder Sternzeichen nicht in lesbarer Form, und nur du und dein Twin können ihn sehen. Das
            Handy deines Twins erzeugt von seiner Seite denselben Code, und so erkennen wir das
            Match. Deine Artists, dein Höralter, Genre und Städte werden mit deiner Karte
            gespeichert; andere können sie nicht durchsuchen, nur dein gematchter Twin sieht sie.
            Details findest du in der <Link to="/privacy">Datenschutzerklärung</Link> (auf
            Englisch).
          </>
        ),
      },
      {
        q: "Welches Alter soll ich angeben?",
        a: (
          <>
            Dein Alter am 2. Dezember, dem Tag bevor Wrapped erschienen ist. Wenn du seitdem
            Geburtstag hattest, gib trotzdem das Alter vom 2. Dezember an, denn das zeigt die Seite
            deines Twins, und es muss genau passen. Wenn du Spotify ein ausgedachtes Geburtsdatum
            gegeben hast, nimm dieses Alter und Sternzeichen.
          </>
        ),
      },
      {
        q: "Auf meiner Seite steht kein Höralter oder Genre",
        a: (
          <>
            Spotify zeigt verschiedene Versionen der Seite, wie ihr verbunden seid. Nimm für das
            Höralter das Jahrzehnt von deiner Höralter-Seite in Wrapped. Das Genre ist optional,
            lass es also leer, wenn deine Seite keins zeigt.
          </>
        ),
      },
      {
        q: "Mein Wrapped ist nicht auf Deutsch",
        a: (
          <>
            Screenshots können auf Deutsch, Englisch und Spanisch gelesen werden. Bei anderen
            Sprachen tippst du auf dem Upload-Bildschirm auf „Selbst eintippen“ und gibst deine
            Angaben von Hand ein. Das Match funktioniert genauso, auch wenn das Wrapped deines Twins
            in einer anderen Sprache ist.
          </>
        ),
      },
      {
        q: "Ich habe einen Fehler auf meiner Karte",
        a: (
          <>
            Solange dein Twin noch nicht da ist, öffne deine Karte und tippe auf{" "}
            <strong>Neu anfangen</strong>. Deine Karte wird gelöscht und du kannst sie neu
            ausfüllen. Dein Konto bleibt.
          </>
        ),
      },
      {
        q: "Mein Twin ist noch nicht aufgetaucht",
        a: (
          <>
            Er muss AudioTwin auch erst finden. Man kann nicht nach ihm suchen. Deine Karte wartet
            auf ihn, und sobald er eine passende Karte festlegt, öffnet sich euer Chat. AudioTwin zu
            teilen ist der beste Weg, ihm zu helfen. Wir verschicken noch keine Benachrichtigungen,
            schau also ab und zu vorbei.
          </>
        ),
      },
      {
        q: "Wie lösche ich meine Daten?",
        a: (
          <>
            Öffne oben das Kontomenü und wähle <strong>Meine Daten löschen</strong>. Damit werden
            deine Karte, deine Nachrichten und dein Konto entfernt.
          </>
        ),
      },
    ],
  },
};

export default de;
