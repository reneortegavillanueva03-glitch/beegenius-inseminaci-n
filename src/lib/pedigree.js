const norm = (value) => (value ?? "").toString().trim().toLowerCase();

export const NO_KINSHIP = "Sin parentesco conocido";

/**
 * Línea materna de una reina: ella, su madre, abuela y bisabuela.
 * El código de madre puede existir en el registro de Reinas (madre ya registrada)
 * o en el registro de Reinas madres (reproductora de selección).
 */
export function buildPedigree({ queens = [], motherQueens = [] }, code, depth = 3) {
  const byQueen = new Map(queens.filter((q) => q.code).map((q) => [norm(q.code), q]));
  const byMother = new Map(motherQueens.filter((m) => m.code).map((m) => [norm(m.code), m]));

  const chain = [];
  let node = byQueen.get(norm(code)) ?? byMother.get(norm(code));
  if (!node) return chain;
  chain.push({ code: node.code, line: node.line ?? "", status: node.status ?? "", registered: true });

  for (let step = 0; step < depth; step += 1) {
    const motherCode = (node.motherCode ?? "").trim();
    if (!motherCode) break;
    const mother = byQueen.get(norm(motherCode)) ?? byMother.get(norm(motherCode));
    if (!mother) {
      chain.push({ code: motherCode, line: "", status: "", registered: false });
      break;
    }
    chain.push({ code: mother.code, line: mother.line ?? "", status: mother.status ?? "", registered: true });
    node = mother;
  }
  return chain;
}

export const GENERATIONS = ["Reina", "Madre", "Abuela", "Bisabuela"];

function describe(i, j) {
  if (i === 1 && j === 1) return "Hermanas (misma madre)";
  if (i === 1 && j === 0) return "Madre e hija";
  if (i === 0 && j === 1) return "Madre e hija";
  if ((i === 1 && j === 2) || (i === 2 && j === 1)) return "Tía y sobrina";
  if (i === 2 && j === 2) return "Primas hermanas";
  if ((i === 1 && j === 3) || (i === 3 && j === 1)) return "Tía abuela y sobrina nieta";
  if (i === 3 && j === 3) return "Primas segundas";
  return "Parentesco lejano";
}

/**
 * Parentesco entre la reina y la madre del lote de zánganos, recorriendo
 * tres generaciones. El coeficiente es la aproximación por camino
 * (1/2)^(n1+n2+1) y se usa como advertencia, nunca como bloqueo.
 */
export function crossKinship({ queens = [], motherQueens = [], queenCode, droneMotherCode }) {
  if (!queenCode || !droneMotherCode) {
    return { degree: NO_KINSHIP, coefficient: 0, sharedAncestor: null, level: "none" };
  }
  if (norm(queenCode) === norm(droneMotherCode)) {
    return {
      degree: "La reina es la madre de los zánganos",
      coefficient: 0.25,
      sharedAncestor: queenCode,
      level: "high",
    };
  }

  const queenChain = buildPedigree({ queens, motherQueens }, queenCode, 3);
  const droneChain = buildPedigree({ queens, motherQueens }, droneMotherCode, 3);
  if (!queenChain.length || !droneChain.length) {
    return { degree: NO_KINSHIP, coefficient: 0, sharedAncestor: null, level: "none" };
  }

  let best = null;
  queenChain.forEach((ancestorA, i) => {
    droneChain.forEach((ancestorB, j) => {
      if (norm(ancestorA.code) !== norm(ancestorB.code)) return;
      if (i + j === 0) return;
      if (!best || i + j < best.sum) best = { sum: i + j, i, j, code: ancestorA.code };
    });
  });

  if (!best) {
    return { degree: NO_KINSHIP, coefficient: 0, sharedAncestor: null, level: "none" };
  }

  const coefficient = Math.pow(0.5, best.sum + 1);
  const level = coefficient >= 0.1 ? "high" : coefficient >= 0.03 ? "medium" : "low";
  return { degree: describe(best.i, best.j), coefficient, sharedAncestor: best.code, level };
}

export function formatCoefficient(value) {
  if (!value) return "0%";
  return `${(value * 100).toFixed(1)}%`;
}