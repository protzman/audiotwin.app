/** Firebase sign-in and sign-out. Loaded on demand via ./auth, so the landing page skips it. */
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type AuthProvider as FbProvider,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { PREVIEW } from "./previewFlag";

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: "select_account" });

// Auth is created without a popup/redirect resolver (see ./firebase) so the sign-in iframe only
// loads when needed. A redirect sign-in therefore has to be finished explicitly on return.
const REDIRECTING = "audiotwin-auth-redirect";
/** Coming back from a redirect sign-in that still has to be completed? */
const redirectPending = () =>
  typeof window !== "undefined" && !PREVIEW && !!sessionStorage.getItem(REDIRECTING);
if (redirectPending()) {
  sessionStorage.removeItem(REDIRECTING);
  void getRedirectResult(auth, browserPopupRedirectResolver).catch((e: unknown) =>
    console.error(e),
  );
}

async function signIn(provider: FbProvider) {
  // Popup everywhere (incl. phones, where it opens a tab). Redirect sign-in breaks on modern mobile
  // browsers while authDomain is a different site (storage partitioning), so it's only a fallback.
  try {
    await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      sessionStorage.setItem(REDIRECTING, "1");
      return signInWithRedirect(auth, provider, browserPopupRedirectResolver);
    }
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
    throw e;
  }
}

export const signInWithGoogle = () => signIn(google);
export const signOut = () => fbSignOut(auth);
