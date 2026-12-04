import type { Timestamp } from "firebase/firestore";

/**
 * tasteMatches/{id}: a Top-5 twin (kind "one") or a group of 3–5. Created only by the server.
 * Readable by members until they leave. Search data (artist keys, open seats) is server-only.
 */
export type TasteMatchDoc = {
  kind: "one" | "group";
  /** Everyone who was ever in it; `left` lists those who left or blocked. */
  members: string[];
  left: string[];
  /** Anonymous display names per member, e.g. "Vinyl Fox". */
  aliases: Record<string, string>;
  /** Distinctive artists they share (display spellings), for the chat header. */
  shared: string[];
  status: "active" | "ended";
  createdAt: Timestamp;
};

export const activeMembers = (m: Pick<TasteMatchDoc, "members" | "left">) =>
  m.members.filter((u) => !m.left.includes(u));
