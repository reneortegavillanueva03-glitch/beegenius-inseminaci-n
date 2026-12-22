const addDays = (value, days) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const localToday = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// Fechas del lote: si no están guardadas se calculan desde el traslarve
export const cageDateOf = (batch) => batch.cageDate || addDays(batch.graftDate, 10);
export const emergenceDateOf = (batch) => batch.emergenceDate || addDays(batch.graftDate, 12);

// Estado automático: en cría hasta el enjaulado, enjaulado hasta el nacimiento y nacidas después.
// Un lote cerrado a mano se mantiene cerrado.
export const batchStatusOf = (batch, today = localToday()) => {
  if (batch.status === "cerrado") return "cerrado";
  const emergence = emergenceDateOf(batch);
  if (emergence && today >= emergence) return "nacidas";
  const cage = cageDateOf(batch);
  if (cage && today >= cage) return "enjaulado";
  return "en_cria";
};