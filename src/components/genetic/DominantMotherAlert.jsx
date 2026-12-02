import { AlertTriangle } from "lucide-react";
import { LEVEL_INFO } from "@/lib/geneticHealth";

export default function DominantMotherAlert({ data }) {
  const info = LEVEL_INFO[data.level];

  return (
    <div className={`flex gap-3 rounded-2xl border p-4 ${info.panel} ${data.level === "red" ? "bg-destructive/5" : "bg-[hsl(40_84%_97%)]"}`}>
      <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${info.badge}`}>
        <AlertTriangle className="h-4 w-4" />
      </span>
      <div>
        <p className="font-heading text-[13px] font-bold tracking-tight">Alerta de madre dominante</p>
        <p className="mt-1 text-[12px] leading-relaxed text-foreground/80">
          La madre <span className="font-bold">{data.dominantMother}</span> tiene{" "}
          <span className="num">{data.dominantCount}</span> {data.dominantCount === 1 ? "hija activa" : "hijas activas"} de{" "}
          <span className="num">{data.total}</span> en la línea {data.line}. Riesgo alto de consanguinidad. No cruces
          hijas de {data.dominantMother} entre sí.
        </p>
      </div>
    </div>
  );
}