import { Link } from "react-router";
import { ArrowRight, Camera, Lock, MessageCircle } from "lucide-react";
import Page from "@/components/Page";
import AdSlot from "@/components/ads/AdSlot";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { AD_SLOTS } from "@/lib/ads";

const steps = [
  {
    icon: Camera,
    title: "Drop your Audio Twin slide",
    body: "Upload the screenshot or type it in. It's read on your phone — never uploaded.",
  },
  {
    icon: Lock,
    title: "We find your mirror",
    body: "Same artists, same age, same genre, swapped cities. One twin. No reshuffles.",
  },
  {
    icon: MessageCircle,
    title: "Say hi",
    body: "A private chat just for the two of you. Stay anonymous until you want to share.",
  },
];

export default function Landing() {
  const { user } = useAuth();
  const start = user ? "/me" : "/login?next=/submit";

  return (
    <Page>
      {/* Phones: leave room for the globe drawn at the top of the background (see DitherMap). */}
      <section className="flex flex-col pt-[calc(min(80vw,42dvh)+1.5rem)] pb-8 sm:min-h-[62dvh] sm:justify-end sm:pt-0">
        <p className="font-mono text-sm font-semibold text-primary">Wrapped 2026</p>
        <h1 className="mt-3 text-5xl leading-[0.95] font-black tracking-tight text-balance sm:text-6xl">
          Somewhere out there is your Audio Twin.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground text-pretty">
          Spotify told you they exist. We help you actually meet them.
        </p>
        <Button asChild size="lg" className="mt-8 h-14 rounded-full text-base font-bold">
          <Link to={start}>
            Find my twin <ArrowRight />
          </Link>
        </Button>
      </section>

      <section className="grid gap-3 pb-8">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <div
            key={title}
            className="flex gap-4 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <p className="font-semibold">
                <span className="mr-2 font-mono text-xs text-muted-foreground">0{i + 1}</span>
                {title}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </section>

      <AdSlot slot={AD_SLOTS.landing} />
    </Page>
  );
}
