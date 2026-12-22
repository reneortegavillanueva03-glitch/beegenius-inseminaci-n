import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { LAB_SESSION_STATUS_OPTIONS } from "@/lib/labels";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";
import { logAudit } from "@/lib/audit";

const today = () => new Date().toISOString().slice(0, 10);
const num = (value) => (value === "" || value === undefined || value === null ? undefined : Number(value));

const EMPTY = {
  code: "",
  date: today(),
  technician: "",
  startTime: "",
  endTime: "",
  temperature: "",
  humidity: "",
  equipment: "",
  calibrationDate: "",
  droneCode: "",
  collectionCode: "",
  queensPlanned: "",
  queensInseminated: "",
  status: "planificada",
  supplies: [],
  notes: "",
};

export default function SessionFormDialog({ open, onOpenChange, session }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setForm(
      session
        ? {
            ...EMPTY,
            ...session,
            supplies: (session.supplies ?? []).map((item) => ({ ...item, qty: item.qty ?? "" })),
          }
        : EMPTY
    );
  }, [open, session]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: insumos = [] } = useQuery({
    queryKey: ["inventory", "insumo"],
    queryFn: async () => {
      const page = await base44.entities.InventoryItem.filter({ category: "insumo" }, { sort: "name", limit: 200 });
      return page.items;
    },
  });

  const { data: drones = [] } = useQuery({
    queryKey: ["drones"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: collections = [] } = useQuery({
    queryKey: ["semen-collections"],
    queryFn: async () => {
      const page = await base44.entities.SemenCollection.list({ sort: "-date", limit: 100 });
      return page.items;
    },
  });

  const { data: users = [] } = useAppUsers();
  const technicians = users.filter((user) => user.puesto === "tecnico").map((user) => userLabel(user));

  const setSupply = (index, patch) =>
    setForm((prev) => ({
      ...prev,
      supplies: prev.supplies.map((item, position) => (position === index ? { ...item, ...patch } : item)),
    }));

  const mutation = useMutation({
    mutationFn: async () => {
      const supplies = form.supplies
        .filter((item) => item.itemId && Number(item.qty) > 0)
        .map((item) => {
          const found = insumos.find((insumo) => insumo.id === item.itemId);
          return {
            itemId: item.itemId,
            name: found?.name ?? item.name ?? "",
            unit: found?.unit ?? item.unit ?? "",
            qty: Number(item.qty),
          };
        });
      const payload = {
        code: form.code,
        date: form.date,
        technician: form.technician,
        startTime: form.startTime,
        endTime: form.endTime,
        temperature: num(form.temperature),
        humidity: num(form.humidity),
        equipment: form.equipment,
        calibrationDate: form.calibrationDate,
        droneCode: form.droneCode,
        collectionCode: form.collectionCode,
        queensPlanned: num(form.queensPlanned),
        queensInseminated: num(form.queensInseminated),
        status: form.status,
        supplies,
        notes: form.notes,
      };

      if (session) {
        await base44.entities.LabSession.update(session.id, payload);
      } else {
        await base44.entities.LabSession.create(payload);
        // Los insumos de la sesión se descuentan una sola vez, al crearla
        for (const supply of supplies) {
          const found = insumos.find((insumo) => insumo.id === supply.itemId);
          if (!found) continue;
          await base44.entities.InventoryItem.update(found.id, {
            stock: Math.max(0, Number(found.stock ?? 0) - supply.qty),
          });
        }
      }

      await logAudit({
        module: "Laboratorio",
        recordCode: payload.code,
        action: session ? "actualizado" : "creado",
        detail: [payload.technician, `${supplies.length} insumos`].filter(Boolean).join(" · "),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lab-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success(session ? "Sesión actualizada" : "Sesión de laboratorio registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la sesión"),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={session ? "Editar sesión de laboratorio" : "Nueva sesión de laboratorio"}
      description="Condiciones, equipo e insumos de la jornada de inseminación."
      onSubmit={(event) => {
        event.preventDefault();
        if (!form.code.trim()) {
          toast.error("Escribe el código de la sesión");
          return;
        }
        mutation.mutate();
      }}
      submitting={mutation.isPending}
      submitLabel={session ? "Guardar" : "Registrar sesión"}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-SL-01" />
        </Field>
        <Field label="Fecha">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Técnico">
          <Select value={form.technician || "none"} onValueChange={(v) => set("technician", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona técnico" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin técnico</SelectItem>
              {technicians.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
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
              {LAB_SESSION_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Hora de inicio">
          <Input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
        </Field>
        <Field label="Hora de cierre">
          <Input type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} />
        </Field>
        <Field label="Temperatura (°C)">
          <Input
            type="number"
            step="0.1"
            value={form.temperature}
            onChange={(e) => set("temperature", e.target.value)}
            placeholder="32"
          />
        </Field>
        <Field label="Humedad (%)">
          <Input
            type="number"
            min="0"
            max="100"
            value={form.humidity}
            onChange={(e) => set("humidity", e.target.value)}
            placeholder="55"
          />
        </Field>
        <Field label="Equipo usado">
          <Input
            value={form.equipment}
            onChange={(e) => set("equipment", e.target.value)}
            placeholder="Jeringa Schley · gancho ventral"
          />
        </Field>
        <Field label="Última calibración">
          <Input type="date" value={form.calibrationDate} onChange={(e) => set("calibrationDate", e.target.value)} />
        </Field>
        <Field label="Lote de zánganos">
          <Select value={form.droneCode || "none"} onValueChange={(v) => set("droneCode", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin reserva" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin reserva</SelectItem>
              {drones.map((drone) => (
                <SelectItem key={drone.id} value={drone.code}>
                  {[drone.code, drone.line].filter(Boolean).join(" · ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Colecta de semen">
          <Select
            value={form.collectionCode || "none"}
            onValueChange={(v) => set("collectionCode", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sin colecta" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin colecta</SelectItem>
              {collections.map((collection) => (
                <SelectItem key={collection.id} value={collection.code}>
                  {[collection.code, collection.droneLine].filter(Boolean).join(" · ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Reinas previstas">
          <Input
            type="number"
            min="0"
            value={form.queensPlanned}
            onChange={(e) => set("queensPlanned", e.target.value)}
            placeholder="10"
          />
        </Field>
        <Field label="Reinas inseminadas">
          <Input
            type="number"
            min="0"
            value={form.queensInseminated}
            onChange={(e) => set("queensInseminated", e.target.value)}
            placeholder="9"
          />
        </Field>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="eyebrow">Insumos consumidos</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => set("supplies", [...form.supplies, { itemId: "", qty: "1" }])}
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </Button>
        </div>
        {form.supplies.length === 0 ? (
          <p className="rounded-lg border bg-secondary/40 px-3 py-2 text-[11.5px] text-muted-foreground">
            Sin insumos: el stock no se descuenta.
          </p>
        ) : (
          <div className="space-y-2">
            {form.supplies.map((supply, index) => (
              <div key={index} className="flex items-center gap-2">
                <Select value={supply.itemId || undefined} onValueChange={(v) => setSupply(index, { itemId: v })}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Insumo" />
                  </SelectTrigger>
                  <SelectContent>
                    {insumos.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} · quedan {item.stock ?? 0} {item.unit ?? ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  className="w-[86px]"
                  value={supply.qty}
                  onChange={(e) => setSupply(index, { qty: e.target.value })}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground"
                  onClick={() =>
                    set(
                      "supplies",
                      form.supplies.filter((_, position) => position !== index)
                    )
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
        {session && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Al editar una sesión no se vuelve a descontar el stock.
          </p>
        )}
      </div>

      <Field label="Notas">
        <Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>
    </FormDialog>
  );
}