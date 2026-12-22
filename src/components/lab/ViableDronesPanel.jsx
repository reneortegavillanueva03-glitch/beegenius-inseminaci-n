import { Bug } from "lucide-react";
import { isDroneViable } from "@/lib/droneViability";

export default function ViableDronesPanel({ drones = [] }) {
  const viable = drones.filter((drone) => isDroneViable(drone.emergenceDate) && drone.status !== "descartado");

  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2">
        <Bug className="h-4 w-4 text-honey" />
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Lotes de zánganos viables</h2>
      </div>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">De 15 a 40 días desde el nacimiento</p>

      {viable.length === 0 ? (
        <p className="mt-4 rounded-lg border bg-secondary/40 px-3 py-3 text-[12px] text-muted-foreground">
          Ningún lote está en edad de colecta hoy.
        </p>
      ) : (
        <ul className="mt-3 divide-y">
          {viable.slice(0, 8).map((drone) => (
            <li key={drone.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="num text-[12.5px] font-semibold text-foreground">{drone.code}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[drone.line, drone.motherCode].filter(Boolean).join(" · ") || "Sin línea"}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-success-soft px-2 py-1 text-[11px] font-semibold text-success">
                {drone.status === "colectado" ? "Colectado" : "Disponible"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}