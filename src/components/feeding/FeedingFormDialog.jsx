import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { FEEDING_TYPE, FEEDING_TYPE_OPTIONS, FEEDING_UNIT } from "@/lib/labels";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  hiveCode: "",
  date: today(),
  type: "jarabe",
  quantity: "",
  unit: FEEDING_UNIT.jarabe,
  concentration: "",
  cost: "",
  technician: "",
  notes: "",
  nextDose: "",
};

export default function FeedingFormDialog({ open, onOpenChange, feeding }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: nucs = [] } = useQuery({
    queryKey: ["nucs"],
    queryFn: async () => {
      const page = await base44.entities.MatingNuc.list({ sort: "number", limit: 300 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      feeding
        ? {
            hiveCode: feeding.hiveCode ?? "",
            date: feeding.date ?? "",
            type: feeding.type ?? "jarabe",
            quantity: feeding.quantity ?? "",
            unit: feeding.unit ?? FEEDING_UNIT[feeding.type] ?? "L",
            concentration: feeding.concentration ?? "",
            cost: feeding.cost ?? "",
            technician: feeding.technician ?? "",
            notes: feeding.notes ?? "",
          }
        : EMPTY
    );
  }, [open, feeding]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const changeType = (value) => {
    setForm((prev) => ({ ...prev, type: value, unit: FEEDING_UNIT[value] ?? "u" }));
  };

  const isSyrup = form.type === "jarabe";

  const { data: users = [] } = useAppUsers();
  const responsibleOptions = [...new Set(users.map((user) => userLabel(user)))].map((label) => ({
    value: label,
    label,
  }));
  if (form.technician && !responsibleOptions.some((option) => option.value === form.technician)) {
    responsibleOptions.unshift({ value: form.technician, label: form.technician });
  }

  const mutation = useMutation({
    mutationFn: async ({ nextDose, ...payload }) => {
      if (feeding) return base44.entities.Feeding.update(feeding.id, payload);
      const created = await base44.entities.Feeding.create(payload);
      if (nextDose) {
        await base44.entities.Task.create({
          title: `Alimentación: ${FEEDING_TYPE[payload.type]?.label ?? payload.type} · ${payload.hiveCode}`,
          type: "alimentacion",
          dueDate: nextDose,
          notes: `Siguiente dosis después de la del ${payload.date}.`,
        });
      }
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedings"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(feeding ? "Alimentación actualizada" : "Alimentación registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la alimentación"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.hiveCode) {
      toast.error("Selecciona la colmena o núcleo alimentado");
      return;
    }
    if (form.quantity === "") {
      toast.error("Indica la cantidad suministrada");
      return;
    }
    mutation.mutate({
      ...form,
      quantity: Number(form.quantity),
      concentration: form.concentration === "" ? undefined : Number(form.concentration),
      cost: form.cost === "" ? undefined : Number(form.cost),
      date: form.date || today(),
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={feeding ? "Editar alimentación" : "Nueva alimentación"}
      description="Registra el jarabe de azúcar o la torta proteica suministrada a una colmena, con su dosis y costo."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Colmena o núcleo *">
          <Select value={form.hiveCode || "none"} onValueChange={(v) => set("hiveCode", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una colmena o núcleo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Selecciona una colmena o núcleo</SelectItem>
              {hives.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Colmenas</SelectLabel>
                  {hives.map((hive) => (
                    <SelectItem key={hive.id} value={hive.code}>
                      {hive.location ? `${hive.code} · ${hive.location}` : hive.code}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
              {nucs.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Núcleos</SelectLabel>
                  {nucs.map((nuc) => (
                    <SelectItem key={nuc.id} value={nuc.number}>
                      Núcleo {nuc.number}
                      {nuc.location ? ` · ${nuc.location}` : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Tipo de alimento">
          <Select value={form.type} onValueChange={changeType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEEDING_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={`Cantidad * (${form.unit})`}>
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            placeholder={isSyrup ? "1.5" : "0.5"}
          />
        </Field>
        <Field label={isSyrup ? "Azúcar del jarabe (%)" : "Proteína de la torta (%)"}>
          <Input
            type="number"
            step="0.1"
            min="0"
            max="100"
            value={form.concentration}
            onChange={(e) => set("concentration", e.target.value)}
            placeholder={isSyrup ? "50" : "20"}
          />
        </Field>
        <Field label="Costo de insumos">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.cost}
            onChange={(e) => set("cost", e.target.value)}
            placeholder="0.00"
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
        {!feeding && (
          <Field label="Próxima dosis (crea tarea)">
            <Input type="date" value={form.nextDose} onChange={(e) => set("nextDose", e.target.value)} />
          </Field>
        )}
      </div>

      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}