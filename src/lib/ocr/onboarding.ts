import type { OcrResult } from "@/lib/match/schema";
import { mergeOcr, parseWrappedText } from "./parseWrapped";
import { mergeTopLists, parseTopListsText, type TopListsResult } from "./parseTopLists";

/** What one upload of up to 4 Wrapped screenshots gave: Audio Twin fields and top lists. */
export type OnboardingOcr = { twin: OcrResult; top: TopListsResult };

/**
 * Each screenshot is read by both parsers. A screenshot the Audio Twin parser recognises is a twin
 * slide, and its text is never read as a top list (the list parser would find junk "songs" there).
 */
export function parseOnboardingTexts(texts: string[]): OnboardingOcr {
  const twins: OcrResult[] = [];
  const tops: TopListsResult[] = [];
  for (const text of texts) {
    const twin = parseWrappedText(text);
    if (Object.keys(twin.fields).length) twins.push(twin);
    else tops.push(parseTopListsText(text));
  }
  return { twin: mergeOcr(twins), top: mergeTopLists(tops) };
}

/** How many things were read, for the "couldn't read" check. */
export const onboardingFound = (r: OnboardingOcr) =>
  Object.keys(r.twin.fields).length + (r.top.artists?.length ?? 0) + (r.top.songs?.length ?? 0);
