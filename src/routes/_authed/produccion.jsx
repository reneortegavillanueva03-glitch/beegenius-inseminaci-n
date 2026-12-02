import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Droplets, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import HarvestFormDialog from "@/components/produccion/HarvestFormDialog";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/produccion")({
  head: () => ({ meta: [{ title: "Cosechas · Apiario" }] }),
  component: HarvestsPage,
});

function HarvestsPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: harvests = [], isLoading } = useQuery({
    queryKey: ["harvests"],
    queryFn: async () => {
      const page = await base44.entities.Harvest.list({ sort: "-date", limit: 300 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.Harvest, id, "Cosechas"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["harvests"] });
      toast.success("Cosecha eliminada");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la cosecha"),
  });

  const totalKg = harvests.reduce((sum, item) => sum + (Number(item.kg) || 0), 0);

  const byLine = new Map();
  harvests.forEach((item) => {
    const line = (item.line ?? "").trim() || "Sin línea";
    const current = byLine.get(line) ?? { line, kg: 0, count: 0 };
    current.kg += Number(item.kg) || 0;
    current.count += 1;
    byLine.set(line, current);
  });
  const lineTotals = [...byLine.values()].sort((a, b) => b.kg - a.kg);

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Cosechas"
        description="Cada cosecha con su fecha y su colmena: así el rendimiento por línea se mide, no se estima."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Registrar cosecha
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Miel cosechada</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{totalKg.toFixed(1)} kg</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{harvests.length} cosechas registradas</p>
        </div>
        {lineTotals.slice(0, 2).map((item) => (
          <div key={item.line} className="panel p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Línea {item.line}
            </p>
            <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{item.kg.toFixed(1)} kg</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">{item.count} cosechas</p>
          </div>
        ))}
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : harvests.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title="Todavía no hay cosechas registradas"
            description="Registra cada cosecha con su colmena y sus kilos para comparar el rendimiento de tus líneas."
            action={
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" />
                Registrar cosecha
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Colmena", "Línea", "Kilos", "Notas", ""].map((head, index) => (
                    <th
                      key={head || `col-${index}`}
                      className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {harvests.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{fmtDate(item.date)}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{item.hiveCode}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{item.line || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {item.kg == null ? "—" : `${item.kg} kg`}
                    </td>
                    <td className="px-5 py-3 text-[12px] text-muted-foreground">{item.notes || "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`¿Eliminar la cosecha de ${deleting?.hiveCode ?? ""}?`}
        description="Se eliminará el registro de la cosecha. La miel acumulada de la colmena no se recalcula."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <HarvestFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}