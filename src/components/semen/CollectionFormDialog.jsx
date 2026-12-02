import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = { code: "", date: today(), droneCode: "", droneLine: "", volume: "", notes: "" };

export default function CollectionFormDialog({ open, onOpenChange, collection, suggestedCode = "" }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: drones = [] } = useQuery({
    queryKey: ["drones"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      collection
        ? {
            code: collection.code ?? "",
            date: collection.date ?? "",
            droneCode: collection.droneCode ?? "",
            droneLine: collection.droneLine ?? "",
            volume: collection.volume ?? "",
            notes: collection.notes ?? "",
          }
        : { ...EMPTY, code: suggestedCode }
    );
  }, [open, collection, suggestedCode]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const pickDrone = (code) => {
    const drone = drones.find((item) => item.code === code);
    setForm((prev) => ({ ...prev, droneCode: code, droneLine: drone?.line || "" }));
  };

  const mutation = useMutation({
    mutationFn: (payload) =>
      collection
        ? base44.entities.SemenCollection.update(collection.id, payload)
        : base44.entities.SemenCollection.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["semen-collections"] });
      toast.success(collection ? "Colecta actualizada" : "Colecta registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la colecta"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.code.trim()) {
      toast.error("El código de la colecta es obligatorio");
      return;
    }
    if (!form.date) {
      toast.error("Indica la fecha de la colecta");
      return;
    }
    mutation.mutate({
      code: form.code.trim(),
      date: form.date,
      droneCode: form.droneCode,
      droneLine: form.droneLine,
      volume: form.volume === "" ? undefined : Number(form.volume),
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={collection ? "Editar colecta" : "Nueva colecta de semen"}
      description="Cada colecta queda ligada a un lote de zánganos para medir su rendimiento real."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-SM-01" />
        </Field>
        <Field label="Fecha *">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Lote de zánganos">
          <Select value={form.droneCode || "none"} onValueChange={(v) => pickDrone(v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona lote" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin asignar</SelectItem>
              {drones.map((drone) => (
                <SelectItem key={drone.id} value={drone.code}>
                  {drone.code}
                  {drone.line ? ` · ${drone.line}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Volumen (µl)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.volume}
            onChange={(e) => set("volume", e.target.value)}
            placeholder="1.5"
          />
        </Field>
      </div>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}