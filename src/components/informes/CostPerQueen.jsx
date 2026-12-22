import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

const money = (value) => `S/ ${(Math.round((Number(value) || 0) * 100) / 100).toFixed(2)}`;

export default function CostPerQueen() {
  const { data } = useQuery({
    queryKey: ["cost-per-queen"],
    queryFn: async () => {
      const [totals, accepted, rejected, byResult] = await Promise.all([
        base44.entities.Insemination.aggregate({ sum: ["cost"] }),
        base44.entities.Insemination.aggregate({ query: { result: "aceptada" }, sum: ["cost"] }),
        base44.entities.Insemination.aggregate({ query: { result: "rechazada" }, sum: ["cost"] }),
        base44.entities.Insemination.aggregate({ groupBy: "result" }),
      ]);

      const countOf = (value) => (byResult.rows ?? []).find((row) => row.result === value)?.count ?? 0;
      const total = Number(totals.rows?.[0]?.sum_cost ?? 0);
      const acceptedCount = countOf("aceptada");

      return {
        total,
        acceptedCount,
        totalCount: (byResult.rows ?? []).reduce((sum, row) => sum + row.count, 0),
        perQueen: acceptedCount ? total / acceptedCount : 0,
        lost: Number(rejected.rows?.[0]?.sum_cost ?? 0),
        rejectedCount: countOf("rechazada"),
        acceptedCost: Number(accepted.rows?.[0]?.sum_cost ?? 0),
      };
    },
  });

  return (
    <div className="panel mt-4 p-5">
      <h2 className="font-heading text-[15px] font-bold tracking-tight">Costo real por reina</h2>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
        Insumos de todas las inseminaciones divididos entre las reinas que sí quedaron aceptadas
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <p className="eyebrow">Insumos acumulados</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-foreground">{money(data?.total)}</p>
        </div>
        <div>
          <p className="eyebrow">Reinas logradas</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-foreground">{data?.acceptedCount ?? 0}</p>
        </div>
        <div>
          <p className="eyebrow">Costo por reina</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-foreground">{money(data?.perQueen)}</p>
        </div>
        <div>
          <p className="eyebrow">Perdido en rechazos</p>
          <p className="num mt-1 font-heading text-[20px] font-extrabold text-destructive">{money(data?.lost)}</p>
        </div>
      </div>

      <p className="mt-4 border-t pt-3 text-[11.5px] text-muted-foreground">
        {data?.totalCount
          ? `${data.totalCount} inseminaciones registradas, ${data.rejectedCount ?? 0} rechazadas. El costo por reina sube cuando un rechazo obliga a repetir la maniobra.`
          : "Aún no hay inseminaciones con costo de insumos registrado."}
      </p>
    </div>
  );
}