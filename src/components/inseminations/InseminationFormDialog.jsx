import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { Button } from "@/components/ui/button";
import { findConsanguinity } from "@/lib/consanguinity";
import { exportInseminationPdf } from "@/lib/inseminationPdf";
import { RESULT_OPTIONS } from "@/lib/labels";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY = {
  queenId: "",
  date: today(),
  droneLine: "",
  droneOrigin: "",
  droneCount: "",
  semenVolume: "",
  co2Minutes: "",
  technician: "",
  result: "pendiente",
  notes: "",
};

export default function InseminationFormDialog({ open, onOpenChange, queens = [], insemination }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setForm(
      insemination
        ? {
            queenId: insemination.queenId ?? "",
            date: insemination.date ?? "",
            droneLine: insemination.droneLine ?? "",
            droneOrigin: insemination.droneOrigin ?? "",
            droneCount: insemination.droneCount ?? "",
            semenVolume: insemination.semenVolume ?? "",
            co2Minutes: insemination.co2Minutes ?? "",
            technician: insemination.technician ?? "",
            result: insemination.result ?? "pendiente",
            notes: insemination.notes ?? "",
          }
        : EMPTY
    );
  }, [open, insemination]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: lines = [] } = useQuery({
    queryKey: ["lines"],
    queryFn: async () => {
      const page = await base44.entities.BreedingLine.list({ sort: "name", limit: 100 });
      return page.items;
    },
  });

  const lineOptions = lines.map((line) => ({
    value: line.code || line.name,
    label: line.code ? `${line.code} · ${line.name}` : line.name,
  }));
  if (form.droneLine && !lineOptions.some((option) => option.value === form.droneLine)) {
    lineOptions.unshift({ value: form.droneLine, label: form.droneLine });
  }

  const { data: mothers = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 100 });
      return page.items;
    },
  });

  const motherOptions = mothers.map((mother) => ({
    value: mother.code,
    label: mother.line ? `${mother.code} · ${mother.line}` : mother.code,
  }));
  if (form.droneOrigin && !motherOptions.some((option) => option.value === form.droneOrigin)) {
    motherOptions.unshift({ value: form.droneOrigin, label: form.droneOrigin });
  }

  const { data: users = [] } = useAppUsers();
  const technicianOptions = users.map((user) => ({ value: userLabel(user), label: userLabel(user) }));
  if (form.technician && !technicianOptions.some((option) => option.value === form.technician)) {
    technicianOptions.unshift({ value: form.technician, label: form.technician });
  }

  const selectedQueen = queens.find((item) => item.id === form.queenId);
  const consanguinity = findConsanguinity({
    queen: selectedQueen,
    mothers,
    droneLine: form.droneLine,
    droneOrigin: form.droneOrigin,
  });

  const exportPdf = async () => {
    if (!selectedQueen) {
      toast.error("Selecciona la reina para exportar la ficha");
      return;
    }
    try {
      await exportInseminationPdf({ queen: selectedQueen, form });
      toast.success("Ficha PDF generada");
    } catch {
      toast.error("No se pudo generar el PDF");
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload) => {
      if (insemination) {
        await base44.entities.Insemination.update(insemination.id, payload);
        return;
      }
      await base44.entities.Insemination.create(payload);
      if (payload.queenId) {
        await base44.entities.Queen.update(payload.queenId, {
          status: payload.result === "aceptada" ? "en_postura" : "inseminada",
          inseminationDate: payload.date,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inseminations"] });
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      toast.success(insemination ? "Inseminación actualizada" : "Inseminación registrada");
      onOpenChange(false);
    },
    onError: () => toast.error(insemination ? "No se pudo actualizar la inseminación" : "No se pudo registrar la inseminación"),
  });

  const submit = (event) => {
    event.preventDefault();
    const queen = queens.find((item) => item.id === form.queenId);
    if (!queen) {
      toast.error("Selecciona la reina inseminada");
      return;
    }
    if (consanguinity) {
      toast.error(`No se puede inseminar por consanguinidad: ${consanguinity}`);
      return;
    }
    mutation.mutate({
      date: form.date,
      queenId: queen.id,
      queenCode: queen.code,
      line: queen.line ?? "",
      droneLine: form.droneLine,
      droneOrigin: form.droneOrigin,
      droneCount: form.droneCount ? Number(form.droneCount) : undefined,
      semenVolume: form.semenVolume ? Number(form.semenVolume) : undefined,
      co2Minutes: form.co2Minutes ? Number(form.co2Minutes) : undefined,
      technician: form.technician,
      result: form.result,
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={insemination ? "Editar inseminación" : "Registrar inseminación"}
      description="La reina pasa automáticamente a estado inseminada o en postura."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel={insemination ? "Guardar" : "Registrar"}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Reina *" className="sm:col-span-2">
          <Select value={form.queenId || undefined} onValueChange={(v) => set("queenId", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una reina" />
            </SelectTrigger>
            <SelectContent>
              {queens.map((queen) => (
                <SelectItem key={queen.id} value={queen.id}>
                  {queen.code}
                  {queen.line ? ` · ${queen.line}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha de inseminación">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Línea de zánganos">
          <Select value={form.droneLine || "none"} onValueChange={(v) => set("droneLine", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona línea" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin línea</SelectItem>
              {lineOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Origen de zánganos">
          <Select value={form.droneOrigin || "none"} onValueChange={(v) => set("droneOrigin", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona reina madre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin origen</SelectItem>
              {motherOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="N.º de zánganos">
          <Input
            type="number"
            min="0"
            value={form.droneCount}
            onChange={(e) => set("droneCount", e.target.value)}
            placeholder="12"
          />
        </Field>
        <Field label="Semen (µl)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.semenVolume}
            onChange={(e) => set("semenVolume", e.target.value)}
            placeholder="2.0"
          />
        </Field>
        <Field label="CO₂ (min)">
          <Input
            type="number"
            step="0.5"
            min="0"
            value={form.co2Minutes}
            onChange={(e) => set("co2Minutes", e.target.value)}
            placeholder="4"
          />
        </Field>
        <Field label="Técnico">
          <Select value={form.technician || "none"} onValueChange={(v) => set("technician", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona técnico" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin técnico</SelectItem>
              {technicianOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Resultado">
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
      </div>
      <Button type="button" variant="outline" size="sm" onClick={exportPdf} disabled={!selectedQueen} className="w-full sm:w-auto">
        <FileDown className="h-3.5 w-3.5" />
        Exportar ficha en PDF
      </Button>
      {consanguinity && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-[11.5px] leading-relaxed text-destructive">
          No se puede inseminar por consanguinidad: {consanguinity}. Cambia la línea de zánganos o su origen.
        </p>
      )}
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}