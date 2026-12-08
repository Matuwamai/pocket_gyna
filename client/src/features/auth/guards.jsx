import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { LoadingSkeleton } from "../../components/common/Feedback.jsx";

// Route guards are a UX convenience only. The API enforces roles and ownership on every request.
export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const loc = useLocation();
  if (isLoading) return <div className="p-6"><LoadingSkeleton lines={4} /></div>;
  if (!user) return <Navigate to="/auth/login" replace state={{ from: loc.pathname }} />;
  return <Outlet />;
}

export function RequireAdmin() {
  const { user, isAdmin, isLoading } = useAuth();
  if (isLoading) return <div className="p-6"><LoadingSkeleton lines={4} /></div>;
  if (!user) return <Navigate to="/auth/login" replace state={{ from: "/admin" }} />;
  if (!isAdmin) return <Navigate to="/app/dashboard" replace />;
  return <Outlet />;
}
