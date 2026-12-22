import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import StatusBadge from "@/components/common/StatusBadge";
import { VARROA_METHOD_OPTIONS } from "@/lib/labels";
import { UMBRAL_VARROA, VARROA_LEVEL, varroaLevel, varroaPercent } from "@/lib/varroa";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  hiveCode: "",
  date: today(),
  method: "alcohol",
  beesCount: "300",
  mitesCount: "",
  threshold: String(UMBRAL_VARROA),
  technician: "",
  notes: "",
};

export default function VarroaFormDialog({ open, onOpenChange, check }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      check
        ? {
            hiveCode: check.hiveCode ?? "",
            date: check.date ?? "",
            method: check.method ?? "alcohol",
            beesCount: check.beesCount ?? "",
            mitesCount: check.mitesCount ?? "",
            threshold: check.threshold ?? UMBRAL_VARROA,
            technician: check.technician ?? "",
            notes: check.notes ?? "",
          }
        : EMPTY
    );
  }, [open, check]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: users = [] } = useAppUsers();
  const responsibleOptions = [...new Set(users.map((user) => userLabel(user)))].map((label) => ({
    value: label,
    label,
  }));
  if (form.technician && !responsibleOptions.some((option) => option.value === form.technician)) {
    responsibleOptions.unshift({ value: form.technician, label: form.technician });
  }

  const percent = varroaPercent({ beesCount: form.beesCount, mitesCount: form.mitesCount });
  const threshold = form.threshold === "" ? UMBRAL_VARROA : Number(form.threshold);
  const level = percent == null ? null : varroaLevel(percent, threshold);

  const mutation = useMutation({
    mutationFn: (payload) =>
      check
        ? base44.entities.VarroaCheck.update(check.id, payload)
        : base44.entities.VarroaCheck.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["varroa-checks"] });
      toast.success(check ? "Monitoreo actualizado" : "Monitoreo registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el monitoreo"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.hiveCode) {
      toast.error("Selecciona la colmena monitoreada");
      return;
    }
    if (form.mitesCount === "") {
      toast.error("Indica cuántos ácaros contaste");
      return;
    }
    mutation.mutate({
      ...form,
      beesCount: Number(form.beesCount) || 0,
      mitesCount: Number(form.mitesCount),
      threshold,
      percent,
      date: form.date || today(),
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={check ? "Editar monitoreo de varroa" : "Nuevo monitoreo de varroa"}
      description="Cuenta los ácaros de una muestra de abejas y el sistema calcula la infestación por cada 100 abejas."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Colmena *">
          <Select value={form.hiveCode || "none"} onValueChange={(v) => set("hiveCode", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una colmena" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Selecciona una colmena</SelectItem>
              {hives.map((hive) => (
                <SelectItem key={hive.id} value={hive.code}>
                  {hive.location ? `${hive.code} · ${hive.location}` : hive.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Método">
          <Select value={form.method} onValueChange={(v) => set("method", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VARROA_METHOD_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Abejas muestreadas">
          <Input
            type="number"
            min="1"
            value={form.beesCount}
            onChange={(e) => set("beesCount", e.target.value)}
            placeholder="300"
          />
        </Field>
        <Field label="Ácaros contados *">
          <Input
            type="number"
            min="0"
            value={form.mitesCount}
            onChange={(e) => set("mitesCount", e.target.value)}
            placeholder="9"
          />
        </Field>
        <Field label="Umbral de tratamiento (%)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.threshold}
            onChange={(e) => set("threshold", e.target.value)}
            placeholder="3"
          />
        </Field>
        <Field label="Responsable">
          <Select
            value={form.technician || "none"}
            onValueChange={(v) => set("technician", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecciona responsable" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin responsable</SelectItem>
              {responsibleOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="flex items-center justify-between rounded-lg border bg-secondary/40 px-3 py-2">
        <span className="text-[11.5px] font-medium text-muted-foreground">Infestación calculada</span>
        {percent == null ? (
          <span className="text-[12px] text-muted-foreground">Sin datos</span>
        ) : (
          <span className="flex items-center gap-2">
            <span className="num text-[14px] font-extrabold text-foreground">{percent} %</span>
            <StatusBadge value={level} map={VARROA_LEVEL} />
          </span>
        )}
      </div>

      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}