import { Link } from "react-router";
import Page from "@/components/Page";

type QA = { q: string; a: React.ReactNode };

const FAQ: QA[] = [
  {
    q: "What is a Spotify Wrapped Audio Twin?",
    a: (
      <>
        Your Audio Twin is the person Spotify Wrapped 2026 says listens most like you. Your Wrapped
        shows the city they're close to, their age and star sign, and the two artists you both hop
        between, but not their name or profile.
      </>
    ),
  },
  {
    q: "How do I find my Spotify Audio Twin?",
    a: (
      <>
        Spotify doesn't tell you who they are, so you both need to be on AudioTwin. Sign in, add
        your Audio Twin slides (upload screenshots or type in what they say) and lock in your card.
        When your twin does the same, the details line up and you're matched into a private chat.
        Sharing AudioTwin with friends makes it more likely your twin hears about it.
      </>
    ),
  },
  {
    q: "Can Spotify tell me who my Audio Twin is?",
    a: (
      <>
        No. Spotify only shows a few details about your twin, not their name or account, and there's
        no way to message them in the app. AudioTwin is a fan-made way for the two of you to find
        each other, and isn't affiliated with Spotify.
      </>
    ),
  },
  {
    q: "Is my Audio Twin a real person?",
    a: (
      <>
        Yes, Spotify matches you with another real listener. You'll only meet them here if they add
        their slide too, so it can take a while.
      </>
    ),
  },
  {
    q: "What goes into a match?",
    a: (
      <>
        <p>Everything has to line up between your card and your twin's:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>The two artists you "hop" between (in either order)</li>
          <li>Your listening age (the decade)</li>
          <li>Your age and star sign, and your twin's</li>
          <li>Your countries, and your cities within about 100 km of each other</li>
        </ul>
        <p className="mt-2">
          Your slide describes your twin, and theirs describes you, so each of you enters your own
          details plus what your slide says about the other person. Only your real twin's card fits.
        </p>
      </>
    ),
  },
  {
    q: "Why do you need my age and star sign?",
    a: (
      <>
        They're how we know you're really each other's twin: your twin's slide shows your age and
        sign, so your card has to agree with it. Without them, anyone with the same two artists
        could claim the seat.
      </>
    ),
  },
  {
    q: "Is my age and star sign stored anywhere?",
    a: (
      <>
        No. Your phone mixes your details into a <em>match code</em>, a long scrambled string,
        before anything is sent. The code doesn't contain your age or sign in readable form, and
        only you and your twin can ever see it. Your twin's phone builds the same code from their
        side, and that's how we spot the match. Your artists, listening age, genre and cities are
        saved with your card; other users can't browse them, and only your matched twin sees them.
        See the <Link to="/privacy">privacy policy</Link> for the details.
      </>
    ),
  },
  {
    q: "Which age should I enter?",
    a: (
      <>
        Your age on Dec 2, the day before Wrapped came out. If you've had a birthday since, still
        enter the age you were on Dec 2, because that's what your twin's slide shows and it has to
        match exactly. If you gave Spotify a made-up birthday, enter that age and star sign.
      </>
    ),
  },
  {
    q: "My slide doesn't mention a listening age or genre",
    a: (
      <>
        Spotify shows different versions of the "How you're connected" slide. For the listening age,
        use the decade from your Listening Age slide in Wrapped. Genre is optional, so leave it
        blank if your slide doesn't show one.
      </>
    ),
  },
  {
    q: "My Wrapped isn't in English",
    a: (
      <>
        Screenshot reading works best in English for now, and we're working on more languages. Tap
        "Type it in instead" on the upload screen and enter your details by hand. Your match works
        exactly the same.
      </>
    ),
  },
  {
    q: "I made a mistake on my card",
    a: (
      <>
        As long as your twin hasn't joined yet, open your card and tap <strong>Start over</strong>.
        Your card is deleted and you can fill it in again. Your account stays.
      </>
    ),
  },
  {
    q: "My twin hasn't shown up yet",
    a: (
      <>
        They have to find AudioTwin too. There's no way to search for them. Your card waits for
        them, and the moment they lock in a matching card, your chat opens. Sharing AudioTwin is the
        best way to help them find it. We don't send notifications yet, so check back now and then.
      </>
    ),
  },
  {
    q: "How do I delete my data?",
    a: (
      <>
        Open the account menu at the top of the screen and choose <strong>Delete my data</strong>.
        It removes your card, your messages and your account.
      </>
    ),
  },
];

export default function Faq() {
  return (
    <Page>
      <div className="mt-6 [&_a]:text-lime-400 [&_a]:underline">
        <h1 className="text-3xl font-black">Spotify Wrapped Audio Twin FAQ</h1>
        <p className="mt-2 text-muted-foreground">How AudioTwin finds your twin.</p>
        <div className="mt-6 grid gap-3">
          {FAQ.map(({ q, a }) => (
            <details
              key={q}
              className="group rounded-2xl border border-border bg-card/80 p-4 backdrop-blur"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {q}
                <span
                  aria-hidden="true"
                  className="text-lime-400 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div data-answer className="mt-3 text-sm leading-6 text-muted-foreground">
                {a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </Page>
  );
}
