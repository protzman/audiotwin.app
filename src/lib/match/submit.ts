import {
  doc,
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
export type SubmitOutcome = { role: UserDoc["role"]; pairKey: string };

const REJECTED = new Set(["permission-denied", "not-found", "failed-precondition", "aborted"]);

function isRuleRejection(e: unknown) {
  return e instanceof FirestoreError
    ? REJECTED.has(e.code)
    : typeof e === "object" && e !== null && REJECTED.has(String((e as { code?: unknown }).code));
}

/**
 * Lock in the user's card and pair them. The Firestore rules decide what is allowed.
 * Both twins hash the same details into the same key, and each key is one pair row. Joining
 * and creating are sent at once; the rules let at most one through:
 *  - join succeeds if my twin is already waiting there (cities within ~100 km)   → role "B"
 *  - create succeeds if the row is empty                                          → role "A"
 *  - if my twin created it at the same moment, join again                         → role "B"
 *  - otherwise the row belongs to someone else                                    → role "conflict"
 * Every write needs users/{uid} not to exist, so a card can never be resubmitted: with a card
 * already there, every write is rejected and this throws.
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

  // Join and create go out together. The rules let at most one succeed: both need me to have
  // no card yet, joining needs a waiting row and creating needs an empty one.
  const [joined, created] = await Promise.all([join(), create()]);
  if (joined) return { role: "B", pairKey: id };
  if (created) return { role: "A", pairKey: id };
  // Both bounced: my twin created the row at the same moment, so it wasn't there to join yet.
  if (await join()) return { role: "B", pairKey: id };

  const b = newBatch();
  b.set(userRef, card(id, "conflict"));
  await b.commit();
  return { role: "conflict", pairKey: id };
}
