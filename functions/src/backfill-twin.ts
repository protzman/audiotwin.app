/**
 * One-off: add the server search field `artistKeys` to every waiting pair, from its plain
 * artistA/artistB, so new twin profiles can find old cards. Touches nothing else. Safe to re-run.
 * New pairs get the field from the twinPairCreated trigger.
 *
 * From functions/, with your gcloud application-default login:
 *   GOOGLE_CLOUD_QUOTA_PROJECT=audiotwin-app vp pack src/backfill-twin.ts -d lib-rebuild \
 *     && GOOGLE_CLOUD_QUOTA_PROJECT=audiotwin-app node lib-rebuild/backfill-twin.mjs [--dry]
 */
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { twinArtistKeys } from "../../src/lib/match/server";

initializeApp({ projectId: "audiotwin-app" });
const db = getFirestore();
const dry = process.argv.includes("--dry");

const waiting = await db
  .collection("pairs")
  .where("status", "==", "waiting")
  .select("artistA", "artistB", "artistKeys")
  .get();
let todo = 0;
const writer = db.bulkWriter();
for (const d of waiting.docs) {
  const artistA = d.get("artistA");
  const artistB = d.get("artistB");
  if (typeof artistA !== "string" || typeof artistB !== "string") continue;
  const keys = twinArtistKeys({ artistA, artistB });
  const had = d.get("artistKeys") as string[] | undefined;
  if (had && had.join("|") === keys.join("|")) continue;
  todo++;
  if (!dry) void writer.update(d.ref, { artistKeys: keys });
}
await writer.close();
console.log(`${waiting.size} waiting pairs, ${todo} ${dry ? "would get" : "got"} artistKeys`);
