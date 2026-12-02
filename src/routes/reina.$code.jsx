import { createFileRoute, notFound } from "@tanstack/react-router";
import { BadgeCheck, Crown } from "lucide-react";
import { getPublicQueen } from "@/lib/server-fns";
import { DRONE_TYPE, QUEEN_STATUS, fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/reina/$code")({
  loader: async ({ params }) => {
    const queen = await getPublicQueen({ data: { code: params.code } });
    if (!queen) throw notFound();
    return queen;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.code ?? "Reina"} · Trazabilidad` },
      { name: "description", content: "Ficha pública de trazabilidad genética de una reina inseminada." },
    ],
  }),
  component: PublicQueenPage,
});

const CYCLE = [
  { key: "graftDate", label: "Traslarve" },
  { key: "cageDate", label: "Enjaulado" },
  { key: "emergenceDate", label: "Nacimiento" },
  { key: "inseminationDate", label: "Inseminación" },
  { key: "layingDate", label: "Inicio de postura" },
];

function PublicQueenPage() {
  const queen = Route.useLoaderData();
  const status = QUEEN_STATUS[queen.status] ?? { label: queen.status, className: "bg-secondary text-foreground/70" };
  const type = DRONE_TYPE[queen.type]?.label;

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-[hsl(199_22%_18%)] px-5 py-5 text-[hsl(199_15%_92%)]">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[hsl(var(--honey))] text-[hsl(199_22%_14%)]">
            <Crown className="h-5 w-5" />
          </span>
          <div>
            <p className="font-heading text-[15px] font-extrabold tracking-tight">ApiNoah</p>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[hsl(199_12%_70%)]">Inseminación instrumental</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[hsl(150_40%_93%)] px-2.5 py-1 text-[11px] font-semibold text-[hsl(155_45%_26%)]">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verificado
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-7">
        <p className="eyebrow mb-1.5">Ficha de trazabilidad</p>
        <h1 className="num font-heading text-[30px] font-extrabold leading-tight tracking-tight text-foreground sm:text-[34px]">
          {queen.code}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${status.className}`}>
            {status.label}
          </span>
          {type && (
            <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground/70">
              Tipo {type}
            </span>
          )}
          {queen.line && (
            <span className="num text-[12px] text-muted-foreground">Línea {queen.line}</span>
          )}
        </div>

        <section className="panel mt-5 p-5">
          <h2 className="font-heading text-[14px] font-bold tracking-tight">Identificación</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            <Row label="Apiario" value={queen.apiary} />
            <Row label="Reina madre" value={queen.motherCode} />
          </dl>
        </section>

        <section className="panel mt-4 p-5">
          <h2 className="font-heading text-[14px] font-bold tracking-tight">Ciclo de cría</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {CYCLE.map((item) => (
              <Row key={item.key} label={item.label} value={fmtDate(queen[item.key])} />
            ))}
          </dl>
        </section>

        <section className="panel mt-4 p-5">
          <h2 className="font-heading text-[14px] font-bold tracking-tight">Genealogía materna</h2>
          {queen.chain.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-muted-foreground">Sin generaciones anteriores registradas.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {queen.chain.map((item, index) => (
                <li key={item.code} className="flex flex-wrap items-baseline gap-2 border-b border-border pb-2 last:border-0 last:pb-0">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {["Madre", "Abuela", "Bisabuela"][index] ?? `Generación ${index + 1}`}
                  </span>
                  <span className="num text-[13px] font-semibold text-foreground">{item.code}</span>
                  {item.line && <span className="text-[12px] text-muted-foreground">Línea {item.line}</span>}
                  {item.apiary && <span className="text-[12px] text-muted-foreground">· {item.apiary}</span>}
                </li>
              ))}
            </ol>
          )}
        </section>

        <p className="mt-6 text-[11.5px] leading-relaxed text-muted-foreground">
          Esta ficha se genera desde el registro del programa de inseminación instrumental. Los datos se muestran tal
          como fueron registrados y no pueden editarse desde esta página.
        </p>
      </main>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-border py-1.5 last:border-0">
      <dt className="text-[11.5px] uppercase tracking-[0.1em] text-muted-foreground">{label}</dt>
      <dd className="num text-[12.5px] font-semibold text-foreground">{value || "—"}</dd>
    </div>
  );
}