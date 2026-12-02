import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import FinanceFormDialog from "@/components/finanzas/FinanceFormDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FINANCE_CATEGORY, FINANCE_KIND, fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/finanzas")({
  head: () => ({ meta: [{ title: "Finanzas · Apiario" }] }),
  component: FinancePage,
});

const money = (value) => `S/ ${Number(value ?? 0).toLocaleString("es-PE", { maximumFractionDigits: 0 })}`;

function FinancePage() {
  const currentYear = new Date().getFullYear();
  const years = [0, 1, 2, 3, 4].map((offset) => String(currentYear - offset));
  const [year, setYear] = useState(String(currentYear));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["finance", year],
    queryFn: async () => {
      const page = await base44.entities.FinanceRecord.filter(
        { date: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } },
        { sort: "-date", limit: 300 }
      );
      return page.items;
    },
  });

  // Producción y ventas de la temporada, para leer la rentabilidad junto al rendimiento
  const { data: harvests = [] } = useQuery({
    queryKey: ["harvests", year],
    queryFn: async () => {
      const page = await base44.entities.Harvest.filter(
        { date: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } },
        { limit: 300 }
      );
      return page.items;
    },
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["queen-orders", year],
    queryFn: async () => {
      const page = await base44.entities.QueenOrder.filter(
        { status: "entregado", deliveryDate: { $gte: `${year}-01-01`, $lte: `${year}-12-31` } },
        { limit: 300 }
      );
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.FinanceRecord, id, "Finanzas"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance"] });
      toast.success("Movimiento eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el movimiento"),
  });

  const totals = useMemo(() => {
    const income = records.filter((item) => item.kind === "ingreso").reduce((sum, item) => sum + Number(item.amount ?? 0), 0);
    const cost = records.filter((item) => item.kind === "egreso").reduce((sum, item) => sum + Number(item.amount ?? 0), 0);
    return { income, cost, margin: income - cost, rate: income ? Math.round(((income - cost) / income) * 100) : 0 };
  }, [records]);

  const byLine = useMemo(() => {
    const map = new Map();
    const rowFor = (line) => {
      if (!map.has(line)) map.set(line, { line, income: 0, cost: 0, sold: 0, honey: 0 });
      return map.get(line);
    };
    records.forEach((item) => {
      const row = rowFor(item.line || "Sin línea");
      if (item.kind === "ingreso") row.income += Number(item.amount ?? 0);
      else row.cost += Number(item.amount ?? 0);
    });
    orders.forEach((item) => {
      rowFor(item.line || "Sin línea").sold += Number(item.quantity ?? 0);
    });
    harvests.forEach((item) => {
      rowFor(item.line || "Sin línea").honey += Number(item.kg ?? 0);
    });
    return [...map.values()]
      .filter((row) => row.income || row.cost || row.sold || row.honey)
      .sort((a, b) => b.income - b.cost - (a.income - a.cost))
      .slice(0, 8);
  }, [records, orders, harvests]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Comercial"
        title="Finanzas"
        description="Ingresos por venta de reinas y miel, costos de insumos y margen real por temporada y por línea."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={openNew}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo movimiento
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Ingresos" value={money(totals.income)} hint={`Temporada ${year}`} icon={Wallet} tone="green" />
        <StatCard label="Costos" value={money(totals.cost)} hint="Insumos, equipo y mano de obra" icon={Wallet} tone="slate" />
        <StatCard label="Margen" value={money(totals.margin)} hint="Ingresos menos costos" icon={Wallet} tone="honey" />
        <StatCard label="Rentabilidad" value={totals.rate} unit="%" hint="Sobre los ingresos" icon={Wallet} tone="honey" />
      </div>

      {byLine.length > 0 && (
        <div className="panel mt-4 overflow-hidden">
          <div className="border-b px-5 py-4">
            <h2 className="font-heading text-[15px] font-bold tracking-tight">Rentabilidad por línea</h2>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Reinas entregadas, miel cosechada y margen de cada línea en la temporada {year}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Línea", "Reinas vendidas", "Miel (kg)", "Ingresos", "Costos", "Margen"].map((head) => (
                    <th
                      key={head}
                      className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {byLine.map((row) => (
                  <tr key={row.line} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3 text-[12.5px] font-medium">{row.line}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{row.sold || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {row.honey ? row.honey.toLocaleString("es-PE", { maximumFractionDigits: 1 }) : "—"}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px]">{money(row.income)}</td>
                    <td className="num px-5 py-3 text-[12.5px]">{money(row.cost)}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold">
                      <span className={row.income - row.cost >= 0 ? "text-[hsl(155_45%_26%)]" : "text-destructive"}>
                        {money(row.income - row.cost)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="panel mt-4 overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={`Sin movimientos en ${year}`}
            description="Registra las ventas de reinas y miel, y los costos de insumos o equipo, para ver el margen real."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo movimiento
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Fecha", "Tipo", "Concepto", "Línea", "Detalle", "Importe", ""].map((head, index) => (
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
                {records.map((item) => (
                  <tr key={item.id} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{fmtDate(item.date)}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          FINANCE_KIND[item.kind]?.className ?? "bg-secondary text-foreground/70"
                        }`}
                      >
                        {FINANCE_KIND[item.kind]?.label ?? item.kind}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[12.5px]">{FINANCE_CATEGORY[item.category]?.label ?? item.category ?? "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{item.line || "—"}</td>
                    <td className="px-5 py-3 text-[12px] text-muted-foreground">
                      {item.description || item.reference || "—"}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold">
                      <span className={item.kind === "ingreso" ? "text-[hsl(155_45%_26%)]" : "text-destructive"}>
                        {item.kind === "ingreso" ? "+" : "−"} {money(item.amount)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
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
        title="¿Eliminar el movimiento?"
        description="Se quitará del cálculo de ingresos, costos y margen de la temporada."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <FinanceFormDialog open={dialogOpen} onOpenChange={setDialogOpen} record={editing} />
    </>
  );
}