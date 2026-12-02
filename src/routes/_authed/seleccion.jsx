import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { MOTHER_QUEEN_STATUS } from "@/lib/labels";
import { SELECTION_WEIGHTS, computeSelection, indexLevel } from "@/lib/selectionIndex";

export const Route = createFileRoute("/_authed/seleccion")({
  head: () => ({ meta: [{ title: "Selección genética · Apiario" }] }),
  component: SelectionPage,
});

const LEVEL_CLASS = {
  high: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_24%)]",
  medium: "bg-[hsl(40_84%_93%)] text-[hsl(32_70%_26%)]",
  low: "bg-destructive/10 text-destructive",
  none: "bg-secondary text-muted-foreground",
};

function SelectionPage() {
  const { data: motherQueens = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: lines = [] } = useQuery({
    queryKey: ["lines"],
    queryFn: async () => {
      const page = await base44.entities.BreedingLine.list({ sort: "name", limit: 100 });
      return page.items;
    },
  });

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const ranking = computeSelection({ motherQueens, lines, queens });
  const best = ranking.filter((item) => item.index != null).slice(0, 3);

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Selección genética"
        description="Índice ponderado por reina madre para decidir de quién salen las próximas reinas."
      />

      <div className="panel mb-4 p-5">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Cómo se calcula el índice</h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          Se usan las notas de 1 a 5 de la línea de cada reina madre, ponderadas según el objetivo del programa.
          Una madre sin línea registrada o sin notas no recibe índice.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SELECTION_WEIGHTS.map((item) => (
            <span
              key={item.key}
              className="rounded-md bg-secondary px-2 py-1 text-[11.5px] font-medium text-foreground/80"
            >
              {item.label} · {Math.round(item.weight * 100)} %
            </span>
          ))}
        </div>
      </div>

      {best.length > 0 && (
        <div className="mb-4 grid gap-4 sm:grid-cols-3">
          {best.map((item, position) => (
            <div key={item.mother.id} className="panel p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Recomendada #{position + 1}
                </p>
                <Trophy className="h-4 w-4 text-primary" />
              </div>
              <p className="num mt-2 font-heading text-[18px] font-extrabold tracking-tight">{item.mother.code}</p>
              <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                {item.mother.line ? `Línea ${item.mother.line}` : "Sin línea"}
                {item.mother.apiary ? ` · ${item.mother.apiary}` : ""}
              </p>
              <div className="mt-3 flex items-end justify-between">
                <span className="num font-heading text-[24px] font-extrabold text-foreground">{item.index}</span>
                <span className="text-[11px] text-muted-foreground">/ 100</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-primary" style={{ width: `${item.index}%` }} />
              </div>
              <p className="mt-2 text-[11.5px] text-muted-foreground">
                {item.daughters} {item.daughters === 1 ? "hija registrada" : "hijas registradas"}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="panel overflow-hidden">
        {ranking.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Todavía no hay reinas madres"
            description="Registra las reinas madres con su línea para que el sistema calcule el índice de selección."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["#", "Reina madre", "Línea", "Índice", "Miel", "Higiene", "Varroa", "Docilidad", "Hijas", "Estado"].map(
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
                {ranking.map((item, position) => (
                  <tr
                    key={item.mother.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="num px-5 py-3 text-[12px] text-muted-foreground">{position + 1}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{item.mother.code}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{item.mother.line || "—"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`num inline-flex min-w-[46px] justify-center rounded-md px-2 py-0.5 text-[12px] font-semibold ${
                          LEVEL_CLASS[indexLevel(item.index)]
                        }`}
                      >
                        {item.index ?? "—"}
                      </span>
                    </td>
                    {item.scores.map((score) => (
                      <td key={score.key} className="num px-5 py-3 text-[12.5px] text-foreground/80">
                        {score.value ?? "—"}
                      </td>
                    ))}
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{item.daughters}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={item.mother.status} map={MOTHER_QUEEN_STATUS} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}