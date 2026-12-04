import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Firestore,
} from "firebase/firestore";
import { useLiveDoc } from "../live";
import { PREVIEW, previewCreateDoc, previewDeleteDoc } from "../preview";
import { tasteInputSchema, type TasteInput, type TasteInputParsed } from "./schema";

export type TasteProfileDoc = Pick<TasteInputParsed, "topArtists" | "songs" | "exactKey"> & {
  wantOne: boolean;
  wantGroups: boolean;
  createdAt: Timestamp | null;
  /** Server-written: the current Top-5 twin match and up to 3 group ids. */
  oneMatchId?: string | null;
  groupIds?: string[];
};

/** Create only: editing a profile means removing it and submitting again. Rules reject updates. */
export async function saveTasteProfile(db: Firestore, uid: string, raw: TasteInput) {
  const { topArtists, songs, exactKey, want } = tasteInputSchema.parse(raw);
  const profile = {
    topArtists,
    songs,
    exactKey,
    wantOne: want !== "groups",
    wantGroups: want !== "one",
  };
  if (PREVIEW) {
    previewCreateDoc(`tasteProfiles/${uid}`, { ...profile, createdAt: Timestamp.now() });
    return;
  }
  await setDoc(doc(db, "tasteProfiles", uid), { ...profile, createdAt: serverTimestamp() });
}

export async function deleteTasteProfile(db: Firestore, uid: string) {
  if (PREVIEW) return previewDeleteDoc(`tasteProfiles/${uid}`);
  await deleteDoc(doc(db, "tasteProfiles", uid));
}

/** Subscribe only to the signed-in owner's document; never query the collection. */
export const useTasteProfile = (uid: string | null | undefined) =>
  useLiveDoc<TasteProfileDoc>(uid ? `tasteProfiles/${uid}` : null);
