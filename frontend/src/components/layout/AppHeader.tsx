import { LogOut, Settings } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { IS_STATIC } from "@/static/mode";
import { useAuthStore } from "@/store/authStore";

import { Logo } from "./Logo";

/** Top bar for signed-in pages. */
export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/", { replace: true });
    }
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <Container className="flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Logo />
          <Link
            to="/dashboard"
            className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:block"
          >
            Dashboard
          </Link>
        </div>
        <div className="flex items-center gap-2">
          {!IS_STATIC && (
            <span className="hidden max-w-[14rem] truncate text-sm text-slate-600 lg:block">
              {user?.email}
            </span>
          )}
          <Button to="/account" variant="ghost" aria-label={IS_STATIC ? "Your data" : "Account settings"}>
            <Settings aria-hidden className="h-4 w-4" />
            <span className="hidden sm:inline">{IS_STATIC ? "Your data" : "Account"}</span>
          </Button>
          {!IS_STATIC && (
            <Button
              variant="secondary"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Log out"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              <span className="hidden sm:inline">{loggingOut ? "Logging out…" : "Log out"}</span>
            </Button>
          )}
        </div>
      </Container>
    </header>
  );
}
