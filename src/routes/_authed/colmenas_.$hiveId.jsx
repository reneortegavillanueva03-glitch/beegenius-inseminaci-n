import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowLeft, ClipboardList, Crown, Droplets, MapPin, Pill } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { HIVE_STATUS, INSPECTION_TYPE, QUEEN_CHANGE_REASON, fmtDate } from "@/lib/labels";
import { varroaPercent } from "@/lib/varroa";

export const Route = createFileRoute("/_authed/colmenas_/$hiveId")({
  head: () => ({ meta: [{ title: "Ficha de colmena · Apiario" }] }),
  component: HiveDetailPage,
});

function HiveDetailPage() {
  const { hiveId } = Route.useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["hive-detail", hiveId],
    queryFn: async () => {
      const hive = await base44.entities.Hive.get(hiveId);
      const [inspections, treatments, harvests, queens, queenChanges, varroaChecks] = await Promise.all([
        base44.entities.HiveInspection.filter({ hiveCode: hive.code }, { sort: "-date", limit: 50 }),
        base44.entities.Treatment.filter({ target: hive.code }, { sort: "-date", limit: 50 }),
        base44.entities.Harvest.filter({ hiveCode: hive.code }, { sort: "-date", limit: 50 }),
        base44.entities.Queen.list({ sort: "-created_date", limit: 300 }),
        base44.entities.QueenChange.filter({ hiveCode: hive.code }, { sort: "-date", limit: 50 }),
        base44.entities.VarroaCheck.filter({ hiveCode: hive.code }, { sort: "-date", limit: 50 }),
      ]);
      return {
        hive,
        inspections: inspections.items,
        treatments: treatments.items,
        harvests: harvests.items,
        queens: queens.items,
        queenChanges: queenChanges.items,
        varroaChecks: varroaChecks.items,
      };
    },
  });

  if (isLoading) {
    return (
      <>
        <PageHeader eyebrow="Operación" title="Ficha de colmena" description="Cargando el historial de la colmena." />
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-2xl bg-secondary/60" />
          ))}
        </div>
      </>
    );
  }

  const hive = data?.hive;
  const queens = data?.queens ?? [];
  const currentQueen = queens.find((queen) => queen.code === hive?.queenCode);
  const previousQueen = queens.find((queen) => queen.code === hive?.previousQueenCode);

  const events = [
    ...(data?.inspections ?? []).map((item) => ({
      id: `i-${item.id}`,
      date: item.date,
      icon: ClipboardList,
      title: `Revisión · ${INSPECTION_TYPE[item.type]?.label ?? item.type ?? "rutina"}`,
      detail: [
        item.broodFrames != null ? `${item.broodFrames} panales de cría` : null,
        item.honeyFrames != null ? `${item.honeyFrames} de miel` : null,
        item.photoUris?.length ? `${item.photoUris.length} foto(s)` : null,
        item.technician,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
    ...(data?.varroaChecks ?? []).map((item) => {
      const percent = varroaPercent(item) ?? item.percent;
      return {
        id: `v-${item.id}`,
        date: item.date,
        icon: Activity,
        title: `Varroa · ${percent == null ? "sin dato" : `${percent} %`}`,
        detail: [item.technician, item.notes].filter(Boolean).join(" · "),
      };
    }),
    ...(data?.treatments ?? []).map((item) => ({
      id: `t-${item.id}`,
      date: item.date,
      icon: Pill,
      title: `Tratamiento · ${item.product || item.code}`,
      detail: [item.dose, item.withdrawalDays ? `carencia ${item.withdrawalDays} días` : null, item.responsible]
        .filter(Boolean)
        .join(" · "),
    })),
    ...(data?.harvests ?? []).map((item) => ({
      id: `h-${item.id}`,
      date: item.date,
      icon: Droplets,
      title: `Cosecha · ${item.kg} kg`,
      detail: item.notes || "",
    })),
    ...(data?.queenChanges ?? []).map((item) => ({
      id: `q-${item.id}`,
      date: item.date,
      icon: Crown,
      title: `Cambio de reina · ${item.newQueenCode}`,
      detail: [
        QUEEN_CHANGE_REASON[item.reason]?.label ?? item.reason,
        item.previousQueenCode ? `salió ${item.previousQueenCode}` : null,
        item.notes,
      ]
        .filter(Boolean)
        .join(" · "),
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title={`Colmena ${hive?.code ?? ""}`}
        description={hive?.location ? `Ubicada en ${hive.location}` : "Sin ubicación registrada"}
        actions={
          <Button asChild variant="outline">
            <Link to="/colmenas">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Volver a colmenas
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Estado</p>
          <div className="mt-2">
            <StatusBadge value={hive?.status} map={HIVE_STATUS} />
          </div>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Ubicación</p>
          <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium">
            <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
            {hive?.location || "Sin ubicación"}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Miel acumulada</p>
          <p className="num mt-2 text-[15px] font-bold">{hive?.honeyKg == null ? "—" : `${hive.honeyKg} kg`}</p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Última revisión</p>
          <p className="num mt-2 text-[13px] font-medium">{fmtDate(hive?.lastRevision)}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="panel p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <Crown className="h-3.5 w-3.5" /> Reina actual
          </p>
          <p className="num mt-2 text-[15px] font-bold">{hive?.queenCode || "Sin asignar"}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {currentQueen
              ? [currentQueen.line, currentQueen.type, currentQueen.motherCode ? `madre ${currentQueen.motherCode}` : null]
                  .filter(Boolean)
                  .join(" · ")
              : "Sin datos de la reina en el registro"}
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Reina anterior</p>
          <p className="num mt-2 text-[15px] font-bold">{hive?.previousQueenCode || "—"}</p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {previousQueen ? [previousQueen.line, previousQueen.motherCode ? `madre ${previousQueen.motherCode}` : null].filter(Boolean).join(" · ") : "—"}
          </p>
        </div>
      </div>

      <div className="panel mt-4 overflow-hidden">
        <div className="border-b px-5 py-4">
          <h2 className="font-heading text-[15px] font-bold tracking-tight">Historial de la colmena</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">Revisiones, tratamientos, cosechas y cambios de reina en orden cronológico</p>
        </div>
        {events.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Sin historial todavía"
            description="Las revisiones, tratamientos y cosechas de esta colmena aparecerán aquí."
          />
        ) : (
          <ol className="divide-y">
            {events.map((event) => {
              const Icon = event.icon;
              return (
                <li key={event.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-foreground">{event.title}</p>
                    {event.detail && <p className="mt-0.5 text-[11.5px] text-muted-foreground">{event.detail}</p>}
                  </div>
                  <span className="num shrink-0 text-[11.5px] text-muted-foreground">{fmtDate(event.date)}</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}