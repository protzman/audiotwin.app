/**
 * Auth state for components, with no Firebase import: the SDK is loaded after first paint by
 * AuthProvider, and on demand by the sign-in/out actions below.
 */
import { createContext, useContext } from "react";
import type { User } from "firebase/auth";
import { PREVIEW } from "./previewFlag";

export type AuthState = { user: User | null; loading: boolean };
export const AuthContext = createContext<AuthState>({ user: null, loading: true });
export const useAuth = () => useContext(AuthContext);

export async function signInWithGoogle() {
  if (PREVIEW) return (await import("./preview")).previewSignIn();
  return (await import("./authActions")).signInWithGoogle();
}

export async function signOut() {
  if (PREVIEW) return (await import("./preview")).previewSignOut();
  return (await import("./authActions")).signOut();
}
