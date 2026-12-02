import { lazy, Suspense } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

// The signed-in menu (dropdown + dialogs) is only downloaded for signed-in people.
const AccountMenu = lazy(() => import("@/components/AccountMenu"));

/** Header slot: "Sign in" when signed out, the account menu when signed in. */
export default function AccountButton() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user)
    return (
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-8 rounded-full px-3 text-xs opacity-60 transition-opacity hover:opacity-100"
      >
        <Link to="/login">Sign in</Link>
      </Button>
    );
  return (
    <Suspense fallback={<span className="size-8" />}>
      <AccountMenu />
    </Suspense>
  );
}
