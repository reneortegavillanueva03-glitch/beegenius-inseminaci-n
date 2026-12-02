import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { DRONE_STATUS_OPTIONS } from "@/lib/labels";

const EMPTY = {
  code: "",
  line: "",
  colony: "",
  emergenceDate: "",
  status: "disponible",
  viable: false,
  notes: "",
};

const VIABLE_DAYS = 15;

// El campo Viable solo se habilita cuando el nacimiento es al menos 15 días antes de hoy
const isViableEligible = (dateStr) => {
  if (!dateStr) return false;
  const birth = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return false;
  const limit = new Date();
  limit.setHours(0, 0, 0, 0);
  limit.setDate(limit.getDate() - VIABLE_DAYS);
  return birth <= limit;
};

// Código sugerido e independiente de la colmena: APN-Z001, APN-Z002, ...
const nextDroneCode = (codes) => {
  const numbers = codes
    .map((code) => String(code ?? "").match(/(\d+)\s*$/)?.[1])
    .filter(Boolean)
    .map(Number);
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1;
  return `APN-Z${String(next).padStart(3, "0")}`;
};

export default function DroneFormDialog({ open, onOpenChange, drone, lines = [], hives = [] }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    if (drone) {
      setForm({
        code: drone.code ?? "",
        line: drone.line ?? "",
        colony: drone.colony ?? "",
        emergenceDate: drone.emergenceDate ?? "",
        status: drone.status ?? "disponible",
        viable: !!drone.viable,
        notes: drone.notes ?? "",
      });
      return;
    }

    setForm(EMPTY);
    let cancelled = false;
    (async () => {
      const page = await base44.entities.Drone.list({ sort: "-created_date", limit: 300 });
      const codes = (page.items ?? page).map((item) => item.code);
      if (!cancelled) {
        setForm((prev) => (prev.code ? prev : { ...prev, code: nextDroneCode(codes) }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, drone]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const viableEligible = isViableEligible(form.emergenceDate);

  const setEmergence = (value) =>
    setForm((prev) => ({
      ...prev,
      emergenceDate: value,
      viable: isViableEligible(value) ? prev.viable : false,
    }));

  const mutation = useMutation({
    mutationFn: (payload) =>
      drone ? base44.entities.Drone.update(drone.id, payload) : base44.entities.Drone.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drones"] });
      toast.success(drone ? "Zángano actualizado" : "Zángano registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el zángano"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.code.trim()) {
      toast.error("El código del zángano es obligatorio");
      return;
    }
    mutation.mutate({ ...form, code: form.code.trim(), viable: viableEligible && !!form.viable });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={drone ? "Editar zángano" : "Nuevo zángano"}
      description="Zánganos de línea paterna: colmena de origen, nacimiento y estado de colecta."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-Z001" />
        </Field>
        <Field label="Línea">
          <Select value={form.line || "none"} onValueChange={(v) => set("line", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona línea" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin línea</SelectItem>
              {lines.map((line) => (
                <SelectItem key={line.id} value={line.code || line.name}>
                  {line.code ? `${line.code} · ${line.name}` : line.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Colmena de origen">
          <Select value={form.colony || "none"} onValueChange={(v) => set("colony", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin colmena" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin colmena</SelectItem>
              {hives.map((hive) => (
                <SelectItem key={hive.id} value={hive.code}>
                  {hive.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Estado">
          <Select value={form.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DRONE_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Nacimiento">
          <Input type="date" value={form.emergenceDate} onChange={(e) => setEmergence(e.target.value)} />
        </Field>
        <Field
          label="Viable"
          hint={
            viableEligible
              ? "Zángano listo para la colecta de semen."
              : "Se habilita cuando el nacimiento es 15 días antes de hoy."
          }
        >
          <Select
            value={form.viable ? "si" : "no"}
            onValueChange={(v) => set("viable", v === "si")}
            disabled={!viableEligible}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="si">Sí</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}