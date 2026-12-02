const norm = (value) => (value ?? "").toString().trim().toLowerCase();

const TYPE_LABEL = { rubio: "Rubio", negro: "Negro", rayado: "Rayado" };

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
 * Rojo (bloqueado): misma madre comprobada, semen de sus propios hijos o misma colmena de origen.
 * Amarillo (advertencia): madre de zánganos desconocida o misma línea (solo fijación).
 * Devuelve { level: "blocked" | "warning" | "ok", tag, reason, message } o null si faltan datos.
 */
export function evaluateCrossing({ queen, drone }) {
  if (!queen || !drone) return null;

  const queenMotherRaw = (queen.motherCode ?? "").trim();
  const droneMotherRaw = (drone.motherCode ?? "").trim();
  const queenMother = norm(queenMotherRaw);
  const queenCode = norm(queen.code);
  const queenHome = norm(queen.hiveCode || queen.nucCode);
  const droneHome = norm(drone.colony);
  const droneMother = norm(droneMotherRaw);
  const droneMotherKnown = !isUnknownMother(droneMotherRaw);

  const queenType = norm(queen.type);
  const droneType = norm(drone.type);
  if (queenType && droneType && queenType !== droneType) {
    const message = `BLOQUEADO - Tipo distinto: reina ${TYPE_LABEL[queenType] ?? queenType}, zánganos ${
      TYPE_LABEL[droneType] ?? droneType
    }. Solo se insemina con zánganos del mismo tipo`;
    return { level: "blocked", tag: message, message, reason: "Tipo distinto" };
  }

  if (queenMother && droneMotherKnown && queenMother === droneMother) {
    const message = `BLOQUEADO - Son hermanos, misma madre ${droneMotherRaw}`;
    return { level: "blocked", tag: message, message, reason: "Son hermanos, misma madre" };
  }

  if (queenCode && droneMotherKnown && queenCode === droneMother) {
    const message = "BLOQUEADO - Semen de sus propios hijos";
    return { level: "blocked", tag: message, message, reason: "Semen de sus propios hijos" };
  }

  if (queenHome && droneHome && queenHome === droneHome) {
    const message = "BLOQUEADO - Misma colmena de origen";
    return { level: "blocked", tag: message, message, reason: "Misma colmena de origen" };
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

  return { level: "ok", tag: "APTO - Líneas diferentes", message: "Cruce APTO" };
}