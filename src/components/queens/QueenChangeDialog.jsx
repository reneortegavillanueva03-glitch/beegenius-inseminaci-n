import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { QUEEN_CHANGE_REASON_OPTIONS } from "@/lib/labels";

const today = () => new Date().toISOString().slice(0, 10);

export default function QueenChangeDialog({ open, onOpenChange, target, targetType = "hive" }) {
  const [form, setForm] = useState({ date: today(), newQueenCode: "", reason: "reemplazo_programado", notes: "" });
  const queryClient = useQueryClient();

  const code = targetType === "hive" ? target?.code : target?.number;

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm({ date: today(), newQueenCode: "", reason: "reemplazo_programado", notes: "" });
  }, [open, target?.id]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  // Solo reinas libres: no tiene sentido mover una reina que ya vive en otra colmena o núcleo.
  const available = queens.filter((queen) => !queen.hiveCode && !queen.nucCode);

  const mutation = useMutation({
    mutationFn: async () => {
      const entity = targetType === "hive" ? base44.entities.Hive : base44.entities.MatingNuc;
      await base44.entities.QueenChange.create({
        date: form.date || today(),
        hiveCode: targetType === "hive" ? code : undefined,
        nucCode: targetType === "nuc" ? code : undefined,
        previousQueenCode: target?.queenCode || undefined,
        newQueenCode: form.newQueenCode,
        reason: form.reason,
        notes: form.notes,
      });
      await entity.update(target.id, {
        previousQueenCode: target?.queenCode || undefined,
        queenCode: form.newQueenCode,
      });
      const newQueen = queens.find((queen) => queen.code === form.newQueenCode);
      if (newQueen) {
        await base44.entities.Queen.update(
          newQueen.id,
          targetType === "hive" ? { hiveCode: code, nucCode: "" } : { nucCode: code, hiveCode: "" }
        );
      }
      const oldQueen = queens.find((queen) => queen.code === target?.queenCode);
      if (oldQueen) {
        await base44.entities.Queen.update(oldQueen.id, { hiveCode: "", nucCode: "" });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hives"] });
      queryClient.invalidateQueries({ queryKey: ["nucs"] });
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      queryClient.invalidateQueries({ queryKey: ["queen-changes"] });
      queryClient.invalidateQueries({ queryKey: ["hive-detail"] });
      toast.success("Cambio de reina registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo registrar el cambio de reina"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.newQueenCode) {
      toast.error("Selecciona la reina que entra");
      return;
    }
    if (form.newQueenCode === target?.queenCode) {
      toast.error("Esa reina ya está en esta colonia");
      return;
    }
    mutation.mutate();
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Cambiar reina · ${code ?? ""}`}
      description="Registra el motivo del reemplazo: con ese historial se calcula la retención de reinas por línea."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel="Registrar cambio"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Fecha">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Motivo">
          <Select value={form.reason} onValueChange={(v) => set("reason", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUEEN_CHANGE_REASON_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid gap-2 rounded-lg border bg-secondary/40 px-3 py-2 text-[11.5px] sm:grid-cols-2">
        <p className="text-muted-foreground">
          Reina actual: <span className="num font-semibold text-foreground">{target?.queenCode || "sin asignar"}</span>
        </p>
        <p className="text-muted-foreground">
          Reinas libres: <span className="num font-semibold text-foreground">{available.length}</span>
        </p>
      </div>

      <Field label="Reina que entra *">
        <Select value={form.newQueenCode || "none"} onValueChange={(v) => set("newQueenCode", v === "none" ? "" : v)}>
          <SelectTrigger>
            <SelectValue placeholder="Selecciona una reina libre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Selecciona una reina libre</SelectItem>
            {available.map((queen) => (
              <SelectItem key={queen.id} value={queen.code}>
                {[queen.code, queen.line, queen.type].filter(Boolean).join(" · ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}