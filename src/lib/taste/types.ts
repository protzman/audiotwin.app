import type { Timestamp } from "firebase/firestore";

/** tasteMatches/{id}: a Top-5 twin (kind "one") or a group of 3–5. Created only by the server. */
export type TasteMatchDoc = {
  kind: "one" | "group";
  /** Everyone who was ever in it; `left` lists those who left or blocked. */
  members: string[];
  left: string[];
  /** Anonymous display names per member, e.g. "Vinyl Fox". */
  aliases: Record<string, string>;
  /** Distinctive artists they share (display spellings), for the chat header. */
  shared: string[];
  /** Union of members' artist keys, so the server can find open groups. */
  artistKeys?: string[];
  status: "active" | "ended";
  /** Groups only: still taking members (under 5). */
  open: boolean;
  createdAt: Timestamp;
};

export const activeMembers = (m: Pick<TasteMatchDoc, "members" | "left">) =>
  m.members.filter((u) => !m.left.includes(u));
