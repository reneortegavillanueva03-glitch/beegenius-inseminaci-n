import { Link, useLocation } from "@tanstack/react-router";
import { LayoutDashboard, Crown, Bug, Syringe, Boxes, Container, Hexagon, Award, ListChecks, BarChart3, Map, MapPin, Pill, Users, X, LogOut, Settings as SettingsIcon, ClipboardList, Droplets, Trophy, CalendarClock, Layers, Droplet, ShoppingCart, Database, History, Wallet, Package, FlaskConical, Microscope, Activity, Wheat, Tags } from "lucide-react";
import { canAccessPath } from "@/lib/permissions";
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
      { href: "/laboratorio", label: "Laboratorio", icon: Microscope },
      { href: "/nucleos", label: "Núcleos", icon: Boxes },
      { href: "/colmenas", label: "Colmenas", icon: Container },
      { href: "/revisiones", label: "Revisiones", icon: ClipboardList },
      { href: "/produccion", label: "Cosechas", icon: Droplets },
      { href: "/apiarios", label: "Apiarios", icon: MapPin },
      { href: "/lugares", label: "Lugares", icon: Map },
      { href: "/tratamientos", label: "Tratamientos", icon: Pill },
      { href: "/varroa", label: "Varroa", icon: Activity },
      { href: "/alimentacion", label: "Alimentación", icon: Wheat },
    ],
  },
  {
    title: "Programa de cría",
    items: [
      { href: "/lineas", label: "Líneas", icon: Hexagon },
      { href: "/reinas-madres", label: "Reinas madres", icon: Award },
      { href: "/seleccion", label: "Selección", icon: Trophy },
      { href: "/simulador", label: "Simulador de cruces", icon: FlaskConical },
      { href: "/cria", label: "Lotes de cría", icon: Layers },
      { href: "/semen", label: "Banco de semen", icon: Droplet },
      { href: "/tareas", label: "Tareas", icon: ListChecks },
      { href: "/calendario", label: "Agenda", icon: CalendarClock },
      { href: "/informes", label: "Informes", icon: BarChart3 },
    ],
  },
  {
    title: "Comercial",
    items: [
      { href: "/pedidos", label: "Pedidos", icon: ShoppingCart },
      { href: "/finanzas", label: "Finanzas", icon: Wallet },
    ],
  },
  {
    title: "Gestión",
    items: [
      { href: "/inventario", label: "Inventario", icon: Package },
      { href: "/etiquetas", label: "Etiquetas", icon: Tags },
    ],
  },
  {
    title: "Administración",
    items: [
      { href: "/usuarios", label: "Usuarios", icon: Users },
      { href: "/actividad", label: "Actividad", icon: History },
      { href: "/respaldo", label: "Respaldo", icon: Database },
      { href: "/ajustes", label: "Ajustes", icon: SettingsIcon },
    ],
  },
];

export default function Sidebar({ open, onClose, collapsed = false }) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { data: settings } = useAppSettings();
  const appName = settings?.appName || "Apiario";
  const tagline = settings?.tagline || "Inseminación instrumental";

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      {/* En pantallas pequeñas el menú es un cajón que se abre con el botón de menú */}
      {open && <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onClose} />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-sidebar text-sidebar-foreground transition-[transform,width] duration-300 md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
          collapsed ? "md:w-[76px]" : "md:w-[264px]"
        )}
      >
        <div className={cn("flex items-center gap-3 px-5 py-5", collapsed && "md:justify-center md:px-2")}>
          {settings?.logoUrl ? (
            <Image
              src={settings.logoUrl}
              alt={appName}
              className="h-10 w-10 shrink-0 rounded-xl object-cover"
              fittingType="fill"
            />
          ) : (
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-honey text-honey-ink">
              <Hexagon className="h-5 w-5" strokeWidth={2.6} />
            </div>
          )}
          <div className={cn("min-w-0 flex-1", collapsed && "md:hidden")}>
            <p className="truncate font-heading text-[15px] font-extrabold tracking-tight text-sidebar-accent-foreground">{appName}</p>
            <p className="truncate text-[11px] text-sidebar-foreground/70">{tagline}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar menú"
            className="rounded-lg p-1.5 text-sidebar-foreground/70 hover:bg-sidebar-accent md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 pb-4">
          {SECTIONS.map((section) => {
            const items = section.items.filter((item) => canAccessPath(item.href, user));
            if (items.length === 0) return null;
            return (
            <div key={section.title} className="mb-6">
              <p
                className={cn(
                  "px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/50",
                  collapsed && "md:hidden"
                )}
              >
                {section.title}
              </p>
              <div className="space-y-1">
                {items.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={onClose}
                      title={item.label}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-200 ease-out",
                        collapsed && "md:justify-center md:px-0",
                        active
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/85 hover:translate-x-1 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-honey transition-all duration-200 ease-out",
                          active
                            ? "scale-y-100 opacity-100"
                            : "scale-y-0 opacity-0 group-hover:scale-y-100 group-hover:opacity-70"
                        )}
                      />
                      <Icon
                        className={cn(
                          "h-[17px] w-[17px] shrink-0 transition-all duration-200 ease-out",
                          active
                            ? "text-honey"
                            : "opacity-80 group-hover:scale-110 group-hover:text-honey group-hover:opacity-100"
                        )}
                      />
                      <span className={cn("truncate", collapsed && "md:hidden")}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div className={cn("flex items-center gap-3 rounded-xl px-2 py-2", collapsed && "md:flex-col md:gap-1 md:px-0")}>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
              {(user?.full_name || user?.email || "A").slice(0, 1).toUpperCase()}
            </div>
            <div className={cn("min-w-0 flex-1", collapsed && "md:hidden")}>
              <p className="truncate text-[13px] font-medium text-sidebar-accent-foreground">{user?.full_name || "Apicultor"}</p>
              <p className="truncate text-[11px] text-sidebar-foreground/60">{user?.email}</p>
            </div>
            <button
              onClick={logout}
              title="Cerrar sesión"
              className="rounded-lg p-1.5 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}