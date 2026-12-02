/**
 * Firestore (plus App Check, which must be set up before Firestore is used). Only the signed-in
 * pages import this, so it is split out of the landing page's bundle.
 */
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
} from "firebase/firestore";
import { firebaseApp, useEmulators } from "@/lib/firebase";

const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
/** Set when App Check is on; restBatch.ts attaches its token to REST requests. */
export const appCheck: AppCheck | undefined =
  !useEmulators && siteKey
    ? initializeAppCheck(firebaseApp, {
        provider: new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      })
    : undefined;

export const db = initializeFirestore(firebaseApp, { localCache: persistentLocalCache() });

if (useEmulators) connectFirestoreEmulator(db, "127.0.0.1", 8080);
