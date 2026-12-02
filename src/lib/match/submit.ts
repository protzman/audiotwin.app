import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
  FirestoreError,
  type DocumentReference,
  type Firestore,
} from "firebase/firestore";
import { computePairKey, pairDocId } from "./pairKey";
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
 * Both twins hash the same details into the same key, and each key is one pair row:
 *  1. join the row if my twin is already waiting there (cities within ~100 km)  → role "B"
 *  2. otherwise create it and wait                                                → role "A"
 *  3. if it was created mid-way (my twin raced me), join it                       → role "B"
 *  4. otherwise the row belongs to someone else                                   → role "conflict"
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

  const id = pairDocId(await computePairKey(input));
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

  /** Run a write: true if it committed, false if the rules rejected it. */
  const attempt = async (write: () => Promise<void>): Promise<boolean> => {
    try {
      await write();
      return true;
    } catch (e) {
      if (isRuleRejection(e)) return false;
      throw e;
    }
  };

  const join = () =>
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

  const create = () =>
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

  if (await join()) return { role: "B", pairKey: id, alreadySubmitted: false };
  if (await create()) return { role: "A", pairKey: id, alreadySubmitted: false };
  // The row was just created, possibly by my twin locking in at the same moment.
  if (await join()) return { role: "B", pairKey: id, alreadySubmitted: false };

  const b = newBatch();
  b.set(userRef, card(id, "conflict"));
  await b.commit();
  return { role: "conflict", pairKey: id, alreadySubmitted: false };
}
