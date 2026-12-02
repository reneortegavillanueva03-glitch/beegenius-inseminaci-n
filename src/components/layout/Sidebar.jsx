import { useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { LayoutDashboard, Crown, Bug, Syringe, Boxes, Container, Hexagon, Award, ListChecks, BarChart3, Map, MapPin, Pill, Users, X, LogOut, ChevronLeft, ChevronRight, Settings as SettingsIcon } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useAppSettings } from "@/lib/appSettings";
import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    title: "Operación",
    items: [
      { href: "/", label: "Panel", icon: LayoutDashboard },
      { href: "/reinas", label: "Reinas", icon: Crown },
      { href: "/zanganos", label: "Zánganos", icon: Bug },
      { href: "/inseminaciones", label: "Inseminaciones", icon: Syringe },
      { href: "/nucleos", label: "Núcleos", icon: Boxes },
      { href: "/colmenas", label: "Colmenas", icon: Container },
      { href: "/apiarios", label: "Apiarios", icon: MapPin },
      { href: "/lugares", label: "Lugares", icon: Map },
      { href: "/tratamientos", label: "Tratamientos", icon: Pill },
    ],
  },
  {
    title: "Programa de cría",
    items: [
      { href: "/lineas", label: "Líneas", icon: Hexagon },
      { href: "/reinas-madres", label: "Reinas madres", icon: Award },
      { href: "/tareas", label: "Tareas", icon: ListChecks },
      { href: "/informes", label: "Informes", icon: BarChart3 },
    ],
  },
  {
    title: "Administración",
    items: [
      { href: "/usuarios", label: "Usuarios", icon: Users },
      { href: "/ajustes", label: "Ajustes", icon: SettingsIcon },
    ],
  },
];

export default function Sidebar({ open, onOpen, onClose, collapsed = false, onToggleCollapse }) {
  const [hoverOpened, setHoverOpened] = useState(false);
  const hoverTimer = useRef(null);
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { data: settings } = useAppSettings();
  const appName = settings?.appName || "Apiario";
  const tagline = settings?.tagline || "Inseminación instrumental";

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // El menú aparece al pasar el mouse por el borde izquierdo y se oculta al retirarlo
  const openOnHover = () => {
    clearTimeout(hoverTimer.current);
    if (open) return;
    setHoverOpened(true);
    onOpen();
  };

  const closeOnHover = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      setHoverOpened(false);
      onClose();
    }, 200);
  };

  return (
    <>
      {!open && (
        <div
          aria-hidden="true"
          className="fixed inset-y-0 left-0 z-40 w-4 lg:hidden"
          onMouseOver={openOnHover}
        />
      )}
      {open && !hoverOpened && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} />}
      <aside
        onMouseEnter={openOnHover}
        onMouseLeave={closeOnHover}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-sidebar text-sidebar-foreground transition-all duration-300 lg:translate-x-0",
          collapsed && "lg:w-[76px]",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 py-5",
            collapsed ? "px-5 lg:flex-col lg:justify-center lg:gap-2 lg:px-0" : "justify-between px-5"
          )}
        >
          <div className="flex items-center gap-3">
            {settings?.logoUrl ? (
              <Image
                src={settings.logoUrl}
                alt={appName}
                className="h-10 w-10 shrink-0 rounded-xl object-cover"
                fittingType="fill"
              />
            ) : (
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[hsl(var(--honey))] text-[#2b2113]">
                <Hexagon className="h-5 w-5" strokeWidth={2.6} />
              </div>
            )}
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <p className="truncate font-heading text-[15px] font-extrabold tracking-tight text-white">{appName}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/70">{tagline}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setHoverOpened(false);
              onClose();
            }}
            className="rounded-lg p-1.5 text-sidebar-foreground/70 hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            onClick={onToggleCollapse}
            title={collapsed ? "Maximizar menú" : "Minimizar menú"}
            className="hidden rounded-lg p-1.5 text-sidebar-foreground/70 hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-4">
          {SECTIONS.map((section) => (
            <div key={section.title} className="mb-6">
              <p
                className={cn(
                  "px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50",
                  collapsed && "lg:hidden"
                )}
              >
                {section.title}
              </p>
              {collapsed && <div className="mx-3 mb-2 hidden border-t border-sidebar-border lg:block" />}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => {
                        setHoverOpened(false);
                        onClose();
                      }}
                      title={item.label}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 ease-out",
                        collapsed && "lg:justify-center lg:px-0",
                        active
                          ? "bg-white/10 text-white"
                          : "text-sidebar-foreground/85 hover:translate-x-1 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-[hsl(var(--honey))] transition-all duration-200 ease-out",
                          active
                            ? "scale-y-100 opacity-100"
                            : "scale-y-0 opacity-0 group-hover:scale-y-100 group-hover:opacity-70"
                        )}
                      />
                      <Icon
                        className={cn(
                          "h-[17px] w-[17px] transition-all duration-200 ease-out",
                          active
                            ? "text-[hsl(var(--honey))]"
                            : "opacity-80 group-hover:scale-110 group-hover:text-[hsl(var(--honey))] group-hover:opacity-100"
                        )}
                      />
                      <span className={cn(collapsed && "lg:hidden")}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl px-2 py-2",
              collapsed && "lg:flex-col lg:gap-2 lg:px-0"
            )}
          >
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">
              {(user?.full_name || user?.email || "A").slice(0, 1).toUpperCase()}
            </div>
            <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
              <p className="truncate text-[13px] font-medium text-white">{user?.full_name || "Apicultor"}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/60">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              title="Cerrar sesión"
              className="rounded-lg p-1.5 text-sidebar-foreground/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}