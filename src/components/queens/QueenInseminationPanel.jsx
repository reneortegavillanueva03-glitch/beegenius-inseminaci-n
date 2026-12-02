import { FlaskConical } from "lucide-react";
import StatusBadge from "@/components/common/StatusBadge";
import { RESULT, fmtDate } from "@/lib/labels";

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{label}</span>
      <span className="num text-right text-[12.5px] text-foreground">{value || "—"}</span>
    </div>
  );
}

export default function QueenInseminationPanel({ inseminations = [] }) {
  const latest = inseminations[0];

  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-heading text-[15px] font-bold tracking-tight">Inseminación</h2>
        {latest && <StatusBadge value={latest.result} map={RESULT} />}
      </div>

      {!latest ? (
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
          Sin inseminación registrada. Regístrala desde la sección Inseminaciones.
        </p>
      ) : (
        <>
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-accent/70 px-2.5 py-2 text-[12px] font-semibold text-accent-foreground">
            <FlaskConical className="h-3.5 w-3.5" />
            Fue inseminada el {fmtDate(latest.date)}
          </p>
          <div className="mt-3 space-y-2">
            <Row label="Línea de zánganos" value={latest.droneLine} />
            <Row label="Origen de zánganos" value={latest.droneOrigin} />
            <Row label="Técnico" value={latest.technician} />
            <Row label="Zánganos" value={latest.droneCount ? String(latest.droneCount) : ""} />
            <Row label="Semen" value={latest.semenVolume ? `${latest.semenVolume} µl` : ""} />
          </div>
          {inseminations.length > 1 && (
            <p className="mt-3 text-[11.5px] text-muted-foreground">
              {inseminations.length} inseminaciones registradas en el historial.
            </p>
          )}
        </>
      )}
    </div>
  );
}