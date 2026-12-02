import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import AppShell from "@/components/layout/AppShell";
import AccessDenied from "@/components/common/AccessDenied";
import { useAuth } from "@/lib/AuthContext";
import { canAccessPath } from "@/lib/permissions";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user, isLoadingAuth } = useAuth();
  const { pathname } = useLocation();
  const blocked = !isLoadingAuth && !canAccessPath(pathname, user);

  return (
    <AppShell>
      {blocked ? <AccessDenied /> : <Outlet />}
    </AppShell>
  );
}