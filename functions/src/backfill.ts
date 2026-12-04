/**
 * One-time catch-up: runs matching for taste profiles saved while the functions weren't live
 * (the server never filled in their match fields). Borrows your gcloud CLI login.
 *   vp pack functions/src/backfill.ts -d functions/lib && node functions/lib/backfill.mjs [--dry]
 */
import { execSync } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { handleProfileCreated } from "./matching";

initializeApp({
  projectId: "audiotwin-app",
  credential: {
    getAccessToken: async () => ({
      access_token: execSync("gcloud auth print-access-token", { encoding: "utf8" }).trim(),
      expires_in: 3000,
    }),
  },
});
const db = getFirestore();
const dry = process.argv.includes("--dry");

const snap = await db.collection("tasteProfiles").get();
const missed = snap.docs
  .filter((d) => !Array.isArray(d.get("groupIds")))
  .sort((a, b) => (a.get("createdAt")?.toMillis() ?? 0) - (b.get("createdAt")?.toMillis() ?? 0));
console.log(`${snap.size} taste profiles, ${missed.length} never processed`);
for (const d of missed) {
  if (dry) continue;
  await handleProfileCreated(db, d.id, d.data());
  console.log("processed", d.id.slice(0, 6));
}
console.log(dry ? "dry run, nothing written" : "done");
