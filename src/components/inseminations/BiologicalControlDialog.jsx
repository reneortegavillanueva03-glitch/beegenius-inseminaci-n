import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import {
  BROOD_PATTERN_OPTIONS,
  REJECTION_REASON_OPTIONS,
  RESULT_OPTIONS,
  fmtDate,
} from "@/lib/labels";
import { logAudit } from "@/lib/audit";

const today = () => new Date().toISOString().slice(0, 10);
const num = (value) => (value === "" || value === undefined || value === null ? undefined : Number(value));

const EMPTY = {
  controlDate: today(),
  spermathecaFill: "",
  spermCount: "",
  droneBroodPercent: "",
  broodPattern: "compacta",
  result: "aceptada",
  rejectionReason: "reina_no_acepto",
  controlNotes: "",
};

export default function BiologicalControlDialog({ open, onOpenChange, insemination }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open || !insemination) return;
    setForm({
      controlDate: insemination.controlDate ?? today(),
      spermathecaFill: insemination.spermathecaFill ?? "",
      spermCount: insemination.spermCount ?? "",
      droneBroodPercent: insemination.droneBroodPercent ?? "",
      broodPattern: insemination.broodPattern ?? "compacta",
      result: insemination.result === "pendiente" ? "aceptada" : insemination.result ?? "aceptada",
      rejectionReason: insemination.rejectionReason ?? "reina_no_acepto",
      controlNotes: insemination.controlNotes ?? "",
    });
  }, [open, insemination]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: async () => {
      const rejected = form.result === "rechazada";
      await base44.entities.Insemination.update(insemination.id, {
        controlDate: form.controlDate,
        spermathecaFill: num(form.spermathecaFill),
        spermCount: num(form.spermCount),
        droneBroodPercent: num(form.droneBroodPercent),
        broodPattern: form.broodPattern,
        result: form.result,
        rejectionReason: rejected ? form.rejectionReason : "",
        controlNotes: form.controlNotes,
      });
      await logAudit({
        module: "Inseminaciones",
        recordCode: insemination.queenCode,
        action: "actualizado",
        detail: `Control biológico · ${form.result}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inseminations"] });
      toast.success("Control biológico guardado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el control"),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Control biológico · ${insemination?.queenCode ?? ""}`}
      description={`Inseminación del ${fmtDate(insemination?.date)}. Se revisa entre los 7 y 14 días.`}
      onSubmit={(event) => {
        event.preventDefault();
        mutation.mutate();
      }}
      submitting={mutation.isPending}
      submitLabel="Guardar control"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Fecha del control">
          <Input type="date" value={form.controlDate} onChange={(e) => set("controlDate", e.target.value)} />
        </Field>
        <Field label="Llenado de espermateca (%)">
          <Input
            type="number"
            min="0"
            max="100"
            value={form.spermathecaFill}
            onChange={(e) => set("spermathecaFill", e.target.value)}
            placeholder="80"
          />
        </Field>
        <Field label="Espermatozoides (millones)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.spermCount}
            onChange={(e) => set("spermCount", e.target.value)}
            placeholder="3.5"
          />
        </Field>
        <Field label="Cría de zánganos (%)" hint="Un valor alto indica inseminación insuficiente">
          <Input
            type="number"
            min="0"
            max="100"
            value={form.droneBroodPercent}
            onChange={(e) => set("droneBroodPercent", e.target.value)}
            placeholder="5"
          />
        </Field>
        <Field label="Patrón de postura">
          <Select value={form.broodPattern} onValueChange={(v) => set("broodPattern", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BROOD_PATTERN_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Resultado final">
          <Select value={form.result} onValueChange={(v) => set("result", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RESULT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {form.result === "rechazada" && (
          <Field label="Causa del rechazo" className="sm:col-span-2">
            <Select value={form.rejectionReason} onValueChange={(v) => set("rejectionReason", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REJECTION_REASON_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </div>
      <Field label="Observaciones">
        <Textarea rows={2} value={form.controlNotes} onChange={(e) => set("controlNotes", e.target.value)} />
      </Field>
    </FormDialog>
  );
}