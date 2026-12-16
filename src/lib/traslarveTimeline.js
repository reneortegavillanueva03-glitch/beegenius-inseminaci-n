// Fechas del proceso de traslarve: cada hito se calcula sumando días a la fecha del traslarve.
export const TRASLARVE_STEPS = [
  { key: "traslarve", label: "Traslarve", offset: 0, hint: "Larvas transferidas a las celdas reales" },
  { key: "aceptacion", label: "Aceptación", offset: 2, hint: "Revisa las celdas aceptadas (24 a 48 h)" },
  { key: "enjaulado", label: "Enjaulado", offset: 10, hint: "Enjaula las celdas antes de que nazcan" },
  { key: "nacimiento", label: "Nacimiento", offset: 12, hint: "Nacen las reinas del lote" },
  { key: "inseminacion", label: "Inseminación", offset: 18, offsetEnd: 22, hint: "Reinas de 6 a 10 días de edad" },
  { key: "postura", label: "Postura", offset: 25, hint: "Inicio de postura esperado" },
];

const parse = (value) => {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const todayValue = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

export const addDays = (value, days) => {
  const date = parse(value);
  if (!date) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const dayDiff = (later, earlier) => {
  const a = parse(later);
  const b = parse(earlier);
  if (!a || !b) return null;
  return Math.round((a.getTime() - b.getTime()) / 86400000);
};

export function buildTimeline(graftDate, today) {
  if (!parse(graftDate)) return [];
  return TRASLARVE_STEPS.map((step) => {
    const date = addDays(graftDate, step.offset);
    const diff = dayDiff(date, today);
    const status = diff === 0 ? "hoy" : diff < 0 ? "hecho" : "proximo";
    const remaining = diff === 0 ? "Hoy" : diff > 0 ? `En ${diff} día${diff === 1 ? "" : "s"}` : "";
    return { ...step, date, status, remaining };
  });
}

// El traslarve ya ocurrió cuando el lote está registrado: el paso pendiente es el siguiente.
export function nextStep(graftDate, today) {
  const steps = buildTimeline(graftDate, today).filter((step) => step.key !== "traslarve");
  return steps.find((step) => step.status !== "hecho") ?? null;
}