import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { History, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authed/actividad")({
  head: () => ({ meta: [{ title: "Actividad del sistema · Apiario" }] }),
  component: ActivityPage,
});

const ACTION = {
  creado: { label: "Creado", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  actualizado: { label: "Actualizado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  eliminado: { label: "Eliminado", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

const fmtStamp = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Lima",
  });
};

function ActivityPage() {
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("todos");
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit-log"],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const page = await base44.entities.AuditLog.list({ sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const eliminar = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await base44.entities.AuditLog.delete(target.id);
      await queryClient.invalidateQueries({ queryKey: ["audit-log"] });
      toast.success("Movimiento eliminado");
      setTarget(null);
    } catch {
      toast.error("No se pudo eliminar el movimiento");
    } finally {
      setBusy(false);
    }
  };

  const modules = [...new Set(logs.map((item) => item.module).filter(Boolean))].sort();
  const term = search.trim().toLowerCase();
  const filtered = logs.filter((item) => {
    if (moduleFilter !== "todos" && item.module !== moduleFilter) return false;
    if (!term) return true;
    return [item.recordCode, item.detail, item.actor]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Actividad del sistema"
        description="Quién registró o modificó cada dato y cuándo: la trazabilidad de los cambios del programa."
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar por código, detalle o usuario"
          className="sm:max-w-xs"
        />
        <Select value={moduleFilter} onValueChange={setModuleFilter}>
          <SelectTrigger className="sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los módulos</SelectItem>
            {modules.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="num self-center text-[12px] text-muted-foreground">{filtered.length} movimientos</span>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={History}
            title="Sin movimientos registrados"
            description="Los cambios que se hagan en los módulos auditados aparecerán aquí con su autor y su fecha."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha y hora", "Módulo", "Registro", "Acción", "Detalle", "Usuario", ""].map((head, index) => (
                    <th
                      key={head || "acciones"}
                      className={`px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                        index === 6 ? "text-right" : ""
                      }`}
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3 text-[12px] text-muted-foreground">{fmtStamp(item.created_date)}</td>
                    <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{item.module}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.recordCode || "—"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          ACTION[item.action]?.className ?? "bg-secondary text-foreground/70"
                        }`}
                      >
                        {ACTION[item.action]?.label ?? item.action}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[12px] text-muted-foreground">{item.detail || "—"}</td>
                    <td className="px-5 py-3 text-[12px] text-foreground/80">{item.actor || "—"}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => setTarget(item)}
                          aria-label="Eliminar movimiento"
                        >
                          <Trash2 className="h-4 w-4" />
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
        open={!!target}
        onOpenChange={(value) => !value && setTarget(null)}
        title="Eliminar movimiento"
        description={`Se eliminará el registro «${target?.recordCode || target?.module || ""}» del historial de actividad. Esta acción no se puede deshacer.`}
        onConfirm={eliminar}
        busy={busy}
      />
    </>
  );
}