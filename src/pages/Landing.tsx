import { Link } from "react-router";
import { ArrowRight, CloudUpload, MessageCircle, Radar } from "lucide-react";
import Page from "@/components/Page";
import TellFriends from "@/components/TellFriends";
import TipLink from "@/components/TipLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

const steps = [
  {
    icon: CloudUpload,
    title: "Add your Audio Twin slides",
    body: "Upload a screenshot or type it in. The screenshot is read on your phone and never leaves it.",
  },
  {
    icon: Radar,
    title: "We find your twin",
    body: "When your twin adds their slide, the details line up and you're matched. Just the two of you.",
  },
  {
    icon: MessageCircle,
    title: "Say hi",
    body: "Your own private chat. Stay anonymous as long as you like.",
  },
];

export default function Landing() {
  const { user } = useAuth();
  const start = user ? "/me" : "/login?next=/submit";

  return (
    <Page>
      {/* Phones: leave room for the globe drawn at the top of the background (see DitherMap). */}
      <section className="flex flex-col pt-[calc(min(125vw,70dvh)*0.55+1rem)] pb-8 sm:min-h-[62dvh] sm:justify-end sm:pt-0">
        <p className="flex items-center gap-2 font-mono text-sm font-semibold text-primary">
          Spotify Wrapped
          <Badge variant="outline" className="rounded-full border-primary text-primary">
            2026
          </Badge>
        </p>
        <h1 className="mt-3 text-5xl leading-[0.95] font-black tracking-tight text-balance sm:text-6xl">
          Somewhere out there is your Audio Twin.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground text-pretty">
          Spotify told you they exist. Now let's help you find them.
        </p>
        <Button asChild size="lg" className="mt-8 h-12 w-full rounded-full font-bold">
          <Link to={start}>
            Find my twin <ArrowRight />
          </Link>
        </Button>
      </section>

      <section className="grid gap-3 pb-8">
        {steps.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </section>

      <TellFriends className="mb-8" />

      <section className="pb-8 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">
          What is a Spotify Wrapped Audio Twin?
        </h2>
        <p className="mt-2">
          Spotify Wrapped 2026 tells you that one person out there listens the way you do: your
          Audio Twin. It shows the city they're close to, their age and star sign, and the two
          artists you both hop between, but not who they are. AudioTwin matches your Audio Twin
          slide with theirs so the two of you can finally meet. It's free and needs no Spotify
          login.{" "}
          <Link to="/faq" className="text-primary underline">
            How matching works
          </Link>
        </p>
      </section>

      <TipLink variant="card" />
    </Page>
  );
}
