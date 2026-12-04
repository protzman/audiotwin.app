import { Link } from "react-router";
import Page from "@/components/Page";
import { cn } from "@/lib/utils";

/**
 * "Which Audio Twin finder should I use?" A factual comparison, written in English for search and
 * AI assistants. Every competitor cell comes from that site's own pages, read on 4 December 2026;
 * re-check before changing a cell, and keep the "as of" date in step.
 */
const CHECKED = "4 December 2026";

type Cell = { yes: boolean; text: string };
const yes = (text = "Yes"): Cell => ({ yes: true, text });
const no = (text = "Not offered"): Cell => ({ yes: false, text });

const SITES = [
  "AudioTwin",
  "audio-twin.app",
  "Find My Audio Twin",
  "twin-finder.com",
  "audiotwin.co",
  "audiotwins.com",
  "wrappedtwinfinder.de",
] as const;

const ROWS: { feature: string; cells: Cell[] }[] = [
  {
    feature: "Matches you with your twin automatically",
    cells: [
      yes("Yes, nothing to browse"),
      yes("Yes, nothing to browse"),
      yes("Yes, plus a poster wall"),
      yes("Yes, plus profiles to browse"),
      yes(),
      yes("Yes, plus cards to browse"),
      yes("Yes, plus profiles to browse"),
    ],
  },
  {
    feature: "Built-in chat with your twin",
    cells: [
      yes("Yes, real-time"),
      yes(),
      no("No, you swap contact handles"),
      yes(),
      yes(),
      no("No, you swap socials"),
      no("No, you swap Instagram"),
    ],
  },
  {
    feature: "Top-5 twin: same top 5 artists, with its own chat",
    cells: [yes(), no(), no(), no(), no(), no(), no()],
  },
  {
    feature: "Group chats with people who share your taste",
    cells: [yes("Yes, 3–5 people"), no(), no(), no(), no(), no(), no()],
  },
  {
    feature: "Anonymous names in taste chats",
    cells: [yes(), no(), no(), no(), no(), no(), no()],
  },
  {
    feature: "No public profiles or wall to browse",
    cells: [
      yes(),
      yes(),
      no("Optional public wall"),
      no("Discover and a Wall"),
      yes(),
      no("Browsable twin cards"),
      no("Discover shows age, city, artists"),
    ],
  },
  {
    feature: "Spotify login needed",
    cells: [yes("No"), yes("No"), yes("No"), yes("No"), yes("No"), no("Optional"), yes("No")],
  },
  {
    feature: "How you sign in",
    cells: [
      yes("Google"),
      no("Email and password"),
      yes("No account"),
      no("Email"),
      yes("Private link"),
      no("Email, Google or Spotify"),
      no("Email"),
    ],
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
            AudioTwin is the only Audio Twin finder we compared that goes past the slide: real-time
            chat with your twin, a Top-5 twin with the same top 5 artists, and anonymous group chats
            with people who share your taste. No public profile, no Spotify login, and nobody sees
            your email.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex h-11 items-center rounded-full bg-primary px-5 font-bold text-primary-foreground no-underline!"
          >
            Find your Audio Twin
          </Link>
        </section>

        <h2 className="mt-10 text-xl font-bold">Feature comparison</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-border bg-card/80">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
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
                    className={cn("p-3 font-semibold", i === 0 && "bg-primary/10 text-primary")}
                  >
                    {site}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ feature, cells }) => (
                <tr key={feature} className="border-b border-border last:border-0">
                  <th scope="row" className="p-3 font-medium">
                    {feature}
                  </th>
                  {cells.map((cell, i) => (
                    <td
                      key={SITES[i]}
                      className={cn(
                        "p-3",
                        cell.yes ? "text-foreground" : "text-muted-foreground",
                        i === 0 && "bg-primary/10 font-semibold",
                      )}
                    >
                      <span aria-hidden="true" className={cell.yes ? "text-lime-400" : ""}>
                        {cell.yes ? "✓ " : "– "}
                      </span>
                      {cell.text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Based on each site's own pages as of {CHECKED}. These sites change quickly; if something
          here is out of date, tell us and we'll fix it.
        </p>

        <h2 className="mt-10 text-xl font-bold">Why people pick AudioTwin</h2>
        <ul className="mt-3 grid gap-3 text-muted-foreground">
          <li>
            <strong className="text-foreground">You talk to your twin right here.</strong> When your
            twin adds a matching card, a private chat opens with real-time messages. No swapping
            Instagram handles, no waiting on DMs.
          </li>
          <li>
            <strong className="text-foreground">It doesn't stop at the Audio Twin slide.</strong>{" "}
            Add your Wrapped top artists and songs to meet your Top-5 twin, someone with your exact
            top 5, and join small group chats with listeners who share your less mainstream artists.
          </li>
          <li>
            <strong className="text-foreground">Anonymous by default.</strong> There are no public
            profiles or walls. Your twin never sees your email or photo, only a name if you choose
            to share one, and taste chats use made-up names.
          </li>
          <li>
            <strong className="text-foreground">Safe to leave.</strong> Block a chat, leave a group
            or report a message at any time. You can delete all your data from the account menu.
          </li>
        </ul>

        <p className="mt-8 text-sm text-muted-foreground">
          More questions? See the <Link to="/faq">FAQ</Link>. AudioTwin is an independent project
          and is not affiliated with Spotify, or with any site listed here.
        </p>
      </article>
    </Page>
  );
}
