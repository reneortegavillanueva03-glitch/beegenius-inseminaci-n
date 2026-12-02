import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { FINANCE_CATEGORY_OPTIONS, FINANCE_KIND_OPTIONS } from "@/lib/labels";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  date: today(),
  kind: "ingreso",
  category: "reinas",
  amount: "",
  line: "",
  description: "",
  reference: "",
};

export default function FinanceFormDialog({ open, onOpenChange, record }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: lines = [] } = useQuery({
    queryKey: ["lines"],
    queryFn: async () => {
      const page = await base44.entities.BreedingLine.list({ sort: "name", limit: 200 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      record
        ? {
            date: record.date ?? "",
            kind: record.kind ?? "ingreso",
            category: record.category ?? "reinas",
            amount: record.amount ?? "",
            line: record.line ?? "",
            description: record.description ?? "",
            reference: record.reference ?? "",
          }
        : EMPTY
    );
  }, [open, record]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: (payload) =>
      record ? base44.entities.FinanceRecord.update(record.id, payload) : base44.entities.FinanceRecord.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["finance"] });
      toast.success(record ? "Movimiento actualizado" : "Movimiento registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el movimiento"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.date) {
      toast.error("Indica la fecha del movimiento");
      return;
    }
    if (form.amount === "" || Number(form.amount) <= 0) {
      toast.error("El importe debe ser mayor que cero");
      return;
    }
    mutation.mutate({
      date: form.date,
      kind: form.kind,
      category: form.category,
      amount: Number(form.amount),
      line: form.line,
      description: form.description,
      reference: form.reference,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={record ? "Editar movimiento" : "Nuevo movimiento"}
      description="Ingresos por ventas y costos del apiario, atribuidos a una línea cuando corresponda."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo">
          <Select value={form.kind} onValueChange={(v) => set("kind", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FINANCE_KIND_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha *">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Concepto">
          <Select value={form.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FINANCE_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Importe (S/) *">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.amount}
            onChange={(e) => set("amount", e.target.value)}
            placeholder="0.00"
          />
        </Field>
        <Field label="Línea">
          <Select value={form.line || "none"} onValueChange={(v) => set("line", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin línea" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin línea</SelectItem>
              {lines.map((line) => (
                <SelectItem key={line.id} value={line.name}>
                  {line.code ? `${line.code} · ${line.name}` : line.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Referencia">
          <Input
            value={form.reference}
            onChange={(e) => set("reference", e.target.value)}
            placeholder="Pedido APN-PED-01"
          />
        </Field>
      </div>
      <Field label="Detalle">
        <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}