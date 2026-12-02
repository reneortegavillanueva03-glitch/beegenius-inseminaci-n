import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, Crown, Bug, Boxes, Package, Hexagon } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const GROUPS = [
  { key: "queens", label: "Reinas", icon: Crown, field: "code", to: "/reinas", path: (item) => `/reinas/${item.id}`, code: (item) => item.code, detail: (item) => item.line },
  { key: "drones", label: "Zánganos", icon: Bug, field: "code", to: "/zanganos", code: (item) => item.code, detail: (item) => item.line },
  { key: "hives", label: "Colmenas", icon: Boxes, field: "code", to: "/colmenas", path: (item) => `/colmenas/${item.id}`, code: (item) => item.code, detail: (item) => item.location },
  { key: "nucs", label: "Núcleos", icon: Hexagon, field: "number", to: "/nucleos", code: (item) => item.number, detail: (item) => item.line },
  { key: "orders", label: "Pedidos", icon: Package, field: "code", to: "/pedidos", code: (item) => item.code, detail: (item) => item.customer },
];

const ENTITIES = {
  queens: "Queen",
  drones: "Drone",
  hives: "Hive",
  nucs: "MatingNuc",
  orders: "QueenOrder",
};

// Buscador global por código en reinas, zánganos, colmenas, núcleos y pedidos.
export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    const query = term.trim();
    if (query.length < 2) {
      setResults({});
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      const found = await Promise.all(
        GROUPS.map(async (group) => {
          const page = await base44.entities[ENTITIES[group.key]].filter(
            { [group.field]: { $regex: query, $options: "i" } },
            { limit: 5 }
          ).catch(() => ({ items: [] }));
          return [group.key, page.items ?? []];
        })
      );
      if (!cancelled) setResults(Object.fromEntries(found));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term, open]);

  const go = (group, item) => {
    setOpen(false);
    setTerm("");
    if (group.path) navigate({ to: group.path(item) });
    else navigate({ to: group.to });
  };

  const total = GROUPS.reduce((sum, group) => sum + (results[group.key]?.length ?? 0), 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:bg-secondary"
        aria-label="Buscar en el sistema"
        title="Buscar (Ctrl + K)"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Buscar código…</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-3 p-4 sm:max-w-lg">
          <DialogTitle className="sr-only">Buscador global</DialogTitle>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Buscar reina, zángano, colmena, núcleo o pedido"
              className="pl-9"
            />
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {term.trim().length < 2 ? (
              <p className="px-1 py-3 text-[12px] text-muted-foreground">
                Escribe al menos dos caracteres del código. También puedes abrir con Ctrl + K.
              </p>
            ) : total === 0 ? (
              <p className="px-1 py-3 text-[12px] text-muted-foreground">Sin coincidencias para “{term.trim()}”.</p>
            ) : (
              GROUPS.filter((group) => results[group.key]?.length).map((group) => (
                <div key={group.key} className="mb-2">
                  <p className="px-1 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {group.label}
                  </p>
                  <ul>
                    {results[group.key].map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => go(group, item)}
                          className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-secondary"
                        >
                          <group.icon className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="num text-[12.5px] font-semibold text-foreground">{group.code(item)}</span>
                          <span className="truncate text-[11.5px] text-muted-foreground">{group.detail(item) || ""}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}