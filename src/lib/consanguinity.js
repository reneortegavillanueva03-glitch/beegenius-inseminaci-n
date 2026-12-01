const norm = (value) => (value ?? "").toString().trim().toLowerCase();

/**
 * Detecta consanguinidad entre la reina a inseminar y los zánganos usados.
 * Devuelve el motivo como texto, o null si el cruce es válido.
 */
export function findConsanguinity({ queen, mothers = [], droneLine, droneOrigin }) {
  if (!queen) return null;

  const mother = mothers.find((item) => norm(item.code) === norm(queen.motherCode));
  const origin = mothers.find((item) => norm(item.code) === norm(droneOrigin));

  const queenLine = norm(queen.line) || norm(mother?.line);
  const dronesLine = norm(droneLine) || norm(origin?.line);

  if (norm(droneOrigin) && norm(queen.motherCode) && norm(droneOrigin) === norm(queen.motherCode)) {
    return `los zánganos provienen de su misma reina madre (${queen.motherCode})`;
  }

  if (queenLine && dronesLine === queenLine) {
    return `la reina y los zánganos son de la misma línea (${queen.line || origin?.line})`;
  }

  return null;
}