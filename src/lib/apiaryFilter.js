// Filtro global por apiario, guardado en el navegador.
export const APIARY_FILTER_EVENT = "apiary-filter-change";

export function getApiaryFilter() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("apiaryFilter") || "";
}

export function setApiaryFilter(value) {
  if (typeof window === "undefined") return;
  if (value) window.localStorage.setItem("apiaryFilter", value);
  else window.localStorage.removeItem("apiaryFilter");
  window.dispatchEvent(new Event(APIARY_FILTER_EVENT));
}