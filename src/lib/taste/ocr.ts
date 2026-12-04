import type { ScreenshotReader } from "@/components/submit/ScreenshotUpload";
import { readTexts } from "@/lib/ocr/ocr";
import { mergeTopLists, parseTopListsText, type TopListsResult } from "@/lib/ocr/parseTopLists";
import { emptyDraft, type TasteDraft } from "./draft";

/** Reads Top artists + Top songs screenshots (any order) on-device. */
export const topListsReader: ScreenshotReader<TopListsResult> = {
  read: async (files, onProgress) =>
    mergeTopLists((await readTexts(files, onProgress)).map(parseTopListsText)),
  found: (r) => (r.artists?.length ?? 0) + (r.songs?.length ?? 0),
};

/** Prefill the review form; anything not read stays empty for the user to type. */
export function topListsToDraft(r: TopListsResult): TasteDraft {
  const d = emptyDraft();
  r.artists?.slice(0, 5).forEach((a, i) => (d.artists[i] = a));
  r.songs
    ?.slice(0, 5)
    .forEach((s, i) => (d.songs[i] = { title: s.title, artists: s.artists.join(", ") }));
  return d;
}
