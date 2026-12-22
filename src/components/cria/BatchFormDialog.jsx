import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import StatusBadge from "@/components/common/StatusBadge";
import { BREEDING_BATCH_STATUS } from "@/lib/labels";
import { batchStatusOf } from "@/lib/batchStatus";
import { logAudit } from "@/lib/audit";

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (value, days) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const EMPTY = {
  code: "",
  graftDate: today(),
  cageDate: addDays(today(), 10),
  emergenceDate: addDays(today(), 12),
  motherCode: "",
  line: "",
  cells: "",
  acceptedCells: "",
  destination: "",
  status: "en_cria",
  notes: "",
};

export default function BatchFormDialog({ open, onOpenChange, batch, suggestedCode = "" }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: motherQueens = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: lines = [] } = useQuery({
    queryKey: ["lines"],
    queryFn: async () => {
      const page = await base44.entities.BreedingLine.list({ sort: "name", limit: 100 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      batch
        ? {
            code: batch.code ?? "",
            graftDate: batch.graftDate ?? "",
            cageDate: batch.cageDate || addDays(batch.graftDate, 10),
            emergenceDate: batch.emergenceDate || addDays(batch.graftDate, 12),
            motherCode: batch.motherCode ?? "",
            line: batch.line ?? "",
            cells: batch.cells ?? "",
            acceptedCells: batch.acceptedCells ?? "",
            destination: batch.destination ?? "",
            status: batch.status ?? "en_cria",
            notes: batch.notes ?? "",
          }
        : { ...EMPTY, code: suggestedCode }
    );
  }, [open, batch, suggestedCode]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const pickMother = (code) => {
    const mother = motherQueens.find((item) => item.code === code);
    setForm((prev) => ({ ...prev, motherCode: code, line: mother?.line || prev.line }));
  };

  // El enjaulado y el nacimiento se recalculan al cambiar el traslarve
  const setGraftDate = (value) =>
    setForm((prev) => ({
      ...prev,
      graftDate: value,
      cageDate: addDays(value, 10),
      emergenceDate: addDays(value, 12),
    }));

  const acceptance =
    Number(form.cells) > 0 && form.acceptedCells !== ""
      ? Math.round((Number(form.acceptedCells) / Number(form.cells)) * 100)
      : null;

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const record = batch
        ? await base44.entities.BreedingBatch.update(batch.id, payload)
        : await base44.entities.BreedingBatch.create(payload);
      await logAudit({
        module: "Lotes de cría",
        recordCode: payload.code,
        action: batch ? "actualizado" : "creado",
        detail: payload.cells ? `${payload.cells} celdas` : "",
      });
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      toast.success(batch ? "Lote actualizado" : "Lote de cría registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el lote"),
  });

  const submit = async (event) => {
    event.preventDefault();
    if (!form.code.trim()) {
      toast.error("El código del lote es obligatorio");
      return;
    }
    if (!form.graftDate) {
      toast.error("Indica la fecha de traslarve");
      return;
    }
    const existing = await base44.entities.BreedingBatch.filter({ code: form.code.trim() }, { limit: 5 });
    if (existing.items.some((item) => item.id !== batch?.id)) {
      toast.error(`Código ya registrado: ${form.code.trim()}`);
      return;
    }
    mutation.mutate({
      code: form.code.trim(),
      graftDate: form.graftDate,
      cageDate: form.cageDate,
      emergenceDate: form.emergenceDate,
      motherCode: form.motherCode,
      line: form.line,
      cells: form.cells === "" ? undefined : Number(form.cells),
      acceptedCells: form.acceptedCells === "" ? undefined : Number(form.acceptedCells),
      destination: form.destination,
      status: batchStatusOf(form),
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={batch ? "Editar lote de cría" : "Nuevo lote de cría"}
      description="Un lote es un traslarve: celdas puestas el mismo día a partir de una reina madre."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-LC-01" />
        </Field>
        <Field label="Fecha de traslarve *">
          <Input type="date" value={form.graftDate} onChange={(e) => setGraftDate(e.target.value)} />
        </Field>
        <Field label="Fecha de enjaulado" hint="Calculada desde el traslarve (10 días)">
          <Input type="date" value={form.cageDate} onChange={(e) => set("cageDate", e.target.value)} />
        </Field>
        <Field label="Fecha de nacimiento" hint="Calculada desde el traslarve (12 días)">
          <Input type="date" value={form.emergenceDate} onChange={(e) => set("emergenceDate", e.target.value)} />
        </Field>
        <Field label="Reina madre">
          <Select value={form.motherCode || "none"} onValueChange={(v) => pickMother(v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona reina madre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin asignar</SelectItem>
              {motherQueens.map((mother) => (
                <SelectItem key={mother.id} value={mother.code}>
                  {mother.code}
                  {mother.line ? ` · ${mother.line}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Línea">
          <Select value={form.line || "none"} onValueChange={(v) => set("line", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona línea" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin línea</SelectItem>
              {lines.map((line) => (
                <SelectItem key={line.id} value={line.name}>
                  {line.name}
                  {line.code ? ` · ${line.code}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Celdas traslarvadas">
          <Input
            type="number"
            min="0"
            value={form.cells}
            onChange={(e) => set("cells", e.target.value)}
            placeholder="30"
          />
        </Field>
        <Field label="Celdas aceptadas">
          <Input
            type="number"
            min="0"
            value={form.acceptedCells}
            onChange={(e) => set("acceptedCells", e.target.value)}
            placeholder="24"
          />
        </Field>
        <Field label="Destino">
          <Input
            value={form.destination}
            onChange={(e) => set("destination", e.target.value)}
            placeholder="Núcleos de fecundación"
          />
        </Field>
        <Field label="Estado" hint="Se actualiza solo según las fechas del lote">
          <div className="flex h-9 items-center">
            <StatusBadge value={batchStatusOf(form)} map={BREEDING_BATCH_STATUS} />
          </div>
        </Field>
        <Field label="Cerrar lote" hint="El lote deja de contar como activo">
          <div className="flex h-9 items-center">
            <Switch
              checked={form.status === "cerrado"}
              onCheckedChange={(value) => set("status", value ? "cerrado" : "en_cria")}
            />
          </div>
        </Field>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-lg border bg-secondary/40 px-3 py-2 text-[11.5px]">
        <span className="text-muted-foreground">Aceptación del lote</span>
        <span className="num font-semibold text-foreground/80">{acceptance == null ? "—" : `${acceptance}%`}</span>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}