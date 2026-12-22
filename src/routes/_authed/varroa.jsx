import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import VarroaFormDialog from "@/components/varroa/VarroaFormDialog";
import { Button } from "@/components/ui/button";
import { VARROA_METHOD, fmtDate } from "@/lib/labels";
import { UMBRAL_VARROA, VARROA_LEVEL, varroaLevel, varroaPercent } from "@/lib/varroa";
import useApiaryFilter from "@/hooks/useApiaryFilter";

export const Route = createFileRoute("/_authed/varroa")({
  head: () => ({ meta: [{ title: "Varroa · Apiario" }] }),
  component: VarroaPage,
});

function VarroaPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();
  const apiaryFilter = useApiaryFilter();

  const { data: checks = [], isLoading } = useQuery({
    queryKey: ["varroa-checks"],
    queryFn: async () => {
      const page = await base44.entities.VarroaCheck.list({ sort: "-date", limit: 200 });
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
  const visible = apiaryFilter
    ? checks.filter((check) => hiveByCode.get(check.hiveCode)?.location === apiaryFilter)
    : checks;

  // Último monitoreo de cada colmena: es el que decide si hay que tratar.
  const latest = useMemo(() => {
    const map = new Map();
    visible.forEach((check) => {
      if (!map.has(check.hiveCode)) map.set(check.hiveCode, check);
    });
    return [...map.values()];
  }, [visible]);

  const overThreshold = latest.filter(
    (check) => (varroaPercent(check) ?? 0) > (check.threshold ?? UMBRAL_VARROA)
  );
  const average = latest.length
    ? Math.round((latest.reduce((sum, check) => sum + (varroaPercent(check) ?? 0), 0) / latest.length) * 10) / 10
    : 0;

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.VarroaCheck, id, "Varroa"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["varroa-checks"] });
      toast.success("Monitoreo eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el monitoreo"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (check) => {
    setEditing(check);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Varroa"
        description="Monitoreo de Varroa destructor: ácaros por cada 100 abejas, umbral de tratamiento y evolución de cada colmena."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo monitoreo
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Monitoreos" value={visible.length} hint="Registros del periodo" icon={Activity} />
        <StatCard
          label="Sobre umbral"
          value={overThreshold.length}
          hint={`Umbral ${UMBRAL_VARROA} %`}
          icon={ShieldAlert}
          tone={overThreshold.length ? "red" : "green"}
        />
        <StatCard label="Promedio actual" value={average} unit="%" hint="Último dato por colmena" icon={Activity} tone="honey" />
        <StatCard label="Colmenas monitoreadas" value={latest.length} hint="Con al menos un conteo" icon={Activity} tone="slate" />
      </div>

      {overThreshold.length > 0 && (
        <div className="mt-4 rounded-xl border border-warning-border bg-warning-soft px-4 py-3">
          <p className="text-[12px] font-semibold text-warning">
            {overThreshold.length} colmena(s) por encima del umbral: {overThreshold.map((check) => check.hiveCode).join(", ")}
          </p>
          <p className="mt-0.5 text-[11.5px] text-warning/90">
            Conviene programar un tratamiento y repetir el conteo 7 días después de aplicarlo.
          </p>
        </div>
      )}

      <div className="panel mt-4 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="Todavía no hay monitoreos de varroa"
            description="Cuenta los ácaros de una muestra de 300 abejas por colmena. Con ese dato el sistema calcula la infestación y avisa cuándo conviene tratar."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo monitoreo
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Colmena", "Método", "Abejas", "Ácaros", "Varroa", "Umbral", "Estado", ""].map((head, index) => (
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
                {visible.map((check) => {
                  const percent = varroaPercent(check);
                  const threshold = check.threshold ?? UMBRAL_VARROA;
                  const level = varroaLevel(percent, threshold);
                  return (
                    <tr
                      key={check.id}
                      className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                    >
                      <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(check.date)}</td>
                      <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{check.hiveCode}</td>
                      <td className="px-5 py-3 text-[12.5px] text-foreground/80">
                        {VARROA_METHOD[check.method]?.label ?? check.method ?? "—"}
                      </td>
                      <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{check.beesCount ?? "—"}</td>
                      <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{check.mitesCount ?? "—"}</td>
                      <td className="num px-5 py-3 text-[13px] font-bold text-foreground">
                        {percent == null ? "—" : `${percent} %`}
                      </td>
                      <td className="num px-5 py-3 text-[12.5px] text-muted-foreground">{threshold} %</td>
                      <td className="px-5 py-3">
                        <StatusBadge value={level} map={VARROA_LEVEL} />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <ViewRecordButton
                            title={`Monitoreo · ${check.hiveCode}`}
                            description={fmtDate(check.date)}
                            rows={[
                              { label: "Colmena", value: check.hiveCode },
                              { label: "Fecha", value: fmtDate(check.date) },
                              { label: "Método", value: VARROA_METHOD[check.method]?.label ?? check.method },
                              { label: "Abejas muestreadas", value: check.beesCount },
                              { label: "Ácaros contados", value: check.mitesCount },
                              { label: "Infestación", value: percent == null ? "" : `${percent} %` },
                              { label: "Umbral", value: `${threshold} %` },
                              { label: "Estado", value: VARROA_LEVEL[level]?.label },
                              { label: "Responsable", value: check.technician },
                              { label: "Notas", value: check.notes },
                            ]}
                          />
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(check)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground"
                            onClick={() => setDeleting(check)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`¿Eliminar el monitoreo de ${deleting?.hiveCode ?? ""}?`}
        description="Se eliminará el conteo de varroa. La colmena y sus tratamientos no cambian."
        busy={remove.isPending}
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <VarroaFormDialog open={dialogOpen} onOpenChange={setDialogOpen} check={editing} />
    </>
  );
}