import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/lib/auth";
import Connecting from "@/components/Connecting";

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Connecting />;
  if (!user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <Outlet />;
}
