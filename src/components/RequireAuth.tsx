import { Suspense, lazy } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/lib/auth";
import { PREVIEW } from "@/lib/previewFlag";
import Connecting from "@/components/Connecting";

// Loads Firestore, so it's split out of the landing page's bundle.
const Notices = lazy(() => import("@/components/Notices"));

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Connecting />;
  if (!user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return (
    <>
      <Outlet />
      {!PREVIEW && (
        <Suspense>
          <Notices uid={user.uid} />
        </Suspense>
      )}
    </>
  );
}
