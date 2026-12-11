import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import AppShell from "@/components/layout/AppShell";
import AccessDenied from "@/components/common/AccessDenied";
import { useAuth } from "@/lib/AuthContext";
import { canAccessPath } from "@/lib/permissions";

// El sistema se abre libre con el enlace: no exige iniciar sesión.
export const Route = createFileRoute("/_authed")({
  ssr: false,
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