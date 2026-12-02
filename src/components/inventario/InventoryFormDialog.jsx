import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { INVENTORY_CATEGORY_OPTIONS } from "@/lib/labels";

const EMPTY = { name: "", category: "insumo", unit: "unidades", stock: "", minStock: "", notes: "" };

export default function InventoryFormDialog({ open, onOpenChange, item }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setForm(
      item
        ? {
            name: item.name ?? "",
            category: item.category ?? "insumo",
            unit: item.unit ?? "unidades",
            stock: item.stock ?? "",
            minStock: item.minStock ?? "",
            notes: item.notes ?? "",
          }
        : EMPTY
    );
  }, [open, item]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: (payload) =>
      item ? base44.entities.InventoryItem.update(item.id, payload) : base44.entities.InventoryItem.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success(item ? "Ítem actualizado" : "Ítem registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el ítem"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("Escribe el nombre del equipo o insumo");
      return;
    }
    mutation.mutate({
      name: form.name.trim(),
      category: form.category,
      unit: form.unit.trim() || "unidades",
      stock: form.stock === "" ? 0 : Number(form.stock),
      minStock: form.minStock === "" ? 0 : Number(form.minStock),
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={item ? "Editar ítem" : "Nuevo ítem de inventario"}
      description="Equipos de campo e insumos con su stock mínimo para reponer a tiempo."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre *" className="sm:col-span-2">
          <Input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Cuadros de alza, ácido oxálico, jaulas de envío"
          />
        </Field>
        <Field label="Categoría">
          <Select value={form.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INVENTORY_CATEGORY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Unidad">
          <Input value={form.unit} onChange={(e) => set("unit", e.target.value)} placeholder="unidades" />
        </Field>
        <Field label="Stock actual">
          <Input type="number" min="0" value={form.stock} onChange={(e) => set("stock", e.target.value)} placeholder="0" />
        </Field>
        <Field label="Stock mínimo" hint="Aviso cuando el stock llegue a este valor.">
          <Input
            type="number"
            min="0"
            value={form.minStock}
            onChange={(e) => set("minStock", e.target.value)}
            placeholder="5"
          />
        </Field>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}