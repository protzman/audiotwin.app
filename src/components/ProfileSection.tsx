import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, AudioLines, Lock, Sparkles } from "lucide-react";
import { Children } from "react";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { track } from "@/lib/analytics";
import type { City } from "@/lib/match/schema";
import { CityArrow } from "@/components/Arrows";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Ghost button tinted lime: the one thing to do on this card. */
const LIME = "text-lime-300 hover:bg-lime-300/10 hover:text-lime-200";

type Twin = {
  artistA: string;
  artistB: string;
  listeningDecade: number;
  selfCity: City;
  twinCity: City;
};

/**
 * What the person has given us, with one action each: their Audio Twin slides (update while
 * waiting; lime when the card predates server matching) and their top 5 (add or change).
 */
export default function ProfileSection({
  twin,
  upgraded,
  matched,
  topArtists,
  footer,
}: {
  /** What we know of their slides: the twin profile, or the old card's shared fields. */
  twin: Twin | null;
  /** Has a twin profile (slides saved for server matching). */
  upgraded: boolean;
  /** Twin found: the slides can't change anything any more. */
  matched: boolean;
  topArtists: string[] | null;
  footer?: ReactNode;
}) {
  const needsUpdate = !upgraded && !matched;
  return (
    <section aria-labelledby="profile-title" className="grid gap-3">
      <h2 id="profile-title" className="font-mono text-sm font-semibold text-primary">
        {t.profile.title}
      </h2>

      {/* auto-rows-fr: both cards are always the height of the taller one. */}
      <div className="grid auto-rows-fr gap-3">
        <Card
          size="sm"
          className={cn(
            "bg-card/75 backdrop-blur",
            needsUpdate && "shadow-[0_0_24px_-8px] shadow-lime-300/70 ring-2 ring-lime-300",
          )}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-semibold">
              <AudioLines className="size-4 text-primary" aria-hidden="true" />
              {t.profile.twinTitle}
              {matched ? (
                <Badge variant="outline" className="gap-1 rounded-full">
                  <Lock className="size-3" aria-hidden="true" /> {t.profile.matched}
                </Badge>
              ) : (
                needsUpdate && (
                  <Badge className="rounded-full bg-lime-300 text-zinc-950">
                    {t.profile.updateBadge}
                  </Badge>
                )
              )}
            </CardTitle>
            {!matched && (
              <CardAction>
                <Link
                  to="/submit?upgrade"
                  onClick={() => track("reupload_opened")}
                  className={cn(
                    buttonVariants({ size: "sm", variant: "ghost" }),
                    needsUpdate && LIME,
                  )}
                >
                  {t.profile.update}
                </Link>
              </CardAction>
            )}
          </CardHeader>
          {twin && (
            <CardContent>
              <BadgeRow label={t.profile.twinTitle}>
                <Badge variant="outline" className="rounded-full font-semibold">
                  {twin.artistA}
                  <ArrowRight className="text-muted-foreground" aria-hidden="true" />
                  {twin.artistB}
                </Badge>
                <Badge variant="outline" className="rounded-full">
                  {t.submit.decade(twin.listeningDecade)}
                </Badge>
                <Badge variant="outline" className="rounded-full">
                  {twin.selfCity.name}
                  <CityArrow />
                  {twin.twinCity.name}
                </Badge>
              </BadgeRow>
            </CardContent>
          )}
        </Card>

        <Card
          size="sm"
          className={cn(
            "bg-card/75 backdrop-blur",
            !topArtists && "shadow-[0_0_24px_-8px] shadow-primary/50 ring-1 ring-primary/70",
          )}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              {t.profile.tasteTitle}
            </CardTitle>
            <CardAction>
              <Link
                to="/taste"
                className={cn(
                  buttonVariants({ size: "sm", variant: "ghost" }),
                  !topArtists && LIME,
                )}
              >
                {topArtists ? t.profile.change : t.profile.add}
              </Link>
            </CardAction>
          </CardHeader>
          {topArtists && (
            <CardContent>
              <BadgeRow label={t.profile.tasteTitle}>
                {topArtists.map((a, i) => (
                  <Badge key={i} variant="outline" className="rounded-full font-semibold">
                    <span className="font-mono font-normal text-primary">{i + 1}</span>
                    {a}
                  </Badge>
                ))}
              </BadgeRow>
            </CardContent>
          )}
        </Card>
      </div>

      {footer}
    </section>
  );
}

/**
 * One line of outline badges that scrolls sideways when it doesn't fit, so long names never make a
 * card taller. Both cards use it, so their rows are the same height.
 */
function BadgeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ScrollArea orientation="horizontal" className="-mx-1 w-[calc(100%+0.5rem)]">
      <ul aria-label={label} className="flex w-max gap-1.5 px-1 pb-3">
        {Children.map(children, (child) => (
          <li className="shrink-0">{child}</li>
        ))}
      </ul>
    </ScrollArea>
  );
}
