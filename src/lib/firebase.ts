import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
} from "firebase/firestore";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAnalytics, isSupported, logEvent, type Analytics } from "firebase/analytics";

import { getConsent, onConsentChange } from "./consent";

const env = import.meta.env;

export const firebaseApp = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY || "demo-api-key",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? "demo-audiotwin",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
});

export const useEmulators = env.VITE_USE_EMULATORS === "true";

if (!useEmulators && env.VITE_RECAPTCHA_SITE_KEY) {
  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaV3Provider(env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

export const auth = getAuth(firebaseApp);
export const db = initializeFirestore(firebaseApp, { localCache: persistentLocalCache() });

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

let analytics: Analytics | null = null;
let initializing = false;
function enableAnalytics() {
  if (
    useEmulators ||
    !env.VITE_FIREBASE_MEASUREMENT_ID ||
    !getConsent()?.analytics ||
    analytics ||
    initializing
  )
    return;
  initializing = true;
  void isSupported()
    .then((ok) => {
      if (ok && getConsent()?.analytics) analytics = getAnalytics(firebaseApp);
    })
    .catch(() => {
      // Analytics is optional; unsupported browsers must still be able to use the app.
    })
    .finally(() => {
      initializing = false;
    });
}
enableAnalytics();
onConsentChange(enableAnalytics);

export type TrackEvent =
  | "upload_screenshot"
  | "ocr_done"
  | "card_submitted"
  | "start_over"
  | "matched"
  | "message_sent"
  | "share"
  | "tip_click";

/** GA4 event helper. No-op when analytics is unavailable or consent was denied. */
export function track(event: TrackEvent, params?: Record<string, string | number | boolean>) {
  if (analytics && getConsent()?.analytics) logEvent(analytics, event as string, params);
}
