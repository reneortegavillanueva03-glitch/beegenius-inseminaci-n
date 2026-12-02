import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Bell, CalendarClock, Crown, Package, Pill, ShoppingCart } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { fmtDate } from "@/lib/labels";

const limaToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

const shift = (iso, days) => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export default function TaskAlerts() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const today = limaToday();
  const weekAhead = shift(today, 7);
  const doseLimit = shift(today, 3);

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", "alerts"],
    queryFn: async () => {
      const page = await base44.entities.Task.filter({ done: false }, { sort: "dueDate", limit: 100 });
      return page.items;
    },
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ["inventory", "alerts"],
    queryFn: async () => {
      const page = await base44.entities.InventoryItem.list({ sort: "name", limit: 200 });
      return page.items.filter((item) => Number(item.stock ?? 0) <= Number(item.minStock ?? 0));
    },
  });

  const { data: doses = [] } = useQuery({
    queryKey: ["treatments", "alerts"],
    queryFn: async () => {
      const page = await base44.entities.Treatment.list({ sort: "nextDate", limit: 200 });
      return page.items.filter(
        (item) => item.nextDate && item.nextDate <= shift(limaToday(), 3) && item.status !== "completado"
      );
    },
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["queen-orders", "alerts"],
    queryFn: async () => {
      const page = await base44.entities.QueenOrder.list({ sort: "deliveryDate", limit: 200 });
      const week = shift(limaToday(), 7);
      return page.items.filter(
        (item) =>
          item.deliveryDate &&
          item.deliveryDate <= week &&
          (item.status === "pendiente" || item.status === "reservado")
      );
    },
  });

  const { data: waitingQueens = [] } = useQuery({
    queryKey: ["queens", "alerts"],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({ status: "inseminada" }, { sort: "-inseminationDate", limit: 200 });
      return page.items.filter(
        (item) => !item.layingDate && item.inseminationDate && item.inseminationDate <= shift(limaToday(), -21)
      );
    },
  });

  const overdue = tasks.filter((task) => task.dueDate && task.dueDate < today);
  const dueToday = tasks.filter((task) => task.dueDate === today);
  const soon = tasks.filter((task) => task.dueDate && task.dueDate > today && task.dueDate <= weekAhead);
  const urgent = overdue.length + dueToday.length + lowStock.length + doses.length;

  const row = (key, title, detail, to, tone) => (
    <li key={key}>
      <button
        onClick={() => navigate({ to })}
        className="flex w-full items-start gap-2.5 px-3 py-2 text-left transition-colors hover:bg-secondary"
      >
        <span
          className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
            tone === "danger" ? "bg-destructive" : tone === "warning" ? "bg-primary" : "bg-muted-foreground/50"
          }`}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[12.5px] font-medium text-foreground">{title}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{detail}</span>
        </span>
      </button>
    </li>
  );

  const group = (label, icon, items) =>
    items.length > 0 && (
      <>
        <p className="flex items-center gap-1.5 px-3 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {icon}
          {label}
        </p>
        <ul>{items}</ul>
      </>
    );

  return (
    <DropdownMenu onOpenChange={(open) => open && queryClient.invalidateQueries()}>
      <DropdownMenuTrigger
        className="relative rounded-full border border-border bg-card p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        aria-label="Centro de alertas"
      >
        <Bell className="h-4 w-4" />
        {urgent > 0 && (
          <span className="num absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
            {urgent}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-80 overflow-y-auto p-0">
        <div className="border-b border-border px-3 py-2.5">
          <p className="font-heading text-[12.5px] font-bold tracking-tight">Centro de alertas</p>
          <p className="text-[11px] text-muted-foreground">
            {urgent === 0
              ? "Sin pendientes urgentes en el apiario"
              : `${urgent} punto${urgent === 1 ? "" : "s"} requiere${urgent === 1 ? "" : "n"} atención`}
          </p>
        </div>

        {group(
          "Tareas vencidas",
          <AlertTriangle className="h-3 w-3" />,
          overdue.map((task) =>
            row(`t-${task.id}`, task.title, `${task.queenCode ? `${task.queenCode} · ` : ""}${fmtDate(task.dueDate)}`, "/tareas", "danger")
          )
        )}

        {group(
          "Tareas para hoy",
          <CalendarClock className="h-3 w-3" />,
          dueToday.map((task) => row(`h-${task.id}`, task.title, task.queenCode || "Hoy", "/tareas", "warning"))
        )}

        {group(
          "Insumos bajo mínimo",
          <Package className="h-3 w-3" />,
          lowStock.map((item) =>
            row(
              `i-${item.id}`,
              item.name,
              `${Number(item.stock ?? 0)} ${item.unit || "unidades"} · mínimo ${Number(item.minStock ?? 0)}`,
              "/inventario",
              "danger"
            )
          )
        )}

        {group(
          "Dosis pendientes",
          <Pill className="h-3 w-3" />,
          doses.map((item) =>
            row(
              `d-${item.id}`,
              `${item.product || item.code} · ${item.target || "sin colmena"}`,
              `Próxima aplicación ${fmtDate(item.nextDate)}`,
              "/tratamientos",
              item.nextDate < today ? "danger" : "warning"
            )
          )
        )}

        {group(
          "Pedidos por entregar",
          <ShoppingCart className="h-3 w-3" />,
          orders.map((item) =>
            row(
              `p-${item.id}`,
              `${item.code} · ${item.customer}`,
              `${item.quantity} reinas · ${fmtDate(item.deliveryDate)}`,
              "/pedidos",
              item.deliveryDate < today ? "danger" : "warning"
            )
          )
        )}

        {group(
          "Reinas sin postura",
          <Crown className="h-3 w-3" />,
          waitingQueens.map((item) =>
            row(
              `q-${item.id}`,
              item.code,
              `Inseminada el ${fmtDate(item.inseminationDate)} sin inicio de postura`,
              "/reinas",
              "warning"
            )
          )
        )}

        {group(
          "Tareas próximas",
          <CalendarClock className="h-3 w-3" />,
          soon.map((task) => row(`s-${task.id}`, task.title, fmtDate(task.dueDate), "/tareas", "muted"))
        )}

        {urgent === 0 && soon.length === 0 && orders.length === 0 && waitingQueens.length === 0 && (
          <p className="px-3 py-4 text-[12px] text-muted-foreground">Todo en orden por ahora.</p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}