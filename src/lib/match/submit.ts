import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  FirestoreError,
  type Firestore,
} from "firebase/firestore";
import { computePairKey } from "./pairKey";
import { cardInputSchema, citySchema, type CardInput } from "./schema";
import type { UserDoc } from "./types";

export type SubmitOutcome = { role: UserDoc["role"]; pairKey: string; alreadySubmitted: boolean };

const RETRYABLE = new Set(["permission-denied", "not-found", "failed-precondition", "aborted"]);

function isRuleRejection(e: unknown) {
  return e instanceof FirestoreError
    ? RETRYABLE.has(e.code)
    : typeof e === "object" && e !== null && RETRYABLE.has(String((e as { code?: unknown }).code));
}

/**
 * Lock in the user's card and pair them. The Firestore rules decide what is allowed:
 *  1. join an existing waiting pair (I become memberB)  → role "B", connected
 *  2. otherwise create the pair (I become memberA)       → role "A", waiting
 *  3. retry join once (lost a create race to my twin)
 *  4. otherwise the slot is taken                        → role "conflict"
 * Every path writes users/{uid} exactly once, so a card can never be resubmitted.
 */
export async function submitCard(
  db: Firestore,
  uid: string,
  raw: CardInput,
): Promise<SubmitOutcome> {
  const input = cardInputSchema.parse(raw);
  const userRef = doc(db, "users", uid);

  const existing = await getDoc(userRef);
  if (existing.exists()) {
    const d = existing.data() as UserDoc;
    return { role: d.role, pairKey: d.pairKey, alreadySubmitted: true };
  }

  const pairKey = await computePairKey(input);
  const pairRef = doc(db, "pairs", pairKey);
  const selfGeo = citySchema.parse(input.selfCity);
  const twinGeo = citySchema.parse(input.twinCity);
  const name = input.displayName?.trim();

  const card = {
    pairKey,
    selfGeo,
    twinGeo,
    revealName: false,
    createdAt: serverTimestamp(),
    ...(name ? { displayName: name } : {}),
  };

  const join = async () => {
    const b = writeBatch(db);
    b.set(userRef, { ...card, role: "B" });
    b.update(pairRef, { memberB: uid, status: "active", joinedAt: serverTimestamp() });
    await b.commit();
  };

  const create = async () => {
    const b = writeBatch(db);
    b.set(userRef, { ...card, role: "A" });
    b.set(pairRef, {
      memberA: uid,
      memberB: null,
      aSelfGeo: selfGeo,
      aTwinGeo: twinGeo,
      artistA: input.artistA,
      artistB: input.artistB,
      listeningDecade: input.listeningDecade,
      topGenre: input.topGenre,
      status: "waiting",
      createdAt: serverTimestamp(),
      joinedAt: null,
    });
    await b.commit();
  };

  const conflict = async () => {
    const b = writeBatch(db);
    b.set(userRef, { ...card, role: "conflict" });
    await b.commit();
  };

  for (const [role, attempt] of [
    ["B", join],
    ["A", create],
    ["B", join],
  ] as const) {
    try {
      await attempt();
      return { role, pairKey, alreadySubmitted: false };
    } catch (e) {
      if (!isRuleRejection(e)) throw e;
    }
  }

  await conflict();
  return { role: "conflict", pairKey, alreadySubmitted: false };
}
