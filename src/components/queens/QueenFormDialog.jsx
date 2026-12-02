import { useEffect, useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { QUEEN_STATUS_OPTIONS, DRONE_TYPE_OPTIONS } from "@/lib/labels";
import { logAudit } from "@/lib/audit";

const EMPTY = {
  code: "",
  line: "",
  type: "",
  apiary: "",
  status: "virgen",
  emergenceDate: "",
  graftDate: "",
  cageDate: "",
  motherCode: "",
  inseminationDate: "",
  layingDate: "",
  notes: "",
};

export default function QueenFormDialog({ open, onOpenChange, queen, lines = [], apiaries = [] }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setForm(
        queen
          ? {
              code: queen.code ?? "",
              line: queen.line ?? "",
              type: queen.type ?? "",
              apiary: queen.apiary ?? "",
              status: queen.status ?? "virgen",
              emergenceDate: queen.emergenceDate ?? "",
              graftDate: queen.graftDate ?? "",
              cageDate: queen.cageDate ?? "",
              motherCode: queen.motherCode ?? "",
              inseminationDate: queen.inseminationDate ?? "",
              layingDate: queen.layingDate ?? "",
              notes: queen.notes ?? "",
            }
          : EMPTY
      );
    }
  }, [open, queen]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Días desde el traslarve hasta cada hito
  const OFFSETS = { graftDate: 0, cageDate: 10, emergenceDate: 12, layingDate: 19 };

  const shift = (value, days) => {
    if (!value) return "";
    const date = parseISO(value);
    if (Number.isNaN(date.getTime())) return "";
    return format(addDays(date, days), "yyyy-MM-dd");
  };

  // Al escribir cualquiera de las fechas, se calculan las demás a partir del traslarve
  const setDate = (key, value) => {
    if (!value) {
      set(key, "");
      return;
    }
    const graft = shift(value, -OFFSETS[key]);
    setForm((prev) => ({
      ...prev,
      graftDate: graft,
      cageDate: shift(graft, 10),
      emergenceDate: shift(graft, 12),
      layingDate: shift(graft, 19),
    }));
  };

  const { data: mothers = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const motherOptions = mothers.map((mother) => ({
    value: mother.code,
    label: mother.line ? `${mother.code} · ${mother.line}` : mother.code,
  }));
  if (form.motherCode && !motherOptions.some((option) => option.value === form.motherCode)) {
    motherOptions.unshift({ value: form.motherCode, label: form.motherCode });
  }

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const record = queen
        ? await base44.entities.Queen.update(queen.id, payload)
        : await base44.entities.Queen.create(payload);
      await logAudit({
        module: "Reinas",
        recordCode: payload.code,
        action: queen ? "actualizado" : "creado",
        detail: payload.line ? `Línea ${payload.line}` : "",
      });
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      toast.success(queen ? "Reina actualizada" : "Reina registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la reina"),
  });

  const submit = async (event) => {
    event.preventDefault();
    const code = form.code.trim();
    if (!code) {
      toast.error("El código de la reina es obligatorio");
      return;
    }
    const existing = await base44.entities.Queen.filter({ code }, { limit: 5 });
    const other = existing.items.find((item) => item.id !== queen?.id);
    if (other) {
      toast.error(`Código ya registrado: ${other.code}${other.apiary ? ` en el apiario ${other.apiary}` : ""}`);
      return;
    }
    // Al guardar, las fechas se recalculan desde el traslarve
    const dates = form.graftDate
      ? {
          graftDate: form.graftDate,
          cageDate: shift(form.graftDate, 10),
          emergenceDate: shift(form.graftDate, 12),
          layingDate: shift(form.graftDate, 19),
        }
      : {};
    mutation.mutate({ ...form, ...dates, code });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={queen ? "Editar reina" : "Nueva reina"}
      description="Identificación y estado dentro del programa de cría."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-R-26-118" />
        </Field>
        <Field label="Línea">
          <Select value={form.line || undefined} onValueChange={(v) => set("line", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona línea" />
            </SelectTrigger>
            <SelectContent>
              {lines.map((line) => (
                <SelectItem key={line.id} value={line.code || line.name}>
                  {line.code ? `${line.code} · ${line.name}` : line.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Apiario">
          <Select value={form.apiary || "none"} onValueChange={(v) => set("apiary", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona apiario" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin apiario</SelectItem>
              {apiaries.map((apiary) => (
                <SelectItem key={apiary.id} value={apiary.code || apiary.name}>
                  {apiary.code ? `${apiary.code} · ${apiary.name}` : apiary.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tipo">
          <Select value={form.type || "none"} onValueChange={(v) => set("type", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin tipo</SelectItem>
              {DRONE_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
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
              {QUEEN_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field
          label="Fecha de traslarve"
          hint="Escribe cualquiera de las fechas y las demás se calculan."
        >
          <Input type="date" value={form.graftDate} onChange={(e) => setDate("graftDate", e.target.value)} />
        </Field>
        <Field label="Fecha de enjaulado">
          <Input type="date" value={form.cageDate} onChange={(e) => setDate("cageDate", e.target.value)} />
        </Field>
        <Field label="Reina madre" className="sm:col-span-2">
          <Select value={form.motherCode || "none"} onValueChange={(v) => set("motherCode", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona reina madre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin reina madre</SelectItem>
              {motherOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha de nacimiento" className="sm:col-span-2">
          <Input type="date" value={form.emergenceDate} onChange={(e) => setDate("emergenceDate", e.target.value)} />
        </Field>
        <Field label="Fecha de inicio de postura" className="sm:col-span-2">
          <Input type="date" value={form.layingDate} onChange={(e) => setDate("layingDate", e.target.value)} />
        </Field>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}