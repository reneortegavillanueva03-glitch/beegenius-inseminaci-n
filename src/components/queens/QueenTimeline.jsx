import { CalendarClock, FlaskConical, Egg, ClipboardCheck, Crown } from "lucide-react";
import { fmtDate } from "@/lib/labels";

const ICONS = {
  hito: Crown,
  inseminacion: FlaskConical,
  revision: ClipboardCheck,
  tarea: CalendarClock,
  postura: Egg,
};

// Cronología completa de la reina: hitos del ciclo, inseminaciones, revisiones y tareas.
export default function QueenTimeline({ queen, inseminations = [], followUps = [], tasks = [] }) {
  const events = [];

  const milestone = (date, title, detail) => {
    if (date) events.push({ date, title, detail, kind: "hito" });
  };
  milestone(queen.graftDate, "Traslarve", "Transferencia de larvas a celdas reales");
  milestone(queen.cageDate, "Enjaulado", "La reina entra en jaula de transporte");
  milestone(queen.emergenceDate, "Nacimiento", "La reina emerge de la celda");
  milestone(queen.inseminationDate, "Inseminación registrada", "Fecha de inseminación en la ficha");
  milestone(queen.layingDate, "Inicio de postura", "Primera puesta de huevos");

  inseminations.forEach((item) => {
    events.push({
      date: item.date,
      kind: "inseminacion",
      title: `Inseminación con ${item.droneCode || "lote sin código"}`,
      detail: [item.droneLine ? `Línea ${item.droneLine}` : "", item.result].filter(Boolean).join(" · "),
    });
  });

  followUps.forEach((item) => {
    events.push({
      date: item.date,
      kind: "revision",
      title: `Revisión día ${item.day}`,
      detail: [item.accepted ? "Aceptada" : "No aceptada", item.laying, item.eggs ? `${item.eggs} huevos` : ""]
        .filter(Boolean)
        .join(" · "),
    });
  });

  tasks.forEach((item) => {
    events.push({
      date: item.dueDate,
      kind: "tarea",
      title: item.title,
      detail: item.done ? "Completada" : "Pendiente",
    });
  });

  const ordered = events
    .filter((item) => item.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="border-b px-5 py-4">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Cronología de la reina</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Hitos del ciclo, inseminaciones, revisiones y tareas en orden
        </p>
      </div>
      {ordered.length === 0 ? (
        <p className="px-5 py-6 text-[12.5px] text-muted-foreground">Aún no hay eventos con fecha para esta reina.</p>
      ) : (
        <ol className="px-5 py-4">
          {ordered.map((item, index) => {
            const Icon = ICONS[item.kind] ?? Crown;
            return (
              <li key={`${item.kind}-${item.date}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
                <span className="relative flex flex-col items-center">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-secondary text-foreground/70">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {index < ordered.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
                </span>
                <div className="min-w-0 pb-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <p className="text-[12.5px] font-semibold text-foreground">{item.title}</p>
                    <span className="text-[11px] text-muted-foreground">{fmtDate(item.date)}</span>
                  </div>
                  {item.detail && <p className="mt-0.5 text-[11.5px] text-muted-foreground">{item.detail}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}