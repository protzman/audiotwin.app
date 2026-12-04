import { Link } from "react-router";
import { ArrowRight, CloudUpload, MessageCircle, Radar, Sparkles } from "lucide-react";
import Page from "@/components/Page";
import TellFriends from "@/components/TellFriends";
import TipLink from "@/components/TipLink";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STEP_ICONS = [CloudUpload, Radar, MessageCircle];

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
          {t.landing.title}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground text-pretty">{t.landing.subtitle}</p>
        <Link
          to={start}
          className={cn(buttonVariants({ size: "lg" }), "mt-8 h-12 w-full rounded-full font-bold")}
        >
          {t.landing.cta} <ArrowRight />
        </Link>
      </section>

      <section className="grid gap-3 pb-8">
        {t.landing.steps.map(({ title, body }, i) => {
          const Icon = STEP_ICONS[i];
          return (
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
          );
        })}
        {/* New: taste matching, highlighted like the /me card. */}
        <div className="flex items-center gap-4 rounded-2xl border border-primary bg-card/70 p-4 shadow-[0_0_24px_-6px] shadow-primary/60 backdrop-blur">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Sparkles className="size-5" />
          </div>
          <div>
            <p className="flex items-center gap-2 font-semibold">
              <Badge className="rounded-full">{t.taste.badge}</Badge>
              {t.landing.tasteTitle}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{t.landing.tasteBody}</p>
          </div>
        </div>
      </section>

      <TellFriends className="mb-8" />

      <section className="pb-8 text-sm text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">{t.landing.whatIsTitle}</h2>
        <p className="mt-2">
          {t.landing.whatIsBody}{" "}
          <Link to="/faq" className="text-primary underline">
            {t.common.howMatchingWorks}
          </Link>
        </p>
      </section>

      <TipLink variant="card" />
    </Page>
  );
}
