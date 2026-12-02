import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { buildPedigree, GENERATIONS } from "@/lib/pedigree";

export default function PedigreeCard({ queen }) {
  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const { data: motherQueens = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  if (!queen) return null;
  const chain = buildPedigree({ queens, motherQueens }, queen.code);
  const daughters = queens.filter(
    (item) =>
      (item.motherCode ?? "").trim().toLowerCase() === (queen.code ?? "").trim().toLowerCase()
  );

  return (
    <div className="panel p-5">
      <h2 className="font-heading text-[15px] font-bold tracking-tight">Línea materna (pedigrí)</h2>
      {chain.length <= 1 ? (
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
          Sin madre registrada: no se puede reconstruir el pedigrí. Asigna la reina madre para vigilar la
          consanguinidad.
        </p>
      ) : (
        <ol className="mt-4 space-y-3">
          {chain.map((item, index) => (
            <li key={`${item.code}-${index}`} className="relative border-l border-border pl-4">
              <span className="absolute -left-[3px] top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {GENERATIONS[index] ?? `Generación ${index}`}
              </p>
              <p className="num mt-0.5 text-[13px] font-semibold text-foreground">{item.code}</p>
              <p className="text-[11.5px] text-muted-foreground">
                {item.line ? `Línea ${item.line}` : "Sin línea"}
                {!item.registered && index > 0 ? " · sin ficha registrada" : ""}
              </p>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-4 flex items-center justify-between border-t pt-3 text-[11.5px]">
        <span className="text-muted-foreground">Hijas registradas</span>
        <span className="num font-semibold text-foreground">{daughters.length}</span>
      </div>
    </div>
  );
}