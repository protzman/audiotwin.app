import { useState } from "react";
import { Link, Navigate } from "react-router";
import { toast } from "sonner";
import Connecting from "@/components/Connecting";
import Page from "@/components/Page";
import ScreenshotUpload from "@/components/submit/ScreenshotUpload";
import TasteFields from "@/components/taste/TasteFields";
import { topListsReader, topListsToDraft } from "@/lib/taste/ocr";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { useUserCard } from "@/lib/live";
import { deleteTasteProfile, saveTasteProfile, useTasteProfile } from "@/lib/taste/profile";
import { tasteInputSchema } from "@/lib/taste/schema";
import { draftToInput, emptyDraft, type TasteDraft } from "@/lib/taste/draft";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export default function Taste() {
  const { user } = useAuth();
  const uid = user!.uid;
  const card = useUserCard(uid);
  const profile = useTasteProfile(uid);

  if (card.loading || profile.loading) return <Connecting />;
  if (!card.data) return <Navigate to="/submit" replace />;

  return (
    <Page>
      <p className="mt-6 font-mono text-sm font-semibold text-primary">{t.taste.label}</p>
      {profile.data ? (
        <Saved uid={uid} artists={profile.data.topArtists} />
      ) : (
        <NewProfile uid={uid} />
      )}
      <Link
        to="/me"
        className={cn(buttonVariants({ variant: "ghost" }), "mt-4 mb-8 min-h-11 self-start")}
      >
        {t.taste.back}
      </Link>
    </Page>
  );
}

/** Screenshots first (read on-device), then the editable review form. */
function NewProfile({ uid }: { uid: string }) {
  const [step, setStep] = useState<{ draft?: TasteDraft } | null>(null);
  if (step) return <TasteForm uid={uid} initial={step.draft} />;
  return (
    <div className="mt-4">
      <ScreenshotUpload
        reader={topListsReader}
        copy={{
          title: t.taste.uploadTitle,
          slide1: t.taste.uploadSlide1,
          slide2: t.taste.uploadSlide2,
          chooseLabel: t.taste.uploadChoose,
          notImages: t.taste.uploadNotImages,
        }}
        onResult={(result, urls) => {
          urls.forEach((u) => URL.revokeObjectURL(u));
          setStep({ draft: topListsToDraft(result) });
        }}
        onManual={() => setStep({})}
      />
    </div>
  );
}

/**
 * Changing taste means removing the profile (the server takes the person out of every taste chat
 * and deletes their messages there), then adding a new one. Always confirmed first.
 */
function Saved({ uid, artists }: { uid: string; artists: string[] }) {
  const [removing, setRemoving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <section className="mt-3">
      <h1 className="text-3xl font-black">{t.taste.savedTitle}</h1>
      <p className="mt-2 text-muted-foreground">{t.taste.savedBody}</p>
      <ol className="mt-5 grid gap-2 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        {artists.map((a, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-4 font-mono text-primary">{i + 1}</span>
            <span className="font-semibold">{a}</span>
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        className="mt-5 min-h-11"
        disabled={removing}
        onClick={() => setConfirming(true)}
      >
        {removing ? t.taste.removing : t.taste.remove}
      </Button>
      <Dialog open={confirming} onOpenChange={(open) => !removing && setConfirming(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.taste.removeTitle}</DialogTitle>
            <DialogDescription>{t.taste.removeBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={removing}
              onClick={() => setConfirming(false)}
            >
              {t.common.cancel}
            </Button>
            <Button
              variant="destructive"
              className="min-h-11"
              disabled={removing}
              onClick={async () => {
                setRemoving(true);
                try {
                  await deleteTasteProfile(db, uid);
                  setConfirming(false);
                } catch {
                  toast.error(t.taste.removeFailed);
                } finally {
                  setRemoving(false);
                }
              }}
            >
              {removing ? t.taste.removing : t.taste.removeConfirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** `initial` is the seam for screenshot OCR: a prefilled draft the user reviews and edits. */
function TasteForm({ uid, initial }: { uid: string; initial?: TasteDraft }) {
  const [draft, setDraft] = useState<TasteDraft>(initial ?? emptyDraft);
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const input = draftToInput(draft);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    const parsed = tasteInputSchema.safeParse(input);
    if (!parsed.success) {
      const distinct = parsed.error.issues.some((i) => i.code === "custom");
      toast.error(distinct ? t.taste.distinct : t.taste.missing);
      return;
    }
    setSaving(true);
    try {
      await saveTasteProfile(db, uid, input);
    } catch {
      toast.error(t.taste.saveFailed);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-3">
      <h1 className="text-3xl font-black">{t.taste.title}</h1>
      <p className="mt-2 text-muted-foreground">{initial ? t.taste.prefilled : t.taste.intro}</p>

      <div className="mt-6 grid gap-6 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        <TasteFields draft={draft} setDraft={setDraft} tried={tried} />
      </div>

      <p className="mt-5 text-sm text-muted-foreground">{t.taste.consent}</p>
      <Button
        type="submit"
        size="lg"
        className="mt-3 h-12 w-full rounded-full font-bold"
        disabled={saving}
      >
        {saving ? t.taste.saving : t.taste.save}
      </Button>
    </form>
  );
}
