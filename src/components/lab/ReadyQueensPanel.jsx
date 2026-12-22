import { Link } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { daysSince, isQueenReady } from "@/lib/inseminationReadiness";

export default function ReadyQueensPanel({ queens = [] }) {
  const ready = queens
    .map((queen) => ({ ...queen, age: daysSince(queen.emergenceDate) }))
    .filter(isQueenReady)
    .sort((a, b) => b.age - a.age);

  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2">
        <Crown className="h-4 w-4 text-honey" />
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Listas para inseminar</h2>
      </div>
      <p className="mt-0.5 text-[11.5px] text-muted-foreground">Vírgenes de 5 a 8 días desde el nacimiento</p>

      {ready.length === 0 ? (
        <p className="mt-4 rounded-lg border bg-secondary/40 px-3 py-3 text-[12px] text-muted-foreground">
          Ninguna reina está en la ventana óptima hoy.
        </p>
      ) : (
        <ul className="mt-3 divide-y">
          {ready.slice(0, 8).map((queen) => (
            <li key={queen.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <Link
                  to="/reinas/$queenId"
                  params={{ queenId: queen.id }}
                  className="num text-[12.5px] font-semibold text-foreground hover:text-primary"
                >
                  {queen.code}
                </Link>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[queen.line, queen.apiary].filter(Boolean).join(" · ") || "Sin línea"}
                </p>
              </div>
              <span className="num shrink-0 rounded-md bg-honey-soft px-2 py-1 text-[11px] font-semibold text-honey-ink">
                {queen.age} días
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}