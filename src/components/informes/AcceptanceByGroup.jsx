import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

const pct = (accepted, total) => (total ? Math.round((accepted / total) * 100) : 0);

function groupBy(records, key) {
  const map = new Map();
  records.forEach((item) => {
    const label = (item[key] ?? "").toString().trim() || "Sin asignar";
    const row = map.get(label) ?? { label, total: 0, accepted: 0 };
    row.total += 1;
    if (item.result === "aceptada") row.accepted += 1;
    map.set(label, row);
  });
  return [...map.values()].sort((a, b) => pct(b.accepted, b.total) - pct(a.accepted, a.total) || b.total - a.total);
}

function GroupTable({ title, hint, rows, labelHead }) {
  return (
    <div>
      <h3 className="font-heading text-[13px] font-bold tracking-tight">{title}</h3>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">{hint}</p>
      {rows.length === 0 ? (
        <p className="mt-3 text-[12px] text-muted-foreground">Sin inseminaciones registradas todavía.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[320px] text-left">
            <thead>
              <tr className="border-b bg-secondary/50">
                {[labelHead, "Total", "Aceptadas", "Tasa"].map((head, index) => (
                  <th
                    key={head}
                    className={`px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                      index > 0 ? "text-right" : ""
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const rate = pct(row.accepted, row.total);
                return (
                  <tr key={row.label} className="border-b border-border last:border-0">
                    <td className="px-3 py-2 text-[12px] font-medium text-foreground">{row.label}</td>
                    <td className="num px-3 py-2 text-right text-[12px]">{row.total}</td>
                    <td className="num px-3 py-2 text-right text-[12px]">{row.accepted}</td>
                    <td
                      className={`num px-3 py-2 text-right text-[12px] font-semibold ${
                        rate >= 70
                          ? "text-[hsl(155_45%_26%)]"
                          : rate >= 40
                            ? "text-[hsl(32_70%_28%)]"
                            : "text-[hsl(4_65%_42%)]"
                      }`}
                    >
                      {rate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AcceptanceByGroup() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["acceptance-by-group"],
    queryFn: async () => {
      const page = await base44.entities.Insemination.list({ sort: "-date", limit: 500 });
      return page.items;
    },
  });

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="border-b px-5 py-4">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Aceptación por técnico y por línea</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Qué técnica y qué línea logran más reinas aceptadas, sobre las últimas 500 inseminaciones
        </p>
      </div>
      {isLoading ? (
        <div className="space-y-3 p-6">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-9 animate-pulse rounded-lg bg-secondary" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 p-5 lg:grid-cols-2">
          <GroupTable
            title="Por técnico"
            hint="Resultado de cada persona que insemina"
            rows={groupBy(data, "technician")}
            labelHead="Técnico"
          />
          <GroupTable
            title="Por línea"
            hint="Resultado de las reinas de cada línea"
            rows={groupBy(data, "line")}
            labelHead="Línea"
          />
        </div>
      )}
    </div>
  );
}