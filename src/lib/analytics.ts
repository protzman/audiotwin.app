/**
 * GA4 via Firebase Analytics, loaded only after analytics consent and once the browser is idle.
 * Events tracked before it's ready are queued and sent once it loads.
 */
import type { Analytics } from "firebase/analytics";
import { getConsent, onConsentChange } from "./consent";

export type TrackEvent =
  | "upload_screenshot"
  | "ocr_done"
  | "card_submitted"
  | "start_over"
  | "matched"
  | "message_sent"
  | "share"
  | "tip_click"
  | "reupload_opened"
  | "twin_profile_upgraded"
  | "taste_saved"
  | "artist_suggestion"
  | "poll_open"
  | "poll_vote";

type Params = Record<string, string | number | boolean>;

let analytics: Analytics | null = null;
let logEvent: typeof import("firebase/analytics").logEvent | null = null;
let initializing = false;
const queue: [TrackEvent, Params | undefined][] = [];

const enabled = () =>
  import.meta.env.VITE_USE_EMULATORS !== "true" &&
  !!import.meta.env.VITE_FIREBASE_MEASUREMENT_ID &&
  !!getConsent()?.analytics;

const idle = (cb: () => void) =>
  "requestIdleCallback" in window
    ? requestIdleCallback(cb, { timeout: 4000 })
    : setTimeout(cb, 2000);

function enableAnalytics() {
  if (!enabled() || analytics || initializing) return;
  initializing = true;
  idle(() => {
    void Promise.all([import("firebase/analytics"), import("@/lib/firebase")])
      .then(async ([m, { firebaseApp }]) => {
        if ((await m.isSupported()) && getConsent()?.analytics) {
          analytics = m.getAnalytics(firebaseApp);
          logEvent = m.logEvent;
          for (const [e, p] of queue.splice(0)) logEvent(analytics, e as string, p);
        }
      })
      .catch(() => {
        // Analytics is optional; unsupported browsers must still be able to use the app.
      })
      .finally(() => {
        initializing = false;
      });
  });
}
enableAnalytics();
onConsentChange(enableAnalytics);

/** GA4 event helper. No-op without analytics consent; queued until analytics has loaded. */
export function track(event: TrackEvent, params?: Params) {
  if (!enabled()) return;
  if (analytics && logEvent) logEvent(analytics, event as string, params);
  else if (queue.length < 50) queue.push([event, params]);
}
