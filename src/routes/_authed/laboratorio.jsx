import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FlaskConical, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import Co2Timer from "@/components/lab/Co2Timer";
import ReadyQueensPanel from "@/components/lab/ReadyQueensPanel";
import ViableDronesPanel from "@/components/lab/ViableDronesPanel";
import SessionFormDialog from "@/components/lab/SessionFormDialog";
import { Button } from "@/components/ui/button";
import { LAB_SESSION_STATUS, fmtDate } from "@/lib/labels";
import { isQueenReady } from "@/lib/inseminationReadiness";

export const Route = createFileRoute("/_authed/laboratorio")({
  head: () => ({ meta: [{ title: "Laboratorio · Apiario" }] }),
  component: LabPage,
});

function LabPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["lab-sessions"],
    queryFn: async () => {
      const page = await base44.entities.LabSession.list({ sort: "-date", limit: 100 });
      return page.items;
    },
  });

  const { data: inseminations = [] } = useQuery({
    queryKey: ["inseminations", "lab"],
    queryFn: async () => {
      const page = await base44.entities.Insemination.list({ sort: "-date", limit: 300 });
      return page.items;
    },
  });

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 300 });
      return page.items;
    },
  });

  const { data: drones = [] } = useQuery({
    queryKey: ["drones"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (session) => deleteWithAudit(base44.entities.LabSession, session.id, "Laboratorio"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lab-sessions"] });
      toast.success("Sesión eliminada");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la sesión"),
  });

  const done = inseminations.filter((item) => item.result !== "pendiente");
  const accepted = done.filter((item) => item.result === "aceptada").length;
  const acceptanceRate = done.length ? Math.round((accepted / done.length) * 100) : 0;
  const waste = inseminations.reduce((sum, item) => sum + Number(item.semenWaste ?? 0), 0);
  const costs = inseminations.map((item) => Number(item.cost ?? 0)).filter((value) => value > 0);
  const avgCost = costs.length ? costs.reduce((sum, value) => sum + value, 0) / costs.length : 0;
  const readyQueens = queens.filter(isQueenReady).length;

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (session) => {
    setEditing(session);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Laboratorio"
        description="Sesiones de inseminación, condiciones de trabajo, insumos consumidos y control de calidad."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva sesión
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Aceptación" value={acceptanceRate} unit="%" hint={`${accepted} de ${done.length} con resultado`} icon={FlaskConical} tone="green" />
        <StatCard label="Reinas listas" value={readyQueens} hint="Vírgenes de 5 a 8 días" icon={FlaskConical} tone="honey" />
        <StatCard label="Merma de semen" value={`${Math.round(waste * 10) / 10} µl`} hint="Perdido en las maniobras" icon={FlaskConical} tone="slate" />
        <StatCard label="Costo medio" value={`S/ ${Math.round(avgCost * 100) / 100}`} hint="Insumos por reina" icon={FlaskConical} tone="slate" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Co2Timer />
        <ReadyQueensPanel queens={queens} />
        <ViableDronesPanel drones={drones} />
      </div>

      <div className="panel mt-4 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div>
            <h2 className="font-heading text-[15px] font-bold tracking-tight">Sesiones de laboratorio</h2>
            <p className="text-[11.5px] text-muted-foreground">Condiciones, equipo e insumos de cada jornada</p>
          </div>
          <span className="num text-[12px] text-muted-foreground">{sessions.length} sesiones</span>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="Sin sesiones registradas"
            description="Registra la primera jornada de laboratorio para controlar condiciones e insumos."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nueva sesión
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Código", "Fecha", "Técnico", "Reinas", "Insumos", "Estado", ""].map((head, index) => (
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
                {sessions.map((session) => (
                  <tr key={session.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{session.code}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{fmtDate(session.date)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{session.technician || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-muted-foreground">
                      {session.queensInseminated ?? 0}/{session.queensPlanned ?? 0}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-muted-foreground">
                      {(session.supplies ?? []).length}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge value={session.status} map={LAB_SESSION_STATUS} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(session)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(session)}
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
        title={`¿Eliminar la sesión ${deleting?.code ?? ""}?`}
        description="Se eliminará el registro de la sesión. Los insumos ya descontados del inventario no se reponen automáticamente."
        busy={remove.isPending}
        onConfirm={() => remove.mutate(deleting)}
      />

      <SessionFormDialog open={dialogOpen} onOpenChange={setDialogOpen} session={editing} />
    </>
  );
}