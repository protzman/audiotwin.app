import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  FirestoreError,
  type DocumentReference,
  type Firestore,
} from "firebase/firestore";
import { computePairKey, joinKeys, slotIds } from "./pairKey";
import { cardInputSchema, citySchema, type CardInput } from "./schema";
import type { UserDoc } from "./types";

/** `pairKey` is the full pair document id, e.g. "<sha256>-0". */
export type SubmitOutcome = { role: UserDoc["role"]; pairKey: string; alreadySubmitted: boolean };

const REJECTED = new Set(["permission-denied", "not-found", "failed-precondition", "aborted"]);

function isRuleRejection(e: unknown) {
  return e instanceof FirestoreError
    ? REJECTED.has(e.code)
    : typeof e === "object" && e !== null && REJECTED.has(String((e as { code?: unknown }).code));
}

/**
 * Lock in the user's card and pair them. The Firestore rules decide what is allowed.
 * Cards with the same shared fields + country pair share a key; up to PAIR_SLOTS different
 * twin pairs can use that key, one per slot. In order:
 *  1. join any waiting slot whose creator is my mirror (cities within ~100 km)  → role "B"
 *  2. otherwise create the first free slot                                        → role "A"
 *  3. if a slot was taken mid-way (my twin raced me), retry joining it            → role "B"
 *  4. otherwise every slot is taken                                               → role "conflict"
 * Every path writes users/{uid} exactly once, so a card can never be resubmitted.
 */
/** The part of a write batch submitCard needs: the SDK's writeBatch, or restBatch in the app. */
type Batch = {
  set(ref: DocumentReference, data: Record<string, unknown>): unknown;
  update(ref: DocumentReference, data: Record<string, unknown>): unknown;
  commit(): Promise<void>;
};

export async function submitCard(
  db: Firestore,
  uid: string,
  raw: CardInput,
  newBatch: () => Batch = () => writeBatch(db),
): Promise<SubmitOutcome> {
  const input = cardInputSchema.parse(raw);
  const userRef = doc(db, "users", uid);

  const existing = await getDoc(userRef);
  if (existing.exists()) {
    const d = existing.data() as UserDoc;
    return { role: d.role, pairKey: d.pairKey, alreadySubmitted: true };
  }

  // New pairs use the exact v5 key; joining also tries legacy keys and ±1-year age variants.
  const key = await computePairKey(input);
  const slots = slotIds(key);
  const joinable = (await joinKeys(input)).flatMap(slotIds);
  const selfGeo = citySchema.parse(input.selfCity);
  const twinGeo = citySchema.parse(input.twinCity);

  const card = (pairKey: string, role: UserDoc["role"]) => ({
    pairKey,
    role,
    selfGeo,
    twinGeo,
    revealName: false,
    createdAt: serverTimestamp(),
  });

  /** Run a write: true if it committed, false if the rules rejected it, "retry" on contention. */
  const attempt = async (write: () => Promise<void>): Promise<boolean | "retry"> => {
    try {
      await write();
      return true;
    } catch (e) {
      if ((e as { code?: unknown }).code === "aborted") return "retry";
      if (isRuleRejection(e)) return false;
      throw e;
    }
  };

  const join = (id: string) =>
    attempt(async () => {
      const b = newBatch();
      b.set(userRef, card(id, "B"));
      b.update(doc(db, "pairs", id), {
        memberB: uid,
        status: "active",
        joinedAt: serverTimestamp(),
      });
      await b.commit();
    });

  const create = (id: string) =>
    attempt(async () => {
      const b = newBatch();
      b.set(userRef, card(id, "A"));
      b.set(doc(db, "pairs", id), {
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
    });

  // Try every join at once (in the app these are parallel HTTPS requests, see restBatch.ts).
  // The rules let at most one succeed: each needs me to have no card yet. Any that lost to
  // contention on my own card are retried one by one before falling back to creating a slot.
  const joined = await Promise.all(joinable.map(join));
  let hit = joinable.find((_, i) => joined[i] === true);
  for (const [i, id] of joinable.entries()) {
    if (hit) break;
    if (joined[i] === "retry" && (await join(id)) === true) hit = id;
  }
  if (hit) return { role: "B", pairKey: hit, alreadySubmitted: false };

  for (const slot of slots) {
    if ((await create(slot)) === true) return { role: "A", pairKey: slot, alreadySubmitted: false };
    // The slot was just taken — possibly by my twin submitting at the same moment. Try it again.
    if ((await join(slot)) === true) return { role: "B", pairKey: slot, alreadySubmitted: false };
  }

  const b = newBatch();
  b.set(userRef, card(slots[0], "conflict"));
  await b.commit();
  return { role: "conflict", pairKey: slots[0], alreadySubmitted: false };
}
