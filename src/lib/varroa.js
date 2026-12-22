// Umbral de daño económico habitual en colmenas en producción.
export const UMBRAL_VARROA = 3;

// Ácaros por cada 100 abejas a partir de la muestra.
export function varroaPercent(check) {
  const bees = Number(check?.beesCount ?? 0);
  const mites = Number(check?.mitesCount ?? 0);
  if (!bees || Number.isNaN(bees) || Number.isNaN(mites)) return null;
  return Math.round((mites / bees) * 1000) / 10;
}

export const VARROA_LEVEL = {
  ok: { label: "Bajo control", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  atencion: { label: "Vigilar", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  alto: { label: "Sobre umbral", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export function varroaLevel(percent, threshold = UMBRAL_VARROA) {
  if (percent == null) return "atencion";
  if (percent > threshold) return "alto";
  if (percent > threshold / 2) return "atencion";
  return "ok";
}