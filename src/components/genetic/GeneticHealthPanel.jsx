import { useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dna } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { computeGeneticHealth } from "@/lib/geneticHealth";
import { saveMonthlySnapshot } from "@/lib/geneticHistory";
import LineHealthCard from "@/components/genetic/LineHealthCard";
import DominantMotherAlert from "@/components/genetic/DominantMotherAlert";
import QueensByMotherChart from "@/components/genetic/QueensByMotherChart";
import DiversityPieChart from "@/components/genetic/DiversityPieChart";
import DiversityHistory from "@/components/genetic/DiversityHistory";

export default function GeneticHealthPanel() {
  const queryClient = useQueryClient();
  const savedKey = useRef("");

  const { data, isLoading } = useQuery({
    queryKey: ["genetic-health"],
    queryFn: async () => {
      const [queenPage, dronePage] = await Promise.all([
        base44.entities.Queen.list({ sort: "code", limit: 500 }),
        base44.entities.Drone.list({ sort: "code", limit: 500 }),
      ]);
      return { queens: queenPage.items, drones: dronePage.items };
    },
  });

  const { data: snapshots = [] } = useQuery({
    queryKey: ["genetic-history"],
    queryFn: async () => {
      const page = await base44.entities.GeneticHealthSnapshot.list({ sort: "-month", limit: 200 });
      return page.items;
    },
  });

  const lines = useMemo(() => computeGeneticHealth(data ?? {}).lines, [data]);
  const alerts = lines.filter((item) => item.level !== "green" && item.dominantMother);

  // Guarda el registro del mes en curso para cada línea
  useEffect(() => {
    if (!lines.length) return;
    const key = lines.map((item) => `${item.line}:${item.total}:${item.share}`).join("|");
    if (savedKey.current === key) return;
    savedKey.current = key;
    saveMonthlySnapshot(lines)
      .then((count) => {
        if (count) queryClient.invalidateQueries({ queryKey: ["genetic-history"] });
      })
      .catch(() => {});
  }, [lines, queryClient]);

  return (
    <section className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]">
            <Dna className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-[15px] font-bold tracking-tight">Salud Genética / Diversidad</h2>
            <p className="mt-0.5 max-w-2xl text-[11.5px] leading-relaxed text-muted-foreground">
              Concentración de madres por línea en reinas activas y zánganos registrados.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[hsl(150_40%_45%)]" /> VERDE &lt; 40%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[hsl(40_82%_48%)]" /> AMARILLO 40–69%
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-destructive" /> ROJO ≥ 70%
          </span>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-2xl bg-secondary/60" />
          ))}
        </div>
      ) : lines.length === 0 ? (
        <p className="mt-4 rounded-lg border bg-secondary/40 px-3 py-4 text-[12px] text-muted-foreground">
          Registra reinas con su línea y reina madre para ver el semáforo de diversidad.
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {lines.map((item) => (
              <LineHealthCard key={item.line} data={item} />
            ))}
          </div>

          {alerts.length > 0 && (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {alerts.map((item) => (
                <DominantMotherAlert key={item.line} data={item} />
              ))}
            </div>
          )}

          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <QueensByMotherChart lines={lines} />
            <DiversityPieChart lines={lines} />
          </div>

          <div className="mt-3">
            <DiversityHistory snapshots={snapshots} />
          </div>
        </>
      )}
    </section>
  );
}