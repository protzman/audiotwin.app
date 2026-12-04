import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
  type FirestoreError,
} from "firebase/firestore";
import { track } from "@/lib/analytics";
import { db } from "@/lib/db";
import type { MessageDoc } from "@/lib/match/types";
import { PREVIEW, onPreviewMessages, previewLeave, previewSend } from "@/lib/preview";
import { messageBodySchema, reportReasonSchema } from "./chat-validation";

export type ChatMessage = MessageDoc & { id: string; pending: boolean };

/**
 * A chat room is a document path: `pairs/{pairKey}` (twin) or `tasteMatches/{id}` (taste match).
 * Messages live in its `messages` subcollection either way.
 */
export const pairRoom = (pairKey: string) => `pairs/${pairKey}`;
export const tasteRoom = (matchId: string) => `tasteMatches/${matchId}`;
const isTasteRoom = (room: string) => room.startsWith("tasteMatches/");
const roomId = (room: string) => room.slice(room.indexOf("/") + 1);

export function subscribeMessages(
  room: string,
  onChange: (msgs: ChatMessage[]) => void,
  onError?: (error: FirestoreError) => void,
) {
  if (PREVIEW) return onPreviewMessages(room, onChange);
  return onSnapshot(
    query(collection(db, room, "messages"), orderBy("createdAt", "desc"), limit(100)),
    { includeMetadataChanges: true },
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((entry) => {
            const data = entry.data();
            return {
              id: entry.id,
              senderId: data.senderId as string,
              body: data.body as string,
              // Keep the shared MessageDoc contract; pending timestamps are never displayed.
              createdAt:
                data.createdAt instanceof Timestamp ? data.createdAt : Timestamp.fromMillis(0),
              pending: entry.metadata.hasPendingWrites,
            };
          })
          .reverse(),
      ),
    onError,
  );
}

export async function sendMessage(room: string, uid: string, body: string) {
  const validated = messageBodySchema.parse(body);
  if (PREVIEW) return previewSend(room, validated);
  const batch = writeBatch(db);
  batch.set(doc(collection(db, room, "messages")), {
    senderId: uid,
    body: validated,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, "users", uid), { lastMsgAt: serverTimestamp() });
  await batch.commit();
  track("message_sent");
}

/** Twin: block the pair. Taste match: leave it (block for a Top-5 twin, leave for a group). */
export function leaveRoom(room: string, uid: string) {
  if (PREVIEW) return Promise.resolve(previewLeave(room, uid));
  if (isTasteRoom(room)) return updateDoc(doc(db, room), { left: arrayUnion(uid) });
  return updateDoc(doc(db, room), { status: "blocked", blockedBy: uid });
}

export function reportRoom(room: string, uid: string, reason: string) {
  if (PREVIEW) return Promise.resolve();
  return addDoc(collection(db, "reports"), {
    ...(isTasteRoom(room) ? { matchId: roomId(room) } : { pairKey: roomId(room) }),
    reporterId: uid,
    reason: reportReasonSchema.parse(reason),
    createdAt: serverTimestamp(),
  });
}
