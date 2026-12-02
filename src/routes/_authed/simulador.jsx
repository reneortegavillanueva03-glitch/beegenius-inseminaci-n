import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FlaskConical } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import Field from "@/components/common/Field";
import SimulationResult from "@/components/simulador/SimulationResult";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { evaluateCrossing } from "@/lib/inseminationCrossing";
import { computeGeneticHealth } from "@/lib/geneticHealth";

export const Route = createFileRoute("/_authed/simulador")({
  head: () => ({ meta: [{ title: "Simulador de cruces · Apiario" }] }),
  component: SimulatorPage,
});

function SimulatorPage() {
  const [queenCode, setQueenCode] = useState("");
  const [droneCode, setDroneCode] = useState("");

  const { data: queens = [] } = useQuery({
    queryKey: ["queens"],
    queryFn: async () => {
      const page = await base44.entities.Queen.list({ sort: "code", limit: 500 });
      return page.items;
    },
  });

  const { data: drones = [] } = useQuery({
    queryKey: ["drones"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 500 });
      return page.items;
    },
  });

  const queen = queens.find((item) => item.code === queenCode);
  const drone = drones.find((item) => item.code === droneCode);
  const crossing = queen && drone ? evaluateCrossing({ queen, drone }) : null;

  const lineInfo = useMemo(() => {
    if (!queen?.line) return null;
    const health = computeGeneticHealth({ queens, drones });
    return health.lines.find((line) => line.line === queen.line) ?? null;
  }, [queen, queens, drones]);

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Simulador de cruces"
        description="Prueba una reina con un lote de zánganos y conoce el resultado genético antes de inseminar."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-[11.5px] font-semibold text-muted-foreground">
            <FlaskConical className="h-3.5 w-3.5" />
            No guarda registros
          </span>
        }
      />

      <div className="panel mb-4 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Reina">
            <Select value={queenCode || "none"} onValueChange={(v) => setQueenCode(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona una reina" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin seleccionar</SelectItem>
                {queens.map((item) => (
                  <SelectItem key={item.id} value={item.code}>
                    {[item.code, item.line, item.type].filter(Boolean).join(" · ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Lote de zánganos">
            <Select value={droneCode || "none"} onValueChange={(v) => setDroneCode(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un lote" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin seleccionar</SelectItem>
                {drones.map((item) => (
                  <SelectItem key={item.id} value={item.code}>
                    {[item.code, item.line, item.type].filter(Boolean).join(" · ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>

      <SimulationResult queen={queen} drone={drone} crossing={crossing} lineInfo={lineInfo} />
    </>
  );
}