const norm = (value) => (value ?? "").toString().trim().toLowerCase();

// Ponderación del índice de selección: el objetivo principal es la producción de miel
export const SELECTION_WEIGHTS = [
  { key: "productivity", label: "Producción de miel", weight: 0.4 },
  { key: "hygienic", label: "Higiene", weight: 0.25 },
  { key: "varroa", label: "Resistencia a varroa", weight: 0.2 },
  { key: "gentleness", label: "Docilidad", weight: 0.15 },
];

function lineFor(mother, lines) {
  const value = norm(mother?.line);
  if (!value) return null;
  return (
    lines.find((line) => norm(line.name) === value) ??
    lines.find((line) => norm(line.code) === value) ??
    null
  );
}

/**
 * Índice de selección (0–100) por reina madre, calculado con las notas 1–5
 * de su línea genética y el peso de cada carácter.
 */
export function computeSelection({ motherQueens = [], lines = [], queens = [] } = {}) {
  return motherQueens
    .filter((mother) => mother.status !== "retirada")
    .map((mother) => {
      const line = lineFor(mother, lines);
      const scores = SELECTION_WEIGHTS.map((item) => ({
        ...item,
        value: typeof line?.[item.key] === "number" ? line[item.key] : null,
      }));
      const rated = scores.filter((item) => item.value != null && item.value > 0);
      const weightSum = rated.reduce((sum, item) => sum + item.weight, 0);
      const index = weightSum
        ? Math.round((rated.reduce((sum, item) => sum + item.value * item.weight, 0) / weightSum / 5) * 100)
        : null;
      const daughters = queens.filter((queen) => norm(queen.motherCode) === norm(mother.code)).length;
      return { mother, line, scores, index, daughters };
    })
    .sort((a, b) => (b.index ?? -1) - (a.index ?? -1));
}

export function indexLevel(index) {
  if (index == null) return "none";
  if (index >= 80) return "high";
  if (index >= 60) return "medium";
  return "low";
}