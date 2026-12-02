import { LEVEL_INFO } from "@/lib/geneticHealth";

const STYLE = {
  blocked: {
    label: "CRUCE BLOQUEADO",
    panel: "border-destructive/40 bg-destructive/10",
    text: "text-destructive",
  },
  warning: {
    label: "CRUCE CON ADVERTENCIA",
    panel: "border-[hsl(40_82%_55%)] bg-[hsl(40_84%_93%)]",
    text: "text-[hsl(32_70%_26%)]",
  },
  ok: {
    label: "CRUCE APTO",
    panel: "border-[hsl(150_35%_72%)] bg-[hsl(150_40%_93%)]",
    text: "text-[hsl(155_45%_24%)]",
  },
};

export default function SimulationResult({ queen, drone, crossing, lineInfo }) {
  if (!queen || !drone) {
    return (
      <div className="panel p-8 text-center text-[12.5px] text-muted-foreground">
        Elige una reina y un lote de zánganos para ver cómo resultaría el cruce antes de inseminar.
      </div>
    );
  }

  const style = STYLE[crossing?.level] ?? STYLE.warning;
  const diversity = lineInfo ? LEVEL_INFO[lineInfo.level] : null;

  return (
    <div className="space-y-3">
      <div className={`rounded-2xl border px-5 py-4 ${style.panel}`}>
        <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${style.text}`}>{style.label}</p>
        <p className={`mt-1 font-heading text-[16px] font-bold tracking-tight ${style.text}`}>
          {crossing?.tag ?? "Sin evaluar"}
        </p>
        {crossing?.message && crossing.message !== crossing.tag && (
          <p className="mt-1 text-[12px] text-foreground/75">{crossing.message}</p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Reina</p>
          <p className="num mt-1 text-[14px] font-bold">{queen.code}</p>
          <p className="text-[12px] text-muted-foreground">
            {[queen.line, queen.type, queen.motherCode ? `madre ${queen.motherCode}` : "madre sin registrar"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Zánganos</p>
          <p className="num mt-1 text-[14px] font-bold">{drone.code}</p>
          <p className="text-[12px] text-muted-foreground">
            {[drone.line, drone.type, drone.motherCode ? `madre ${drone.motherCode}` : "madre sin registrar"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>

      <div className="panel p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Diversidad de la línea {lineInfo?.line ?? "de la reina"}
          </p>
          {diversity && (
            <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${diversity.badge}`}>
              {diversity.short}
            </span>
          )}
        </div>
        {lineInfo ? (
          <>
            <p className="num mt-2 text-[15px] font-bold">
              {lineInfo.diversity}% diversidad · {lineInfo.share}% concentración de {lineInfo.dominantMother || "—"}
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              {lineInfo.total} reinas activas y {lineInfo.distinctMothers} madres distintas en la línea.
            </p>
            {lineInfo.recommendation && (
              <p className="mt-2 rounded-lg bg-secondary/60 px-3 py-2 text-[11.5px] font-medium text-foreground/80">
                {lineInfo.recommendation.text}
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">
            La reina no tiene línea registrada: no se puede medir la diversidad de su línea.
          </p>
        )}
      </div>
    </div>
  );
}