import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import TraslarveTimeline from "@/components/traslarve/TraslarveTimeline";
import TraslarveBatchTable from "@/components/traslarve/TraslarveBatchTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildTimeline, todayValue } from "@/lib/traslarveTimeline";

export const Route = createFileRoute("/_authed/traslarve")({
  head: () => ({ meta: [{ title: "Traslarve · Apiario" }] }),
  component: TraslarvePage,
});

function TraslarvePage() {
  const [graftDate, setGraftDate] = useState(todayValue);
  const today = todayValue();
  const steps = buildTimeline(graftDate, today);

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const page = await base44.entities.BreedingBatch.list({ sort: "-graftDate", limit: 200 });
      return page.items;
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Traslarve"
        description="Calcula las fechas del proceso a partir del día del traslarve: aceptación, enjaulado, nacimiento, inseminación y postura."
        actions={
          <Button variant="outline" asChild>
            <Link to="/cria">Lotes de cría</Link>
          </Button>
        }
      />

      <div className="panel mb-4 p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-1.5">Calculadora</p>
            <p className="text-[13px] text-muted-foreground">
              Elige la fecha del traslarve y el sistema calcula cada hito del proceso.
            </p>
          </div>
          <div className="sm:w-[200px]">
            <label htmlFor="graft-date" className="mb-1 block text-[11.5px] font-semibold text-foreground/70">
              Fecha de traslarve
            </label>
            <Input id="graft-date" type="date" value={graftDate} onChange={(event) => setGraftDate(event.target.value)} />
          </div>
        </div>
        {steps.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground">Indica una fecha para calcular el proceso.</p>
        ) : (
          <TraslarveTimeline steps={steps} />
        )}
      </div>

      <div className="panel overflow-hidden">
        <div className="border-b px-5 py-3.5">
          <p className="text-[13px] font-semibold text-foreground">Traslarves registrados</p>
          <p className="text-[11.5px] text-muted-foreground">Fechas calculadas de cada lote y su próximo paso pendiente.</p>
        </div>
        <TraslarveBatchTable batches={batches} isLoading={isLoading} today={today} />
      </div>
    </>
  );
}