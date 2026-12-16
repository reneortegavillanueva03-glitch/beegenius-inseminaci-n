import { Link } from "@tanstack/react-router";
import { Layers } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { BREEDING_BATCH_STATUS, fmtDate } from "@/lib/labels";
import { addDays, nextStep } from "@/lib/traslarveTimeline";

const HEADS = ["Lote", "Madre", "Traslarve", "Aceptación", "Enjaulado", "Nacimiento", "Próximo paso", "Estado"];

export default function TraslarveBatchTable({ batches = [], isLoading, today }) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-6">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
        ))}
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        title="Todavía no hay traslarves"
        description="Registra el lote en Lotes de cría y aquí verás las fechas calculadas de todo el proceso."
        action={
          <Button asChild>
            <Link to="/cria">Ir a lotes de cría</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] text-left">
        <thead>
          <tr className="border-b bg-secondary/50">
            {HEADS.map((head) => (
              <th
                key={head}
                className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => {
            const pending = nextStep(batch.graftDate, today);
            return (
              <tr key={batch.id} className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40">
                <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{batch.code}</td>
                <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{batch.motherCode || "—"}</td>
                <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(batch.graftDate)}</td>
                <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(addDays(batch.graftDate, 2))}</td>
                <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(addDays(batch.graftDate, 10))}</td>
                <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(addDays(batch.graftDate, 12))}</td>
                <td className="px-5 py-3 text-[12.5px]">
                  {pending ? (
                    <>
                      <span className="font-semibold text-foreground/80">{pending.label}</span>
                      <span className="num ml-1.5 text-muted-foreground">{fmtDate(pending.date)}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">Proceso completo</span>
                  )}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge value={batch.status} map={BREEDING_BATCH_STATUS} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}