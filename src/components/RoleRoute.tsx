import { Navigate, Outlet, useLocation } from "react-router";
import type { Role } from "../api/types";
import { homePath, useAuth } from "../auth/AuthContext";

export default function RoleRoute({ role }: { role: Role }) {
  const { session } = useAuth();
  const { pathname } = useLocation();

  if (!session) return <Navigate to="/login" replace />;
  if (session.role !== role) return <Navigate to={homePath(session)} replace />;
  if (role === "tenant" && session.mustChangePassword && pathname !== "/tenant/password") {
    return <Navigate to="/tenant/password" replace />;
  }
  return <Outlet />;
}