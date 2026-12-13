import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuthStore } from "@/store/authStore";

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500" role="status">
      Loading…
    </div>
  );
}

/** Only logged-in users get through; others go to /login and come back afterwards. */
export function ProtectedRoute() {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();
  if (status === "unknown") return <Loading />;
  if (status === "anonymous") return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/** Login/register pages: logged-in users are sent to the dashboard instead. */
export function GuestRoute() {
  const status = useAuthStore((s) => s.status);
  if (status === "unknown") return <Loading />;
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
