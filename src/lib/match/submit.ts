import {
  doc,
  serverTimestamp,
  writeBatch,
  FirestoreError,
  type DocumentReference,
  type Firestore,
} from "firebase/firestore";
import { ageHashes, computePairKey, computeV6Key, pairDocId } from "./pairKey";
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

/** The part of a write batch submitCard needs: the SDK's writeBatch, or restBatch in the app. */
type Batch = {
  set(ref: DocumentReference, data: Record<string, unknown>): unknown;
  update(ref: DocumentReference, data: Record<string, unknown>): unknown;
  commit(): Promise<void>;
};

/**
 * Lock in the user's card and pair them. The Firestore rules decide what is allowed: both twins
 * hash the same key (artists, decade, the pair of star signs), and the rules check the rest
 * privately (ages within ±1 as hashes, cities within ~100 km both ways). See docs/matching-v6.md.
 *  1. One parallel round: join a waiting v6.1 twin in any of the key's five slots, a pre-6.1 v6
 *     card (slot 0, artist spaces kept), or a still-live v5 card on its exact key     → role "B"
 *  2. Otherwise create my card in slot 0                                             → role "A"
 *  3. Slot 0 taken: my twin may have created it a moment ago, so try joining again, then
 *     move on to the next slot; all five taken by others                             → "conflict"
 * Every write needs users/{uid} not to exist, so at most one of the parallel joins commits and a
 * card can never be resubmitted. Writes go through restBatch in the app: rejections cost nothing.
 */
export async function submitCard(
  db: Firestore,
  uid: string,
  raw: CardInput,
  newBatch: () => Batch = () => writeBatch(db),
): Promise<SubmitOutcome> {
  const input = cardInputSchema.parse(raw);
  const userRef = doc(db, "users", uid);
  const [key, v60Key, legacyId] = await Promise.all([
    computeV6Key(input),
    computeV6Key(input, "v6"),
    computePairKey(input).then(pairDocId),
  ]);
  const [ages, v60Ages] = await Promise.all([
    ageHashes(key, input.selfAge, input.twinAge),
    ageHashes(v60Key, input.selfAge, input.twinAge),
  ]);
  const { selfAgeH, twinAgeHs } = ages;
  const v60Id = pairDocId(v60Key);
  const selfGeo = citySchema.parse(input.selfCity);
  const twinGeo = citySchema.parse(input.twinCity);
  const idFor = (slot: number) => `${key}-${slot}`;

  /** `ageHs` = the age hashes for this pair's key; null for a legacy v5 card (no v6 fields). */
  const card = (pairKey: string, role: UserDoc["role"], ageHs: typeof ages | null = ages) => ({
    pairKey,
    role,
    selfGeo,
    twinGeo,
    revealName: false,
    createdAt: serverTimestamp(),
    ...(ageHs && { v: 6, selfAgeH: ageHs.selfAgeH, twinAgeHs: ageHs.twinAgeHs }),
  });

  /** Run a write: false means the rules rejected it, while transport failures still escape. */
  const attempt = async (write: () => Promise<void>): Promise<boolean> => {
    try {
      await write();
      return true;
    } catch (e) {
      if (isRuleRejection(e)) return false;
      throw e;
    }
  };

  const join = (id: string, ageHs: typeof ages | null = ages) =>
    attempt(async () => {
      const b = newBatch();
      b.set(userRef, card(id, "B", ageHs));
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
        v: 6,
        aSelfAgeH: selfAgeH,
        aTwinAgeHs: twinAgeHs,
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

  // Blindly join an exact v5 pair and a pre-6.1 v6 pair while all five v6.1 slots are probed.
  const firstJoins = await Promise.all([
    join(legacyId, null),
    join(v60Id, v60Ages),
    ...Array.from({ length: 5 }, (_, slot) => join(idFor(slot))),
  ]);
  const joinedAt = firstJoins.findIndex(Boolean);
  if (joinedAt === 0) return { role: "B", pairKey: legacyId };
  if (joinedAt === 1) return { role: "B", pairKey: v60Id };
  if (joinedAt > 1) return { role: "B", pairKey: idFor(joinedAt - 2) };

  if (await create(idFor(0))) return { role: "A", pairKey: idFor(0) };

  // Slot 0 may have appeared between the parallel join probes and the first create attempt.
  const retryJoins = await Promise.all(Array.from({ length: 5 }, (_, slot) => join(idFor(slot))));
  const retryAt = retryJoins.findIndex(Boolean);
  if (retryAt >= 0) return { role: "B", pairKey: idFor(retryAt) };

  for (let slot = 1; slot < 5; slot++) {
    if (await create(idFor(slot))) return { role: "A", pairKey: idFor(slot) };
    const joins = await Promise.all(Array.from({ length: 5 }, (_, index) => join(idFor(index))));
    const joined = joins.findIndex(Boolean);
    if (joined >= 0) return { role: "B", pairKey: idFor(joined) };
  }

  const conflictId = idFor(0);
  const b = newBatch();
  b.set(userRef, card(conflictId, "conflict"));
  await b.commit();
  return { role: "conflict", pairKey: conflictId };
}
