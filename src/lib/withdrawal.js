// Carencia de miel de un tratamiento: días que faltan para poder cosechar.
export const todayISO = () => new Date().toISOString().slice(0, 10);

const dayDiff = (from, to) =>
  Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000);

export function withdrawalInfo(treatment, today = todayISO()) {
  const days = Number(treatment?.withdrawalDays ?? 0);
  if (!days || !treatment?.date) return null;
  const limit = new Date(`${treatment.date}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + days);
  const limitDate = limit.toISOString().slice(0, 10);
  const daysLeft = dayDiff(today, limitDate);
  return { limitDate, daysLeft, active: daysLeft > 0 };
}