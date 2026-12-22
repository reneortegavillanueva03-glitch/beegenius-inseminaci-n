import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Droplets, Pencil, Plus, Trash2, Wheat } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import FeedingFormDialog from "@/components/feeding/FeedingFormDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FEEDING_TYPE, FEEDING_TYPE_OPTIONS, fmtDate } from "@/lib/labels";
import useApiaryFilter from "@/hooks/useApiaryFilter";

export const Route = createFileRoute("/_authed/alimentacion")({
  head: () => ({ meta: [{ title: "Alimentación · Apiario" }] }),
  component: FeedingPage,
});

const round = (value) => Math.round(value * 10) / 10;

function FeedingPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [typeFilter, setTypeFilter] = useState("todos");
  const queryClient = useQueryClient();
  const apiaryFilter = useApiaryFilter();

  const { data: feedings = [], isLoading } = useQuery({
    queryKey: ["feedings"],
    queryFn: async () => {
      const page = await base44.entities.Feeding.list({ sort: "-date", limit: 200 });
      return page.items;
    },
  });

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const hiveByCode = new Map(hives.map((hive) => [hive.code, hive]));

  const visible = useMemo(() => {
    const byApiary = apiaryFilter
      ? feedings.filter((feeding) => hiveByCode.get(feeding.hiveCode)?.location === apiaryFilter)
      : feedings;
    return typeFilter === "todos" ? byApiary : byApiary.filter((feeding) => feeding.type === typeFilter);
  }, [feedings, apiaryFilter, typeFilter, hives]);

  const totalOf = (type) =>
    round(
      feedings
        .filter((feeding) => feeding.type === type && (!apiaryFilter || hiveByCode.get(feeding.hiveCode)?.location === apiaryFilter))
        .reduce((sum, feeding) => sum + (Number(feeding.quantity) || 0), 0)
    );

  const syrup = totalOf("jarabe");
  const patties = totalOf("torta_proteica");
  const fedHives = new Set(
    (apiaryFilter ? feedings.filter((f) => hiveByCode.get(f.hiveCode)?.location === apiaryFilter) : feedings).map(
      (feeding) => feeding.hiveCode
    )
  ).size;

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.Feeding, id, "Alimentación"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedings"] });
      toast.success("Registro de alimentación eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el registro"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (feeding) => {
    setEditing(feeding);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Alimentación"
        description="Jarabe de azúcar y torta proteica suministrados a cada colmena: dosis, concentración y costo de los insumos."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva alimentación
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Registros" value={feedings.length} hint="Alimentaciones del periodo" icon={Wheat} />
        <StatCard label="Colmenas alimentadas" value={fedHives} hint="Con al menos una dosis" icon={Wheat} tone="slate" />
        <StatCard label="Jarabe" value={syrup} unit="L" hint="Total suministrado" icon={Droplets} tone="honey" />
        <StatCard label="Torta proteica" value={patties} unit="kg" hint="Total suministrado" icon={Wheat} tone="green" />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">
          {visible.length} registro(s) mostrados
        </p>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-9 w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los alimentos</SelectItem>
            {FEEDING_TYPE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="panel mt-3 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Wheat}
            title="Todavía no hay registros de alimentación"
            description="Anota el jarabe de azúcar y la torta proteica que recibe cada colmena para llevar el consumo y el costo real del apiario."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nueva alimentación
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Colmena", "Alimento", "Cantidad", "Concentración", "Costo", "Responsable", ""].map(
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
                {visible.map((feeding) => (
                  <tr
                    key={feeding.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(feeding.date)}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{feeding.hiveCode}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={feeding.type} map={FEEDING_TYPE} />
                    </td>
                    <td className="num px-5 py-3 text-[13px] font-bold text-foreground">
                      {feeding.quantity ?? "—"} {feeding.unit ?? ""}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {feeding.concentration == null ? "—" : `${feeding.concentration} %`}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {feeding.cost == null ? "—" : feeding.cost}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{feeding.technician || "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Alimentación · ${feeding.hiveCode}`}
                          description={fmtDate(feeding.date)}
                          rows={[
                            { label: "Colmena", value: feeding.hiveCode },
                            { label: "Fecha", value: fmtDate(feeding.date) },
                            { label: "Alimento", value: FEEDING_TYPE[feeding.type]?.label ?? feeding.type },
                            { label: "Cantidad", value: `${feeding.quantity ?? ""} ${feeding.unit ?? ""}` },
                            {
                              label: "Concentración",
                              value: feeding.concentration == null ? "" : `${feeding.concentration} %`,
                            },
                            { label: "Costo", value: feeding.cost },
                            { label: "Responsable", value: feeding.technician },
                            { label: "Notas", value: feeding.notes },
                          ]}
                        />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(feeding)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(feeding)}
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
        title={`¿Eliminar la alimentación de ${deleting?.hiveCode ?? ""}?`}
        description="Se eliminará el registro de alimento. La colmena y sus revisiones no cambian."
        busy={remove.isPending}
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <FeedingFormDialog open={dialogOpen} onOpenChange={setDialogOpen} feeding={editing} />
    </>
  );
}