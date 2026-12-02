const norm = (value) => (value ?? "").toString().trim().toLowerCase();

/**
 * Evalúa la asignación de una reina a un núcleo o colmena.
 * Devuelve { level: "blocked" | "warning" | "ok", message } o null si no hay reina.
 */
export function evaluateQueenAssignment({ queen, previousQueens = [], originHiveQueenCode = "", assignedElsewhere = false }) {
  if (!queen) return null;

  const mother = norm(queen.motherCode);
  const previous = previousQueens.filter(Boolean);

  if (mother && previous.some((item) => norm(item.code) === mother)) {
    return {
      level: "blocked",
      message:
        "BLOQUEADO: Esta reina es hija de la reina anterior de este Núcleo / Colmena. No puedes reemplazar madre por hija en el mismo lugar",
    };
  }

  if (mother && norm(originHiveQueenCode) === mother) {
    return { level: "blocked", message: "BLOQUEADO: Es hija de la reina de la colmena madre" };
  }

  if (assignedElsewhere) {
    return { level: "blocked", message: "BLOQUEADO: Esta reina ya está instalada en otro Núcleo / Colmena" };
  }

  if (norm(queen.line) && previous.some((item) => norm(item.line) === norm(queen.line))) {
    return { level: "warning", message: "ADVERTENCIA: Misma línea que la reina anterior. ¿Deseas continuar?" };
  }

  return { level: "ok", message: "Asignación APTA" };
}