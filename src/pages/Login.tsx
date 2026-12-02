import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import Page from "@/components/Page";
import { Button } from "@/components/ui/button";
import { signInWithGoogle, useAuth } from "@/lib/auth";

function safeNext(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
}

export default function Login() {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get("next"));

  if (!loading && user) return <Navigate to={next} replace />;

  const go = (fn: () => Promise<unknown>) => async () => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      console.error(e);
      toast.error("Sign-in didn't work. Try again?");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page center>
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card/80 p-6 backdrop-blur">
        <h1 className="text-2xl font-black">One account, one twin.</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Signing in keeps matches one-to-one. Your twin never sees your email or photo — only a
          name if you choose to share one.
        </p>
        <div className="mt-6 grid gap-3">
          <Button
            size="lg"
            className="h-12 rounded-full"
            disabled={busy}
            onClick={go(signInWithGoogle)}
          >
            <GoogleIcon /> Continue with Google
          </Button>
        </div>
      </div>
    </Page>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}
