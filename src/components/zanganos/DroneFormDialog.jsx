import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { DRONE_STATUS_OPTIONS, DRONE_TYPE_OPTIONS } from "@/lib/labels";
import { isDroneViable } from "@/lib/droneViability";
import { logAudit } from "@/lib/audit";

const EMPTY = {
  code: "",
  line: "",
  type: "",
  motherCode: "",
  colony: "",
  emergenceDate: "",
  status: "disponible",
  notes: "",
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

export default function DroneFormDialog({ open, onOpenChange, drone, lines = [], colonies = [] }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: queens = [] } = useQuery({
    queryKey: ["queens", "all", ""],
    queryFn: async () => {
      const page = await base44.entities.Queen.filter({}, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const { data: allDrones = [] } = useQuery({
    queryKey: ["drones-all"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 500 });
      return page.items;
    },
  });

  const { data: mothers = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 200 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    queryClient.invalidateQueries({ queryKey: ["drones-all"] });
    if (drone) {
      setForm({
        code: drone.code ?? "",
        line: drone.line ?? "",
        type: drone.type ?? "",
        motherCode: drone.motherCode ?? "",
        colony: drone.colony ?? "",
        emergenceDate: drone.emergenceDate ?? "",
        status: drone.status ?? "disponible",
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

  const knownMother =
    !form.motherCode ||
    queens.some((queen) => queen.code === form.motherCode) ||
    mothers.some((mother) => mother.code === form.motherCode);

  const others = allDrones.filter((item) => item.id !== drone?.id);

  // Un lote solo puede estar en un origen: si ya está en una colmena no puede estar en otra
  const duplicate = others.find(
    (item) => (item.code ?? "").trim().toLowerCase() === form.code.trim().toLowerCase()
  );
  const originOwner = form.colony
    ? others.find((item) => (item.colony ?? "").trim().toLowerCase() === form.colony.trim().toLowerCase())
    : null;
  const blocked = !!duplicate || !!originOwner;
  const blockWarning = duplicate
    ? `Zángano ya agregado: el código ${duplicate.code} ya está registrado con origen ${duplicate.colony || "sin origen"}.`
    : originOwner
      ? `Origen ya agregado: ${form.colony} ya es el origen del lote ${originOwner.code}. Una colmena o núcleo no puede tener dos lotes de zánganos.`
      : "";

  // Colmenas y núcleos con su tipo; se conserva el valor actual aunque ya no exista
  const colonyOptions =
    form.colony && !colonies.some((option) => option.value === form.colony)
      ? [{ value: form.colony, label: form.colony }, ...colonies]
      : colonies;

  const mutation = useMutation({
    mutationFn: async (payload) => {
      const record = drone
        ? await base44.entities.Drone.update(drone.id, payload)
        : await base44.entities.Drone.create(payload);
      await logAudit({
        module: "Zánganos",
        recordCode: payload.code,
        action: drone ? "actualizado" : "creado",
        detail: payload.colony ? `Origen ${payload.colony}` : "",
      });
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["drones"] });
      queryClient.invalidateQueries({ queryKey: ["drones-all"] });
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
    if (!form.type) {
      toast.error("Selecciona el tipo de zángano");
      return;
    }
    if (!form.motherCode) {
      toast.error("Selecciona la reina madre de los zánganos");
      return;
    }
    if (blocked) {
      toast.error(blockWarning);
      return;
    }
    mutation.mutate({ ...form, code: form.code.trim(), viable: isDroneViable(form.emergenceDate) });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={drone ? "Editar zángano" : "Nuevo zángano"}
      description="Zánganos de línea paterna: reina madre, colmena de origen, nacimiento y estado de colecta."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitDisabled={blocked}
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
        <Field label="Tipo *">
          <Select value={form.type || undefined} onValueChange={(v) => set("type", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona tipo" />
            </SelectTrigger>
            <SelectContent>
              {DRONE_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Reina madre de los zánganos *" className="sm:col-span-2">
          <Select value={form.motherCode || "none"} onValueChange={(v) => set("motherCode", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona la reina de la que nacieron" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin definir</SelectItem>
              {!knownMother && <SelectItem value={form.motherCode}>{form.motherCode}</SelectItem>}
              {queens.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Reinas</SelectLabel>
                  {queens.map((queen) => (
                    <SelectItem key={queen.id} value={queen.code}>
                      {queen.code}
                      {queen.line ? ` · ${queen.line}` : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
              {mothers.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Reinas madres</SelectLabel>
                  {mothers.map((mother) => (
                    <SelectItem key={mother.id} value={mother.code}>
                      {mother.code}
                      {mother.line ? ` · ${mother.line}` : ""}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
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
              {colonyOptions.map((option) => {
                const owner = others.find(
                  (item) => (item.colony ?? "").trim().toLowerCase() === option.value.trim().toLowerCase()
                );
                return (
                  <SelectItem key={option.value} value={option.value} disabled={!!owner}>
                    {option.label}
                    {owner ? ` · lote ${owner.code}` : ""}
                  </SelectItem>
                );
              })}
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
          <Input
            type="date"
            value={form.emergenceDate}
            onChange={(e) => set("emergenceDate", e.target.value)}
          />
        </Field>
        <Field label="Viable" hint="Automático: zángano de 15 a 40 días desde el nacimiento.">
          <Input value={isDroneViable(form.emergenceDate) ? "Sí" : "No"} readOnly disabled />
        </Field>
      </div>
      {blocked && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11.5px] font-semibold text-destructive">
          {blockWarning}
        </p>
      )}
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}