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
import { GoogleAuthProvider, deleteUser, reauthenticateWithPopup } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { PREVIEW, previewReset, previewSignOut } from "@/lib/preview";
import type { PairDoc, UserDoc } from "@/lib/match/types";
import { NAME_KEY } from "@/components/NameSettings";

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

  if (card) await deleteDoc(doc(db, "users", uid));

  try {
    await deleteUser(user);
  } catch (e) {
    if ((e as { code?: string }).code !== "auth/requires-recent-login") throw e;
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
    await deleteUser(user);
  }
}
