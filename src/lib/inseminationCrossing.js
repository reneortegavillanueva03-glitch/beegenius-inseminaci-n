const norm = (value) => (value ?? "").toString().trim().toLowerCase();

/**
 * Evalúa el cruce entre la reina a inseminar y el lote de zánganos.
 * Devuelve { level: "blocked" | "warning" | "ok", message } o null si faltan datos.
 */
export function evaluateCrossing({ queen, drone }) {
  if (!queen || !drone) return null;

  const queenMother = norm(queen.motherCode);
  const droneMother = norm(drone.motherCode);
  const queenCode = norm(queen.code);
  const queenHome = norm(queen.hiveCode || queen.nucCode);
  const droneHome = norm(drone.colony);

  if (queenMother && droneMother && queenMother === droneMother) {
    return { level: "blocked", message: "BLOQUEADO POR CONSANGUINIDAD: Son hijos de la misma madre" };
  }

  if (queenCode && droneMother && queenCode === droneMother) {
    return { level: "blocked", message: "BLOQUEADO: Semen de sus propios hijos" };
  }

  if (queenHome && droneHome && queenHome === droneHome) {
    return { level: "blocked", message: "BLOQUEADO: Misma colmena de origen" };
  }

  if (norm(queen.line) && norm(queen.line) === norm(drone.line)) {
    return { level: "warning", message: "ADVERTENCIA: Misma línea, solo para fijación. ¿Deseas continuar?" };
  }

  return { level: "ok", message: "Cruce APTO" };
}