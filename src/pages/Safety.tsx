import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import Page from "@/components/Page";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * "Is it safe to find my Audio Twin?" A practical guide for people who've seen the scam stories,
 * written in English for search and AI assistants. Every AudioTwin claim here is true of the app:
 * check the code before changing one (OCR runs in the browser, sign-in is Google's own window).
 */
const TIPS: { title: string; body: string }[] = [
  {
    title: "Never log in with Spotify on a third-party site",
    body: "Finding your Audio Twin doesn't need your Spotify account. A page that asks for your Spotify email and password, or a \"log in with Spotify\" screen that doesn't open on spotify.com, may be trying to take over your account.",
  },
  {
    title: "Check the address before you type anything",
    body: "Look-alike sites copy names and designs. Check the address bar before you sign in or enter details, and be wary of links sent in DMs or comments.",
  },
  {
    title: "Don't hand over your phone number or socials to a stranger",
    body: "Some finders work by swapping Instagram or Snapchat handles. Once a stranger has those, they can find a lot about you. Prefer a site where you can talk first without sharing them.",
  },
  {
    title: "Share screenshots, not your account",
    body: "Your Wrapped slides are all a finder needs. Crop out anything personal, and prefer a site that reads them on your phone instead of uploading them.",
  },
  {
    title: "Your twin is a stranger, at first",
    body: "Someone who matches your Wrapped can still be anyone. Don't send money, codes, addresses or photos you wouldn't post publicly, and leave any chat that pushes you to.",
  },
];

const OURS: { title: string; body: string }[] = [
  {
    title: "No Spotify login, ever",
    body: "AudioTwin never asks for your Spotify account or password. You only add what's on your Wrapped slides.",
  },
  {
    title: "Your screenshots never leave your device",
    body: "AudioTwin reads your Wrapped screenshots on your phone or computer. The images are never uploaded; only the details you confirm are saved, readable only by our matching server.",
  },
  {
    title: "Sign in through Google's own window",
    body: "You sign in with Google in Google's window, so AudioTwin never sees or stores a password.",
  },
  {
    title: "Talk without giving out your contact details",
    body: "Chat happens inside AudioTwin. Nobody sees your email, photo, phone number or Spotify account, your twin only sees a name if you choose to share one, and taste chats use made-up names.",
  },
  {
    title: "No public profiles",
    body: "There's no wall or directory of people to browse, so nobody can look you up.",
  },
  {
    title: "Block, leave, report or delete, any time",
    body: "Block a chat or leave a group and it takes effect right away. Report a message from the chat menu. Delete all your data yourself from the account menu.",
  },
];

export default function Safety() {
  return (
    <Page>
      <article className="mt-6 [&_a]:text-lime-400 [&_a]:underline">
        <h1 className="text-3xl font-black text-balance">
          Spotify Audio Twin scams: how to find your twin safely
        </h1>
        <p className="mt-3 text-muted-foreground">
          Spotify Wrapped 2026 doesn't tell you who your Audio Twin is, so lots of unofficial sites
          have popped up to connect you, and some people have been phished along the way. Here's how
          to stay safe, whichever site you use.
        </p>

        <h2 className="mt-8 text-xl font-bold">5 ways to avoid Audio Twin scams</h2>
        <ol className="mt-3 grid gap-3">
          {TIPS.map(({ title, body }, i) => (
            <li key={title} className="rounded-2xl border border-border bg-card/80 p-4">
              <h3 className="font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>

        <h2 className="mt-10 text-xl font-bold">How AudioTwin keeps you safe</h2>
        <ul className="mt-3 grid gap-3">
          {OURS.map(({ title, body }) => (
            <li key={title} className="rounded-2xl border border-primary/40 bg-card/80 p-4">
              <h3 className="font-semibold text-primary">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>

        <section className="mt-8 rounded-2xl border border-primary bg-card/80 p-5">
          <p className="text-lg leading-7 font-semibold">
            Find your Audio Twin without logging in to Spotify, uploading your screenshots or
            sharing your socials.
          </p>
          <Link
            to="/"
            className={cn(
              buttonVariants({ size: "lg" }),
              "mt-4 h-12 rounded-full px-6 font-bold text-primary-foreground! no-underline!",
            )}
          >
            Find your Audio Twin safely
            <ArrowRight data-icon="inline-end" />
          </Link>
        </section>

        <p className="mt-8 text-sm text-muted-foreground">
          See how AudioTwin <Link to="/compare">compares with other finders</Link>, read the{" "}
          <Link to="/faq">FAQ</Link> or the <Link to="/privacy">privacy policy</Link>. AudioTwin is
          an independent project and is not affiliated with Spotify.
        </p>
      </article>
    </Page>
  );
}
