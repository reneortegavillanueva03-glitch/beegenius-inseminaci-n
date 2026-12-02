// Acceso por puesto dentro del apiario. Los administradores siempre tienen acceso completo.
const MODULES = {
  tecnico: [
    "/",
    "/reinas",
    "/zanganos",
    "/inseminaciones",
    "/nucleos",
    "/colmenas",
    "/revisiones",
    "/produccion",
    "/tratamientos",
    "/cria",
    "/tareas",
    "/calendario",
    "/inventario",
  ],
  campo: [
    "/",
    "/reinas",
    "/nucleos",
    "/colmenas",
    "/revisiones",
    "/produccion",
    "/tratamientos",
    "/tareas",
    "/calendario",
    "/inventario",
  ],
  laboratorio: [
    "/",
    "/reinas",
    "/zanganos",
    "/inseminaciones",
    "/semen",
    "/seleccion",
    "/reinas-madres",
    "/lineas",
    "/simulador",
    "/informes",
    "/tareas",
    "/calendario",
  ],
  comercial: ["/", "/pedidos", "/reinas", "/finanzas", "/informes", "/calendario"],
};

export const ROLE_MODULE_LIST = MODULES;

export function canAccessPath(pathname, user) {
  if (!user) return true;
  if (user.role === "admin") return true;
  const allowed = MODULES[user.puesto];
  if (!allowed) return true;
  return allowed.some((href) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)));
}