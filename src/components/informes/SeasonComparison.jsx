import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

const yearOf = (value) => String(value ?? "").slice(0, 4);
const num = (value, digits = 0) =>
  Number(value ?? 0).toLocaleString("es-PE", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export default function SeasonComparison() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["season-comparison"],
    queryFn: async () => {
      const [ins, acc, honey, orders] = await Promise.all([
        base44.entities.Insemination.aggregate({ dateBucket: { field: "date", unit: "year" } }),
        base44.entities.Insemination.aggregate({
          query: { result: "aceptada" },
          dateBucket: { field: "date", unit: "year" },
        }),
        base44.entities.Harvest.aggregate({ sum: ["kg"], dateBucket: { field: "date", unit: "year" } }),
        base44.entities.QueenOrder.aggregate({
          query: { status: "entregado" },
          sum: ["quantity"],
          dateBucket: { field: "deliveryDate", unit: "year" },
        }),
      ]);

      const map = new Map();
      const row = (year) => {
        if (!map.has(year)) map.set(year, { year, total: 0, accepted: 0, honey: 0, queens: 0 });
        return map.get(year);
      };
      (ins.rows ?? []).forEach((item) => {
        const year = yearOf(item.date);
        if (/^\d{4}$/.test(year)) row(year).total += item.count ?? 0;
      });
      (acc.rows ?? []).forEach((item) => {
        const year = yearOf(item.date);
        if (/^\d{4}$/.test(year)) row(year).accepted += item.count ?? 0;
      });
      (honey.rows ?? []).forEach((item) => {
        const year = yearOf(item.date);
        if (/^\d{4}$/.test(year)) row(year).honey += item.sum_kg ?? 0;
      });
      (orders.rows ?? []).forEach((item) => {
        const year = yearOf(item.date);
        if (/^\d{4}$/.test(year)) row(year).queens += item.sum_quantity ?? 0;
      });

      return [...map.values()].sort((a, b) => b.year.localeCompare(a.year));
    },
  });

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="border-b px-5 py-4">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Comparativo por temporada</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Resultados de cada año para comparar el avance del programa
        </p>
      </div>
      {isLoading ? (
        <div className="space-y-3 p-6">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-9 animate-pulse rounded-lg bg-secondary" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <p className="px-5 py-8 text-center text-[12.5px] text-muted-foreground">
          Aún no hay inseminaciones ni cosechas con fecha para comparar temporadas.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b bg-secondary/50">
                {["Temporada", "Inseminaciones", "Aceptación", "Miel (kg)", "Reinas entregadas", "Variación"].map((head) => (
                  <th
                    key={head}
                    className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => {
                const previous = data[index + 1];
                const delta = previous ? item.total - previous.total : null;
                const rate = item.total ? Math.round((item.accepted / item.total) * 100) : 0;
                return (
                  <tr key={item.year} className="border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="num px-5 py-3 text-[13px] font-semibold">{item.year}</td>
                    <td className="num px-5 py-3 text-[12.5px]">{num(item.total)}</td>
                    <td className="num px-5 py-3 text-[12.5px]">{rate}%</td>
                    <td className="num px-5 py-3 text-[12.5px]">{num(item.honey, 1)}</td>
                    <td className="num px-5 py-3 text-[12.5px]">{num(item.queens)}</td>
                    <td className="num px-5 py-3 text-[12.5px]">
                      {delta === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span
                          className={
                            delta > 0
                              ? "font-semibold text-[hsl(155_45%_26%)]"
                              : delta < 0
                                ? "font-semibold text-[hsl(4_65%_42%)]"
                                : "text-muted-foreground"
                          }
                        >
                          {delta > 0 ? "+" : ""}
                          {num(delta)}
                        </span>
                      )}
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