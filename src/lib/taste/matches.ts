import { useLiveDoc } from "@/lib/live";
import type { TasteMatchRef, TasteState } from "@/lib/chat-slots";
import { useTasteProfile } from "./profile";
import type { TasteMatchDoc } from "./types";

const path = (id: string | null | undefined) => (id ? `tasteMatches/${id}` : null);

/**
 * The signed-in user's taste profile and the matches it points to (server-written ids), read
 * document by document: nobody can list tasteMatches.
 */
export function useTasteMatches(uid: string | null): TasteState & { loading: boolean } {
  const profile = useTasteProfile(uid);
  const p = profile.data;
  const ids = p?.groupIds ?? [];
  const one = useLiveDoc<TasteMatchDoc>(path(p?.oneMatchId));
  const g0 = useLiveDoc<TasteMatchDoc>(path(ids[0]));
  const g1 = useLiveDoc<TasteMatchDoc>(path(ids[1]));
  const g2 = useLiveDoc<TasteMatchDoc>(path(ids[2]));
  const ref = (id: string | null | undefined, doc: TasteMatchDoc | null): TasteMatchRef | null =>
    id && doc ? { id, doc } : null;
  return {
    loading: profile.loading || one.loading || g0.loading || g1.loading || g2.loading,
    profile: p ? { wantOne: p.wantOne, wantGroups: p.wantGroups } : null,
    one: ref(p?.oneMatchId, one.data),
    groups: [ref(ids[0], g0.data), ref(ids[1], g1.data), ref(ids[2], g2.data)].filter(
      (g): g is TasteMatchRef => !!g,
    ),
  };
}
