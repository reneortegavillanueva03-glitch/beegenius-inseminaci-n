import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import { fmtDate } from "@/lib/labels";
import { isDroneViable } from "@/lib/droneViability";
import { withdrawalEnd } from "@/lib/treatmentEfficacy";

export const Route = createFileRoute("/_authed/calendario")({
  head: () => ({ meta: [{ title: "Agenda de campo · Apiario" }] }),
  component: FieldAgendaPage,
});

const DAY = 86400000;
const todayISO = () => new Date().toISOString().slice(0, 10);
const parse = (value) => new Date(`${value}T00:00:00`);
const addDays = (value, days) => new Date(parse(value).getTime() + days * DAY).toISOString().slice(0, 10);
const diffDays = (value) => Math.round((parse(value) - parse(todayISO())) / DAY);
const ageDays = (value) => Math.round((parse(todayISO()) - parse(value)) / DAY);

function relativeLabel(date) {
  const diff = diffDays(date);
  if (diff < 0) return `Vencida hace ${Math.abs(diff)} d`;
  if (diff === 0) return "Para hoy";
  return `En ${diff} d`;
}

function relativeClass(date) {
  const diff = diffDays(date);
  if (diff < 0) return "text-destructive";
  if (diff <= 1) return "text-[hsl(32_70%_28%)]";
  return "text-muted-foreground";
}

function Panel({ title, hint, children }) {
  return (
    <div className="panel p-5">
      <h2 className="font-heading text-[15px] font-bold tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Empty({ text }) {
  return <p className="text-[12.5px] leading-relaxed text-muted-foreground">{text}</p>;
}

function FieldAgendaPage() {
  const { data: inseminations = [] } = useQuery({
    queryKey: ["inseminations", "agenda"],
    queryFn: async () => {
      const page = await base44.entities.Insemination.list({ sort: "-date", limit: 120 });
      return page.items;
    },
  });

  const { data: followUps = [] } = useQuery({
    queryKey: ["followups", "agenda"],
    queryFn: async () => {
      const page = await base44.entities.FollowUp.list({ sort: "-date", limit: 400 });
      return page.items;
    },
  });

  const { data: drones = [] } = useQuery({
    queryKey: ["drones", "agenda"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: treatments = [] } = useQuery({
    queryKey: ["treatments", "agenda"],
    queryFn: async () => {
      const page = await base44.entities.Treatment.list({ sort: "-date", limit: 300 });
      return page.items;
    },
  });

  // Revisiones de aceptación y postura a 3, 7 y 14 días de cada inseminación
  const pendingReviews = inseminations
    .flatMap((insemination) => {
      if (!insemination.date) return [];
      return [3, 7, 14].map((day) => {
        const dueDate = addDays(insemination.date, day);
        const done = followUps.some(
          (followUp) =>
            Number(followUp.day) === day &&
            (followUp.queenCode === insemination.queenCode ||
              (followUp.queenId && followUp.queenId === insemination.queenId))
        );
        return { queenCode: insemination.queenCode, day, dueDate, done };
      });
    })
    .filter((item) => !item.done && diffDays(item.dueDate) >= -14 && diffDays(item.dueDate) <= 21)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const fertileLots = drones
    .filter((drone) => drone.status !== "descartado" && isDroneViable(drone.emergenceDate))
    .map((drone) => ({ drone, age: ageDays(drone.emergenceDate), left: 40 - ageDays(drone.emergenceDate) }))
    .sort((a, b) => a.left - b.left);

  const withdrawal = treatments
    .map((treatment) => ({ treatment, end: withdrawalEnd(treatment) }))
    .filter((item) => item.end && item.end >= todayISO() && item.treatment.status !== "suspendido")
    .sort((a, b) => a.end.localeCompare(b.end));

  const nextApplications = treatments
    .filter((treatment) => treatment.nextDate && treatment.nextDate >= todayISO() && treatment.status !== "suspendido")
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate));

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Agenda de campo"
        description="Lo que la biología de la abeja impone: revisiones a 3, 7 y 14 días, ventana fértil de zánganos y carencias de tratamiento."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Revisiones post-inseminación"
          hint="A los 3, 7 y 14 días se confirma aceptación y postura. Se marcan hechas al registrar la revisión en la ficha de la reina."
        >
          {pendingReviews.length === 0 ? (
            <Empty text="Sin revisiones pendientes para las inseminaciones recientes." />
          ) : (
            <ul className="space-y-2">
              {pendingReviews.map((item) => (
                <li
                  key={`${item.queenCode}-${item.day}-${item.dueDate}`}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-secondary/40 px-3 py-2 text-[12px]"
                >
                  <span className="min-w-0">
                    <span className="num font-semibold text-foreground">{item.queenCode}</span>
                    <span className="text-muted-foreground"> · día {item.day}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="num text-[11px] text-muted-foreground">{fmtDate(item.dueDate)}</span>
                    <span className={`text-[11px] font-semibold ${relativeClass(item.dueDate)}`}>
                      {relativeLabel(item.dueDate)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Zánganos en ventana fértil"
          hint="Solo entre 15 y 40 días desde el nacimiento el zángano es apto para colecta de semen."
        >
          {fertileLots.length === 0 ? (
            <Empty text="Ningún lote está en ventana fértil ahora mismo. Programa el nacimiento de zánganos con antelación." />
          ) : (
            <ul className="space-y-2">
              {fertileLots.map((item) => (
                <li
                  key={item.drone.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-secondary/40 px-3 py-2 text-[12px]"
                >
                  <span className="min-w-0 truncate">
                    <span className="num font-semibold text-foreground">{item.drone.code}</span>
                    <span className="text-muted-foreground"> · {item.drone.line || "sin línea"}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {item.age} d ·{" "}
                    <span className={item.left <= 5 ? "font-semibold text-destructive" : "font-semibold text-foreground/80"}>
                      {item.left} d de ventana
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title="Carencia de tratamientos"
          hint="No se debe cosechar miel hasta que termine la carencia del producto aplicado."
        >
          {withdrawal.length === 0 ? (
            <Empty text="Ninguna colmena está en periodo de carencia." />
          ) : (
            <ul className="space-y-2">
              {withdrawal.map((item) => (
                <li
                  key={item.treatment.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[hsl(40_82%_55%)] bg-[hsl(40_84%_93%)] px-3 py-2 text-[12px] text-[hsl(32_70%_26%)]"
                >
                  <span className="min-w-0 truncate">
                    <span className="num font-semibold">{item.treatment.target || "Sin destino"}</span>
                    <span> · {item.treatment.product || item.treatment.code}</span>
                  </span>
                  <span className="num shrink-0 text-[11px] font-semibold">No cosechar hasta {fmtDate(item.end)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Próximas aplicaciones" hint="Según la fecha programada de cada tratamiento.">
          {nextApplications.length === 0 ? (
            <Empty text="Sin aplicaciones programadas." />
          ) : (
            <ul className="space-y-2">
              {nextApplications.map((treatment) => (
                <li
                  key={treatment.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-secondary/40 px-3 py-2 text-[12px]"
                >
                  <span className="min-w-0 truncate">
                    <span className="num font-semibold text-foreground">{treatment.target || treatment.code}</span>
                    <span className="text-muted-foreground"> · {treatment.product || "sin producto"}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="num text-[11px] text-muted-foreground">{fmtDate(treatment.nextDate)}</span>
                    <span className={`text-[11px] font-semibold ${relativeClass(treatment.nextDate)}`}>
                      {relativeLabel(treatment.nextDate)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="mt-4 text-[12px] text-muted-foreground">
        Las revisiones se registran desde{" "}
        <Link to="/reinas" className="font-medium text-primary hover:underline">
          Reinas
        </Link>{" "}
        y los tratamientos desde{" "}
        <Link to="/tratamientos" className="font-medium text-primary hover:underline">
          Tratamientos
        </Link>
        .
      </p>
    </>
  );
}