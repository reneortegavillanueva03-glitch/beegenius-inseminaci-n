import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/labels";

const TONE = {
  hecho: "bg-success-soft text-success border-success-border",
  hoy: "bg-honey text-honey-ink border-honey",
  proximo: "bg-secondary text-muted-foreground border-border",
};

export default function TraslarveTimeline({ steps }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {steps.map((step) => (
        <li key={step.key} className="flex gap-3 rounded-xl border bg-card p-3.5">
          <span
            className={cn(
              "num mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-semibold",
              TONE[step.status]
            )}
          >
            {step.status === "hecho" ? <Check className="h-3.5 w-3.5" /> : step.offset}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="text-[13px] font-semibold text-foreground">{step.label}</p>
              <span className="num text-[11px] text-muted-foreground">
                día {step.offset}
                {step.offsetEnd ? ` a ${step.offsetEnd}` : ""}
              </span>
            </div>
            <p className="num mt-0.5 text-[12.5px] font-semibold text-foreground/80">{fmtDate(step.date)}</p>
            <p className="mt-0.5 text-[11.5px] leading-snug text-muted-foreground">{step.hint}</p>
            {step.remaining && <p className="mt-1 text-[11px] font-semibold text-primary">{step.remaining}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}