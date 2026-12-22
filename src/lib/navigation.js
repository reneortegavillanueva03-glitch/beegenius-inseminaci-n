import {
  LayoutDashboard,
  Crown,
  Bug,
  Syringe,
  Microscope,
  Boxes,
  Container,
  ClipboardList,
  Droplets,
  MapPin,
  Map,
  Pill,
  Activity,
  Wheat,
  Hexagon,
  Award,
  Trophy,
  FlaskConical,
  Layers,
  Droplet,
  ListChecks,
  CalendarClock,
  BarChart3,
  ShoppingCart,
  Wallet,
  Package,
  Tags,
  Users,
  History,
  Database,
  Settings as SettingsIcon,
} from "lucide-react";

// Única fuente de la navegación: el menú lateral y los encabezados de página leen de aquí,
// así el grupo de cada módulo nunca se repite con otro nombre en la pantalla.
export const NAV_SECTIONS = [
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

// Grupo del menú al que pertenece una ruta; se usa como contexto del encabezado.
export function navGroupFor(pathname) {
  let match = null;
  NAV_SECTIONS.forEach((section) => {
    section.items.forEach((item) => {
      const hit =
        item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (hit && (!match || item.href.length > match.href.length)) {
        match = { href: item.href, group: section.title };
      }
    });
  });
  return match?.group ?? "";
}