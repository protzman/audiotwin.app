import { useEffect, useState, type ReactNode } from "react";
import type { User } from "firebase/auth";
import { AuthContext, type AuthState } from "@/lib/auth";
import { PREVIEW } from "@/lib/previewFlag";

/** Signed in: start fetching Firestore and the card page now, in parallel with everything else. */
function warmSignedInPages() {
  void import("@/lib/db");
  void import("@/pages/Me");
}

/** Finishing a redirect sign-in needs the sign-in code; otherwise it isn't loaded up front. */
const REDIRECTING = "audiotwin-auth-redirect";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });
  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    const listen = (sub: (cb: (u: User | null) => void) => () => void) => {
      if (cancelled) return;
      stop = sub((user) => {
        if (user && !PREVIEW) warmSignedInPages();
        setState({ user, loading: false });
      });
    };
    if (PREVIEW) {
      void import("@/lib/preview").then((m) =>
        listen((cb) => m.onPreviewAuth((u) => cb(u as User | null))),
      );
    } else {
      // Firebase Auth loads right after the first render instead of blocking it.
      void Promise.all([import("@/lib/firebase"), import("firebase/auth")]).then(([f, a]) => {
        if (sessionStorage.getItem(REDIRECTING)) void import("@/lib/authActions");
        listen((cb) => a.onAuthStateChanged(f.auth, cb));
      });
    }
    return () => {
      cancelled = true;
      stop();
    };
  }, []);
  return <AuthContext value={state}>{children}</AuthContext>;
}
