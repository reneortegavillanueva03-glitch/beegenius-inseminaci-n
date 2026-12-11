import { Link, useLocation } from "@tanstack/react-router";
import { LayoutDashboard, Crown, Syringe, ListChecks, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Panel", icon: LayoutDashboard },
  { href: "/reinas", label: "Reinas", icon: Crown },
  { href: "/inseminaciones", label: "Inseminaciones", icon: Syringe },
  { href: "/tareas", label: "Tareas", icon: ListChecks },
  { href: "/ajustes", label: "Ajustes", icon: SettingsIcon },
];

// Barra inferior de la app de tienda. Volver a tocar la pestaña activa la devuelve a su inicio.
export default function NativeTabBar() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                to={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[52px] flex-col items-center justify-center gap-1 px-1 pb-1 pt-2 text-[10.5px] font-semibold transition-colors",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-[22px] w-[22px]" />
                <span className="w-full truncate text-center">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}