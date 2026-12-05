/**
 * AudioTwin's server code: taste matching (matching.ts) and twin matching (twin.ts). Firestore triggers and one weekly schedule; no
 * HTTP endpoints. Shared, unit-tested logic lives in ../src/lib/taste (bundled in by `vp pack`).
 *
 * Several events can run at once, and each may be delivered more than once (retries are on). Every
 * write that claims a slot happens in a transaction that re-checks it, and every handler is safe to
 * repeat (see matching.ts). A profile whose create event never ran is picked up by the weekly sweep.
 */
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { setGlobalOptions } from "firebase-functions/v2";
import {
  onDocumentCreated,
  onDocumentDeleted,
  onDocumentUpdated,
  onDocumentWritten,
} from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { handleLeaves, handleProfileCreated, handleProfileDeleted, sweep } from "./matching";
import { handlePairCreated, handleProfileWritten, twinSweep } from "./twin";

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 10, concurrency: 1, memory: "256MiB" });
const db = () => getFirestore();

export const tasteProfileCreated = onDocumentCreated(
  { document: "tasteProfiles/{uid}", retry: true },
  (event) =>
    event.data ? handleProfileCreated(db(), event.params.uid, event.data.createTime) : undefined,
);

export const tasteProfileDeleted = onDocumentDeleted(
  { document: "tasteProfiles/{uid}", retry: true },
  (event) =>
    event.data
      ? handleProfileDeleted(db(), event.params.uid, event.data.data(), event.id)
      : undefined,
);

export const tasteMatchUpdated = onDocumentUpdated(
  { document: "tasteMatches/{id}", retry: true },
  (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;
    return handleLeaves(db(), event.params.id, before, after);
  },
);

export const tasteSweep = onSchedule(
  { schedule: "every monday 09:00", timeZone: "UTC", timeoutSeconds: 540, memory: "512MiB" },
  async () => {
    await sweep(db());
  },
);

// ---------- twin matching (twin.ts; live unless twinMeta/config.joins is false) ----------

export const twinProfileWritten = onDocumentWritten(
  { document: "twinProfiles/{uid}", retry: true },
  (event) => handleProfileWritten(db(), event.params.uid, event.data?.after.data()),
);

export const twinPairCreated = onDocumentCreated(
  { document: "pairs/{id}", retry: true },
  (event) => (event.data ? handlePairCreated(db(), event.data) : undefined),
);

export const twinWeeklySweep = onSchedule(
  { schedule: "every monday 10:00", timeZone: "UTC", timeoutSeconds: 540, memory: "512MiB" },
  async () => {
    await twinSweep(db());
  },
);
