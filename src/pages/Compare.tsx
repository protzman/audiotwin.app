import { Link } from "react-router";
import Page from "@/components/Page";
import { cn } from "@/lib/utils";

/**
 * "Which Audio Twin finder should I use?" A factual comparison, written in English for search and
 * AI assistants. Every competitor cell comes from that site's own pages, read on 4 December 2026;
 * re-check before changing a cell, and keep the "as of" date in step.
 */
const CHECKED = "4 December 2026";

/** Five finders: AudioTwin and the four most-searched alternatives. */
const SITES = [
  "AudioTwin",
  "audio-twin.app",
  "Find My Audio Twin",
  "twin-finder.com",
  "audiotwins.com",
] as const;

/** One yes/no per site, in SITES order. All five match you with your twin automatically. */
const ROWS: { feature: string; has: boolean[] }[] = [
  { feature: "Built-in chat with your twin", has: [true, true, false, true, false] },
  {
    feature: "Top-5 twin (same top 5 artists) with its own chat",
    has: [true, false, false, false, false],
  },
  {
    feature: "Group chats with people who share your taste",
    has: [true, false, false, false, false],
  },
  { feature: "Anonymous names in chat", has: [true, false, false, false, false] },
  { feature: "No public cards or profiles to browse", has: [true, true, false, false, false] },
  { feature: "Never asks for a Spotify login", has: [true, true, true, true, false] },
];

const WHY: { title: string; body: string }[] = [
  {
    title: "You talk to your twin right here",
    body: "When your twin adds a matching card, a private chat opens with real-time messages. No swapping Instagram handles, no waiting on DMs.",
  },
  {
    title: "It doesn't stop at the Audio Twin slide",
    body: "Add your Wrapped top artists and songs to meet your Top-5 twin, someone with your exact top 5, and join small group chats with listeners who share your less mainstream artists.",
  },
  {
    title: "Anonymous by default",
    body: "There are no public profiles or walls. Your twin never sees your email or photo, only a name if you choose to share one, and taste chats use made-up names.",
  },
  {
    title: "Safe to leave",
    body: "Block a chat, leave a group or report a message at any time. You can delete all your data from the account menu.",
  },
];

export default function Compare() {
  return (
    <Page>
      <article className="mt-6 [&_a]:text-lime-400 [&_a]:underline">
        <h1 className="text-3xl font-black text-balance">
          Best Spotify Wrapped Audio Twin finder: AudioTwin vs the alternatives
        </h1>
        <p className="mt-3 text-muted-foreground">
          Spotify Wrapped 2026 shows you an Audio Twin, but not who they are or how to reach them.
          Several free, unofficial sites now try to connect you. Here's how they compare.
        </p>

        <section className="mt-6 rounded-2xl border border-primary bg-card/80 p-5 backdrop-blur">
          <h2 className="font-mono text-sm font-semibold text-primary">The short answer</h2>
          <p className="mt-2 text-lg leading-7 font-semibold">
            AudioTwin is the safest and most complete way to meet your Spotify Wrapped Audio Twin.
            It&apos;s the only finder we compared with a Top-5 twin and anonymous group chats with
            people who share your taste, on top of real-time chat with your twin. No Spotify login,
            no public profile, and your screenshots never leave your phone.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground! no-underline!"
          >
            Find your Audio Twin
          </Link>
        </section>
      </article>

      <section className="mt-10" aria-labelledby="compare-table">
        <h2 id="compare-table" className="text-xl font-bold">
          Feature comparison
        </h2>
        {/* The table alone is wider than the text column: up to the wide page width, centered. */}
        <div className="relative left-1/2 mt-3 w-[min(61.5rem,calc(100vw-2.5rem))] -translate-x-1/2 overflow-x-auto rounded-2xl border border-border bg-card/80">
          <table className="w-full border-collapse text-left text-sm whitespace-nowrap">
            <caption className="sr-only">
              Spotify Wrapped Audio Twin finders compared, as of {CHECKED}
            </caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="p-3 font-semibold">
                  Feature
                </th>
                {SITES.map((site, i) => (
                  <th
                    key={site}
                    scope="col"
                    className={cn(
                      "p-3 text-center font-semibold",
                      i === 0 && "bg-primary/10 text-primary",
                    )}
                  >
                    {site}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ feature, has }) => (
                <tr key={feature} className="border-b border-border last:border-0">
                  <th scope="row" className="p-3 font-medium">
                    {feature}
                  </th>
                  {has.map((yes, i) => (
                    <td
                      key={SITES[i]}
                      className={cn("p-3 text-center text-base", i === 0 && "bg-primary/10")}
                    >
                      <span
                        aria-hidden="true"
                        className={yes ? "font-bold text-lime-400" : "text-zinc-500"}
                      >
                        {yes ? "✓" : "✗"}
                      </span>
                      <span className="sr-only">{yes ? "Yes" : "No"}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          All five match you with your twin automatically. Based on each site's own pages as of{" "}
          {CHECKED}; these sites change quickly, so if something here is out of date, tell us and
          we'll fix it.
        </p>
      </section>

      <article className="mt-10 [&_a]:text-lime-400 [&_a]:underline">
        <h2 className="text-xl font-bold text-primary">Why people pick AudioTwin</h2>
        <ul className="mt-4 grid gap-5">
          {WHY.map(({ title, body }) => (
            <li key={title}>
              <h3 className="font-semibold text-foreground">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-sm text-muted-foreground">
          More questions? See the <Link to="/faq">FAQ</Link>. AudioTwin is an independent project
          and is not affiliated with Spotify, or with any site listed here.
        </p>
      </article>
    </Page>
  );
}
