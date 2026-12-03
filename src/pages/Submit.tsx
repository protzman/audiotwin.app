import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import Connecting from "@/components/Connecting";
import { ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";
import Page from "@/components/Page";
import ScreenshotUpload from "@/components/submit/ScreenshotUpload";
import CityPicker from "@/components/CityPicker";
import ZodiacPicker from "@/components/ZodiacPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/db";
import { restBatch } from "@/lib/match/restBatch";
import { useUserCard } from "@/lib/live";
import { suggestArtist } from "@/lib/match/suggest";
import { LISTENING_DECADES, ZODIAC_SYMBOL, minimumAge } from "@/lib/match/fields";
import { loadChunkFor, searchCities } from "@/lib/cities";
import {
  cardInputSchema,
  type CardInput,
  type City,
  type OcrResult,
  type TwinFacts,
} from "@/lib/match/schema";
import { submitCard } from "@/lib/match/submit";
import { PREVIEW, previewSubmit } from "@/lib/preview";
import { NAME_KEY } from "@/components/NameSettings";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Draft = {
  artistA: string;
  artistB: string;
  listeningDecade?: number;
  topGenre: string;
  selfCity?: City;
  twinCity?: City;
  selfAge: string;
  selfStarSign?: string;
  twinAge: string;
  twinStarSign?: string;
  ageOk: boolean;
  displayName: string;
};

const empty: Draft = {
  artistA: "",
  artistB: "",
  topGenre: "",
  selfAge: "",
  twinAge: "",
  ageOk: false,
  displayName: "",
};

const num = (v: string) => (v ? Number(v) : undefined);

function toInput(d: Draft) {
  return cardInputSchema.safeParse({
    artistA: d.artistA,
    artistB: d.artistB,
    listeningDecade: d.listeningDecade,
    topGenre: d.topGenre,
    selfCity: d.selfCity,
    twinCity: d.twinCity,
    selfAge: num(d.selfAge),
    selfStarSign: d.selfStarSign,
    twinAge: num(d.twinAge),
    twinStarSign: d.twinStarSign,
    displayName: d.displayName || undefined,
  });
}

export default function Submit() {
  const { user } = useAuth();
  const card = useUserCard(user?.uid);
  const navigate = useNavigate();
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [draft, setDraft] = useState<Draft>(empty);
  const [twinHint, setTwinHint] = useState<string>();
  const [previews, setPreviews] = useState<string[]>([]);
  const [twinFacts, setTwinFacts] = useState<TwinFacts>();
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  if (card.loading) return <Connecting />;
  // While locking in, submitCard probes slots with writes that Firestore shows optimistically and
  // then rolls back, so the card blinks in and out. Don't redirect on those; lockIn() navigates
  // once the outcome is final.
  if (card.data && !submitting) return <Navigate to="/me" replace />;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const parsed = toInput(draft);
  const errors = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
  if (!draft.ageOk) errors.add("ageOk");
  const err = (k: string) => showErrors && errors.has(k);
  const tooYoung =
    !!draft.selfCity && !!draft.selfAge && Number(draft.selfAge) < minimumAge(draft.selfCity.cc);

  const onOcr = (r: OcrResult, urls: string[]) => {
    setPreviews(urls);
    setDraft((d) => ({
      ...d,
      artistA: r.fields.artistA ?? d.artistA,
      artistB: r.fields.artistB ?? d.artistB,
      listeningDecade: r.fields.listeningDecade ?? d.listeningDecade,
      topGenre: r.fields.topGenre ?? d.topGenre,
      twinAge: r.fields.twin?.age ? String(r.fields.twin.age) : d.twinAge,
      twinStarSign: r.fields.twin?.starSign ?? d.twinStarSign,
    }));
    setTwinHint(r.fields.twinCityText);
    setTwinFacts(r.fields.twin);
    setStep("review");
    // "Ghent, Belgium" → pick the best city match automatically (the user can change it).
    const place = r.fields.twinCityText;
    if (place)
      void loadChunkFor(place)
        .then((entries) => {
          const [best] = entries ? searchCities(place, entries, 1) : [];
          if (best)
            setDraft((d) =>
              d.twinCity
                ? d
                : {
                    ...d,
                    twinCity: {
                      id: best.id,
                      name: best.name,
                      cc: best.cc,
                      lat: best.lat,
                      lng: best.lng,
                    },
                  },
            );
        })
        .catch(() => {});
  };

  const review = () => {
    setShowErrors(true);
    if (!parsed.success || !draft.ageOk) {
      toast.error(t.submit.missingFields);
      return;
    }
    setConfirming(true);
  };

  const lockIn = async () => {
    if (!parsed.success || !user) return;
    setSubmitting(true);
    try {
      const res = PREVIEW
        ? await previewSubmit(parsed.data as CardInput)
        : await submitCard(db, user.uid, parsed.data as CardInput, restBatch);
      // The card was written over REST, so wait until this device's Firestore sees it;
      // otherwise /me could briefly think there's no card and bounce back here.
      if (!PREVIEW) await waitForCard(user.uid);
      // The name stays on this device until the user chooses to show it to their twin.
      if (draft.displayName.trim()) localStorage.setItem(NAME_KEY, draft.displayName.trim());
      track("card_submitted", { role: res.role });
      void navigate("/me", { replace: true });
    } catch (e) {
      console.error(e);
      toast.error(t.submit.saveFailed);
      setSubmitting(false);
    }
  };

  if (step === "upload") {
    return (
      <Page>
        <h1 className="mt-6 mb-6 text-3xl font-black">{t.upload.pageTitle}</h1>
        <ScreenshotUpload onResult={onOcr} onManual={() => setStep("review")} />
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="mt-6 text-3xl font-black">{t.submit.checkTitle}</h1>
      <p className="mt-2 text-muted-foreground">{t.submit.checkBody}</p>

      {previews.length > 0 && (
        <div className="mt-4 flex justify-center-safe gap-2 overflow-x-auto">
          {previews.map((u) => (
            <img
              key={u}
              src={u}
              alt={t.submit.screenshotAlt}
              className="h-48 shrink-0 rounded-xl border border-border object-contain"
            />
          ))}
        </div>
      )}

      {twinFacts && (
        <div className="mt-4 rounded-2xl border border-border bg-card/70 p-4 text-sm backdrop-blur">
          <p className="font-mono text-sm font-semibold text-primary">{t.submit.slideSays}</p>
          <p className="mt-1">
            {[
              twinFacts.age && t.submit.yearsOld(twinFacts.age),
              twinFacts.starSign && t.zodiac[twinFacts.starSign],
              twinFacts.listens && t.submit.listens(twinFacts.listens),
              twinFacts.joined && t.submit.joined(twinFacts.joined),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-5 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        <SectionTitle>{t.submit.yourSlide}</SectionTitle>
        <div className="grid gap-2">
          <Label>{t.submit.hopFrom}</Label>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Input
              placeholder={t.submit.artistA}
              className="h-12"
              value={draft.artistA}
              aria-invalid={err("artistA")}
              onChange={(e) => set("artistA", e.target.value)}
            />
            <ArrowRight className="size-4 text-muted-foreground" />
            <Input
              placeholder={t.submit.artistB}
              className="h-12"
              value={draft.artistB}
              aria-invalid={err("artistB")}
              onChange={(e) => set("artistB", e.target.value)}
            />
          </div>
          <ArtistSuggestions draft={draft} onPick={set} />
          <p className="text-sm text-muted-foreground">{t.submit.artistsHint}</p>
        </div>

        <div className="grid gap-2">
          <Label>{t.submit.listeningAge}</Label>
          <p className="-mt-1 text-sm text-muted-foreground">{t.submit.listeningAgeHint}</p>
          <div
            className={cn(
              "flex flex-wrap gap-2",
              err("listeningDecade") && "rounded-lg ring-2 ring-destructive",
            )}
          >
            {LISTENING_DECADES.map((d) => (
              <Button
                key={d}
                type="button"
                size="sm"
                variant={draft.listeningDecade === d ? "default" : "outline"}
                className="rounded-full"
                onClick={() => set("listeningDecade", d)}
              >
                {t.submit.decade(d)}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="genre">{t.submit.topGenre}</Label>
          <Input
            id="genre"
            placeholder={t.submit.genrePlaceholder}
            className="h-12"
            value={draft.topGenre}
            aria-invalid={err("topGenre")}
            onChange={(e) => set("topGenre", e.target.value)}
          />
          <p className="text-sm text-muted-foreground">{t.submit.optional}</p>
        </div>

        <SectionTitle className="mt-3">{t.submit.yourTwin}</SectionTitle>
        <p className="-mt-3 text-sm text-muted-foreground">{t.submit.copyFromSlide}</p>
        <div className={cn("grid gap-2", err("twinCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label={t.submit.theirCity}
            value={draft.twinCity}
            onChange={(c) => set("twinCity", c)}
            placeholder={t.submit.theirCityPlaceholder}
          />
          {twinHint && (
            <p className="text-sm text-muted-foreground">{t.submit.slideSaysPlace(twinHint)}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="twin-age">{t.submit.theirAge}</Label>
            <Input
              id="twin-age"
              inputMode="numeric"
              placeholder={t.common.age}
              maxLength={3}
              className="h-12"
              value={draft.twinAge}
              aria-invalid={err("twinAge")}
              onChange={(e) => set("twinAge", e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <ZodiacPicker
            label={t.submit.theirSign}
            value={draft.twinStarSign}
            invalid={err("twinStarSign")}
            onChange={(v) => set("twinStarSign", v)}
          />
        </div>

        <SectionTitle className="mt-3">{t.submit.aboutYou}</SectionTitle>
        <p className="-mt-3 text-sm text-muted-foreground">
          {t.submit.ageHint}{" "}
          <a href="/faq" target="_blank" className="underline">
            {t.common.howMatchingWorks}
          </a>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="self-age">{t.submit.yourAge}</Label>
            <Input
              id="self-age"
              inputMode="numeric"
              placeholder={t.common.age}
              maxLength={3}
              className="h-12"
              value={draft.selfAge}
              aria-invalid={err("selfAge")}
              onChange={(e) => set("selfAge", e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <ZodiacPicker
            label={t.submit.yourSign}
            value={draft.selfStarSign}
            invalid={err("selfStarSign")}
            onChange={(v) => set("selfStarSign", v)}
          />
        </div>
        <p className="-mt-3 text-xs text-muted-foreground">{t.submit.spotifyBirthdayHint}</p>
        {tooYoung && (
          <p role="alert" className="text-sm text-destructive">
            {t.submit.tooYoung(minimumAge(draft.selfCity!.cc))}
          </p>
        )}
        <div className={cn("grid gap-2", err("selfCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label={t.submit.yourCity}
            value={draft.selfCity}
            onChange={(c) => set("selfCity", c)}
            placeholder={t.submit.yourCityPlaceholder}
          />
          <p className="text-sm text-muted-foreground">{t.submit.yourCityHint}</p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="name" className="mt-3">
            {t.submit.displayName}
          </Label>
          <Input
            id="name"
            placeholder={t.submit.anonymous}
            className="h-12"
            maxLength={40}
            value={draft.displayName}
            onChange={(e) => set("displayName", e.target.value)}
          />
          <p className="text-sm text-muted-foreground">{t.submit.nameHint}</p>
        </div>

        <label
          className={cn(
            "flex items-start gap-2.5 text-xs leading-5 text-muted-foreground",
            err("ageOk") && "rounded-lg ring-2 ring-destructive",
          )}
        >
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-primary"
            checked={draft.ageOk}
            onChange={(e) => set("ageOk", e.target.checked)}
          />
          <span>
            {t.submit.agree(
              (text) => (
                <a href="/terms" target="_blank" className="underline">
                  {text}
                </a>
              ),
              (text) => (
                <a href="/privacy" target="_blank" className="underline">
                  {text}
                </a>
              ),
            )}
          </span>
        </label>

        <Button size="lg" className="h-12 rounded-full font-bold" onClick={review}>
          {t.submit.review}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setStep("upload")}>
          {t.submit.useScreenshot}
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={(o) => !submitting && setConfirming(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-4" /> {t.submit.lockTitle}
            </DialogTitle>
            <DialogDescription>{t.submit.lockBody}</DialogDescription>
          </DialogHeader>
          {parsed.success && (
            <div className="rounded-xl border border-primary/40 bg-primary/5 p-3 text-sm">
              <p className="font-semibold">{t.submit.spellingTitle}</p>
              <p className="mt-1 text-base font-bold">
                {parsed.data.artistA} → {parsed.data.artistB}
              </p>
              <p className="mt-1 text-muted-foreground">{t.submit.spellingBody}</p>
            </div>
          )}
          {parsed.success && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">{t.submit.listeningAge}</dt>
              <dd>{t.submit.decade(parsed.data.listeningDecade)}</dd>
              {parsed.data.topGenre && (
                <>
                  <dt className="text-muted-foreground">{t.submit.genre}</dt>
                  <dd>{parsed.data.topGenre}</dd>
                </>
              )}
              <dt className="text-muted-foreground">{t.submit.you}</dt>
              <dd>
                {parsed.data.selfCity.name}, {parsed.data.selfCity.cc} · {parsed.data.selfAge} ·{" "}
                <span>
                  {ZODIAC_SYMBOL[parsed.data.selfStarSign]} {t.zodiac[parsed.data.selfStarSign]}
                </span>
              </dd>
              <dt className="text-muted-foreground">{t.submit.twin}</dt>
              <dd>
                {parsed.data.twinCity.name}, {parsed.data.twinCity.cc} · {parsed.data.twinAge} ·{" "}
                <span>
                  {ZODIAC_SYMBOL[parsed.data.twinStarSign]} {t.zodiac[parsed.data.twinStarSign]}
                </span>
              </dd>
            </dl>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={submitting} onClick={() => setConfirming(false)}>
              {t.submit.checkAgain}
            </Button>
            <Button disabled={submitting} onClick={lockIn}>
              {submitting ? t.submit.locking : t.submit.lock}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

/** "Did you mean …?" buttons for artist names one typo away from a popular spelling. */
function ArtistSuggestions({
  draft,
  onPick,
}: {
  draft: { artistA: string; artistB: string };
  onPick: (field: "artistA" | "artistB", value: string) => void;
}) {
  const a = useMemo(() => suggestArtist(draft.artistA), [draft.artistA]);
  const b = useMemo(() => suggestArtist(draft.artistB), [draft.artistB]);
  if (!a && !b) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {(
        [
          ["artistA", a],
          ["artistB", b],
        ] as const
      ).map(
        ([field, name]) =>
          name && (
            <Button
              key={field}
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-primary text-primary"
              onClick={() => {
                onPick(field, name);
                track("artist_suggestion");
              }}
            >
              {t.submit.didYouMean(name)}
            </Button>
          ),
      )}
    </div>
  );
}

function SectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={cn("font-mono text-sm font-semibold text-primary", className)}>{children}</h2>
  );
}

/** Resolves once the local Firestore cache has my card (or after 8 s, to never hang). */
function waitForCard(uid: string) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(done, 8000);
    const stop = onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        if (snap.exists()) done();
      },
      done,
    );
    function done() {
      clearTimeout(timer);
      stop();
      resolve();
    }
  });
}
