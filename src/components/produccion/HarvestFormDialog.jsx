import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { fmtDate } from "@/lib/labels";
import { logAudit } from "@/lib/audit";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = { hiveCode: "", date: today(), kg: "", notes: "" };

export default function HarvestFormDialog({ open, onOpenChange, defaultHiveCode = "" }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: treatments = [] } = useQuery({
    queryKey: ["treatments", "withdrawal"],
    queryFn: async () => {
      const page = await base44.entities.Treatment.list({ sort: "-date", limit: 300 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm({ ...EMPTY, hiveCode: defaultHiveCode });
  }, [open, defaultHiveCode]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Carencia del último tratamiento aplicado a esa colmena
  const withdrawal = useMemo(() => {
    if (!form.hiveCode || !form.date) return null;
    const relevant = treatments
      .filter((item) => item.target === form.hiveCode && Number(item.withdrawalDays) > 0 && item.date)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!relevant.length) return null;
    const last = relevant[0];
    const limit = new Date(`${last.date}T00:00:00`);
    limit.setDate(limit.getDate() + Number(last.withdrawalDays));
    const limitDate = limit.toISOString().slice(0, 10);
    return { code: last.code, product: last.product, limit: limitDate, blocked: form.date < limitDate };
  }, [treatments, form.hiveCode, form.date]);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      await base44.entities.Harvest.create(payload);
      // La miel acumulada de la colmena suma la cosecha registrada
      const hive = hives.find((item) => item.code === payload.hiveCode);
      if (hive) {
        await base44.entities.Hive.update(hive.id, {
          honeyKg: Number(hive.honeyKg ?? 0) + payload.kg,
        });
      }
      await logAudit({
        module: "Cosechas",
        recordCode: payload.hiveCode,
        action: "creado",
        detail: `${payload.kg} kg`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["harvests"] });
      queryClient.invalidateQueries({ queryKey: ["hives"] });
      toast.success("Cosecha registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo registrar la cosecha"),
  });

  const submit = (event) => {
    event.preventDefault();
    const kg = Number(form.kg);
    if (!form.hiveCode) {
      toast.error("Selecciona la colmena cosechada");
      return;
    }
    if (!form.kg || !Number.isFinite(kg) || kg <= 0) {
      toast.error("Indica los kilos cosechados");
      return;
    }
    if (withdrawal?.blocked) {
      toast.error(`Carencia activa: la miel es segura desde el ${fmtDate(withdrawal.limit)}`);
      return;
    }
    const hive = hives.find((item) => item.code === form.hiveCode);
    mutation.mutate({
      hiveCode: form.hiveCode,
      date: form.date,
      kg,
      line: hive?.line ?? "",
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Registrar cosecha"
      description="Cada cosecha suma a la miel acumulada de la colmena y permite comparar líneas por rendimiento."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel="Registrar"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Colmena *">
          <Select value={form.hiveCode || undefined} onValueChange={(v) => set("hiveCode", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona colmena" />
            </SelectTrigger>
            <SelectContent>
              {hives.map((hive) => (
                <SelectItem key={hive.id} value={hive.code}>
                  {hive.code}
                  {hive.line ? ` · ${hive.line}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Kilos cosechados *">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.kg}
            onChange={(e) => set("kg", e.target.value)}
            placeholder="12.5"
          />
        </Field>
      </div>

      {withdrawal && (
        <div
          className={`rounded-xl border px-3.5 py-3 text-[12px] leading-relaxed ${
            withdrawal.blocked
              ? "border-destructive/40 bg-[hsl(4_70%_96%)] text-[hsl(4_65%_38%)]"
              : "border-[hsl(var(--honey))]/40 bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]"
          }`}
        >
          {withdrawal.blocked
            ? `Carencia activa del tratamiento ${withdrawal.code}${
                withdrawal.product ? ` (${withdrawal.product})` : ""
              }: no se puede cosechar antes del ${fmtDate(withdrawal.limit)}.`
            : `El tratamiento ${withdrawal.code} tuvo carencia hasta el ${fmtDate(
                withdrawal.limit
              )}. Esta fecha ya es segura para cosechar.`}
        </div>
      )}

      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}