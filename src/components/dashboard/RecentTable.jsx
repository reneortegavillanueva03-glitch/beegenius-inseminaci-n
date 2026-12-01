import { Link } from "@tanstack/react-router";
import StatusBadge from "@/components/common/StatusBadge";
import { RESULT, fmtShortDate } from "@/lib/labels";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { label: "Reina" },
  { label: "Línea" },
  { label: "Zánganos", className: "hidden md:table-cell" },
  { label: "Fecha" },
  { label: "Volumen", className: "hidden sm:table-cell" },
  { label: "Resultado" },
];

export default function RecentTable({ inseminations }) {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-5 sm:px-5">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Últimas inseminaciones</h2>
        <Link to="/inseminaciones" className="shrink-0 text-[12px] font-medium text-primary hover:underline">
          Ver todas
        </Link>
      </div>

      {inseminations.length === 0 ? (
        <p className="px-4 pb-6 text-[12.5px] leading-relaxed text-muted-foreground sm:px-5">
          Aún no hay inseminaciones registradas en esta temporada.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-y bg-secondary/50">
                {COLUMNS.map((column) => (
                  <th
                    key={column.label}
                    className={cn(
                      "px-4 py-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:px-5",
                      column.className
                    )}
                  >
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inseminations.map((row) => (
                <tr key={row.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 sm:px-5">
                    {row.queenId ? (
                      <Link
                        to="/reinas/$queenId"
                        params={{ queenId: row.queenId }}
                        className="num text-[12.5px] font-semibold text-foreground hover:text-primary"
                      >
                        {row.queenCode}
                      </Link>
                    ) : (
                      <span className="num text-[12.5px] font-semibold text-foreground">{row.queenCode}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-foreground/80 sm:px-5">{row.line || "—"}</td>
                  <td className="hidden px-4 py-3 text-[12.5px] text-foreground/80 md:table-cell md:px-5">
                    {row.droneLine || "—"}
                  </td>
                  <td className="px-4 py-3 text-[12.5px] text-muted-foreground sm:px-5">{fmtShortDate(row.date)}</td>
                  <td className="num hidden px-4 py-3 text-[12.5px] text-foreground/80 sm:table-cell sm:px-5">
                    {row.semenVolume ? `${row.semenVolume} µl` : "—"}
                  </td>
                  <td className="px-4 py-3 sm:px-5">
                    <StatusBadge value={row.result} map={RESULT} />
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