import { useEffect, useState, useSyncExternalStore } from "react";
import { collection, limit, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";
import { db } from "@/lib/db";
import { PREVIEW, onPreviewMessages } from "@/lib/preview";

/**
 * What I've read in each chat, kept on this device (localStorage): the time of the newest message
 * I've seen. No database writes, so it costs nothing and needs no rules; a second device starts
 * from its own state.
 */
const key = (room: string) => `audiotwin-read:${room}`;
const EVENT = "audiotwin-read";

/**
 * Messages sent before unread tracking shipped count as read, so chats people already know about
 * don't all light up at once.
 */
export const READ_TRACKING_SINCE = Date.UTC(2026, 11, 4, 23, 0);

export function lastRead(room: string): number {
  const stored = Number(localStorage.getItem(key(room)) ?? 0);
  const read = Number.isFinite(stored) ? stored : 0;
  // Preview chats are seeded "minutes ago", so the cutoff would mark them all read.
  return PREVIEW ? read : Math.max(read, READ_TRACKING_SINCE);
}

/** Record that I've seen everything up to `millis` (never moves backwards). */
export function markRead(room: string, millis: number) {
  if (!(millis > 0) || millis <= lastRead(room)) return;
  localStorage.setItem(key(room), String(millis));
  window.dispatchEvent(new Event(EVENT));
}

/** Re-renders when any chat's read state changes, in this tab or another. */
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
let version = 0;
const bump = () => version++;
if (typeof window !== "undefined") subscribe(bump);
const useReadVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );

type Latest = { senderId: string; at: number };

/** Unread = the newest message is someone else's and newer than what I've read. */
export function isUnread(room: string, uid: string, latest: Latest | undefined) {
  return !!latest && latest.senderId !== uid && latest.at > lastRead(room);
}

/**
 * The chats (room paths) with unread messages. Listens only to the newest message of each room:
 * one read per room when it opens, then one per new message.
 */
export function useUnreadRooms(uid: string | null, rooms: readonly string[]): Set<string> {
  const [latest, setLatest] = useState<Record<string, Latest>>({});
  useReadVersion();
  const roomsKey = [...rooms].sort().join(",");

  useEffect(() => {
    if (!uid || !roomsKey) return;
    if (PREVIEW) {
      const stops = roomsKey.split(",").map((room) =>
        onPreviewMessages(room, (msgs) => {
          const last = msgs.findLast((m) => !m.pending);
          setLatest((prev) => {
            const next = { ...prev };
            if (last) next[room] = { senderId: last.senderId, at: last.createdAt.toMillis() };
            else delete next[room];
            return next;
          });
        }),
      );
      return () => stops.forEach((stop) => stop());
    }
    const stops = roomsKey.split(",").map((room) =>
      onSnapshot(
        query(collection(db, room, "messages"), orderBy("createdAt", "desc"), limit(1)),
        (snap) => {
          const d = snap.docs[0];
          const at = d?.get("createdAt");
          setLatest((prev) => {
            const next = { ...prev };
            if (d && at instanceof Timestamp)
              next[room] = { senderId: d.get("senderId") as string, at: at.toMillis() };
            else delete next[room];
            return next;
          });
        },
        // A room I can't read any more (left, deleted) simply has nothing unread.
        () => undefined,
      ),
    );
    return () => stops.forEach((stop) => stop());
  }, [uid, roomsKey]);

  return new Set(rooms.filter((room) => uid && isUnread(room, uid, latest[room])));
}
