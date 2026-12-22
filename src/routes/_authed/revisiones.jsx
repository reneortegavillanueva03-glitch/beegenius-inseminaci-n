import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ClipboardList, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import InspectionFormDialog from "@/components/revisiones/InspectionFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COLONY, INSPECTION_TYPE, fmtDate } from "@/lib/labels";
import { VARROA_LEVEL, varroaLevel, varroaPercent } from "@/lib/varroa";

export const Route = createFileRoute("/_authed/revisiones")({
  head: () => ({ meta: [{ title: "Revisiones de campo · Apiario" }] }),
  component: InspectionsPage,
});

const yesNo = (value) => (value === true ? "Sí" : value === false ? "No" : "—");

function InspectionsPage() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: inspections = [], isLoading } = useQuery({
    queryKey: ["inspections", search],
    queryFn: async () => {
      const query = {};
      if (search.trim()) query.hiveCode = { $regex: search.trim(), $options: "i" };
      const page = await base44.entities.HiveInspection.filter(query, { sort: "-date", limit: 200 });
      return page.items;
    },
  });

  // El nivel de varroa vive en su propio módulo: aquí solo se muestra el último monitoreo de cada colmena.
  const { data: varroaChecks = [] } = useQuery({
    queryKey: ["varroa-checks", "latest"],
    queryFn: async () => {
      const page = await base44.entities.VarroaCheck.list({ sort: "-date", limit: 300 });
      return page.items;
    },
  });

  const latestVarroa = {};
  varroaChecks.forEach((check) => {
    if (!check.hiveCode || latestVarroa[check.hiveCode] != null) return;
    const percent = varroaPercent(check) ?? check.percent ?? null;
    if (percent != null) latestVarroa[check.hiveCode] = percent;
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.HiveInspection, id, "Revisiones"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspections"] });
      toast.success("Revisión eliminada");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la revisión"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (inspection) => {
    setEditing(inspection);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Revisiones de campo"
        description="Libro de inspecciones por colmena: cría, reservas, reina vista y celdas reales. El nivel de varroa se registra en su módulo."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva revisión
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por colmena o núcleo"
            className="pl-9"
          />
        </div>
        <span className="num text-[12px] text-muted-foreground sm:ml-auto">{inspections.length} revisiones</span>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : inspections.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Todavía no hay revisiones registradas"
            description="Anota cada inspección: panales con cría y miel, reina vista y celdas reales."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nueva revisión
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Colmena / Núcleo", "Tipo", "Colonia", "Cría", "Miel", "Reina", "Celdas", "Varroa (último)", "Fotos", ""].map(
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
                {inspections.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{fmtDate(item.date)}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{item.hiveCode}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={item.type} map={INSPECTION_TYPE} />
                    </td>
                    <td className="px-5 py-3">
                      {item.colony ? <StatusBadge value={item.colony} map={COLONY} /> : <span className="text-[12px] text-muted-foreground">—</span>}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.broodFrames ?? "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.honeyFrames ?? "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{yesNo(item.queenSeen)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{yesNo(item.queenCells)}</td>
                    <td className="px-5 py-3">
                      {latestVarroa[item.hiveCode] == null ? (
                        <span className="text-[12px] text-muted-foreground">—</span>
                      ) : (
                        <span
                          className={`num inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${
                            VARROA_LEVEL[varroaLevel(latestVarroa[item.hiveCode])].className
                          }`}
                        >
                          {latestVarroa[item.hiveCode]} %
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">
                      {item.photoUris?.length ? (
                        <span className="inline-flex items-center gap-1">
                          <Camera className="h-3.5 w-3.5" />
                          {item.photoUris.length}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Revisión · ${item.hiveCode}`}
                          description={fmtDate(item.date)}
                          rows={[
                            { label: "Colmena", value: item.hiveCode },
                            { label: "Fecha", value: fmtDate(item.date) },
                            { label: "Tipo", value: INSPECTION_TYPE[item.type]?.label ?? item.type },
                            { label: "Colonia", value: COLONY[item.colony]?.label ?? item.colony },
                            { label: "Panales con cría", value: item.broodFrames },
                            { label: "Panales con miel", value: item.honeyFrames },
                            { label: "Reina vista", value: yesNo(item.queenSeen) },
                            { label: "Celdas reales", value: yesNo(item.queenCells) },
                            {
                              label: "Varroa (último monitoreo)",
                              value: latestVarroa[item.hiveCode] == null ? null : `${latestVarroa[item.hiveCode]} %`,
                            },
                            { label: "Responsable", value: item.technician },
                            { label: "Fotos", value: item.photoUris?.length ? `${item.photoUris.length} adjuntas` : null },
                            { label: "Notas", value: item.notes },
                          ]}
                        />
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
        title={`¿Eliminar la revisión de ${deleting?.hiveCode ?? ""}?`}
        description="Se eliminará el registro de la revisión. La colmena no cambia."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <InspectionFormDialog open={dialogOpen} onOpenChange={setDialogOpen} inspection={editing} />
    </>
  );
}