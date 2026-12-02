const norm = (value) => (value ?? "").toString().trim().toLowerCase();

const UNKNOWN_MOTHERS = new Set([
  "",
  "desconocida",
  "desconocido",
  "sin definir",
  "sin dato",
  "sin datos",
  "no definida",
  "ninguna",
  "n/a",
  "-",
]);

/** La reina madre de los zánganos está vacía o es "Desconocida" */
export const isUnknownMother = (value) => UNKNOWN_MOTHERS.has(norm(value));

/**
 * Evalúa el cruce entre la reina a inseminar y el lote de zánganos.
 * Solo bloquea cuando la consanguinidad es comprobable con certeza.
 * Devuelve { level: "blocked" | "warning" | "ok", tag, reason, message } o null si faltan datos.
 */
export function evaluateCrossing({ queen, drone }) {
  if (!queen || !drone) return null;

  const queenMother = norm(queen.motherCode);
  const queenCode = norm(queen.code);
  const queenHome = norm(queen.hiveCode || queen.nucCode);
  const droneHome = norm(drone.colony);
  const droneMother = norm(drone.motherCode);
  const droneMotherKnown = !isUnknownMother(drone.motherCode);

  if (queenHome && droneHome && queenHome === droneHome) {
    return {
      level: "blocked",
      tag: "BLOQUEADO POR CONSANGUINIDAD: misma colmena de origen",
      reason: "Misma colmena de origen",
      message: "BLOQUEADO POR CONSANGUINIDAD: Misma colmena de origen",
    };
  }

  if (queenCode && droneMotherKnown && queenCode === droneMother) {
    return {
      level: "blocked",
      tag: "BLOQUEADO POR CONSANGUINIDAD: semen de sus propios hijos",
      reason: "Semen de sus propios hijos",
      message: "BLOQUEADO POR CONSANGUINIDAD: Semen de sus propios hijos",
    };
  }

  if (queenMother && droneMotherKnown && queenMother === droneMother) {
    return {
      level: "blocked",
      tag: "BLOQUEADO POR CONSANGUINIDAD: hijos de la misma madre",
      reason: "Hijos de la misma madre",
      message: "BLOQUEADO POR CONSANGUINIDAD: Son hijos de la misma madre",
    };
  }

  if (!droneMotherKnown) {
    return {
      level: "warning",
      tag: "MADRE DESCONOCIDA - Verificar",
      message: "ADVERTENCIA: Madre de zánganos desconocida, verifica manualmente antes de inseminar",
    };
  }

  if (norm(queen.line) && norm(queen.line) === norm(drone.line)) {
    return {
      level: "warning",
      tag: "MISMA LÍNEA - Solo fijación",
      message: "ADVERTENCIA: Misma línea, solo para fijación. ¿Deseas continuar?",
    };
  }

  return { level: "ok", tag: "APTO", message: "Cruce APTO" };
}