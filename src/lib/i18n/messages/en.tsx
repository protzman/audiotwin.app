/**
 * English, the source text. es.tsx and de.tsx must have exactly the same keys (the type checker
 * enforces it). Plain strings for plain text; functions for text with values or links in it.
 */
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Zodiac } from "@/lib/match/fields";

const en = {
  common: {
    tryAgain: "Try again",
    cancel: "Cancel",
    deleting: "Deleting…",
    saving: "Saving…",
    loading: "Loading…",
    close: "Close",
    howMatchingWorks: "How matching works",
    age: "Age",
  },
  header: {
    home: "AudioTwin home",
    tip: "Tip",
    language: "Language",
  },
  footer: {
    faq: "FAQ",
    compare: "Compare",
    safety: "Safety",
    privacy: "Privacy",
    terms: "Terms",
    cookieSettings: "Cookie settings",
    coffee: "Buy me a coffee ☕",
  },
  tip: {
    title: "Enjoying AudioTwin?",
    body: "It's free and made by one person. A coffee keeps the servers on.",
  },
  landing: {
    tasteTitle: "Taste matching",
    tasteBody:
      "Add your top 5 artists and songs to meet your Top-5 twin and join small group chats with people who share your niche favorites.",
    title: "Somewhere out there is your Audio Twin.",
    subtitle: "Spotify told you they exist. Now let's help you find them.",
    cta: "Find my twin",
    steps: [
      {
        title: "Add your Audio Twin slides",
        body: "Upload a screenshot or type it in. The screenshot is read on your phone and never leaves it.",
      },
      {
        title: "We find your twin",
        body: "When your twin adds their slide, the details line up and you're matched. Just the two of you.",
      },
      { title: "Say hi", body: "Your own private chat. Stay anonymous as long as you like." },
    ],
    whatIsTitle: "What is a Spotify Wrapped Audio Twin?",
    whatIsBody:
      "Spotify Wrapped 2026 tells you that one person out there listens the way you do: your Audio Twin. It shows the city they're close to, their age and star sign, and the two artists you both hop between, but not who they are. AudioTwin matches your Audio Twin slide with theirs so the two of you can finally meet. It's free and needs no Spotify login.",
  },
  login: {
    title: "One account, one twin.",
    body: "Signing in keeps matches one-to-one. Your twin never sees your email or photo, only a name if you choose to share one.",
    google: "Continue with Google",
    failed: "Sign-in didn't work. Try again?",
  },
  notFound: {
    message: "This page doesn't exist.",
    chat: "This chat doesn't exist, or it isn't yours.",
    home: "Go home",
  },
  connecting: {
    slowTitle: "Still connecting…",
    slowBody:
      "We can't reach AudioTwin right now. Check your connection, or pause your ad blocker for this site.",
  },
  account: {
    label: (who: string) => `Account: ${who}`,
    signedIn: "Signed in",
    switch: "Switch account",
    signOut: "Sign out",
    deleteData: "Delete my data",
    switchFailed: "Couldn't switch accounts. Try again.",
    deleted: "Your data and account were deleted.",
    deleteFailed: "Couldn't finish deleting. Please try again.",
    deleteTitle: "Delete all your data?",
    deleteBody:
      "This permanently deletes your card, your messages, and your AudioTwin sign-in. If you have a twin, your chat with them closes for good. This can't be undone.",
    deleteConfirm: "Delete everything",
  },
  consent: {
    label: "Cookie settings",
    title: "Your cookies, your choice",
    body: "We use cookies for analytics and ads only with your permission. The app works without them.",
    privacyLink: "Privacy policy",
    reject: "Reject non-essential",
    accept: "Accept all",
    choose: "Choose",
    analytics: "Analytics",
    ads: "Ads",
    save: "Save",
  },
  share: {
    button: "Tell your friends",
    title: "Tell your friends",
    body: "Everyone got an Audio Twin in their Wrapped. Send them here to find theirs. The more people on here, the better the odds yours shows up.",
    native: "Share with friends",
    copy: "Copy link",
    copied: "Link copied. Paste it anywhere.",
    copyFailed: "Couldn't copy.",
    shareFailed: "Couldn't open sharing. Copy the link instead.",
    posterAlt: "Missing poster for your audio twin",
    posterPitch:
      "Or post a missing poster to your story, in case your twin follows the same people.",
    sharePoster: "Share poster",
    savePoster: "Save poster",
    invite:
      "Spotify Wrapped gave you an Audio Twin too. I just put mine on AudioTwin to find who it is. Find yours:",
    posterText: (place: string, a: string, b: string, url: string) =>
      `Looking for my Spotify Audio Twin near ${place}. We both hop between ${a} and ${b}. Is it you? Find yours at ${url}`,
    siteTitle: "AudioTwin: Find your Spotify Audio Twin",
    linkCopied: "Link copied",
    siteShareFailed: (url: string) => `Couldn't share. The link is ${url}`,
    houseAd: "Know someone hunting for their Audio Twin?",
    houseAdButton: "Share",
    advertisement: "Advertisement",
  },
  /** Drawn on the shareable poster image. */
  poster: {
    missing: "Missing",
    subtitle: "my Spotify Audio Twin",
    lastSeen: "Last seen near",
    hop: "We both hop between",
    listeningAge: "Listening age",
    cta: "Is it you? Find your twin at",
  },
  upload: {
    pageTitle: "Your Wrapped slides",
    title: "Add your Wrapped screenshots",
    slide1: `"Your audio twin is close to…"`,
    slide2: `"How you're connected"`,
    languages:
      'Screenshots can be in English, Spanish or German. You can also tap "Type it in instead" below.',
    chooseLabel: "Choose Wrapped screenshots",
    tap: "Tap to upload screenshots",
    tapAgain: "Choose different screenshots",
    reading: (n: number, pct: number) =>
      `Reading ${n} screenshot${n > 1 ? "s" : ""} on your device… ${pct}%`,
    readingLabel: "Reading screenshots",
    firstTime: "First time takes a little longer while the reader downloads.",
    notImages: "Choose screenshots of your Wrapped slides.",
    unreadable:
      "We couldn't read that screenshot. Type the details in instead. Your match will still work.",
    failed: "We couldn't read these images. Try again or type it in.",
    private: "Your screenshots are read on your phone and never uploaded.",
    manual: "Type it in instead",
  },
  submit: {
    checkTitle: "Check every detail",
    checkBody: "Make sure it matches your slide exactly. Your twin's card is matched against it.",
    screenshotAlt: "Your screenshot",
    slideSays: "Your slide says your twin is",
    yearsOld: (n: number) => `${n} years old`,
    listens: (when: string) => `usually listens in the ${when.toLowerCase()}`,
    joined: (when: string) => `joined ${when}`,
    yourSlide: "Your slide",
    hopFrom: "You two hop from…",
    artistA: "Artist A",
    artistB: "Artist B",
    artistsHint: "Spell them exactly as on your slide. A typo means your twin can't find you.",
    didYouMean: (name: string) => `Did you mean ${name}?`,
    listeningAge: "Listening age",
    listeningAgeHint: `It's on your "How you're connected" slide or your Listening Age slide.`,
    decade: (d: number) => `${d}s`,
    topGenre: "Top genre",
    genrePlaceholder: "e.g. Indie Pop",
    optional: "Optional.",
    yourTwin: "Your twin",
    copyFromSlide: "Copy these from your slide.",
    theirCity: "Their city",
    theirCityPlaceholder: "Where is your twin?",
    slideSaysPlace: (place: string) => `Your slide says: “${place}”`,
    theirAge: "Their age",
    theirSign: "Their star sign",
    aboutYou: "About you",
    ageHint:
      "Use your age on Dec 2, even if you've had a birthday since. Only our matching server can read it.",
    yourAge: "Your age on Dec 2",
    yourSign: "Your star sign",
    spotifyBirthdayHint:
      "If your Spotify account has a different birthday than your real one, use Spotify's.",
    tooYoung: (min: number) => `Sorry, you need to be at least ${min} to use AudioTwin.`,
    yourCity: "Your city",
    yourCityPlaceholder: "Where are you?",
    yourCityHint: "Where you actually live. We match anything within about 100 km.",
    displayName: "Display name",
    anonymous: "Anonymous",
    nameHint: "Optional. Only shown if you choose to reveal it.",
    agree: (terms: (text: string) => ReactNode, privacy: (text: string) => ReactNode) => (
      <>
        I'm 16 or older and agree to the {terms("Terms")} and {privacy("Privacy Policy")}.
      </>
    ),
    review: "Review & lock in",
    useScreenshot: "Use a screenshot instead",
    missingFields: "A few fields still need filling in.",
    saveFailed: "Couldn't save your card. Check your connection and try again.",
    lockTitle: "Lock in your card?",
    lockBody:
      "Make sure it matches your slide. You can start over until your twin joins, but once you're matched your card is final.",
    spellingTitle: "Matching depends on spelling.",
    spellingBody: "Your twin can only find you if these artists are spelled exactly like theirs.",
    genre: "Genre",
    you: "You",
    twin: "Twin",
    checkAgain: "Let me check again",
    locking: "Locking in…",
    lock: "Lock it in",
  },
  cityPicker: {
    label: "City",
    placeholder: "Choose a city",
    search: (label: string) => `Search ${label.toLowerCase()}`,
    searchPlaceholder: "City, or city, state / country",
    startTyping: "Start typing a city",
    keepTyping: "Keep typing…",
    searching: "Searching…",
    noMatch: "No match. Try the nearest bigger town.",
    loadFailed: "Couldn't load cities.",
  },
  zodiacPicker: { pick: "Pick one" },
  zodiac: {
    aries: "Aries",
    taurus: "Taurus",
    gemini: "Gemini",
    cancer: "Cancer",
    leo: "Leo",
    virgo: "Virgo",
    libra: "Libra",
    scorpio: "Scorpio",
    sagittarius: "Sagittarius",
    capricorn: "Capricorn",
    aquarius: "Aquarius",
    pisces: "Pisces",
  } satisfies Record<Zodiac, string>,
  me: {
    opening: "Opening your chat…",
    match: (self: string, twin: string) => `It's a match · ${self} ⟷ ${twin}`,
    namedHere: (name: string) => `${name} is here.`,
    twinHere: (city: string) => `Your Audio Twin from ${city} is here.`,
    matchedBody:
      "Your twin locked in a matching card. Say hi! You can stay anonymous as long as you like.",
    tasteMatches: (n: number) => `You also have ${n} taste ${n === 1 ? "match" : "matches"} →`,
    viewChat: "View chat",
    cardLocked: "Card locked",
    waiting: "waiting",
    notYet: (city: string) => `Your twin in ${city} hasn't shown up yet.`,
    waitingBody:
      "You can leave this page. Your chat opens as soon as they lock in a matching card.",
    conflictTitle: "Your twin's seat is taken.",
    conflictBody:
      "Someone already matched with a card identical to yours. If you think they're not the real twin, tell us. We review every report.",
    reportThanks: "Thanks, we'll take a look.",
    reportPlaceholder: "Anything we should know? (optional)",
    sendFailed: "Couldn't send. Try again.",
    reportIt: "Report it",
    updateLabel: "Matching update",
    reenterTitle: "Please update your card.",
    reenterBody:
      "We changed how matching works to find your twin faster, and we added taste matching: meet your Top-5 twin and people with your taste. Re-upload your Audio Twin slides once to keep your place. Your card and chats stay as they are.",
    reenter: "Update my card",
    spellingCheckBody:
      "We don't keep your personal details, like your age or star sign, so we can't fix your card for you. Your twin can only find you if your artists are spelled exactly like theirs. If anything looks off, re-enter your card.",
    youEntered: "You entered",
    spellingLooksRight: "Looks right",
    mistakeTitle: "Made a mistake on your card?",
    mistakeBody: "Start over to enter it again. Your account stays, only your card is removed.",
    startOver: "Start over",
    twinFound: "Your twin just found you!",
    startOverFailed: "Couldn't start over. Check your connection and try again.",
    startOverTitle: "Start over?",
    startOverBody:
      "Your current card is deleted and you'll fill it in again. If your twin hasn't joined yet, you won't lose them. They'll find your new card as long as it matches their slide.",
    keepCard: "Keep my card",
    deleteAndStart: "Delete and start over",
  },
  notices: {
    title: "Message from the AudioTwin team",
    gotIt: "Got it",
  },
  name: {
    show: "Show my name to my twin",
    label: "Display name",
    saved: "Saved",
    saveFailed: "Couldn't save your name. Check your connection.",
    toggleFailed: "Couldn't save. Try again.",
  },
  onboard: {
    slide3: `"My Top Artists" (optional, for taste matching)`,
    slide4: `"Your top songs" (optional)`,
    tasteTitle: "Your top 5",
    tasteBody:
      "Optional. Add your Top artists and Top songs to also meet your Top-5 twin and taste groups.",
    tasteAdd: "Add my top 5 now",
    addLater: "Add later",
    stored:
      "We save the details above so our matching server can find your twin, even if one of you made a small typo. Only the server can read them, and you can delete them anytime. Your screenshots never leave your device.",
    upgradeTitle: "Re-upload your card",
    upgradeBody:
      "Add your two Audio Twin slides again. Your card and your place stay as they are, and matching gets more forgiving: small typos and a nearby city still match.",
    upgradeTasteBody:
      "Add your Top artists and Top songs too, if you like, to also get taste matches.",
    upgradeReview: "Review & save",
    upgradeLockTitle: "Save your slides?",
    upgradeLockBody: "Check that everything matches your slide. You can re-upload again later.",
    upgradeSave: "Save",
    upgradeSaving: "Saving…",
    upgradeSaved: "Saved. We're looking for your twin.",
    upgradeFailed: "Couldn't save. Check your connection and try again.",
    nudgeTitle: "We made some changes.",
    nudgeBody: "If you want a quicker match, re-upload your card one more time.",
    nudgeCta: "Re-upload my card",
  },
  profile: {
    title: "Your profile",
    twinTitle: "Audio Twin match",
    updateBadge: "Update",
    twinOld: "Re-upload for faster matching. Small typos and nearby cities will still match.",
    twinSaved: "Saved for matching. Update them if something's off.",
    twinLocked: "Your twin found you, so these are final.",
    matched: "Matched",
    update: "Update",
    tasteTitle: "Top 5 taste match",
    tasteSaved: "Matching you with your Top-5 twin and taste groups.",
    add: "Add",
    change: "Change",
    startOver: "Start over from scratch",
  },
  banner: {
    taste: "You spoke, we listened: taste matching is here.",
    tasteMore: "It's brand new, so bear with us.",
    try: "Try it →",
    dismiss: "Dismiss announcement",
  },
  taste: {
    badge: "New",
    entryCta: "Add my top 5",
    uploadTitle: "Add your Top artists and Top songs screenshots",
    uploadSlide1: `"My Top Artists" (the numbered list)`,
    uploadSlide2: `"Your top songs"`,
    uploadChoose: "Choose Top artists and Top songs screenshots",
    uploadNotImages: "Choose screenshots of your Top artists and Top songs slides.",
    prefilled: "We filled in what we could read. Check every name and fill in anything missing.",
    entry: "Find people with your taste",
    entryBody: "Add your Wrapped top 5 artists and songs to get your Top-5 twin and taste groups.",
    profileSaved: "Taste profile saved. We're looking for your people now.",
    label: "Taste matching",
    title: "Your Wrapped taste",
    intro: "Copy your Top artists and Top songs slides from Spotify Wrapped, in order.",
    artistsTitle: "Your top artists",
    artist: (n: number) => `Artist #${n}`,
    songsTitle: "Your top songs",
    song: (n: number) => `Song #${n}`,
    by: "by",
    songArtists: "Artist(s), separated by commas",
    wantTitle: "How do you want to match?",
    wantOne: "Top-5 twin",
    wantOneBody: "One-on-one with someone who has the exact same 5 top artists.",
    wantGroups: "Groups",
    wantGroupsBody: "Groups of 3–5 people who share your rarer artists. Up to 3 groups.",
    wantBoth: "Both",
    wantBothBody: "Your Top-5 twin and up to 3 groups.",
    consent:
      "Your profile is stored only to find matches. Nobody can browse it, and you can remove it anytime.",
    save: "Save my taste",
    saving: "Saving…",
    missing: "Fill in all 5 artists and all 5 songs with their artists.",
    distinct: "Your 5 top artists need to be 5 different artists.",
    saveFailed: "Couldn't save. Check your connection and try again.",
    savedTitle: "You're in.",
    savedBody:
      "We're looking for your people. Each time someone new adds their top 5, we check them against you, so rare taste can take a while. Your matches will show up in Chats.",
    remove: "Change or remove my taste",
    removeTitle: "Change your taste?",
    removeBody:
      "This removes your taste profile, takes you out of your Top-5 twin and group chats, and deletes every message you sent in them. Your twin chat stays. You can add your top 5 again right after.",
    removeConfirm: "Remove and start over",
    removing: "Removing…",
    removeFailed: "Couldn't remove it. Check your connection and try again.",
    back: "Back to my card",
  },
  inbox: {
    addTaste: "Add your top 5 on your card page to join",
    notChosen: "Not chosen",
    lookingOne: "Looking for someone with your exact top 5…",
    lookingGroup: "Looking for your people…",
    leftGroup: "You left this group",
    people: (n: number) => `${n} people`,
    title: "Chats",
    twin: "Twin",
    topFive: "Top-5 twin",
    group: (number: number) => `Group ${number}`,
    waitingTwin: "Waiting for your twin",
    soon: "Coming soon",
    openConversation: "Open your conversation",
    emptyTitle: "Your conversations",
    emptyBody: "Choose a chat to start talking. Your matches will appear here.",
    back: "Back to chats",
    myCard: "My card",
    createCard: "Create your card",
    settings: "Name & chat settings",
    loadFailed: "Couldn't load your chats. Check your connection and reload the page.",
  },
  chat: {
    leaveGroup: "Leave group",
    leaveTitle: "Leave this group?",
    leaveBody: "You won't get new messages, and we'll look for a new group for you.",
    leftNote: "You left this group.",
    endedNote: "This chat has ended.",
    groupHi: "Say hi to your group 👋",
    groupHiBody: (shared: string) => `You all have ${shared} in your top artists.`,
    oneHi: "Say hi to your Top-5 twin 👋",
    oneHiBody: "The exact same five top artists. That almost never happens.",
    yourTwin: "Your Audio Twin",
    icebreakers: [
      "What's your #1 song this year?",
      "Which artist deserves more love?",
      "What's your dream concert?",
    ],
    slowDown: "Slow down a sec",
    sendFailed: "Message couldn't send. Try again.",
    blockedToast: "Chat blocked",
    reported: "Report received. Thank you.",
    reportWho: "Who is this about? (optional)",
    actionFailed: "Couldn't save that. Please try again.",
    with: (name: string) => `Chat with ${name}`,
    options: "Chat options",
    blockedNote: "This chat is blocked. You don't need to do anything else.",
    notJoined: "Your twin hasn't joined yet. Your conversation can start when they arrive.",
    loadFailed: "Couldn't load this conversation. Reopen the chat to try again.",
    tuningIn: "Tuning in…",
    sayHi: "Say hi to your Audio Twin 👋",
    sayHiBody: "Your taste already clicked. Start with a little music talk.",
    blockTitle: "Block this chat?",
    reportTitle: "Report this chat",
    menuBody: "Make this space comfortable for you.",
    blockBody: "Both of you will be unable to send more messages in this conversation.",
    reportBody: "Tell us what happened. Your report will be sent for review.",
    block: "Block",
    report: "Report",
    reason: "Reason",
    blockChat: "Block chat",
    sendReport: "Send report",
    safety: "Stay safe: don't share personal details or open strange links. Report anything odd.",
    messageLabel: "Message your Audio Twin",
    unavailable: "Chat is unavailable",
    placeholder: "Find your frequency…",
    send: "Send message",
    sendingMessage: "Sending message",
    conversation: "Conversation",
    you: "You",
    twin: "Your twin",
    sending: "sending…",
    newMessages: "New messages ↓",
    unreadDivider: "New messages",
    unread: "Unread",
  },
  legal: {
    englishOnly: "",
  },
  faq: {
    title: "Spotify Wrapped Audio Twin FAQ",
    subtitle: "How AudioTwin finds your twin.",
    items: [
      {
        q: "What is a Spotify Wrapped Audio Twin?",
        a: (
          <>
            Your Audio Twin is the person Spotify Wrapped 2026 says listens most like you. Your
            Wrapped shows the city they're close to, their age and star sign, and the two artists
            you both hop between, but not their name or profile.
          </>
        ),
      },
      {
        q: "How do I find my Spotify Audio Twin?",
        a: (
          <>
            Spotify doesn't tell you who they are, so you both need to be on AudioTwin. Sign in, add
            your Audio Twin slides (upload screenshots or type in what they say) and lock in your
            card. When your twin does the same, the details line up and you're matched into a
            private chat. Sharing AudioTwin with friends makes it more likely your twin hears about
            it.
          </>
        ),
      },
      {
        q: "Can Spotify tell me who my Audio Twin is?",
        a: (
          <>
            No. Spotify only shows a few details about your twin, not their name or account, and
            there's no way to message them in the app. AudioTwin is a fan-made way for the two of
            you to find each other, and isn't affiliated with Spotify.
          </>
        ),
      },
      {
        q: "Can I chat with my Audio Twin?",
        a: (
          <>
            Yes. Once your twin adds a matching card, a private one-on-one chat opens, with messages
            in real time. You can also chat with your <Link to="/taste">Top-5 twin</Link> (someone
            with your exact top 5 artists) and in small groups of people who share your taste.
          </>
        ),
      },
      {
        q: "Is AudioTwin anonymous?",
        a: (
          <>
            Yes. Nobody in a chat sees your email, photo or Spotify account, and there's no Spotify
            login. Your twin only sees a name if you choose to share one, and taste chats use
            made-up names like "Vinyl Fox". You can leave or block a chat at any time.
          </>
        ),
      },
      {
        q: "Is it safe to chat with strangers on AudioTwin?",
        a: (
          <>
            Every chat starts with a safety reminder: don't share personal details you wouldn't want
            a stranger to have. You can block a chat or report a message from the chat menu, and
            reports come straight to us. Leaving or blocking takes effect right away.
          </>
        ),
      },
      {
        q: "Is my Audio Twin a real person?",
        a: (
          <>
            Yes, Spotify matches you with another real listener. You'll only meet them here if they
            add their slide too, so it can take a while.
          </>
        ),
      },
      {
        q: "What goes into a match?",
        a: (
          <>
            <p>Everything has to line up between your card and your twin's:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>
                The two artists you "hop" between (in either order; a small typo in one of them is
                fine)
              </li>
              <li>Your listening age (the decade)</li>
              <li>Your star sign and your twin's</li>
              <li>Your age and your twin's, within a year</li>
              <li>Your cities, within about 100 km of each other</li>
            </ul>
            <p className="mt-2">
              Your slide describes your twin, and theirs describes you, so each of you enters your
              own details plus what your slide says about the other person. Only your real twin's
              card fits.
            </p>
          </>
        ),
      },
      {
        q: "Why do you need my age and star sign?",
        a: (
          <>
            They're how we know you're really each other's twin: your twin's slide shows your age
            and sign, so your card has to agree with it. Without them, anyone with the same two
            artists could claim the seat.
          </>
        ),
      },
      {
        q: "Is my age and star sign stored anywhere?",
        a: (
          <>
            Yes, for cards added or re-uploaded from Dec 4, 2026: the artists, listening age, genre,
            ages, star signs and cities from your slides are saved so our matching server can find
            your twin, even if one of you made a small typo. Only the server can read them. Your
            twin never sees your age or sign, other users can't browse anything, and you can delete
            it all anytime with <strong>Delete my data</strong>. Your screenshots never leave your
            device. See the <Link to="/privacy">privacy policy</Link> for the details.
          </>
        ),
      },
      {
        q: "Which age should I enter?",
        a: (
          <>
            Your age on Dec 2, the day before Wrapped came out. If you've had a birthday since,
            still enter the age you were on Dec 2, because that's what your twin's slide shows and
            it has to match exactly. If you gave Spotify a made-up birthday, enter that age and star
            sign.
          </>
        ),
      },
      {
        q: "My slide doesn't mention a listening age or genre",
        a: (
          <>
            Spotify shows different versions of the "How you're connected" slide. For the listening
            age, use the decade from your Listening Age slide in Wrapped. Genre is optional, so
            leave it blank if your slide doesn't show one.
          </>
        ),
      },
      {
        q: "My Wrapped isn't in English",
        a: (
          <>
            Screenshot reading works in English, Spanish and German. For other languages, tap "Type
            it in instead" on the upload screen and enter your details by hand. Your match works
            exactly the same, even if your twin's Wrapped is in a different language.
          </>
        ),
      },
      {
        q: "I made a mistake on my card",
        a: (
          <>
            As long as your twin hasn't joined yet, open your card and tap{" "}
            <strong>Start over</strong>. Your card is deleted and you can fill it in again. Your
            account stays.
          </>
        ),
      },
      {
        q: "My twin hasn't shown up yet",
        a: (
          <>
            They have to find AudioTwin too. There's no way to search for them. Your card waits for
            them, and the moment they lock in a matching card, your chat opens. Sharing AudioTwin is
            the best way to help them find it. We don't send notifications yet, so check back now
            and then.
          </>
        ),
      },
      {
        q: "Can I find people with the same Spotify Wrapped top 5?",
        a: (
          <>
            Yes. Open <Link to="/taste">Find people with your taste</Link> and add your Wrapped Top
            artists and Top songs screenshots. Someone with the exact same top 5 artists, in any
            order, becomes your <strong>Top-5 twin</strong>, with a one-on-one chat. You can also
            join small group chats of 3–5 people who share your less mainstream artists. Chats are
            anonymous, and new matches come in as more people add their top 5.
          </>
        ),
      },
      {
        q: "How do I change or remove my taste profile?",
        a: (
          <>
            Open <Link to="/taste">Find people with your taste</Link> and choose{" "}
            <strong>Change or remove my taste</strong>. It takes you out of your Top-5 twin and
            group chats and deletes your messages there. Your twin chat stays.
          </>
        ),
      },
      {
        q: "How do I delete my data?",
        a: (
          <>
            Open the account menu at the top of the screen and choose{" "}
            <strong>Delete my data</strong>. It removes your card, your messages and your account.
          </>
        ),
      },
    ] as { q: string; a: ReactNode }[],
  },
};

export default en;
