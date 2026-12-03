import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { FaqJsonLd } from "@/lib/seo";
import Page from "@/components/Page";

type QA = { q: string; a: React.ReactNode };

const FAQ: QA[] = [
  {
    q: "What is AudioTwin?",
    a: (
      <>
        Spotify Wrapped tells you that you have an Audio Twin somewhere in the world, but not who
        they are. AudioTwin lets the two of you find each other: you each enter what your slides
        say, and when the details line up, you're matched into a private chat.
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
  // Answers are JSX, so read their rendered text for the structured data.
  const list = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<{ q: string; a: string }[]>([]);
  useEffect(() => {
    const answers = list.current?.querySelectorAll("[data-answer]") ?? [];
    setItems(FAQ.map(({ q }, i) => ({ q, a: answers[i]?.textContent?.trim() ?? "" })));
  }, []);
  return (
    <Page>
      {items.length > 0 && <FaqJsonLd items={items} />}
      <div className="mt-6 [&_a]:text-lime-400 [&_a]:underline">
        <h1 className="text-3xl font-black">Spotify Wrapped Audio Twin FAQ</h1>
        <p className="mt-2 text-muted-foreground">How AudioTwin finds your twin.</p>
        <div ref={list} className="mt-6 grid gap-3">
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
