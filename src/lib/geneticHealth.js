import { isDroneViable } from "@/lib/droneViability";

export const NO_MOTHER = "Sin madre registrada";

// Mensajes y estilos por nivel del semáforo de diversidad
export const LEVEL_INFO = {
  green: {
    short: "VERDE",
    label: "Diversidad sana",
    message: "Diversidad sana",
    badge: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_24%)]",
    bar: "bg-[hsl(150_40%_50%)]",
    panel: "border-[hsl(150_35%_72%)]",
    text: "text-[hsl(155_45%_24%)]",
    dot: "bg-[hsl(150_40%_45%)]",
  },
  yellow: {
    short: "AMARILLO",
    label: "Alerta de concentración",
    message:
      "ALERTA: Estás concentrando la línea. Necesitas traer madres nuevas o cruzar con otra línea",
    badge: "bg-[hsl(40_84%_93%)] text-[hsl(32_70%_26%)]",
    bar: "bg-[hsl(40_82%_48%)]",
    panel: "border-[hsl(40_82%_55%)]",
    text: "text-[hsl(32_70%_26%)]",
    dot: "bg-[hsl(40_82%_48%)]",
  },
  red: {
    short: "ROJO",
    label: "Peligro de consanguinidad",
    message:
      "PELIGRO: Casi todas tus reinas son hermanas. NO insemines entre ellas. Busca zánganos de otra madre urgente",
    badge: "bg-destructive/10 text-destructive",
    bar: "bg-destructive",
    panel: "border-destructive/40",
    text: "text-destructive",
    dot: "bg-destructive",
  },
};

export function isActiveQueen(queen) {
  return !!queen && queen.status !== "descartada";
}

export function isActiveDrone(drone) {
  return !!drone && drone.status !== "descartado";
}

export function levelForShare(share) {
  if (share >= 70) return "red";
  if (share >= 40) return "yellow";
  return "green";
}

export function motherOf(record) {
  return (record?.motherCode ?? "").trim();
}

function buildRecommendation(item, lines) {
  if (item.level === "green") return null;
  const otherMother =
    item.mothers.find((mother) => !mother.unknown && mother.mother !== item.dominantMother)?.mother ?? null;
  const otherLine = lines
    .filter((line) => line.line !== item.line && line.level === "green" && line.distinctMothers > 1)
    .sort((a, b) => b.distinctMothers - a.distinctMothers)[0];

  const options = [];
  if (otherMother) options.push(`criar reinas hijas de ${otherMother}`);
  else options.push("incorporar una reina madre nueva a la línea");
  if (otherLine) options.push(`conseguir zánganos de la línea ${otherLine.line} con madre diferente`);

  return {
    text: `Te faltan madres diferentes. Recomendado: ${options.join(" o ")}.`,
    otherMother,
    otherLine: otherLine?.line ?? null,
    droneLots: item.droneLots,
  };
}

// Salud genética por línea: reinas activas, madres distintas y concentración de la madre dominante
export function computeGeneticHealth({ queens = [], drones = [] } = {}) {
  const activeQueens = queens.filter(isActiveQueen);
  const activeDrones = drones.filter(isActiveDrone);

  const grouped = new Map();
  activeQueens.forEach((queen) => {
    const line = (queen.line ?? "").trim() || "Sin línea";
    if (!grouped.has(line)) grouped.set(line, new Map());
    const mothers = grouped.get(line);
    const mother = motherOf(queen) || NO_MOTHER;
    mothers.set(mother, (mothers.get(mother) ?? 0) + 1);
  });

  const lines = [...grouped.entries()]
    .map(([line, mothersMap]) => {
      const total = [...mothersMap.values()].reduce((sum, count) => sum + count, 0);
      const mothers = [...mothersMap.entries()]
        .map(([mother, count]) => ({
          mother,
          count,
          share: total ? Math.round((count / total) * 100) : 0,
          unknown: mother === NO_MOTHER,
        }))
        .sort((a, b) => b.count - a.count);
      const known = mothers.filter((mother) => !mother.unknown);
      const dominant = known[0] ?? null;
      const share = total ? Math.round(((dominant?.count ?? 0) / total) * 100) : 0;
      const level = levelForShare(share);
      return {
        line,
        total,
        mothers,
        distinctMothers: known.length,
        dominantMother: dominant?.mother ?? "",
        dominantCount: dominant?.count ?? 0,
        share,
        diversity: 100 - share,
        level,
      };
    })
    .sort((a, b) => b.total - a.total);

  lines.forEach((item) => {
    item.droneLots = activeDrones.filter(
      (drone) =>
        (drone.line ?? "").trim() === item.line &&
        isDroneViable(drone.emergenceDate) &&
        motherOf(drone) &&
        (!item.dominantMother || motherOf(drone).toLowerCase() !== item.dominantMother.toLowerCase())
    ).length;
    item.recommendation = buildRecommendation(item, lines);
  });

  return { lines, activeQueens: activeQueens.length, activeDrones: activeDrones.length };
}