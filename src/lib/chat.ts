import {
  addDoc,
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
import { PREVIEW, onPreviewMessages, previewSend, previewUpdate } from "@/lib/preview";
import { messageBodySchema, reportReasonSchema } from "./chat-validation";

export type ChatMessage = MessageDoc & { id: string; pending: boolean };

export function subscribeMessages(
  pairKey: string,
  onChange: (msgs: ChatMessage[]) => void,
  onError?: (error: FirestoreError) => void,
) {
  if (PREVIEW) return onPreviewMessages(pairKey, onChange);
  return onSnapshot(
    query(collection(db, "pairs", pairKey, "messages"), orderBy("createdAt", "desc"), limit(100)),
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

export async function sendMessage(pairKey: string, uid: string, body: string) {
  const validated = messageBodySchema.parse(body);
  if (PREVIEW) return previewSend(pairKey, validated);
  const batch = writeBatch(db);
  batch.set(doc(collection(db, "pairs", pairKey, "messages")), {
    senderId: uid,
    body: validated,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, "users", uid), { lastMsgAt: serverTimestamp() });
  await batch.commit();
  track("message_sent");
}

export function blockPair(pairKey: string, uid: string) {
  if (PREVIEW)
    return Promise.resolve(
      previewUpdate(`pairs/${pairKey}`, { status: "blocked", blockedBy: uid }),
    );
  return updateDoc(doc(db, "pairs", pairKey), { status: "blocked", blockedBy: uid });
}

export function reportPair(pairKey: string, uid: string, reason: string) {
  if (PREVIEW) return Promise.resolve();
  return addDoc(collection(db, "reports"), {
    pairKey,
    reporterId: uid,
    reason: reportReasonSchema.parse(reason),
    createdAt: serverTimestamp(),
  });
}
