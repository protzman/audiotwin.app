import type { TasteInput } from "./schema";

/** The /taste form's editable state; OCR fills one of these for the user to review. */
export type TasteDraft = {
  artists: string[];
  songs: { title: string; artists: string }[];
  want: TasteInput["want"];
};

export const emptyDraft = (): TasteDraft => ({
  artists: ["", "", "", "", ""],
  songs: Array.from({ length: 5 }, () => ({ title: "", artists: "" })),
  want: "both",
});

/** "Jelly Crystal, Nicole Sabouné" → ["Jelly Crystal", "Nicole Sabouné"]. */
export const splitArtists = (s: string) =>
  s
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);

export function draftToInput(d: TasteDraft): TasteInput {
  return {
    topArtists: d.artists.map((a) => a.trim()),
    songs: d.songs.map((s) => ({ title: s.title.trim(), artists: splitArtists(s.artists) })),
    want: d.want,
  };
}
