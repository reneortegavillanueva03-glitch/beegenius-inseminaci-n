import { QUEEN_CHANGE_REASON, fmtDate } from "@/lib/labels";

// Última sustitución de reina de una colmena o núcleo, con su motivo.
export default function QueenChangeLine({ change }) {
  if (!change) return null;
  return (
    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px]">
      <span className="shrink-0 text-muted-foreground">Último cambio</span>
      <span className="truncate text-right text-foreground/80">
        {QUEEN_CHANGE_REASON[change.reason]?.label ?? change.reason} · {fmtDate(change.date)}
      </span>
    </div>
  );
}