// Acceso por puesto dentro del apiario. Los administradores siempre tienen acceso completo.
const MODULES = {
  tecnico: [
    "/",
    "/reinas",
    "/zanganos",
    "/inseminaciones",
    "/laboratorio",
    "/nucleos",
    "/colmenas",
    "/revisiones",
    "/produccion",
    "/tratamientos",
    "/varroa",
    "/alimentacion",
    "/cria",
    "/tareas",
    "/calendario",
    "/inventario",
    "/etiquetas",
  ],
  campo: [
    "/",
    "/reinas",
    "/nucleos",
    "/colmenas",
    "/revisiones",
    "/produccion",
    "/tratamientos",
    "/varroa",
    "/alimentacion",
    "/tareas",
    "/calendario",
    "/inventario",
    "/etiquetas",
  ],
  laboratorio: [
    "/",
    "/reinas",
    "/zanganos",
    "/inseminaciones",
    "/laboratorio",
    "/semen",
    "/seleccion",
    "/reinas-madres",
    "/lineas",
    "/simulador",
    "/informes",
    "/tareas",
    "/calendario",
    "/etiquetas",
  ],
  comercial: ["/", "/pedidos", "/reinas", "/finanzas", "/informes", "/calendario", "/etiquetas"],
};

export const ROLE_MODULE_LIST = MODULES;

export function canAccessPath(pathname, user) {
  if (!user) return true;
  if (user.role === "admin") return true;
  const allowed = MODULES[user.puesto];
  if (!allowed) return true;
  return allowed.some((href) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)));
}