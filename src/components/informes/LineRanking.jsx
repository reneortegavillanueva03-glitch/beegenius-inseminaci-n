import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { varroaPercent } from "@/lib/varroa";

const norm = (value) => (value ?? "").toString().trim().toLowerCase();

export default function LineRanking() {
  const { data: rows = [] } = useQuery({
    queryKey: ["line-ranking"],
    queryFn: async () => {
      const [queens, harvests, inseminations, varroaChecks, hives] = await Promise.all([
        base44.entities.Queen.list({ sort: "code", limit: 300 }),
        base44.entities.Harvest.list({ sort: "-date", limit: 500 }),
        base44.entities.Insemination.list({ sort: "-date", limit: 500 }),
        base44.entities.VarroaCheck.list({ sort: "-date", limit: 500 }),
        base44.entities.Hive.list({ sort: "code", limit: 300 }),
      ]);

      const lineOfHive = new Map(
        (hives.items ?? []).map((hive) => [norm(hive.code), (hive.line ?? "").trim() || "Sin línea"])
      );

      const map = new Map();
      const row = (line) => {
        const key = line || "Sin línea";
        if (!map.has(key)) {
          map.set(key, {
            line: key,
            queens: 0,
            harvestKg: 0,
            harvestHives: new Set(),
            inseminations: 0,
            accepted: 0,
            varroaSum: 0,
            varroaCount: 0,
          });
        }
        return map.get(key);
      };

      (queens.items ?? []).forEach((queen) => {
        row((queen.line ?? "").trim()).queens += 1;
      });

      (harvests.items ?? []).forEach((harvest) => {
        const item = row((harvest.line ?? "").trim() || lineOfHive.get(norm(harvest.hiveCode)) || "");
        item.harvestKg += Number(harvest.kg) || 0;
        if (harvest.hiveCode) item.harvestHives.add(norm(harvest.hiveCode));
      });

      (inseminations.items ?? []).forEach((insemination) => {
        const item = row((insemination.line ?? "").trim());
        item.inseminations += 1;
        if (insemination.result === "aceptada") item.accepted += 1;
      });

      (varroaChecks.items ?? []).forEach((check) => {
        const percent = varroaPercent(check) ?? check.percent;
        if (percent == null) return;
        const line = lineOfHive.get(norm(check.hiveCode));
        if (!line) return;
        const item = row(line);
        item.varroaSum += Number(percent) || 0;
        item.varroaCount += 1;
      });

      return [...map.values()]
        .map((item) => ({
          ...item,
          kgPerHive: item.harvestHives.size ? item.harvestKg / item.harvestHives.size : null,
          acceptance: item.inseminations ? Math.round((item.accepted / item.inseminations) * 100) : null,
          varroaAvg: item.varroaCount ? item.varroaSum / item.varroaCount : null,
        }))
        .sort((a, b) => b.harvestKg - a.harvestKg);
    },
  });

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="px-5 pb-3 pt-5">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Rendimiento por línea</h2>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Miel cosechada, aceptación de inseminación y varroa promedio de cada línea.
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 pb-5 text-[12.5px] text-muted-foreground">
          Aún no hay datos por línea: registra cosechas, inseminaciones y monitoreos de varroa.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead>
              <tr className="border-y bg-secondary/50">
                {["Línea", "Reinas", "Cosechas", "kg / colmena", "Inseminaciones", "Aceptación", "Varroa prom."].map(
                  (head) => (
                    <th
                      key={head}
                      className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {head}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((item) => (
                <tr key={item.line} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 text-[12.5px] font-semibold text-foreground">{item.line}</td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.queens}</td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.harvestKg.toFixed(1)} kg</td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                    {item.kgPerHive == null ? "—" : `${item.kgPerHive.toFixed(1)} kg`}
                  </td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.inseminations}</td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                    {item.acceptance == null ? "—" : `${item.acceptance}%`}
                  </td>
                  <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                    {item.varroaAvg == null ? "—" : `${item.varroaAvg.toFixed(1)} %`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}