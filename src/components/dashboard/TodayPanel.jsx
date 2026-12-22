import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Activity, AlertTriangle, ArrowRight, Bug, CheckCircle2, Crown, ListChecks, Pill, ShoppingCart, Syringe } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { needsReplacement } from "@/lib/queenMarking";
import { varroaPercent } from "@/lib/varroa";

const VARROA_LIMIT = 3;

const daysSince = (value) => {
  if (!value) return null;
  const start = new Date(`${value}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  return Math.floor((Date.now() - start.getTime()) / 86400000);
};

const addDays = (value, days) => {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export default function TodayPanel() {
  const today = new Date().toISOString().slice(0, 10);

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ["today-alerts", today],
    queryFn: async () => {
      const [dronesPage, queensPage, pendingIns, tasksPage, ordersPage, varroaPage, treatmentsPage] =
        await Promise.all([
          base44.entities.Drone.list({ sort: "code", limit: 300 }),
          base44.entities.Queen.list({ sort: "code", limit: 500 }),
          base44.entities.Insemination.count({ result: "pendiente" }),
          base44.entities.Task.filter({ done: false }, { sort: "dueDate", limit: 200 }),
          base44.entities.QueenOrder.list({ sort: "-created_date", limit: 200 }),
          base44.entities.VarroaCheck.list({ sort: "-date", limit: 300 }),
          base44.entities.Treatment.list({ sort: "-date", limit: 200 }),
        ]);

      const drones = dronesPage.items;
      const queens = queensPage.items;
      const list = [];

      const viableDrones = drones.filter((drone) => {
        const age = daysSince(drone.emergenceDate);
        return drone.status === "disponible" && age != null && age >= 15 && age <= 40;
      }).length;
      if (viableDrones === 0) {
        list.push({
          tone: "red",
          icon: Bug,
          title: "Sin zánganos viables",
          detail: "Ningún lote está en la ventana de 15 a 40 días de edad.",
          to: "/zanganos",
        });
      }

      const replacements = queens.filter((queen) => needsReplacement(queen)).length;
      if (replacements > 0) {
        list.push({
          tone: "amber",
          icon: Crown,
          title: `${replacements} ${replacements === 1 ? "reina cumple" : "reinas cumplen"} dos temporadas`,
          detail: "Programa el reemplazo antes de que caiga la postura.",
          to: "/reinas",
        });
      }

      if (pendingIns > 0) {
        list.push({
          tone: "blue",
          icon: Syringe,
          title: `${pendingIns} ${pendingIns === 1 ? "inseminación" : "inseminaciones"} sin resultado`,
          detail: "Confirma aceptación y postura en las revisiones.",
          to: "/inseminaciones",
        });
      }

      const overdue = tasksPage.items.filter((task) => task.dueDate && task.dueDate < today).length;
      if (overdue > 0) {
        list.push({
          tone: "red",
          icon: ListChecks,
          title: `${overdue} ${overdue === 1 ? "tarea vencida" : "tareas vencidas"}`,
          detail: "Trabajo de campo pendiente con fecha pasada.",
          to: "/tareas",
        });
      }

      const freeQueens = queens.filter(
        (queen) => queen.status === "en_postura" && !queen.hiveCode && !queen.nucCode
      ).length;
      const committed = ordersPage.items
        .filter((order) => ["pendiente", "reservado"].includes(order.status))
        .reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);
      if (committed > freeQueens) {
        list.push({
          tone: "amber",
          icon: ShoppingCart,
          title: "Pedidos sin reinas suficientes",
          detail: `${committed} comprometidas frente a ${freeQueens} disponibles en postura.`,
          to: "/pedidos",
        });
      }

      const latestByHive = new Map();
      varroaPage.items.forEach((check) => {
        const previous = latestByHive.get(check.hiveCode);
        if (!previous || String(check.date) > String(previous.date)) latestByHive.set(check.hiveCode, check);
      });
      const highVarroa = [...latestByHive.values()].filter((check) => {
        const percent = varroaPercent(check) ?? check.percent;
        return percent != null && Number(percent) >= VARROA_LIMIT;
      }).length;
      if (highVarroa > 0) {
        list.push({
          tone: "red",
          icon: Activity,
          title: `${highVarroa} ${highVarroa === 1 ? "colmena supera" : "colmenas superan"} el umbral de varroa`,
          detail: `Último monitoreo por encima del ${VARROA_LIMIT} %.`,
          to: "/varroa",
        });
      }

      const inWithdrawal = treatmentsPage.items.filter((treatment) => {
        const days = Number(treatment.withdrawalDays);
        if (!treatment.date || !days) return false;
        return treatment.date <= today && addDays(treatment.date, days) >= today;
      }).length;
      if (inWithdrawal > 0) {
        list.push({
          tone: "amber",
          icon: Pill,
          title: `${inWithdrawal} ${inWithdrawal === 1 ? "tratamiento" : "tratamientos"} en periodo de carencia`,
          detail: "No coseches miel de esas colmenas todavía.",
          to: "/tratamientos",
        });
      }

      return list;
    },
  });

  const toneClass = {
    red: "bg-danger-soft text-danger",
    amber: "bg-honey-soft text-honey-ink",
    blue: "bg-info-soft text-info",
  };

  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[15px] font-bold tracking-tight">Atención hoy</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">Lo que exige una decisión en el apiario</p>
        </div>
        <span className="num rounded-lg bg-secondary px-2 py-1 text-[11px] font-semibold text-muted-foreground">
          {alerts.length}
        </span>
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-10 animate-pulse rounded-lg bg-secondary/70" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-success-soft px-3.5 py-3 text-[12.5px] text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Sin alertas: el programa está al día.
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {alerts.map((alert) => {
            const Icon = alert.icon;
            return (
              <li key={alert.title}>
                <Link
                  to={alert.to}
                  className="group flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-secondary/60"
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${toneClass[alert.tone]}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold text-foreground">{alert.title}</span>
                    <span className="mt-0.5 block text-[11.5px] leading-relaxed text-muted-foreground">
                      {alert.detail}
                    </span>
                  </span>
                  <ArrowRight className="mt-1.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && alerts.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <AlertTriangle className="h-3 w-3" />
          Prioriza las alertas en rojo antes de abrir nuevos cruzamientos.
        </p>
      )}
    </div>
  );
}