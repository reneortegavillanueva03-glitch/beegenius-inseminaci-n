import { base44 } from "@/api/base44Client";

export function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(month) {
  const date = new Date(`${month}-01T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return month;
  return date.toLocaleDateString("es-PE", { month: "short", year: "2-digit", timeZone: "UTC" });
}

// Guarda (o actualiza) el registro del mes en curso para cada línea
export async function saveMonthlySnapshot(lines) {
  const month = currentMonthKey();
  const page = await base44.entities.GeneticHealthSnapshot.filter({ month }, { limit: 200 });
  const existing = new Map(page.items.map((item) => [item.line, item]));

  const pending = lines.filter((item) => {
    const record = existing.get(item.line);
    if (!record) return true;
    return (
      record.totalQueens !== item.total ||
      record.dominantMother !== (item.dominantMother ?? "") ||
      record.dominantShare !== item.share
    );
  });
  if (!pending.length) return 0;

  await Promise.all(
    pending.map((item) => {
      const payload = {
        month,
        line: item.line,
        totalQueens: item.total,
        distinctMothers: item.distinctMothers,
        dominantMother: item.dominantMother ?? "",
        dominantCount: item.dominantCount,
        dominantShare: item.share,
        diversity: item.diversity,
        droneLots: item.droneLots ?? 0,
        level: item.level,
      };
      const record = existing.get(item.line);
      return record
        ? base44.entities.GeneticHealthSnapshot.update(record.id, payload)
        : base44.entities.GeneticHealthSnapshot.create(payload);
    })
  );

  return pending.length;
}