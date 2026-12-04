import TOP_ARTISTS from "@/lib/match/topArtists.json";
import { tasteKey } from "./key";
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

/** Artists whose own name has a comma, so a song credit must not be split there. */
const COMMA_ARTISTS = new Set(
  [
    ...TOP_ARTISTS.filter((name) => name.includes(",")),
    "Tyler, The Creator",
    "Black Country, New Road",
    "Earth, Wind & Fire",
    "Crosby, Stills & Nash",
    "Crosby, Stills, Nash & Young",
    "Emerson, Lake & Palmer",
    "Peter, Bjorn and John",
    "Blood, Sweat & Tears",
  ].map(tasteKey),
);

/**
 * "Jelly Crystal, Nicole Sabouné" → ["Jelly Crystal", "Nicole Sabouné"], but
 * "Tyler, The Creator, Kali Uchis" → ["Tyler, The Creator", "Kali Uchis"].
 */
export function splitArtists(s: string): string[] {
  const parts = s
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    // Longest run of parts that is one known artist (up to four, "Crosby, Stills, Nash & Young").
    let taken = 1;
    for (let n = Math.min(4, parts.length - i); n > 1; n--) {
      if (COMMA_ARTISTS.has(tasteKey(parts.slice(i, i + n).join(", ")))) {
        taken = n;
        break;
      }
    }
    out.push(parts.slice(i, i + taken).join(", "));
    i += taken - 1;
  }
  return out;
}

export function draftToInput(d: TasteDraft): TasteInput {
  return {
    topArtists: d.artists.map((a) => a.trim()),
    songs: d.songs.map((s) => ({ title: s.title.trim(), artists: splitArtists(s.artists) })),
    want: d.want,
  };
}
