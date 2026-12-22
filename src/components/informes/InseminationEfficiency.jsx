import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { REJECTION_REASON } from "@/lib/labels";

const rate = (accepted, total) => (total ? Math.round((accepted / total) * 100) : 0);

function RateList({ title, rows, empty }) {
  return (
    <div>
      <p className="eyebrow">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-[11.5px] text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {rows.map((row) => {
            const percent = rate(row.accepted, row.total);
            return (
              <li key={row.label}>
                <div className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="truncate font-medium text-foreground">{row.label}</span>
                  <span className="num shrink-0 text-muted-foreground">
                    {row.accepted}/{row.total} · {percent}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-honey" style={{ width: `${percent}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function InseminationEfficiency() {
  const { data } = useQuery({
    queryKey: ["insemination-efficiency"],
    queryFn: async () => {
      const [techAll, techOk, doseAll, doseOk, rejections, totals] = await Promise.all([
        base44.entities.Insemination.aggregate({ groupBy: "technician" }),
        base44.entities.Insemination.aggregate({ query: { result: "aceptada" }, groupBy: "technician" }),
        base44.entities.Insemination.aggregate({ groupBy: "doseType" }),
        base44.entities.Insemination.aggregate({ query: { result: "aceptada" }, groupBy: "doseType" }),
        base44.entities.Insemination.aggregate({ query: { result: "rechazada" }, groupBy: "rejectionReason" }),
        base44.entities.Insemination.aggregate({ sum: ["semenWaste", "cost"] }),
      ]);

      const build = (all, ok, key, labelOf) => {
        const okMap = new Map((ok.rows ?? []).map((row) => [row[key], row.count]));
        return (all.rows ?? [])
          .filter((row) => row[key])
          .map((row) => ({
            label: labelOf(row[key]),
            total: row.count,
            accepted: okMap.get(row[key]) ?? 0,
          }))
          .sort((a, b) => b.total - a.total);
      };

      const summary = totals.rows?.[0] ?? {};
      return {
        byTechnician: build(techAll, techOk, "technician", (value) => value),
        byDose: build(doseAll, doseOk, "doseType", (value) => (value === "doble" ? "Dosis doble" : "Dosis simple")),
        rejections: (rejections.rows ?? [])
          .filter((row) => row.rejectionReason)
          .map((row) => ({ label: REJECTION_REASON[row.rejectionReason]?.label ?? row.rejectionReason, count: row.count }))
          .sort((a, b) => b.count - a.count),
        waste: Math.round(Number(summary.sum_semenWaste ?? 0) * 10) / 10,
        avgCost: summary.avg_cost ? Math.round(Number(summary.avg_cost) * 100) / 100 : 0,
      };
    },
  });

  return (
    <div className="panel mt-4 p-5">
      <h2 className="font-heading text-[15px] font-bold tracking-tight">Eficiencia de la inseminación</h2>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
        Aceptación por técnico y por dosis, motivos de rechazo y merma de semen
      </p>

      <div className="mt-4 grid gap-5 lg:grid-cols-3">
        <RateList
          title="Aceptación por técnico"
          rows={data?.byTechnician ?? []}
          empty="Aún no hay inseminaciones firmadas por un técnico."
        />
        <RateList
          title="Aceptación por dosis"
          rows={data?.byDose ?? []}
          empty="Aún no hay inseminaciones con dosis registrada."
        />
        <div>
          <p className="eyebrow">Motivos de rechazo</p>
          {(data?.rejections ?? []).length === 0 ? (
            <p className="mt-2 text-[11.5px] text-muted-foreground">Sin rechazos registrados.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {data.rejections.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 text-[12px]">
                  <span className="truncate text-foreground">{item.label}</span>
                  <span className="num shrink-0 font-semibold text-muted-foreground">{item.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4">
        <div>
          <p className="eyebrow">Merma de semen</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-foreground">{data?.waste ?? 0} µl</p>
        </div>
        <div>
          <p className="eyebrow">Costo medio por reina</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-foreground">
            S/ {data?.avgCost ?? 0}
          </p>
        </div>
      </div>
    </div>
  );
}