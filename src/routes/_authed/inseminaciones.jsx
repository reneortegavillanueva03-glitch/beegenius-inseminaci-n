import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical, Pencil, Plus, Syringe, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import InseminationFormDialog from "@/components/inseminations/InseminationFormDialog";
import BiologicalControlDialog from "@/components/inseminations/BiologicalControlDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BROOD_PATTERN, REJECTION_REASON, RESULT, RESULT_OPTIONS, fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/inseminaciones")({
  head: () => ({ meta: [{ title: "Inseminaciones · Apiario" }] }),
  component: InseminationsPage,
});

function InseminationsPage() {
  const [result, setResult] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [controlling, setControlling] = useState(null);
  const queryClient = useQueryClient();

  const { data: inseminations = [], isLoading } = useQuery({
    queryKey: ["inseminations", result],
    queryFn: async () => {
      const query = result === "all" ? {} : { result };
      const page = await base44.entities.Insemination.filter(query, { sort: "-date", limit: 200 });
      return page.items;
    },
  });

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: async (insemination) => {
      await deleteWithAudit(base44.entities.Insemination, insemination.id, "Inseminaciones");
      // Sin inseminaciones registradas, la reina vuelve a estado virgen
      if (!insemination.queenId) return false;
      const rest = await base44.entities.Insemination.filter(
        { queenId: insemination.queenId },
        { limit: 1 }
      );
      if (rest.items.length) return false;
      // Se borran también las revisiones programadas de esa inseminación (días 3, 7 y 14)
      await base44.entities.Task.deleteMany({
        queenCode: insemination.queenCode,
        type: "revision",
        done: false,
      });
      await base44.entities.Queen.update(insemination.queenId, {
        status: "virgen",
        inseminationDate: "",
      });
      return true;
    },
    onSuccess: (backToVirgin) => {
      queryClient.invalidateQueries({ queryKey: ["inseminations"] });
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(
        backToVirgin ? "Inseminación eliminada · la reina volvió a virgen" : "Inseminación eliminada"
      );
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la inseminación"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (insemination) => {
    setEditing(insemination);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Inseminaciones"
        description="Registro técnico de cada inseminación instrumental: reina, zánganos, volumen de semen y resultado."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Registrar inseminación
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select value={result} onValueChange={setResult}>
          <SelectTrigger className="w-[190px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los resultados</SelectItem>
            {RESULT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="num text-[12px] text-muted-foreground sm:ml-auto">{inseminations.length} registros</span>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : inseminations.length === 0 ? (
          <EmptyState
            icon={Syringe}
            title="Sin inseminaciones registradas"
            description="Registra la primera inseminación para empezar a medir la tasa de aceptación."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Registrar inseminación
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Reina", "Línea", "Zánganos", "N.º", "Semen", "CO₂", "Resultado", ""].map((head, index) => (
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
                {inseminations.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{fmtDate(item.date)}</td>
                    <td className="px-5 py-3">
                      {item.queenId ? (
                        <Link
                          to="/reinas/$queenId"
                          params={{ queenId: item.queenId }}
                          className="num text-[12.5px] font-semibold text-foreground hover:text-primary"
                        >
                          {item.queenCode}
                        </Link>
                      ) : (
                        <span className="num text-[12.5px] text-foreground/80">{item.queenCode}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{item.line || "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{item.droneLine || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-muted-foreground">{item.droneCount ?? "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {item.semenVolume ? `${item.semenVolume} µl` : "—"}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-muted-foreground">
                      {item.co2Minutes ? `${item.co2Minutes} min` : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge value={item.result} map={RESULT} />
                      {item.rejectionReason && (
                        <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                          {REJECTION_REASON[item.rejectionReason]?.label ?? item.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Inseminación ${item.queenCode || ""}`}
                          description={fmtDate(item.date)}
                          rows={[
                            { label: "Fecha", value: fmtDate(item.date) },
                            { label: "Reina", value: item.queenCode },
                            { label: "Línea de la reina", value: item.line },
                            { label: "Lote de zánganos", value: item.droneCode },
                            { label: "Línea de los zánganos", value: item.droneLine },
                            { label: "N.º de zánganos", value: item.droneCount },
                            { label: "Semen", value: item.semenVolume ? `${item.semenVolume} µl` : "" },
                            { label: "CO₂", value: item.co2Minutes ? `${item.co2Minutes} min` : "" },
                            { label: "Hora del protocolo", value: item.labTime },
                            { label: "Temperatura", value: item.temperature ? `${item.temperature} °C` : "" },
                            {
                              label: "Dosis aplicada",
                              value: item.doseType === "doble" ? "Doble" : item.doseType === "simple" ? "Simple" : "",
                            },
                            { label: "Motilidad del semen", value: item.semenMotility ? `${item.semenMotility}%` : "" },
                            { label: "Técnico", value: item.technician },
                            { label: "Resultado", value: RESULT[item.result]?.label ?? item.result },
                            { label: "Postura", value: fmtDate(item.layingDate) },
                            { label: "Sesión de laboratorio", value: item.sessionCode },
                            { label: "Humedad", value: item.humidity ? `${item.humidity}%` : "" },
                            { label: "CO₂ real", value: item.co2RealMinutes ? `${item.co2RealMinutes} min` : "" },
                            { label: "Reinseminación", value: item.reinsemination ? "Sí" : "No" },
                            { label: "Incidencias", value: item.incidents },
                            { label: "Colecta de semen", value: item.collectionCode },
                            {
                              label: "Conservación del semen",
                              value: item.storageTemp ? `${item.storageTemp} °C` : "",
                            },
                            { label: "Semen diluido", value: item.diluted ? "Sí" : "No" },
                            { label: "Merma de semen", value: item.semenWaste ? `${item.semenWaste} µl` : "" },
                            { label: "Costo de insumos", value: item.cost ? `S/ ${item.cost}` : "" },
                            { label: "Causa del rechazo", value: REJECTION_REASON[item.rejectionReason]?.label ?? "" },
                            { label: "Fecha del control", value: fmtDate(item.controlDate) },
                            {
                              label: "Espermateca",
                              value: item.spermathecaFill ? `${item.spermathecaFill}%` : "",
                            },
                            {
                              label: "Espermatozoides",
                              value: item.spermCount ? `${item.spermCount} millones` : "",
                            },
                            {
                              label: "Cría de zánganos",
                              value: item.droneBroodPercent ? `${item.droneBroodPercent}%` : "",
                            },
                            { label: "Patrón de postura", value: BROOD_PATTERN[item.broodPattern]?.label ?? "" },
                            { label: "Control biológico", value: item.controlNotes },
                            { label: "Notas", value: item.notes },
                          ]}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          title="Control biológico"
                          onClick={() => setControlling(item)}
                        >
                          <FlaskConical className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(item)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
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
        title={`¿Eliminar la inseminación de ${deleting?.queenCode ?? ""}?`}
        description="Se eliminará el registro y sus revisiones programadas de los días 3, 7 y 14. Si la reina no tiene otra inseminación registrada, volverá a estado virgen."
        busy={remove.isPending}
        onConfirm={() => remove.mutate(deleting)}
      />

      <InseminationFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        queens={queens}
        insemination={editing}
      />

      <BiologicalControlDialog
        open={!!controlling}
        onOpenChange={(value) => !value && setControlling(null)}
        insemination={controlling}
      />
    </>
  );
}