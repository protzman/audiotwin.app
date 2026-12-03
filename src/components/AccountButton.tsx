import { lazy, Suspense } from "react";
import { useAuth } from "@/lib/auth";

// The signed-in menu (dropdown + dialogs) is only downloaded for signed-in people.
const AccountMenu = lazy(() => import("@/components/AccountMenu"));

/** Header slot: the account menu when signed in, nothing when signed out. */
export default function AccountButton() {
  const { user, loading } = useAuth();
  if (loading) return null;
  // Signed out: nothing. "Find my twin" (and every signed-in page) leads to sign-in instead.
  if (!user) return null;
  return (
    <Suspense fallback={<span className="size-7" />}>
      <AccountMenu />
    </Suspense>
  );
}
