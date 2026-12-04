import type { Timestamp } from "firebase/firestore";
import type { City } from "./schema";

/** users/{uid}: one per account, created once, never deleted. */
export type UserDoc = {
  v?: 6;
  selfAgeH?: string;
  twinAgeHs?: string[];
  pairKey: string;
  role: "A" | "B" | "conflict";
  selfGeo: City;
  twinGeo: City;
  displayName?: string;
  revealName: boolean;
  createdAt: Timestamp;
  lastMsgAt?: Timestamp;
  /** Messages sent so far; each message's id is "{uid}-{msgSeq}" (the rules' rate limit). */
  msgSeq?: number;
};

/** pairs/{pairKey}: the twin pair and chat room. Readable only by its two members. */
export type PairDoc = {
  v?: 6;
  aSelfAgeH?: string;
  aTwinAgeHs?: string[];
  memberA: string;
  memberB: string | null;
  aSelfGeo: City;
  aTwinGeo: City;
  artistA: string;
  artistB: string;
  listeningDecade: number;
  topGenre: string;
  status: "waiting" | "active" | "blocked";
  blockedBy?: string;
  createdAt: Timestamp;
  joinedAt: Timestamp | null;
};

/** pairs/{pairKey}/messages/{id} */
export type MessageDoc = {
  senderId: string;
  body: string;
  createdAt: Timestamp;
};

export const MESSAGE_MAX = 1000;
