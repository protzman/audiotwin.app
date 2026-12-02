import { useEffect, useState, type ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { AuthContext, type AuthState } from "@/lib/auth";
import { PREVIEW, onPreviewAuth } from "@/lib/preview";
import type { User } from "firebase/auth";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: auth.currentUser, loading: true });
  useEffect(
    () =>
      PREVIEW
        ? onPreviewAuth((u) => setState({ user: u as User | null, loading: false }))
        : onAuthStateChanged(auth, (user) => setState({ user, loading: false })),
    [],
  );
  return <AuthContext value={state}>{children}</AuthContext>;
}
