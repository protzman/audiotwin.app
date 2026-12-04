/**
 * One-time reset of taste matching's server state, so every saved profile is matched again by the
 * current code. Never touches what people entered (topArtists, songs, wantOne, wantGroups,
 * createdAt): nobody has to upload anything again. Block lists (tasteAvoid) are kept.
 *
 * Also writes tasteCounts/_twinPrior, the cold-start popularity of artists on twin pairs.
 * After it runs, the weekly sweep (or `gcloud scheduler jobs run` on its job) processes every profile.
 *
 * Uses your gcloud application-default login (`gcloud auth application-default login`).
 *   vp pack functions/src/rebuild.ts -d functions/lib-rebuild && node functions/lib-rebuild/rebuild.mjs [--dry]
 */
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { tasteKey } from "../../src/lib/taste/key";

initializeApp({ projectId: "audiotwin-app" });
const db = getFirestore();
const dry = process.argv.includes("--dry");
/** Artists on fewer twin pairs than this are left out of the prior (keeps the doc small). */
const PRIOR_MIN = 3;

const count = async (name: string) => (await db.collection(name).count().get()).data().count;
console.log({
  tasteProfiles: await count("tasteProfiles"),
  tasteMatches: await count("tasteMatches"),
  tasteMatchPrivate: await count("tasteMatchPrivate"),
  tasteCounts: await count("tasteCounts"),
  tasteEvents: await count("tasteEvents"),
  tasteAvoid: await count("tasteAvoid"),
  tasteSeen: await count("tasteSeen"),
});

// Twin-pair artist popularity, read before anything is changed.
const pairs = await db.collection("pairs").select("artistA", "artistB").get();
const artists = new Map<string, number>();
for (const d of pairs.docs) {
  const keys = new Set(
    ["artistA", "artistB"]
      .map((f) => d.get(f))
      .filter((v): v is string => typeof v === "string")
      .map(tasteKey)
      .filter(Boolean),
  );
  for (const k of keys) artists.set(k, (artists.get(k) ?? 0) + 1);
}
const prior = Object.fromEntries([...artists].filter(([, n]) => n >= PRIOR_MIN));
const top = [...artists].sort((a, b) => b[1] - a[1]).slice(0, 10);
console.log(
  `twin prior: ${pairs.size} pairs, ${Object.keys(prior).length} artists kept; top:`,
  top.map(([k, n]) => `${k} ${((n / pairs.size) * 100).toFixed(1)}%`).join(", "),
);

if (dry) {
  console.log("dry run, nothing written");
  process.exit(0);
}

await db.recursiveDelete(db.collection("tasteMatches"));
await db.recursiveDelete(db.collection("tasteMatchPrivate"));
await db.recursiveDelete(db.collection("tasteCounts"));
await db.recursiveDelete(db.collection("tasteEvents"));
// Everyone counts as a first upload again, so the sweep matches them right away.
await db.recursiveDelete(db.collection("tasteSeen"));
console.log("cleared matches, counts and event guards");

const SERVER_FIELDS = [
  "processedAt",
  "lastTriedAt",
  "who",
  "artistKeys",
  "oneMatchId",
  "groupIds",
  "groupCount",
  "matchIds",
  "avoid",
];
const profiles = await db.collection("tasteProfiles").get();
const writer = db.bulkWriter();
for (const d of profiles.docs)
  void writer.update(d.ref, Object.fromEntries(SERVER_FIELDS.map((f) => [f, FieldValue.delete()])));
await writer.close();
console.log(`reset server fields on ${profiles.size} profiles`);

await db.doc("tasteCounts/_twinPrior").set({ pairs: pairs.size, artists: prior });
console.log("wrote tasteCounts/_twinPrior; now run the sweep until it reports more: false");
