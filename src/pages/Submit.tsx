import { useEffect, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import Connecting from "@/components/Connecting";
import { ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";
import Page from "@/components/Page";
import BackLink from "@/components/BackLink";
import ScreenshotUpload, { type ScreenshotReader } from "@/components/submit/ScreenshotUpload";
import TasteFields from "@/components/taste/TasteFields";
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
import { usePair, useUserCard } from "@/lib/live";
import ArtistSuggestions from "@/components/ArtistSuggestions";
import { LISTENING_DECADES, ZODIAC_SYMBOL, minimumAge } from "@/lib/match/fields";
import { loadChunkFor, searchCities } from "@/lib/cities";
import { cardInputSchema, type CardInput, type City, type TwinFacts } from "@/lib/match/schema";
import { submitCard } from "@/lib/match/submit";
import { saveTwinProfile } from "@/lib/match/twinProfile";
import { readTexts } from "@/lib/ocr/ocr";
import { onboardingFound, parseOnboardingTexts, type OnboardingOcr } from "@/lib/ocr/onboarding";
import { draftToInput, emptyDraft, type TasteDraft } from "@/lib/taste/draft";
import { topListsToDraft } from "@/lib/taste/ocr";
import { saveTasteProfile, useTasteProfile } from "@/lib/taste/profile";
import { tasteInputSchema } from "@/lib/taste/schema";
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

/** Audio Twin slides and Top artists / Top songs, read on-device in one go. */
const onboardingReader: ScreenshotReader<OnboardingOcr> = {
  read: async (files, onProgress) => parseOnboardingTexts(await readTexts(files, onProgress)),
  found: onboardingFound,
};

/**
 * Signup: one upload of up to 4 Wrapped screenshots, then the twin card plus an optional taste
 * section. Saves the old hashed card (submitCard), the twinProfiles doc, and the taste profile.
 * `?upgrade`: someone with a card re-adds their slides; only twinProfiles (and taste, if they have
 * none) is written. See docs/twin-server-matching-plan.md.
 */
export default function Submit() {
  const { user } = useAuth();
  const card = useUserCard(user?.uid);
  const upgrade = useSearchParams()[0].has("upgrade");
  const pair = usePair(upgrade && card.data?.role === "A" ? card.data.pairKey : null);
  const taste = useTasteProfile(user?.uid);
  const navigate = useNavigate();
  const [step, setStep] = useState<"upload" | "review">("upload");
  const [draft, setDraft] = useState<Draft>(empty);
  const [twinHint, setTwinHint] = useState<string>();
  const [previews, setPreviews] = useState<string[]>([]);
  const [twinFacts, setTwinFacts] = useState<TwinFacts>();
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  /** null = "Add later". */
  const [tasteDraft, setTasteDraft] = useState<TasteDraft | null>(null);

  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  if (card.loading || taste.loading || pair.loading) return <Connecting />;
  if (upgrade && !card.data) return <Navigate to="/submit" replace />;
  // While locking in, submitCard probes slots with writes that Firestore shows optimistically and
  // then rolls back, so the card blinks in and out. Don't redirect on those; lockIn() navigates
  // once the outcome is final.
  if (!upgrade && card.data && !submitting) return <Navigate to="/me" replace />;
  // Taste is offered unless they already have a profile.
  const offerTaste = !taste.data;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const parsed = toInput(draft);
  const errors = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
  if (!draft.ageOk && !upgrade) errors.add("ageOk");
  const err = (k: string) => showErrors && errors.has(k);
  const tooYoung =
    !!draft.selfCity && !!draft.selfAge && Number(draft.selfAge) < minimumAge(draft.selfCity.cc);

  // Upgrade: start from what the card already knows (artists, decade, genre, cities). Ages and
  // star signs were only ever stored as hashes, so those come from the slides again.
  const prefill = (d: Draft): Draft => {
    const known = pair.data;
    const c = card.data;
    if (!upgrade || !known || !c) return d;
    return {
      ...d,
      artistA: d.artistA || known.artistA,
      artistB: d.artistB || known.artistB,
      listeningDecade: d.listeningDecade ?? known.listeningDecade,
      topGenre: d.topGenre || known.topGenre,
      selfCity: d.selfCity ?? c.selfGeo,
      twinCity: d.twinCity ?? c.twinGeo,
    };
  };
  const toReview = () => {
    setDraft(prefill);
    setStep("review");
  };

  const onOcr = ({ twin: r, top }: OnboardingOcr, urls: string[]) => {
    setPreviews(urls);
    if (offerTaste && (top.artists?.length || top.songs?.length))
      setTasteDraft(topListsToDraft(top));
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
    toReview();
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

  const tasteParsed = tasteDraft ? tasteInputSchema.safeParse(draftToInput(tasteDraft)) : null;

  const review = () => {
    setShowErrors(true);
    if (!parsed.success || (!draft.ageOk && !upgrade)) {
      toast.error(t.submit.missingFields);
      return;
    }
    if (tasteParsed && !tasteParsed.success) {
      const distinct = tasteParsed.error.issues.some((i) => i.code === "custom");
      toast.error(distinct ? t.taste.distinct : t.taste.missing);
      return;
    }
    setConfirming(true);
  };

  /** After the card: the twin profile, then taste if given. Neither failing undoes the card. */
  const saveProfiles = async (uid: string, input: CardInput) => {
    try {
      await saveTwinProfile(db, uid, input);
    } catch (e) {
      // /me keeps offering "re-upload" until it's saved.
      console.error(e);
      if (upgrade) throw e;
    }
    if (tasteDraft && offerTaste) {
      try {
        await saveTasteProfile(db, uid, draftToInput(tasteDraft));
        track("taste_saved", { from: upgrade ? "upgrade" : "signup" });
      } catch (e) {
        console.error(e);
        toast.error(t.taste.saveFailed);
      }
    }
  };

  const saveUpgrade = async () => {
    if (!parsed.success || !user) return;
    setSubmitting(true);
    try {
      await saveProfiles(user.uid, parsed.data as CardInput);
      track("twin_profile_upgraded");
      toast.success(t.onboard.upgradeSaved);
      void navigate("/me", { replace: true });
    } catch {
      toast.error(t.onboard.upgradeFailed);
      setSubmitting(false);
    }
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
      await saveProfiles(user.uid, parsed.data as CardInput);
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
        {upgrade && <BackLink label={t.profile.twinTitle} />}
        <h1 className={cn("mb-2 text-3xl font-black", upgrade ? "mt-3" : "mt-6")}>
          {upgrade ? t.onboard.upgradeTitle : t.upload.pageTitle}
        </h1>
        {upgrade && (
          <p className="mb-4 text-muted-foreground">
            {t.onboard.upgradeBody} {offerTaste && t.onboard.upgradeTasteBody}
          </p>
        )}
        <div className="mt-4">
          <ScreenshotUpload
            reader={onboardingReader}
            maxFiles={4}
            copy={offerTaste ? { slide3: t.onboard.slide3, slide4: t.onboard.slide4 } : undefined}
            onResult={onOcr}
            onManual={toReview}
          />
        </div>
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
          <ArtistSuggestions
            artists={[
              { id: "artistA", value: draft.artistA },
              { id: "artistB", value: draft.artistB },
            ]}
            onPick={set}
          />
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

        {!upgrade && (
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
        )}

        {offerTaste && (
          <TasteSection draft={tasteDraft} setDraft={setTasteDraft} tried={showErrors} />
        )}

        <p className="text-xs leading-5 text-muted-foreground">{t.onboard.stored}</p>

        {!upgrade && (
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
        )}

        <Button size="lg" className="h-12 rounded-full font-bold" onClick={review}>
          {upgrade ? t.onboard.upgradeReview : t.submit.review}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-end"
          onClick={() => setStep("upload")}
        >
          {t.submit.useScreenshot}
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={(o) => !submitting && setConfirming(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-4" />{" "}
              {upgrade ? t.onboard.upgradeLockTitle : t.submit.lockTitle}
            </DialogTitle>
            <DialogDescription>
              {upgrade ? t.onboard.upgradeLockBody : t.submit.lockBody}
            </DialogDescription>
          </DialogHeader>
          {parsed.success && !upgrade && (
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
          {tasteParsed?.success && (
            <p className="text-sm">
              <span className="text-muted-foreground">{t.onboard.tasteTitle}: </span>
              {tasteParsed.data.topArtists.join(", ")}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={submitting} onClick={() => setConfirming(false)}>
              {t.submit.checkAgain}
            </Button>
            <Button disabled={submitting} onClick={upgrade ? saveUpgrade : lockIn}>
              {upgrade
                ? submitting
                  ? t.onboard.upgradeSaving
                  : t.onboard.upgradeSave
                : submitting
                  ? t.submit.locking
                  : t.submit.lock}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

/** Optional at signup: open with what OCR read, or closed ("Add later") with a way to open it. */
function TasteSection({
  draft,
  setDraft,
  tried,
}: {
  draft: TasteDraft | null;
  setDraft: React.Dispatch<React.SetStateAction<TasteDraft | null>>;
  tried: boolean;
}) {
  if (!draft)
    return (
      <div className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-border bg-card/50 p-4 text-sm backdrop-blur">
        <div>
          <SectionTitle>{t.onboard.tasteTitle}</SectionTitle>
          <p className="mt-1 text-muted-foreground">{t.onboard.tasteBody}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0 text-primary"
          onClick={() => setDraft(emptyDraft())}
        >
          {t.profile.add}
        </Button>
      </div>
    );
  return (
    <div className="mt-3 grid gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <SectionTitle>{t.onboard.tasteTitle}</SectionTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t.onboard.tasteBody}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setDraft(null)}>
          {t.onboard.addLater}
        </Button>
      </div>
      <TasteFields
        draft={draft}
        setDraft={(next) =>
          setDraft((d) => (typeof next === "function" ? next(d ?? emptyDraft()) : next))
        }
        tried={tried}
      />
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
