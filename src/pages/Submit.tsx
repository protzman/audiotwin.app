import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";
import Page from "@/components/Page";
import ScreenshotUpload from "@/components/submit/ScreenshotUpload";
import CityPicker from "@/components/CityPicker";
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
import { db, track } from "@/lib/firebase";
import { useUserCard } from "@/lib/live";
import { LISTENING_DECADES, ZODIAC } from "@/lib/match/fields";
import { cardInputSchema, type CardInput, type City, type OcrResult } from "@/lib/match/schema";
import { submitCard } from "@/lib/match/submit";
import { PREVIEW, previewSubmit } from "@/lib/preview";
import { cn } from "@/lib/utils";

type Draft = {
  artistA: string;
  artistB: string;
  listeningDecade?: number;
  topGenre: string;
  starSign?: string;
  joinYear?: string;
  selfCity?: City;
  twinCity?: City;
  displayName: string;
};

const empty: Draft = { artistA: "", artistB: "", topGenre: "", joinYear: "", displayName: "" };

function toInput(d: Draft) {
  return cardInputSchema.safeParse({
    artistA: d.artistA,
    artistB: d.artistB,
    listeningDecade: d.listeningDecade,
    topGenre: d.topGenre,
    starSign: d.starSign || undefined,
    joinYear: d.joinYear ? Number(d.joinYear) : undefined,
    selfCity: d.selfCity,
    twinCity: d.twinCity,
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
  const [preview, setPreview] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  if (card.loading) return <Page center>Loading…</Page>;
  if (card.data) return <Navigate to="/me" replace />;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const parsed = toInput(draft);
  const errors = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
  const err = (k: string) => showErrors && errors.has(k);

  const onOcr = (r: OcrResult, url: string) => {
    setPreview(url);
    setDraft((d) => ({
      ...d,
      artistA: r.fields.artistA ?? d.artistA,
      artistB: r.fields.artistB ?? d.artistB,
      listeningDecade: r.fields.listeningDecade ?? d.listeningDecade,
      topGenre: r.fields.topGenre ?? d.topGenre,
      starSign: r.fields.starSign ?? d.starSign,
      joinYear: r.fields.joinYear ? String(r.fields.joinYear) : d.joinYear,
    }));
    setTwinHint(r.fields.twinCityText);
    setStep("review");
  };

  const review = () => {
    setShowErrors(true);
    if (!parsed.success) {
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
        : await submitCard(db, user.uid, parsed.data as CardInput);
      track("card_submitted", { role: res.role });
      if (res.role === "B") {
        track("matched");
        navigate(`/twin/${res.pairKey}`, { replace: true });
      } else void navigate("/me", { replace: true });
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
        It has to match your slide <em>exactly</em> — your twin's card is matched against it. Once
        you lock it in, it can't be changed.
      </p>

      {preview && (
        <img
          src={preview}
          alt="Your slide"
          className="mt-4 max-h-64 w-full rounded-2xl border border-border object-contain"
        />
      )}

      <div className="mt-6 grid gap-5 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        <div className="grid gap-2">
          <Label>You two go from…</Label>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <Input
              placeholder="Artist A"
              value={draft.artistA}
              aria-invalid={err("artistA")}
              onChange={(e) => set("artistA", e.target.value)}
            />
            <ArrowRight className="size-4 text-muted-foreground" />
            <Input
              placeholder="Artist B"
              value={draft.artistB}
              aria-invalid={err("artistB")}
              onChange={(e) => set("artistB", e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-2">
          <Label>Listening age</Label>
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
            value={draft.topGenre}
            aria-invalid={err("topGenre")}
            onChange={(e) => set("topGenre", e.target.value)}
          />
        </div>

        <div className={cn("grid gap-2", err("twinCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label="Your twin's city (from your slide)"
            value={draft.twinCity}
            onChange={(c) => set("twinCity", c)}
            placeholder="Where is your twin?"
          />
          {twinHint && (
            <p className="text-xs text-muted-foreground">Your slide says: “{twinHint}”</p>
          )}
        </div>

        <div className={cn("grid gap-2", err("selfCity") && "rounded-lg ring-2 ring-destructive")}>
          <CityPicker
            label="Your city"
            value={draft.selfCity}
            onChange={(c) => set("selfCity", c)}
            placeholder="Where are you?"
          />
          <p className="text-xs text-muted-foreground">
            Where you actually live. Spotify may have shown your twin a nearby bigger city — that's
            fine, we match anything within ~100 km.
          </p>
        </div>

        <details className="group">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            Optional: star sign, join year, display name
          </summary>
          <div className="mt-4 grid gap-4">
            <div className="grid gap-2">
              <Label>Star sign</Label>
              <div className="flex flex-wrap gap-1.5">
                {ZODIAC.map((z) => (
                  <Button
                    key={z}
                    type="button"
                    size="sm"
                    variant={draft.starSign === z ? "default" : "outline"}
                    className="rounded-full capitalize"
                    onClick={() => set("starSign", draft.starSign === z ? undefined : z)}
                  >
                    {z}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="year">Joined Spotify in</Label>
              <Input
                id="year"
                inputMode="numeric"
                placeholder="e.g. 2014"
                maxLength={4}
                value={draft.joinYear}
                aria-invalid={err("joinYear")}
                onChange={(e) => set("joinYear", e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="name">Display name (only shown if you choose to reveal it)</Label>
              <Input
                id="name"
                placeholder="Anonymous"
                maxLength={40}
                value={draft.displayName}
                onChange={(e) => set("displayName", e.target.value)}
              />
            </div>
          </div>
        </details>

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
              This is permanent. You get one card and one twin, so make sure it matches your slide.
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
              <dt className="text-muted-foreground">Genre</dt>
              <dd>{parsed.data.topGenre}</dd>
              <dt className="text-muted-foreground">You</dt>
              <dd>
                {parsed.data.selfCity.name}, {parsed.data.selfCity.cc}
              </dd>
              <dt className="text-muted-foreground">Twin</dt>
              <dd>
                {parsed.data.twinCity.name}, {parsed.data.twinCity.cc}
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
