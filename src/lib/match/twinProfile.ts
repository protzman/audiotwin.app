import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Firestore,
} from "firebase/firestore";
import { useLiveDoc } from "../live";
import { PREVIEW, previewDeleteDoc, previewUpdate } from "../preview";
import { cardInputSchema, citySchema, type CardInput } from "./schema";
import type { TwinProfile } from "./server";

/** twinProfiles/{uid}: my slide values in plain form, readable only by me and the server. */
export type TwinProfileDoc = TwinProfile & {
  createdAt: Timestamp | null;
  /** Server-written. */
  matchedAt?: Timestamp | null;
};

/**
 * Save (or replace) my twin profile. Always the whole document: the rules allow only the client
 * fields, and a replacement is matched again from scratch by the server.
 */
export async function saveTwinProfile(db: Firestore, uid: string, raw: CardInput) {
  const c = cardInputSchema.parse(raw);
  const profile: TwinProfile = {
    artistA: c.artistA,
    artistB: c.artistB,
    listeningDecade: c.listeningDecade,
    topGenre: c.topGenre,
    selfAge: c.selfAge,
    selfStarSign: c.selfStarSign,
    selfCity: citySchema.parse(c.selfCity),
    twinAge: c.twinAge,
    twinStarSign: c.twinStarSign,
    twinCity: citySchema.parse(c.twinCity),
  };
  if (PREVIEW) {
    previewUpdate(`twinProfiles/${uid}`, { ...profile, createdAt: Timestamp.now() });
    return;
  }
  await setDoc(doc(db, "twinProfiles", uid), { ...profile, createdAt: serverTimestamp() });
}

export async function deleteTwinProfile(db: Firestore, uid: string) {
  if (PREVIEW) return previewDeleteDoc(`twinProfiles/${uid}`);
  await deleteDoc(doc(db, "twinProfiles", uid));
}

/** Subscribe only to the signed-in owner's document; never query the collection. */
export const useTwinProfile = (uid: string | null | undefined) =>
  useLiveDoc<TwinProfileDoc>(uid ? `twinProfiles/${uid}` : null);
