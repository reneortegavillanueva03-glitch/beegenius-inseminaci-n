import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Hexagon, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import BatchFormDialog from "@/components/cria/BatchFormDialog";
import { Button } from "@/components/ui/button";
import { BREEDING_BATCH_STATUS, fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/cria")({
  head: () => ({ meta: [{ title: "Lotes de cría · Apiario" }] }),
  component: BatchesPage,
});

const addDays = (value, days) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

// Fechas guardadas en el lote; si falta alguna se calcula desde el traslarve
const cageDateOf = (batch) => batch.cageDate || addDays(batch.graftDate, 10);
const emergenceDateOf = (batch) => batch.emergenceDate || addDays(batch.graftDate, 12);

const acceptanceOf = (batch) => {
  const cells = Number(batch.cells);
  const accepted = Number(batch.acceptedCells);
  if (!cells || !Number.isFinite(accepted)) return null;
  return Math.round((accepted / cells) * 100);
};

function BatchesPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: batches = [], isLoading } = useQuery({
    queryKey: ["batches"],
    queryFn: async () => {
      const page = await base44.entities.BreedingBatch.list({ sort: "-graftDate", limit: 200 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.BreedingBatch, id, "Lotes de cría"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      toast.success("Lote eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el lote"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (batch) => {
    setEditing(batch);
    setDialogOpen(true);
  };

  const active = batches.filter((batch) => ["en_cria", "enjaulado"].includes(batch.status));
  const totalCells = batches.reduce((sum, batch) => sum + (Number(batch.cells) || 0), 0);
  const totalAccepted = batches.reduce((sum, batch) => sum + (Number(batch.acceptedCells) || 0), 0);
  const averageAcceptance = totalCells ? Math.round((totalAccepted / totalCells) * 100) : null;
  const suggestedCode = `APN-LC-${String(batches.length + 1).padStart(2, "0")}`;

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Lotes de cría"
        description="Cada lote es un traslarve: celdas puestas el mismo día, su aceptación y su fecha de nacimiento."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo lote
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Lotes activos</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{active.length}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">En cría o enjaulados</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Celdas</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{totalCells}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{totalAccepted} aceptadas</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Aceptación media</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">
            {averageAcceptance == null ? "—" : `${averageAcceptance}%`}
          </p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Sobre todas las celdas traslarvadas</p>
        </div>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : batches.length === 0 ? (
          <EmptyState
            icon={Hexagon}
            title="Todavía no hay lotes de cría"
            description="Registra cada traslarve con su reina madre y el número de celdas para medir la aceptación del lote."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo lote
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Código", "Traslarve", "Enjaulado", "Nacimiento", "Madre", "Línea", "Celdas", "Aceptadas", "Aceptación", "Estado", ""].map(
                    (head, index) => (
                      <th
                        key={head || `col-${index}`}
                        className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                      >
                        {head}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => (
                  <tr
                    key={batch.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{batch.code}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(batch.graftDate)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">
                      {fmtDate(cageDateOf(batch))}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">
                      {fmtDate(emergenceDateOf(batch))}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{batch.motherCode || "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{batch.line || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{batch.cells ?? "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{batch.acceptedCells ?? "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground/80">
                      {acceptanceOf(batch) == null ? "—" : `${acceptanceOf(batch)}%`}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge value={batch.status} map={BREEDING_BATCH_STATUS} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Lote ${batch.code}`}
                          description={batch.line ? `Línea ${batch.line}` : "Sin línea"}
                          rows={[
                            { label: "Código", value: batch.code },
                            { label: "Traslarve", value: fmtDate(batch.graftDate) },
                            { label: "Enjaulado", value: fmtDate(cageDateOf(batch)) },
                            { label: "Nacimiento", value: fmtDate(emergenceDateOf(batch)) },
                            { label: "Reina madre", value: batch.motherCode },
                            { label: "Línea", value: batch.line },
                            { label: "Celdas traslarvadas", value: batch.cells },
                            { label: "Celdas aceptadas", value: batch.acceptedCells },
                            {
                              label: "Aceptación",
                              value: acceptanceOf(batch) == null ? "" : `${acceptanceOf(batch)}%`,
                            },
                            { label: "Destino", value: batch.destination },
                            { label: "Estado", value: BREEDING_BATCH_STATUS[batch.status]?.label ?? batch.status },
                            { label: "Notas", value: batch.notes },
                          ]}
                        />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(batch)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(batch)}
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
        title={`¿Eliminar el lote ${deleting?.code ?? ""}?`}
        description="Se eliminará el registro del lote de cría. Las reinas nacidas de él no cambian."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <BatchFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        batch={editing}
        suggestedCode={suggestedCode}
      />
    </>
  );
}