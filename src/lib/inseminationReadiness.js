export const daysSince = (value) => {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((today - date) / 86400000);
};

// Ventana óptima de inseminación: reina virgen de 5 a 8 días desde su nacimiento
export const isQueenReady = (queen) => {
  if (queen.status !== "virgen") return false;
  const age = daysSince(queen.emergenceDate);
  return age !== null && age >= 5 && age <= 8;
};