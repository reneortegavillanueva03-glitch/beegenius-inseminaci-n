import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import OrderFormDialog from "@/components/pedidos/OrderFormDialog";
import QueenCoverage from "@/components/pedidos/QueenCoverage";
import { Button } from "@/components/ui/button";
import { QUEEN_ORDER_STATUS, fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/pedidos")({
  head: () => ({ meta: [{ title: "Pedidos de reinas · Apiario" }] }),
  component: OrdersPage,
});

function OrdersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["queen-orders"],
    queryFn: async () => {
      const page = await base44.entities.QueenOrder.list({ sort: "-created_date", limit: 200 });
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
    mutationFn: (id) => deleteWithAudit(base44.entities.QueenOrder, id, "Pedidos"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queen-orders"] });
      toast.success("Pedido eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el pedido"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (order) => {
    setEditing(order);
    setDialogOpen(true);
  };

  const pending = orders.filter((order) => order.status === "pendiente");
  const committed = orders
    .filter((order) => ["pendiente", "reservado"].includes(order.status))
    .reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);
  const available = queens.filter(
    (queen) => queen.status === "en_postura" && !queen.hiveCode && !queen.nucCode
  ).length;
  const suggestedCode = `APN-PED-${String(orders.length + 1).padStart(2, "0")}`;

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Pedidos de reinas"
        description="Lo comprometido frente a lo disponible: reinas en postura sin colmena ni núcleo asignado."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nuevo pedido
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Pedidos pendientes</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{pending.length}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Sin reservar ni entregar</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Reinas comprometidas</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{committed}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Pendientes y reservadas</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Disponibles en postura</p>
          <p
            className={`num mt-2 font-heading text-[24px] font-extrabold tracking-tight ${
              available < committed ? "text-destructive" : "text-foreground"
            }`}
          >
            {available}
          </p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            {available < committed ? "Faltan reinas para cubrir los pedidos" : "Suficientes para los pedidos abiertos"}
          </p>
        </div>
      </div>

      <QueenCoverage orders={orders} queens={queens} />

      <div className="panel mt-4 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Todavía no hay pedidos"
            description="Registra los pedidos de tus clientes para saber cuántas reinas tienes comprometidas y cuántas libres."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo pedido
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Código", "Cliente", "Contacto", "Línea", "Reinas", "Entrega", "Estado", ""].map((head, index) => (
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
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{order.code}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{order.customer}</td>
                    <td className="px-5 py-3 text-[12px] text-muted-foreground">{order.contact || "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{order.line || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground/80">
                      {order.quantity ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(order.deliveryDate)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={order.status} map={QUEEN_ORDER_STATUS} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(order)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(order)}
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
        title={`¿Eliminar el pedido ${deleting?.code ?? ""}?`}
        description="Se eliminará el pedido. Las reinas registradas no cambian."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <OrderFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        order={editing}
        suggestedCode={suggestedCode}
      />
    </>
  );
}