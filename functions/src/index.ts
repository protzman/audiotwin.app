/**
 * AudioTwin's first server code: taste matching. Firestore triggers only; no HTTP endpoints.
 * Shared, unit-tested logic lives in ../src/lib/taste (bundled in by `vp pack`).
 *
 * Several events can run at once. Every write that claims a slot (a Top-5 twin, a seat in a group,
 * one of someone's three groups) happens in a transaction that re-checks it, so concurrent
 * arrivals can't double-book; at worst two arrivals form two groups instead of one. Instances are
 * capped to keep costs bounded, with room for launch-day bursts (events over the cap are refused
 * and may not be retried, so the cap must not be 1).
 */
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { setGlobalOptions } from "firebase-functions/v2";
import {
  onDocumentCreated,
  onDocumentDeleted,
  onDocumentUpdated,
} from "firebase-functions/v2/firestore";
import { handleLeaves, handleProfileCreated, handleProfileDeleted } from "./matching";

initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 10, concurrency: 1, memory: "256MiB" });
const db = () => getFirestore();

export const tasteProfileCreated = onDocumentCreated("tasteProfiles/{uid}", (event) =>
  event.data ? handleProfileCreated(db(), event.params.uid, event.data.data()) : undefined,
);

export const tasteProfileDeleted = onDocumentDeleted("tasteProfiles/{uid}", (event) =>
  event.data ? handleProfileDeleted(db(), event.params.uid, event.data.data()) : undefined,
);

export const tasteMatchUpdated = onDocumentUpdated("tasteMatches/{id}", (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after) return;
  return handleLeaves(db(), event.params.id, before, after);
});
