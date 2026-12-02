import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";

export default function FillMotherDialog({ open, onOpenChange }) {
  const [values, setValues] = useState({});
  const [bulkValue, setBulkValue] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setValues({});
      setBulkValue("");
    }
  }, [open]);

  const { data: drones = [] } = useQuery({
    queryKey: ["drones", "sin-reina-madre"],
    enabled: open,
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items.filter((drone) => !(drone.motherCode ?? "").trim());
    },
  });

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    enabled: open,
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const { data: mothers = [] } = useQuery({
    queryKey: ["mother-queens"],
    enabled: open,
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 200 });
      return page.items;
    },
  });

  const pending = drones.filter((drone) => values[drone.id]);

  const mutation = useMutation({
    mutationFn: (updates) => base44.entities.Drone.bulkUpdate(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drones"] });
      toast.success("Reina madre actualizada en los lotes seleccionados");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudieron actualizar los lotes"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (pending.length === 0) {
      toast.error("Selecciona la reina madre de al menos un lote");
      return;
    }
    mutation.mutate(pending.map((drone) => ({ id: drone.id, motherCode: values[drone.id] })));
  };

  const applyToAll = (value) => {
    setBulkValue(value);
    if (!value) return;
    setValues(Object.fromEntries(drones.map((drone) => [drone.id, value])));
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Completar reina madre"
      description="Asigna la reina madre a los lotes de zánganos que quedaron sin ese dato."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel="Guardar cambios"
      submitDisabled={pending.length === 0}
    >
      {drones.length === 0 ? (
        <p className="rounded-lg border border-[hsl(150_35%_72%)] bg-[hsl(150_40%_93%)] px-3 py-2 text-[11.5px] font-semibold text-[hsl(155_45%_24%)]">
          Todos los lotes ya tienen reina madre registrada.
        </p>
      ) : (
        <>
          <Field label="Asignar a todos los lotes">
            <Select value={bulkValue || "none"} onValueChange={(v) => applyToAll(v === "none" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona una reina madre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sin asignar</SelectItem>
                {queens.map((queen) => (
                  <SelectItem key={queen.id} value={queen.code}>
                    {queen.code}
                    {queen.line ? ` · ${queen.line}` : ""}
                  </SelectItem>
                ))}
                {mothers.map((mother) => (
                  <SelectItem key={mother.id} value={mother.code}>
                    {mother.code}
                    {mother.line ? ` · ${mother.line}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {drones.length} lotes sin reina madre
            </p>
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {drones.map((drone) => (
                <div key={drone.id} className="flex items-center gap-2 rounded-lg border px-2.5 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="num truncate text-[12px] font-semibold text-foreground">{drone.code}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {[drone.line, drone.colony].filter(Boolean).join(" · ") || "Sin línea"}
                    </p>
                  </div>
                  <Select
                    value={values[drone.id] || "none"}
                    onValueChange={(v) =>
                      setValues((prev) => ({ ...prev, [drone.id]: v === "none" ? "" : v }))
                    }
                  >
                    <SelectTrigger className="h-8 w-[150px] text-[11.5px]">
                      <SelectValue placeholder="Reina madre" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin asignar</SelectItem>
                      {queens.map((queen) => (
                        <SelectItem key={queen.id} value={queen.code}>
                          {queen.code}
                        </SelectItem>
                      ))}
                      {mothers.map((mother) => (
                        <SelectItem key={mother.id} value={mother.code}>
                          {mother.code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </FormDialog>
  );
}