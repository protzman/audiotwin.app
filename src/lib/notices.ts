import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/db";

/**
 * One-way messages from the AudioTwin team to one account (no replies), at
 * inbox/{uid}/notices/{id}. Only the admin writes them (scripts/admin.mjs, which bypasses the
 * rules); the owner can read them, mark them seen, or delete them. Firestore's TTL policy removes
 * each one at `expiresAt`.
 */
export type Notice = { id: string; body: string; createdAt: Date };

const notices = (uid: string) => collection(db, "inbox", uid, "notices");

/** Unseen, unexpired notices, oldest first. */
export async function fetchNotices(uid: string): Promise<Notice[]> {
  const snap = await getDocs(notices(uid));
  const now = Date.now();
  return snap.docs
    .map((d) => ({ id: d.id, data: d.data() }))
    .filter(
      ({ data }) =>
        typeof data.body === "string" &&
        !data.seenAt &&
        data.expiresAt instanceof Timestamp &&
        data.expiresAt.toMillis() > now,
    )
    .map(({ id, data }) => ({
      id,
      body: data.body as string,
      createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
    }))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export const markNoticeSeen = (uid: string, id: string) =>
  updateDoc(doc(notices(uid), id), { seenAt: serverTimestamp() });

/** For "Delete my data". */
export async function deleteAllNotices(uid: string) {
  const snap = await getDocs(notices(uid));
  await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
}
