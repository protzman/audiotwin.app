import { createContext, useContext } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type AuthProvider as FbProvider,
  type User,
} from "firebase/auth";
import { auth } from "./firebase";
import { PREVIEW, previewSignIn, previewSignOut } from "./preview";

export type AuthState = { user: User | null; loading: boolean };
export const AuthContext = createContext<AuthState>({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: "select_account" });

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

async function signIn(provider: FbProvider) {
  if (PREVIEW) return previewSignIn();
  // Redirect on phones (popups are flaky in in-app browsers); popup elsewhere,
  // falling back to redirect if the popup is blocked.
  if (isMobile()) return signInWithRedirect(auth, provider);
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      return signInWithRedirect(auth, provider);
    }
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
    throw e;
  }
}

export const signInWithGoogle = () => signIn(google);
export const signOut = () => (PREVIEW ? Promise.resolve(previewSignOut()) : fbSignOut(auth));
