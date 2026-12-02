import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Minus, Package, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import InventoryFormDialog from "@/components/inventario/InventoryFormDialog";
import { Button } from "@/components/ui/button";
import { INVENTORY_CATEGORY } from "@/lib/labels";

export const Route = createFileRoute("/_authed/inventario")({
  head: () => ({ meta: [{ title: "Inventario · Apiario" }] }),
  component: InventoryPage,
});

const isLow = (item) => Number(item.stock ?? 0) <= Number(item.minStock ?? 0);

function InventoryPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const page = await base44.entities.InventoryItem.list({ sort: "name", limit: 300 });
      return page.items;
    },
  });

  const adjust = useMutation({
    mutationFn: ({ item, delta }) =>
      base44.entities.InventoryItem.update(item.id, { stock: Math.max(0, Number(item.stock ?? 0) + delta) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["inventory"] }),
    onError: () => toast.error("No se pudo actualizar el stock"),
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.InventoryItem, id, "Inventario"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success("Ítem eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el ítem"),
  });

  const stats = useMemo(
    () => ({
      total: items.length,
      low: items.filter(isLow).length,
      equipment: items.filter((item) => item.category === "equipo").length,
      supplies: items.filter((item) => item.category === "insumo").length,
    }),
    [items]
  );

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Gestión"
        title="Inventario"
        description="Equipos de campo e insumos con su stock disponible y el mínimo para reponer antes de que falten."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo ítem
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Ítems registrados" value={stats.total} hint="Equipos e insumos" icon={Package} tone="slate" />
        <StatCard label="Bajo mínimo" value={stats.low} hint="Necesitan reposición" icon={AlertTriangle} tone="honey" />
        <StatCard label="Equipos" value={stats.equipment} hint="Cajas, cuadros, jaulas" icon={Package} tone="slate" />
        <StatCard label="Insumos" value={stats.supplies} hint="Alimentación y tratamiento" icon={Package} tone="green" />
      </div>

      <div className="panel mt-4 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Todavía no hay ítems en el inventario"
            description="Registra cajas, cuadros, jaulas, alimentación e insumos de tratamiento con su stock mínimo."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo ítem
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Ítem", "Categoría", "Stock", "Mínimo", "Estado", ""].map((head, index) => (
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
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3 text-[12.5px] font-medium">{item.name}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">
                      {INVENTORY_CATEGORY[item.category]?.label ?? item.category ?? "—"}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold">
                      {Number(item.stock ?? 0).toLocaleString("es-PE")} {item.unit || ""}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/70">{Number(item.minStock ?? 0)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isLow(item)
                            ? "bg-destructive/10 text-destructive"
                            : "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]"
                        }`}
                      >
                        {isLow(item) ? "Reponer" : "Suficiente"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          title="Restar una unidad"
                          onClick={() => adjust.mutate({ item, delta: -1 })}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          title="Sumar una unidad"
                          onClick={() => adjust.mutate({ item, delta: 1 })}
                        >
                          <Plus className="h-3.5 w-3.5" />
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
        title={`¿Eliminar ${deleting?.name ?? "el ítem"}?`}
        description="Se quitará del inventario y de los avisos de reposición."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <InventoryFormDialog open={dialogOpen} onOpenChange={setDialogOpen} item={editing} />
    </>
  );
}