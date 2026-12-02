import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "@/lib/auth";
import Page from "@/components/Page";

export default function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <Page center map="keep">
        Loading…
      </Page>
    );
  if (!user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <Outlet />;
}
