import { Navigate } from "react-router";

/** Keep existing twin links working; the inbox resolves the signed-in user's own pair. */
export default function Twin() {
  return <Navigate to="/chat/twin" replace />;
}
