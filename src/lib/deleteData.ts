import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  deleteUser,
  reauthenticateWithPopup,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { db } from "@/lib/db";
import { PREVIEW, previewReset, previewSignOut, previewStartOver } from "@/lib/preview";
import type { PairDoc, UserDoc } from "@/lib/match/types";
import { NAME_KEY } from "@/components/NameSettings";
import { deleteTasteProfile } from "@/lib/taste/profile";
import { deleteTwinProfile } from "@/lib/match/twinProfile";
import { deleteAllNotices } from "@/lib/notices";

/** Thrown by startOver() when a twin joined before the card could be removed. */
export class AlreadyMatchedError extends Error {
  constructor() {
    super("already-matched");
  }
}

/**
 * "Start over": while still waiting, remove my card, my waiting pair, my twin profile and my taste
 * profile (one
 * atomic batch) so I
 * can submit a fresh card — e.g. to fix a typo, or to move an old-format card onto the current
 * match key. The sign-in account stays. If my twin joins in the meantime, the rules reject the
 * pair delete, the whole batch fails, and nothing is removed.
 */
export async function startOver() {
  if (PREVIEW) {
    try {
      previewStartOver();
    } catch {
      throw new AlreadyMatchedError();
    }
    return;
  }
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Not signed in");
  const userRef = doc(db, "users", uid);
  const card = (await getDoc(userRef)).data() as UserDoc | undefined;
  if (!card) return;

  const batch = writeBatch(db);
  if (card.role === "A") {
    const pairRef = doc(db, "pairs", card.pairKey);
    const pair = (await getDoc(pairRef)).data() as PairDoc | undefined;
    if (pair?.memberB) throw new AlreadyMatchedError();
    if (pair?.memberA === uid) batch.delete(pairRef);
  } else if (card.role === "B") {
    throw new AlreadyMatchedError();
  }
  batch.delete(userRef);
  // Taste matching needs a card: without one the person could neither see nor post in their
  // taste chats. Removing the profile takes them out of those chats (the server cleans up).
  batch.delete(doc(db, "tasteProfiles", uid));
  batch.delete(doc(db, "twinProfiles", uid));
  try {
    await batch.commit();
  } catch (e) {
    // The rules only refuse the pair delete if someone joined it a moment ago.
    if ((e as { code?: string }).code === "permission-denied") throw new AlreadyMatchedError();
    throw e;
  }
}

/**
 * "Delete my data": erase my messages, my card, my waiting pair (or close an active chat),
 * then my sign-in account. Reports someone filed stay (see the privacy policy).
 */
export async function deleteMyData() {
  localStorage.removeItem(NAME_KEY);
  if (PREVIEW) {
    previewReset();
    previewSignOut();
    return;
  }
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  const uid = user.uid;
  const cardSnap = await getDoc(doc(db, "users", uid));
  const card = cardSnap.data() as UserDoc | undefined;

  if (card && card.role !== "conflict") {
    const pairRef = doc(db, "pairs", card.pairKey);
    const pair = (await getDoc(pairRef)).data() as PairDoc | undefined;
    if (pair) {
      const mine = await getDocs(
        query(collection(pairRef, "messages"), where("senderId", "==", uid)),
      );
      for (let i = 0; i < mine.docs.length; i += 400) {
        const batch = writeBatch(db);
        mine.docs.slice(i, i + 400).forEach((m) => batch.delete(m.ref));
        await batch.commit();
      }
      if (pair.memberA === uid && !pair.memberB) await deleteDoc(pairRef);
      else if (pair.status !== "blocked")
        await updateDoc(pairRef, { status: "blocked", blockedBy: uid });
    }
  }

  await deleteTasteProfile(db, uid);
  await deleteTwinProfile(db, uid);
  await deleteDoc(doc(db, "matchPoll", uid));
  await deleteAllNotices(uid);
  if (card) await deleteDoc(doc(db, "users", uid));

  try {
    await deleteUser(user);
  } catch (e) {
    if ((e as { code?: string }).code !== "auth/requires-recent-login") throw e;
    await reauthenticateWithPopup(user, new GoogleAuthProvider(), browserPopupRedirectResolver);
    await deleteUser(user);
  }
}
