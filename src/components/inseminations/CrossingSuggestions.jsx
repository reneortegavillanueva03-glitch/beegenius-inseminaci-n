import { useMemo } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { evaluateCrossing } from "@/lib/inseminationCrossing";

export default function CrossingSuggestions({ queen, drones = [], selectedCode, onSelect }) {
  // Solo cruces sin consanguinidad: otra línea, madre distinta y del mismo tipo
  const suggestions = useMemo(() => {
    if (!queen) return [];
    return drones
      .filter((drone) => drone.status !== "descartado")
      .map((drone) => ({ drone, result: evaluateCrossing({ queen, drone }) }))
      .filter((item) => item.result?.level === "ok")
      .sort((a, b) => Number(b.drone.status === "disponible") - Number(a.drone.status === "disponible"))
      .slice(0, 4)
      .map((item) => item.drone);
  }, [queen, drones]);

  if (!queen) {
    return (
      <p className="rounded-lg border border-dashed px-3 py-2 text-[11.5px] text-muted-foreground">
        Selecciona una reina para ver los cruces sugeridos sin consanguinidad.
      </p>
    );
  }

  if (!suggestions.length) {
    return (
      <p className="rounded-lg border border-[hsl(40_82%_55%)] bg-[hsl(40_84%_93%)] px-3 py-2 text-[11.5px] font-semibold text-[hsl(32_70%_26%)]">
        No hay lotes que eviten la consanguinidad para esta reina: necesitas un lote de otra línea, del mismo tipo y con
        madre distinta.
      </p>
    );
  }

  return (
    <div className="rounded-lg border bg-secondary/40 px-3 py-2">
      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        Cruces sugeridos sin consanguinidad
      </p>
      <div className="space-y-1">
        {suggestions.map((drone) => (
          <div key={drone.id} className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="min-w-0 truncate">
              <span className="num font-semibold text-foreground">{drone.code}</span>
              <span className="text-muted-foreground">
                {" · "}
                {drone.line || "sin línea"} · madre {drone.motherCode || "—"}
              </span>
            </span>
            <Button
              type="button"
              size="sm"
              variant={drone.code === selectedCode ? "secondary" : "outline"}
              className="h-7 shrink-0 px-2 text-[11px]"
              onClick={() => onSelect(drone.code)}
            >
              {drone.code === selectedCode ? "Elegido" : "Usar"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}