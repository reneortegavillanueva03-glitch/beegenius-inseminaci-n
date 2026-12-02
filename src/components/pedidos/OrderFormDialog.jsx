import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { QUEEN_ORDER_STATUS_OPTIONS } from "@/lib/labels";
import { logAudit } from "@/lib/audit";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  code: "",
  customer: "",
  contact: "",
  line: "",
  quantity: "",
  unitPrice: "",
  deliveryDate: "",
  status: "pendiente",
  notes: "",
};

export default function OrderFormDialog({ open, onOpenChange, order, suggestedCode = "" }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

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
      order
        ? {
            code: order.code ?? "",
            customer: order.customer ?? "",
            contact: order.contact ?? "",
            line: order.line ?? "",
            quantity: order.quantity ?? "",
            unitPrice: order.unitPrice ?? "",
            deliveryDate: order.deliveryDate ?? "",
            status: order.status ?? "pendiente",
            notes: order.notes ?? "",
          }
        : { ...EMPTY, code: suggestedCode }
    );
  }, [open, order, suggestedCode]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const record = order
        ? await base44.entities.QueenOrder.update(order.id, payload)
        : await base44.entities.QueenOrder.create(payload);
      await logAudit({
        module: "Pedidos",
        recordCode: payload.code,
        action: order ? "actualizado" : "creado",
        detail: [payload.customer, `${payload.quantity} reinas`].filter(Boolean).join(" · "),
      });
      // Al entregar el pedido, el ingreso por la venta de reinas entra solo a Finanzas
      const delivered = payload.status === "entregado" && order?.status !== "entregado";
      if (delivered && Number(payload.unitPrice) > 0) {
        const existing = await base44.entities.FinanceRecord.filter(
          { reference: payload.code, kind: "ingreso" },
          { limit: 1 }
        );
        if (!existing.items.length) {
          await base44.entities.FinanceRecord.create({
            date: payload.deliveryDate || today(),
            kind: "ingreso",
            category: "reinas",
            amount: Number(payload.quantity) * Number(payload.unitPrice),
            line: payload.line || "",
            description: `${payload.quantity} reinas · ${payload.customer}`,
            reference: payload.code,
          });
        }
      }
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queen-orders"] });
      queryClient.invalidateQueries({ queryKey: ["finance"] });
      toast.success(order ? "Pedido actualizado" : "Pedido registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el pedido"),
  });

  const submit = async (event) => {
    event.preventDefault();
    if (!form.code.trim()) {
      toast.error("El código del pedido es obligatorio");
      return;
    }
    if (!form.customer.trim()) {
      toast.error("Indica el cliente");
      return;
    }
    if (!form.quantity || Number(form.quantity) <= 0) {
      toast.error("Indica la cantidad de reinas");
      return;
    }
    const existing = await base44.entities.QueenOrder.filter({ code: form.code.trim() }, { limit: 5 });
    if (existing.items.some((item) => item.id !== order?.id)) {
      toast.error(`Código ya registrado: ${form.code.trim()}`);
      return;
    }
    mutation.mutate({
      code: form.code.trim(),
      customer: form.customer.trim(),
      contact: form.contact,
      line: form.line,
      quantity: Number(form.quantity),
      unitPrice: form.unitPrice === "" ? undefined : Number(form.unitPrice),
      deliveryDate: form.deliveryDate || undefined,
      status: form.status,
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={order ? "Editar pedido" : "Nuevo pedido de reinas"}
      description="Lo que el cliente pide y cuándo se entrega, frente a las reinas realmente disponibles."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-PED-01" />
        </Field>
        <Field label="Cliente *">
          <Input value={form.customer} onChange={(e) => set("customer", e.target.value)} placeholder="Nombre" />
        </Field>
        <Field label="Contacto">
          <Input value={form.contact} onChange={(e) => set("contact", e.target.value)} placeholder="Teléfono o correo" />
        </Field>
        <Field label="Línea solicitada">
          <Select value={form.line || "none"} onValueChange={(v) => set("line", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona línea" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin preferencia</SelectItem>
              {lines.map((line) => (
                <SelectItem key={line.id} value={line.name}>
                  {line.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Cantidad de reinas *">
          <Input
            type="number"
            min="1"
            value={form.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            placeholder="10"
          />
        </Field>
        <Field label="Precio por reina (S/)">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.unitPrice}
            onChange={(e) => set("unitPrice", e.target.value)}
            placeholder="25"
          />
        </Field>
        <Field label="Fecha de entrega">
          <Input type="date" value={form.deliveryDate} onChange={(e) => set("deliveryDate", e.target.value)} />
        </Field>
        <Field label="Estado">
          <Select value={form.status} onValueChange={(v) => set("status", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUEEN_ORDER_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}