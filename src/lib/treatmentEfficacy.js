/** Eficacia del tratamiento de varroa: reducción de infestación en % */
export function treatmentEfficacy(treatment) {
  const before = Number(treatment?.varroaBefore);
  const after = Number(treatment?.varroaAfter);
  if (!Number.isFinite(before) || !Number.isFinite(after) || before <= 0) return null;
  return Math.max(0, Math.round(((before - after) / before) * 100));
}

export function efficacyLevel(value) {
  if (value == null) return "none";
  if (value >= 80) return "high";
  if (value >= 60) return "medium";
  return "low";
}

/** Último día de carencia: no se debe cosechar antes de esta fecha */
export function withdrawalEnd(treatment) {
  const days = Number(treatment?.withdrawalDays);
  if (!treatment?.date || !Number.isFinite(days) || days <= 0) return null;
  const date = new Date(`${treatment.date}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}