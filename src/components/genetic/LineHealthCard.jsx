import { LEVEL_INFO } from "@/lib/geneticHealth";

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-secondary/50 px-2 py-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
      <p className="num mt-0.5 font-heading text-[15px] font-extrabold leading-none">{value}</p>
    </div>
  );
}

export default function LineHealthCard({ data }) {
  const info = LEVEL_INFO[data.level];

  return (
    <div className={`rounded-2xl border bg-card p-4 ${info.panel}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="eyebrow">Línea</p>
          <h3 className="font-heading text-[16px] font-extrabold tracking-tight">{data.line}</h3>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em] ${info.badge}`}>
          {info.short}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Reinas activas" value={data.total} />
        <Stat label="Madres dif." value={data.distinctMothers} />
        <Stat label="Hijas 1 madre" value={`${data.share}%`} />
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div className={`h-full rounded-full ${info.bar}`} style={{ width: `${Math.min(data.share, 100)}%` }} />
      </div>
      <p className={`mt-2 text-[11.5px] font-semibold leading-relaxed ${info.text}`}>{info.message}</p>

      {data.dominantMother && (
        <p className="mt-2 text-[11.5px] text-muted-foreground">
          Madre dominante <span className="font-semibold text-foreground/80">{data.dominantMother}</span> ·{" "}
          <span className="num">
            {data.dominantCount} de {data.total}
          </span>{" "}
          {data.dominantCount === 1 ? "hija activa" : "hijas activas"}
        </p>
      )}

      {data.recommendation && (
        <div className="mt-3 rounded-lg border bg-secondary/40 px-3 py-2">
          <p className="text-[11.5px] leading-relaxed text-foreground/80">{data.recommendation.text}</p>
          <p className="mt-1 text-[11.5px] font-semibold text-foreground/80">
            Zánganos aptos para abrir sangre en la línea: <span className="num">{data.droneLots}</span>
          </p>
        </div>
      )}
    </div>
  );
}