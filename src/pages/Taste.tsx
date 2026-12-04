import { useState } from "react";
import { Link, Navigate } from "react-router";
import { toast } from "sonner";
import Connecting from "@/components/Connecting";
import Page from "@/components/Page";
import ArtistSuggestions from "@/components/ArtistSuggestions";
import ScreenshotUpload from "@/components/submit/ScreenshotUpload";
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
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { useUserCard } from "@/lib/live";
import { deleteTasteProfile, saveTasteProfile, useTasteProfile } from "@/lib/taste/profile";
import { tasteInputSchema, type TasteInput } from "@/lib/taste/schema";
import { draftToInput, emptyDraft, splitArtists, type TasteDraft } from "@/lib/taste/draft";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Want = TasteInput["want"];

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

  const setArtist = (i: number, v: string) =>
    setDraft((d) => ({ ...d, artists: d.artists.map((a, j) => (j === i ? v : a)) }));
  const setSong = (i: number, patch: Partial<TasteDraft["songs"][number]>) =>
    setDraft((d) => ({ ...d, songs: d.songs.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const input = draftToInput(draft);
  const missing = (v: string) => tried && !v.trim();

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

  const wants: { id: Want; title: string; body: string }[] = [
    { id: "both", title: t.taste.wantBoth, body: t.taste.wantBothBody },
    { id: "one", title: t.taste.wantOne, body: t.taste.wantOneBody },
    { id: "groups", title: t.taste.wantGroups, body: t.taste.wantGroupsBody },
  ];

  return (
    <form onSubmit={submit} noValidate className="mt-3">
      <h1 className="text-3xl font-black">{t.taste.title}</h1>
      <p className="mt-2 text-muted-foreground">{initial ? t.taste.prefilled : t.taste.intro}</p>

      <div className="mt-6 grid gap-6 rounded-3xl border border-border bg-card/80 p-5 backdrop-blur">
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-mono text-sm font-semibold text-primary">
            {t.taste.artistsTitle}
          </legend>
          {draft.artists.map((a, i) => (
            <label key={i} className="flex items-center gap-3">
              <span className="w-4 shrink-0 font-mono text-sm text-muted-foreground">{i + 1}</span>
              <Input
                className="h-12"
                placeholder={t.taste.artist(i + 1)}
                aria-label={t.taste.artist(i + 1)}
                value={a}
                maxLength={120}
                aria-invalid={missing(a)}
                onChange={(e) => setArtist(i, e.target.value)}
              />
            </label>
          ))}
          <ArtistSuggestions
            artists={draft.artists.map((value, i) => ({ id: String(i), value }))}
            onPick={(id, name) => setArtist(Number(id), name)}
          />
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className="mb-2 font-mono text-sm font-semibold text-primary">
            {t.taste.songsTitle}
          </legend>
          {draft.songs.map((s, i) => (
            <div key={i} className="flex gap-3">
              <span className="w-4 shrink-0 pt-3 font-mono text-sm text-muted-foreground">
                {i + 1}
              </span>
              <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-2">
                <Input
                  className="h-12"
                  placeholder={t.taste.song(i + 1)}
                  aria-label={t.taste.song(i + 1)}
                  value={s.title}
                  maxLength={160}
                  aria-invalid={missing(s.title)}
                  onChange={(e) => setSong(i, { title: e.target.value })}
                />
                <Input
                  className="h-12"
                  placeholder={`${t.taste.by}: ${t.taste.songArtists}`}
                  aria-label={`${t.taste.song(i + 1)}, ${t.taste.songArtists}`}
                  value={s.artists}
                  aria-invalid={missing(s.artists)}
                  onChange={(e) => setSong(i, { artists: e.target.value })}
                />
              </div>
            </div>
          ))}
          <ArtistSuggestions
            artists={draft.songs.flatMap((s, i) =>
              splitArtists(s.artists).map((value, j) => ({ id: `${i}:${j}`, value })),
            )}
            onPick={(id, name) => {
              const [i, j] = id.split(":").map(Number);
              const parts = splitArtists(draft.songs[i].artists);
              parts[j] = name;
              setSong(i, { artists: parts.join(", ") });
            }}
          />
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className="mb-2 font-mono text-sm font-semibold text-primary">
            {t.taste.wantTitle}
          </legend>
          {wants.map((w) => (
            <label
              key={w.id}
              className={cn(
                "flex min-h-11 cursor-pointer gap-3 rounded-2xl border p-4 has-focus-visible:outline-2 has-focus-visible:outline-primary",
                draft.want === w.id ? "border-primary bg-primary/10" : "border-border",
              )}
            >
              <input
                type="radio"
                name="want"
                className="mt-1 accent-[var(--primary)]"
                checked={draft.want === w.id}
                onChange={() => setDraft((d) => ({ ...d, want: w.id }))}
              />
              <span>
                <span className="block font-semibold">{w.title}</span>
                <span className="block text-sm text-muted-foreground">{w.body}</span>
              </span>
            </label>
          ))}
        </fieldset>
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
