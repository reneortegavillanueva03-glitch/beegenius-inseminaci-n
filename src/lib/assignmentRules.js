const norm = (value) => (value ?? "").toString().trim().toLowerCase();

/**
 * Evalúa la asignación de una reina a un núcleo o colmena.
 * previousQueens: [{ code, line, motherCode }] con la reina anterior y la reina asignada actual.
 * Devuelve { level: "blocked" | "warning" | "ok", tag, message } o null si no hay reina.
 */
export function evaluateQueenAssignment({
  queen,
  previousQueens = [],
  originHiveQueenCode = "",
  assignedElsewhere = false,
}) {
  if (!queen) return null;

  const previous = previousQueens.filter(Boolean);
  const queenMother = norm(queen.motherCode);
  const queenCode = norm(queen.code);

  if (queenMother && previous.some((item) => norm(item.code) === queenMother)) {
    return {
      level: "blocked",
      tag: "BLOQUEADO - Hija de la reina anterior",
      message:
        "BLOQUEADO - Esta reina es hija de la reina anterior de este Núcleo. No puedes reemplazar madre por hija",
    };
  }

  if (
    queenMother &&
    previous.some(
      (item) => norm(item.code) !== queenCode && norm(item.motherCode) && norm(item.motherCode) === queenMother
    )
  ) {
    return {
      level: "blocked",
      tag: "BLOQUEADO - Son hermanas, misma madre",
      message: "BLOQUEADO - Son hermanas, misma madre. No poner hermanas en el mismo Núcleo",
    };
  }

  if (queenMother && norm(originHiveQueenCode) === queenMother) {
    return {
      level: "blocked",
      tag: "BLOQUEADO - Hija de la reina de la colmena madre",
      message: "BLOQUEADO - Es hija de la reina de la colmena madre",
    };
  }

  if (assignedElsewhere) {
    return {
      level: "blocked",
      tag: "BLOQUEADO - Ya instalada en otro Núcleo / Colmena",
      message: "BLOQUEADO - Esta reina ya está instalada en otro Núcleo / Colmena",
    };
  }

  if (
    norm(queen.line) &&
    previous.some(
      (item) => norm(item.code) !== queenCode && norm(item.line) && norm(item.line) === norm(queen.line)
    )
  ) {
    return {
      level: "warning",
      tag: "ADVERTENCIA - Misma línea",
      message: "ADVERTENCIA - Misma línea que la reina anterior. ¿Deseas continuar?",
    };
  }

  return { level: "ok", tag: "APTA", message: "Asignación APTA" };
}