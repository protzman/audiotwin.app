import type { Dispatch, SetStateAction } from "react";
import ArtistSuggestions from "@/components/ArtistSuggestions";
import { Input } from "@/components/ui/input";
import { splitArtists, type TasteDraft } from "@/lib/taste/draft";
import type { TasteInput } from "@/lib/taste/schema";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Want = TasteInput["want"];

/** Top 5 artists, top 5 songs and how to match: used on /taste and in the signup review. */
export default function TasteFields({
  draft,
  setDraft,
  tried,
}: {
  draft: TasteDraft;
  setDraft: Dispatch<SetStateAction<TasteDraft>>;
  /** After a save attempt, empty fields are marked. */
  tried: boolean;
}) {
  const setArtist = (i: number, v: string) =>
    setDraft((d) => ({ ...d, artists: d.artists.map((a, j) => (j === i ? v : a)) }));
  const setSong = (i: number, patch: Partial<TasteDraft["songs"][number]>) =>
    setDraft((d) => ({ ...d, songs: d.songs.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const missing = (v: string) => tried && !v.trim();
  const wants: { id: Want; title: string; body: string }[] = [
    { id: "both", title: t.taste.wantBoth, body: t.taste.wantBothBody },
    { id: "one", title: t.taste.wantOne, body: t.taste.wantOneBody },
    { id: "groups", title: t.taste.wantGroups, body: t.taste.wantGroupsBody },
  ];

  return (
    <>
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
    </>
  );
}
