// Código internacional de marcado de reinas: el color depende del año de nacimiento
const MARKING = [
  { mods: [1, 6], label: "Blanco", dot: "bg-white border border-border" },
  { mods: [2, 7], label: "Amarillo", dot: "bg-[hsl(45_95%_52%)]" },
  { mods: [3, 8], label: "Rojo", dot: "bg-[hsl(4_70%_50%)]" },
  { mods: [4, 9], label: "Verde", dot: "bg-[hsl(140_45%_38%)]" },
  { mods: [5, 0], label: "Azul", dot: "bg-[hsl(210_70%_48%)]" },
];

export function birthYear(queen) {
  const date = queen?.emergenceDate || queen?.graftDate || queen?.cageDate;
  const year = Number(String(date ?? "").slice(0, 4));
  return Number.isFinite(year) && year > 1900 ? year : null;
}

export function markingForQueen(queen) {
  const year = birthYear(queen);
  if (!year) return null;
  const mod = year % 10;
  const color = MARKING.find((item) => item.mods.includes(mod));
  return color ? { year, label: color.label, dot: color.dot } : null;
}

export function ageMonths(queen) {
  const date = queen?.emergenceDate || queen?.graftDate;
  if (!date) return null;
  const start = new Date(`${date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  return Math.max(0, months);
}

// Dos temporadas cumplidas: conviene reemplazarla antes de que baje la postura
export function needsReplacement(queen) {
  const months = ageMonths(queen);
  if (months == null) return false;
  if (queen?.status === "descartada") return false;
  return months >= 24;
}