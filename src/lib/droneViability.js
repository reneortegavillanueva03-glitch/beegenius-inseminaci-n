const MIN_DAYS = 15;
const MAX_DAYS = 40;

// Viable automático: zángano de 15 a 40 días desde su fecha de nacimiento
export function isDroneViable(emergenceDate) {
  if (!emergenceDate) return false;
  const birth = new Date(`${emergenceDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((today - birth) / 86400000);
  return days >= MIN_DAYS && days <= MAX_DAYS;
}