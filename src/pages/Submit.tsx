import { useEffect, useState } from "react";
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
      toast.error("A few fields still need filling in.");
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
      toast.error("Couldn't save your card. Check your connection and try again.");
      setSubmitting(false);
    }
  };

  if (step === "upload") {
    return (
      <Page>
        <h1 className="mt-6 text-3xl font-black">Your Audio Twin slide</h1>
        <p className="mt-2 mb-6 text-muted-foreground">
          Screenshot the Audio Twin slide from your Wrapped and drop it here.
        </p>
        <ScreenshotUpload onResult={onOcr} onManual={() => setStep("review")} />
      </Page>
    );
  }

  return (
    <Page>
      <h1 className="mt-6 text-3xl font-black">Check every detail</h1>
      <p className="mt-2 text-muted-foreground">
        Make sure it matches your slide exactly. Your twin's card is matched against it.
      </p>

      {previews.length > 0 && (
        <div className="mt-4 flex justify-center-safe gap-2 overflow-x-auto">
          {previews.map((u) => (
            <img
              key={u}
              src={u}
              alt="Your screenshot"
              className="h-48 shrink-0 rounded-xl border border-border object-contain"
            />
          ))}
        </div>
      )}

      {twinFacts && (
        <div className="mt-4 rounded-2xl border border-border bg-card/70 p-4 text-sm backdrop-blur">
          <p className="font-mono text-sm font-semibold text-primary">
            Your slide says your twin is
          </p>
          <p className="mt-1">
            {[
              twinFacts.age && `${twinFacts.age} years old`,
              twinFacts.starSign &&
                twinFacts.starSign[0].toUpperCase() + twinFacts.starSign.slice(1),
              twinFacts.listens && `usually listens in the ${twinFacts.listens.toLowerCase()}`,
              twinFacts.joined && `joined ${twinFacts.joined}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-5 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        <SectionTitle>Your slide</SectionTitle>
        <div className="grid gap-2">
          <Label>You two hop from…</Label>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Input
              placeholder="Artist A"
              className="h-12"
              value={draft.artistA}
              aria-invalid={err("artistA")}
              onChange={(e) => set("artistA", e.target.value)}
            />
            <ArrowRight className="size-4 text-muted-foreground" />
            <Input
              placeholder="Artist B"
              className="h-12"
              value={draft.artistB}
              aria-invalid={err("artistB")}
              onChange={(e) => set("artistB", e.target.value)}
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Type them exactly as they appear on your slide.
          </p>
        </div>

        <div className="grid gap-2">
          <Label>Listening age</Label>
          <p className="-mt-1 text-sm text-muted-foreground">
            It's on your "How you're connected" slide or your Listening Age slide.
          </p>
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
                {d}s
              </Button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="genre">Top genre</Label>
          <Input
            id="genre"
            placeholder="e.g. Indie Pop"
            className="h-12"
            value={draft.topGenre}
            aria-invalid={err("topGenre")}
            onChange={(e) => set("topGenre", e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Optional. Helps you find twins who joined before Dec 3.
          </p>
        </div>

        <SectionTitle className="mt-3">Your twin</SectionTitle>
        <p className="-mt-3 text-sm text-muted-foreground">Copy these from your slide.</p>
        <div className={cn("grid gap-2", err("twinCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label="Their city"
            value={draft.twinCity}
            onChange={(c) => set("twinCity", c)}
            placeholder="Where is your twin?"
          />
          {twinHint && (
            <p className="text-sm text-muted-foreground">Your slide says: “{twinHint}”</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="twin-age">Their age</Label>
            <Input
              id="twin-age"
              inputMode="numeric"
              placeholder="Age"
              maxLength={3}
              className="h-12"
              value={draft.twinAge}
              aria-invalid={err("twinAge")}
              onChange={(e) => set("twinAge", e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <ZodiacPicker
            label="Their star sign"
            value={draft.twinStarSign}
            invalid={err("twinStarSign")}
            onChange={(v) => set("twinStarSign", v)}
          />
        </div>

        <SectionTitle className="mt-3">About you</SectionTitle>
        <p className="-mt-3 text-sm text-muted-foreground">
          Use your age and sign as Spotify has them. They're never stored.{" "}
          <a href="/faq" target="_blank" className="underline">
            How matching works
          </a>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="self-age">Your age</Label>
            <Input
              id="self-age"
              inputMode="numeric"
              placeholder="Age"
              maxLength={3}
              className="h-12"
              value={draft.selfAge}
              aria-invalid={err("selfAge")}
              onChange={(e) => set("selfAge", e.target.value.replace(/\D/g, ""))}
            />
          </div>
          <ZodiacPicker
            label="Your star sign"
            value={draft.selfStarSign}
            invalid={err("selfStarSign")}
            onChange={(v) => set("selfStarSign", v)}
          />
        </div>
        {tooYoung && (
          <p role="alert" className="text-sm text-destructive">
            Sorry, you need to be at least {minimumAge(draft.selfCity!.cc)} to use AudioTwin.
          </p>
        )}
        <div className={cn("grid gap-2", err("selfCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label="Your city"
            value={draft.selfCity}
            onChange={(c) => set("selfCity", c)}
            placeholder="Where are you?"
          />
          <p className="text-sm text-muted-foreground">
            Where you actually live. We match anything within about 100 km.
          </p>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="name" className="mt-3">
            Display name
          </Label>
          <Input
            id="name"
            placeholder="Anonymous"
            className="h-12"
            maxLength={40}
            value={draft.displayName}
            onChange={(e) => set("displayName", e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Optional. Only shown if you choose to reveal it.
          </p>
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
            I'm 16 or older and agree to the{" "}
            <a href="/terms" target="_blank" className="underline">
              Terms
            </a>{" "}
            and{" "}
            <a href="/privacy" target="_blank" className="underline">
              Privacy Policy
            </a>
            .
          </span>
        </label>

        <Button size="lg" className="h-12 rounded-full font-bold" onClick={review}>
          Review &amp; lock in
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setStep("upload")}>
          Use a screenshot instead
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={(o) => !submitting && setConfirming(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="size-4" /> Lock in your card?
            </DialogTitle>
            <DialogDescription>
              Make sure it matches your slide. You can start over until your twin joins, but once
              you're matched your card is final.
            </DialogDescription>
          </DialogHeader>
          {parsed.success && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-muted-foreground">Artists</dt>
              <dd>
                {parsed.data.artistA} → {parsed.data.artistB}
              </dd>
              <dt className="text-muted-foreground">Age</dt>
              <dd>{parsed.data.listeningDecade}s</dd>
              {parsed.data.topGenre && (
                <>
                  <dt className="text-muted-foreground">Genre</dt>
                  <dd>{parsed.data.topGenre}</dd>
                </>
              )}
              <dt className="text-muted-foreground">You</dt>
              <dd>
                {parsed.data.selfCity.name}, {parsed.data.selfCity.cc} · {parsed.data.selfAge} ·{" "}
                <span className="capitalize">
                  {ZODIAC_SYMBOL[parsed.data.selfStarSign]} {parsed.data.selfStarSign}
                </span>
              </dd>
              <dt className="text-muted-foreground">Twin</dt>
              <dd>
                {parsed.data.twinCity.name}, {parsed.data.twinCity.cc} · {parsed.data.twinAge} ·{" "}
                <span className="capitalize">
                  {ZODIAC_SYMBOL[parsed.data.twinStarSign]} {parsed.data.twinStarSign}
                </span>
              </dd>
            </dl>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" disabled={submitting} onClick={() => setConfirming(false)}>
              Let me check again
            </Button>
            <Button disabled={submitting} onClick={lockIn}>
              {submitting ? "Locking in…" : "Lock it in"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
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
