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
    compare: "Vergleich",
    safety: "Sicherheit",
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
    tasteTitle: "Geschmacks-Matching",
    tasteBody:
      "Trag deine Top 5 Artists und Songs ein, triff deinen Top-5-Twin und komm in kleine Gruppenchats mit Leuten, die deine Nischen-Favoriten teilen.",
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
    pageTitle: "Deine Wrapped-Seiten",
    title: "Füge deine Wrapped-Screenshots hinzu",
    slide1: "Die Seite mit deinem Audio Twin (Stadt, Alter, Sternzeichen)",
    slide2: "Die Seite, wie ihr verbunden seid (die zwei Artists)",
    languages:
      "Screenshots können auf Deutsch, Englisch oder Spanisch sein. Du kannst auch unten auf „Selbst eintippen“ tippen.",
    chooseLabel: "Wrapped-Screenshots auswählen",
    tap: "Tippen, um Screenshots hochzuladen",
    tapAgain: "Andere Screenshots auswählen",
    reading: (n: number, pct: number) =>
      `${n} Screenshot${n > 1 ? "s werden" : " wird"} auf deinem Gerät gelesen… ${pct}%`,
    readingLabel: "Screenshots werden gelesen",
    firstTime: "Beim ersten Mal dauert es etwas länger, weil der Leser heruntergeladen wird.",
    notImages: "Wähle Screenshots deiner Wrapped-Seiten aus.",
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
      "Gib dein Alter am 2. Dezember an, auch wenn du seitdem Geburtstag hattest. Nur unser Matching-Server kann es lesen.",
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
    tasteMatches: (n: number) =>
      `Du hast außerdem ${n} Geschmacks-${n === 1 ? "Match" : "Matches"} →`,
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
    reenterTitle: "Bitte aktualisiere deine Karte.",
    reenterBody:
      "Wir haben das Matching umgebaut, damit wir deinen Twin schneller finden, und Geschmacks-Matching hinzugefügt: Triff deinen Top-5-Twin und Leute mit deinem Geschmack. Lade deine Audio-Twin-Seiten einmal neu hoch, um deinen Platz zu behalten. Deine Karte und Chats bleiben, wie sie sind.",
    reenter: "Karte aktualisieren",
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
  name: {
    show: "Meinem Twin meinen Namen zeigen",
    label: "Anzeigename",
    saved: "Gespeichert",
    saveFailed: "Dein Name konnte nicht gespeichert werden. Prüf deine Verbindung.",
    toggleFailed: "Speichern hat nicht geklappt. Versuch es nochmal.",
  },
  onboard: {
    slide3: "„Meine Top-Künstler:innen“ (optional, fürs Geschmacks-Matching)",
    slide4: "„Deine Top-Songs“ (optional)",
    tasteTitle: "Deine Top 5",
    tasteBody:
      "Optional. Füge deine Top-Artists und Top-Songs hinzu, um auch deinen Top-5-Twin und Geschmacksgruppen zu treffen.",
    tasteAdd: "Meine Top 5 jetzt hinzufügen",
    addLater: "Später",
    stored:
      "Wir speichern die Angaben oben, damit unser Matching-Server deinen Twin findet, auch wenn einer von euch sich leicht vertippt hat. Nur der Server kann sie lesen, und du kannst sie jederzeit löschen. Deine Screenshots verlassen nie dein Gerät.",
    upgradeTitle: "Lade deine Karte neu hoch",
    upgradeBody:
      "Füge deine zwei Audio-Twin-Seiten nochmal hinzu. Deine Karte und dein Platz bleiben, und das Matching wird nachsichtiger: Kleine Tippfehler und eine Stadt in der Nähe passen trotzdem.",
    upgradeTasteBody:
      "Wenn du magst, füge auch deine Top-Artists und Top-Songs hinzu, um Geschmacks-Matches zu bekommen.",
    upgradeReview: "Prüfen & speichern",
    upgradeLockTitle: "Seiten speichern?",
    upgradeLockBody:
      "Prüf, ob alles zu deiner Seite passt. Du kannst sie später nochmal hochladen.",
    upgradeSave: "Speichern",
    upgradeSaving: "Wird gespeichert…",
    upgradeSaved: "Gespeichert. Wir suchen deinen Twin.",
    upgradeFailed: "Speichern fehlgeschlagen. Prüf deine Verbindung und versuch es nochmal.",
    nudgeTitle: "Wir haben einiges verbessert.",
    nudgeBody: "Wenn du schneller ein Match willst, lade deine Karte noch ein letztes Mal hoch.",
    nudgeCta: "Karte neu hochladen",
  },
  profile: {
    title: "Dein Profil",
    twinTitle: "Audio-Twin-Match",
    updateBadge: "Update",
    twinOld:
      "Lade sie neu hoch für schnelleres Matching. Kleine Tippfehler und Städte in der Nähe passen trotzdem.",
    twinSaved: "Fürs Matching gespeichert. Aktualisiere sie, wenn etwas nicht stimmt.",
    twinLocked: "Dein Twin hat dich gefunden, deshalb sind sie final.",
    matched: "Gematcht",
    update: "Aktualisieren",
    tasteTitle: "Top-5-Geschmacks-Match",
    tasteSaved: "Wir matchen dich mit deinem Top-5-Twin und Geschmacksgruppen.",
    add: "Hinzufügen",
    change: "Ändern",
    startOver: "Ganz von vorn anfangen",
  },
  banner: {
    taste: "Ihr wolltet es: Geschmacks-Matching ist da.",
    tasteMore: "Es ist ganz neu, also habt etwas Geduld mit uns.",
    try: "Ausprobieren →",
    dismiss: "Hinweis schließen",
  },
  taste: {
    badge: "Neu",
    entryCta: "Meine Top 5 eintragen",
    uploadTitle: "Füg Screenshots deiner Top-Artists und Top-Songs hinzu",
    uploadSlide1: `„Meine Top-Artists“ (die nummerierte Liste)`,
    uploadSlide2: `„Deine Top-Songs“`,
    uploadChoose: "Screenshots von Top-Artists und Top-Songs auswählen",
    uploadNotImages: "Wähl Screenshots deiner Folien „Top-Artists“ und „Top-Songs“ aus.",
    prefilled:
      "Wir haben eingetragen, was wir lesen konnten. Prüf jeden Namen und ergänz, was fehlt.",
    entry: "Finde Leute mit deinem Geschmack",
    entryBody:
      "Trag deine Wrapped Top-5-Artists und -Songs ein und finde deinen Top-5-Twin und Geschmacksgruppen.",
    profileSaved: "Geschmacksprofil gespeichert. Wir suchen jetzt nach deinen Leuten.",
    label: "Geschmacks-Matching",
    title: "Dein Wrapped-Geschmack",
    intro:
      "Übertrag deine Folien „Top-Artists“ und „Top-Songs“ aus Spotify Wrapped, in der richtigen Reihenfolge.",
    artistsTitle: "Deine Top-Artists",
    artist: (n: number) => `Artist #${n}`,
    songsTitle: "Deine Top-Songs",
    song: (n: number) => `Song #${n}`,
    by: "von",
    songArtists: "Artist(s), durch Kommas getrennt",
    wantTitle: "Wie möchtest du gematcht werden?",
    wantOne: "Top-5-Twin",
    wantOneBody: "Eins zu eins mit jemandem, der genau dieselben 5 Top-Artists hat.",
    wantGroups: "Gruppen",
    wantGroupsBody:
      "Gruppen aus 3–5 Leuten, die deine selteneren Artists teilen. Bis zu 3 Gruppen.",
    wantBoth: "Beides",
    wantBothBody: "Dein Top-5-Twin und bis zu 3 Gruppen.",
    consent:
      "Dein Profil wird nur gespeichert, um Matches zu finden. Niemand kann es durchsuchen, und du kannst es jederzeit entfernen.",
    save: "Geschmack speichern",
    saving: "Wird gespeichert…",
    missing: "Füll alle 5 Artists und alle 5 Songs mit ihren Artists aus.",
    distinct: "Deine 5 Top-Artists müssen 5 verschiedene Artists sein.",
    saveFailed: "Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.",
    savedTitle: "Du bist dabei.",
    savedBody:
      "Wir suchen nach deinen Leuten. Jedes Mal, wenn jemand Neues seine Top 5 einträgt, gleichen wir sie mit deinen ab – bei seltenem Geschmack kann das dauern. Deine Matches erscheinen unter Chats.",
    remove: "Meinen Geschmack ändern oder entfernen",
    removeTitle: "Geschmack ändern?",
    removeBody:
      "Dein Geschmacksprofil wird entfernt, du verlässt den Chat mit deinem Top-5-Twin und deine Gruppenchats, und alle Nachrichten, die du dort geschrieben hast, werden gelöscht. Der Chat mit deinem Twin bleibt. Du kannst deine Top 5 gleich danach neu eintragen.",
    removeConfirm: "Entfernen und neu anfangen",
    removing: "Wird entfernt…",
    removeFailed: "Entfernen hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.",
    back: "Zurück zu meiner Karte",
  },
  inbox: {
    addTaste: "Trag auf deiner Kartenseite deine Top 5 ein, um mitzumachen",
    notChosen: "Nicht ausgewählt",
    lookingOne: "Wir suchen jemanden mit genau deinen Top 5…",
    lookingGroup: "Wir suchen deine Leute…",
    leftGroup: "Du hast diese Gruppe verlassen",
    people: (n: number) => `${n} Personen`,
    title: "Chats",
    twin: "Twin",
    topFive: "Top-5-Twin",
    group: (number: number) => `Gruppe ${number}`,
    waitingTwin: "Warten auf deinen Twin",
    soon: "Demnächst verfügbar",
    openConversation: "Deinen Chat öffnen",
    emptyTitle: "Deine Unterhaltungen",
    emptyBody: "Wähle einen Chat, um dich auszutauschen. Deine Matches erscheinen hier.",
    back: "Zurück zu den Chats",
    myCard: "Meine Karte",
    createCard: "Deine Karte erstellen",
    settings: "Name und Chat-Einstellungen",
    loadFailed:
      "Deine Chats konnten nicht geladen werden. Prüfe deine Verbindung und lade die Seite neu.",
  },
  chat: {
    leaveGroup: "Gruppe verlassen",
    leaveTitle: "Diese Gruppe verlassen?",
    leaveBody:
      "Du bekommst keine neuen Nachrichten mehr, und wir suchen eine neue Gruppe für dich.",
    leftNote: "Du hast diese Gruppe verlassen.",
    endedNote: "Dieser Chat ist beendet.",
    groupHi: "Sag Hallo zu deiner Gruppe 👋",
    groupHiBody: (shared: string) => `Ihr habt alle ${shared} in euren Top-Artists.`,
    oneHi: "Sag Hallo zu deinem Top-5-Twin 👋",
    oneHiBody: "Genau dieselben fünf Top-Artists. Das passiert fast nie.",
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
    reportWho: "Um wen geht es? (optional)",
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
      "Pass auf dich auf: Teile keine persönlichen Daten, öffne keine fremden Links. Melde Verdächtiges.",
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
    unreadDivider: "Neue Nachrichten",
    unread: "Ungelesen",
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
        q: "Kann ich mit meinem Audio Twin chatten?",
        a: (
          <>
            Ja. Sobald dein Twin eine passende Karte einträgt, öffnet sich ein privater Chat zu
            zweit, mit Nachrichten in Echtzeit. Du kannst auch mit deinem{" "}
            <Link to="/taste">Top-5-Twin</Link> chatten (jemand mit genau deinen 5 Top-Artists) und
            in kleinen Gruppen mit Leuten, die deinen Geschmack teilen.
          </>
        ),
      },
      {
        q: "Ist AudioTwin anonym?",
        a: (
          <>
            Ja. Niemand im Chat sieht deine E-Mail, dein Foto oder dein Spotify-Konto, und es gibt
            keinen Spotify-Login. Dein Twin sieht nur einen Namen, wenn du ihn teilen willst, und in
            Geschmacks-Chats gibt es ausgedachte Namen wie „Vinyl Fox". Du kannst einen Chat
            jederzeit verlassen oder blockieren.
          </>
        ),
      },
      {
        q: "Ist es sicher, auf AudioTwin mit Fremden zu chatten?",
        a: (
          <>
            Jeder Chat beginnt mit einem Sicherheitshinweis: Teil keine persönlichen Daten, die ein
            Fremder nicht haben sollte. Über das Chat-Menü kannst du einen Chat blockieren oder eine
            Nachricht melden, und Meldungen gehen direkt an uns. Verlassen und Blockieren wirken
            sofort.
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
              <li>
                Die zwei Artists, zwischen denen ihr „springt“ (egal in welcher Reihenfolge; ein
                kleiner Tippfehler bei einem ist okay)
              </li>
              <li>Euer Höralter (das Jahrzehnt)</li>
              <li>Dein Sternzeichen und das deines Twins</li>
              <li>Dein Alter und das deines Twins, auf ein Jahr genau</li>
              <li>Eure Städte, im Umkreis von etwa 100 km</li>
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
            Ja, für Karten, die ab dem 4. Dezember 2026 hinzugefügt oder neu hochgeladen wurden: Die
            Artists, das Höralter, Genre, Alter, Sternzeichen und Städte von deinen Seiten werden
            gespeichert, damit unser Matching-Server deinen Twin findet, auch bei einem kleinen
            Tippfehler. Nur der Server kann sie lesen. Dein Twin sieht dein Alter und Sternzeichen
            nie, niemand kann etwas durchsuchen, und du kannst alles jederzeit mit{" "}
            <strong>Meine Daten löschen</strong> entfernen. Deine Screenshots verlassen nie dein
            Gerät. Details findest du in der <Link to="/privacy">Datenschutzerklärung</Link> (auf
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
        q: "Kann ich Leute mit denselben Spotify Wrapped Top 5 finden?",
        a: (
          <>
            Ja. Öffne <Link to="/taste">Finde Leute mit deinem Geschmack</Link> und lade deine
            Wrapped-Screenshots mit Top-Artists und Top-Songs hoch. Wer genau dieselben 5
            Top-Artists hat, egal in welcher Reihenfolge, wird dein <strong>Top-5-Twin</strong>, mit
            einem Chat zu zweit. Außerdem kannst du in kleine Gruppenchats mit 3–5 Leuten kommen,
            die deine weniger bekannten Artists teilen. Die Chats sind anonym, und neue Matches
            kommen dazu, sobald mehr Leute ihre Top 5 eintragen.
          </>
        ),
      },
      {
        q: "Wie ändere oder entferne ich mein Geschmacksprofil?",
        a: (
          <>
            Öffne <Link to="/taste">Finde Leute mit deinem Geschmack</Link> und wähl{" "}
            <strong>Meinen Geschmack ändern oder entfernen</strong>. Du verlässt damit den Chat mit
            deinem Top-5-Twin und deine Gruppenchats, und deine Nachrichten dort werden gelöscht.
            Der Chat mit deinem Twin bleibt.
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
