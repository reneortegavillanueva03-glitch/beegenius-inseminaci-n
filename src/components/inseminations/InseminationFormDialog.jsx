import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { Button } from "@/components/ui/button";
import CrossingSuggestions from "@/components/inseminations/CrossingSuggestions";
import { evaluateCrossing } from "@/lib/inseminationCrossing";
import { crossKinship, formatCoefficient } from "@/lib/pedigree";
import { computeGeneticHealth } from "@/lib/geneticHealth";
import { exportInseminationPdf } from "@/lib/inseminationPdf";
import { DRONE_TYPE, RESULT_OPTIONS } from "@/lib/labels";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";
import { logAudit } from "@/lib/audit";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const norm = (value) => (value ?? "").toString().trim().toLowerCase();

const num = (value) => (value === "" || value === undefined || value === null ? undefined : Number(value));

const EMPTY = {
  queenId: "",
  date: today(),
  droneCode: "",
  droneCount: "",
  semenVolume: "",
  co2Minutes: "",
  labTime: "",
  temperature: "",
  doseType: "simple",
  semenMotility: "",
  technician: "",
  sessionCode: "",
  humidity: "",
  co2RealMinutes: "",
  reinsemination: false,
  incidents: "",
  collectionCode: "",
  storageTemp: "",
  diluted: false,
  semenWaste: "",
  cost: "",
  result: "pendiente",
  inventoryItemId: "",
  inventoryQty: "1",
  notes: "",
};

export default function InseminationFormDialog({ open, onOpenChange, queens = [], insemination }) {
  const [form, setForm] = useState(EMPTY);
  const [warningAccepted, setWarningAccepted] = useState(false);
  const [criticalAccepted, setCriticalAccepted] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setWarningAccepted(false);
    setForm(
      insemination
        ? {
            queenId: insemination.queenId ?? "",
            date: insemination.date ?? "",
            droneCode: insemination.droneCode ?? "",
            droneCount: insemination.droneCount ?? "",
            semenVolume: insemination.semenVolume ?? "",
            co2Minutes: insemination.co2Minutes ?? "",
            labTime: insemination.labTime ?? "",
            temperature: insemination.temperature ?? "",
            doseType: insemination.doseType ?? "simple",
            semenMotility: insemination.semenMotility ?? "",
            technician: insemination.technician ?? "",
            sessionCode: insemination.sessionCode ?? "",
            humidity: insemination.humidity ?? "",
            co2RealMinutes: insemination.co2RealMinutes ?? "",
            reinsemination: !!insemination.reinsemination,
            incidents: insemination.incidents ?? "",
            collectionCode: insemination.collectionCode ?? "",
            storageTemp: insemination.storageTemp ?? "",
            diluted: !!insemination.diluted,
            semenWaste: insemination.semenWaste ?? "",
            cost: insemination.cost ?? "",
            result: insemination.result ?? "pendiente",
            inventoryItemId: insemination.inventoryItemId ?? "",
            inventoryQty: insemination.inventoryQty ?? "1",
            notes: insemination.notes ?? "",
          }
        : EMPTY
    );
  }, [open, insemination]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: drones = [] } = useQuery({
    queryKey: ["drones"],
    queryFn: async () => {
      const page = await base44.entities.Drone.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: motherQueens = [] } = useQuery({
    queryKey: ["mother-queens"],
    queryFn: async () => {
      const page = await base44.entities.MotherQueen.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  // Insumos de laboratorio disponibles para descontar del inventario
  const { data: insumos = [] } = useQuery({
    queryKey: ["inventory", "insumo"],
    queryFn: async () => {
      const page = await base44.entities.InventoryItem.filter(
        { category: "insumo" },
        { sort: "name", limit: 200 }
      );
      return page.items;
    },
  });
  const selectedInsumo = insumos.find((item) => item.id === form.inventoryItemId);

  // Colectas de semen disponibles para atar la dosis a su origen
  const { data: collections = [] } = useQuery({
    queryKey: ["semen-collections"],
    queryFn: async () => {
      const page = await base44.entities.SemenCollection.list({ sort: "-date", limit: 100 });
      return page.items;
    },
  });

  const { data: users = [] } = useAppUsers();
  // Solo las personas con puesto Técnico firman la inseminación
  const technicianOptions = users
    .filter((user) => user.puesto === "tecnico")
    .map((user) => ({ value: userLabel(user), label: userLabel(user) }));
  if (form.technician && !technicianOptions.some((option) => option.value === form.technician)) {
    technicianOptions.unshift({ value: form.technician, label: form.technician });
  }

  // Una reina ya inseminada no se puede volver a inseminar: no aparece en el selector
  const availableQueens = queens.filter(
    (queen) => queen.id === form.queenId || !["inseminada", "en_postura"].includes(queen.status)
  );

  const selectedQueen = queens.find((item) => item.id === form.queenId);
  const selectedDrone = drones.find((item) => item.code === form.droneCode);
  const crossing = evaluateCrossing({ queen: selectedQueen, drone: selectedDrone });

  // Pedigrí de tres generaciones: parentesco entre la reina y la madre de los zánganos
  const kinship = crossKinship({
    queens,
    motherQueens,
    queenCode: selectedQueen?.code,
    droneMotherCode: (selectedDrone?.motherCode ?? "").trim(),
  });

  // Línea en ROJO: se advierte antes de guardar que el cruce empeora la diversidad
  const lineHealth = useMemo(() => {
    const line = (selectedQueen?.line ?? "").trim();
    if (!line) return null;
    return computeGeneticHealth({ queens, drones }).lines.find((item) => item.line === line) ?? null;
  }, [queens, drones, selectedQueen?.line]);
  // Solo se advierte cuando el cruce es dentro de la misma línea; con otra línea se abre sangre
  const sameLineCrossing = !!norm(selectedQueen?.line) && norm(selectedQueen?.line) === norm(selectedDrone?.line);
  const criticalLine = !!selectedDrone && lineHealth?.level === "red" && sameLineCrossing;

  // Todos los lotes visibles, con etiqueta de color; los bloqueados no se pueden seleccionar
  const droneOptions = drones.map((drone) => {
    const result = evaluateCrossing({ queen: selectedQueen, drone });
    const base = [drone.code, drone.line].filter(Boolean).join(" · ");
    const blocked = result?.level === "blocked";
    const className = blocked
      ? "text-destructive font-semibold"
      : result?.level === "warning"
        ? "text-warning font-semibold"
        : "text-success font-semibold";
    return {
      value: drone.code,
      label: result ? `${base} — ${result.tag}` : base,
      className: result ? className : "",
      disabled: blocked,
    };
  });

  const queenMother = (selectedQueen?.motherCode ?? "").trim();
  const droneMother = (selectedDrone?.motherCode ?? "").trim();
  const mothersEqual =
    !!queenMother && !!droneMother && queenMother.toLowerCase() === droneMother.toLowerCase();
  const resultLabel =
    crossing?.level === "blocked"
      ? "BLOQUEADO"
      : crossing?.level === "warning"
        ? "ADVERTENCIA"
        : crossing?.level === "ok"
          ? "APTO"
          : "—";
  const resultClass =
    crossing?.level === "blocked"
      ? "text-destructive"
      : crossing?.level === "warning"
        ? "text-warning"
        : "text-success";

  const crossingDetails = [
    { label: "Tipo de la reina", value: DRONE_TYPE[selectedQueen?.type]?.label },
    { label: "Tipo del zángano", value: DRONE_TYPE[selectedDrone?.type]?.label },
    { label: "Línea de la reina", value: selectedQueen?.line },
    { label: "Línea del zángano", value: selectedDrone?.line },
    { label: "Madre de la reina", value: queenMother },
    { label: "Madre del zángano", value: droneMother },
    { label: "¿Son iguales?", value: mothersEqual ? "SÍ" : "NO" },
    { label: "Parentesco", value: selectedDrone ? kinship.degree : "" },
    { label: "Consanguinidad estimada", value: selectedDrone ? formatCoefficient(kinship.coefficient) : "" },
    { label: "Resultado", value: resultLabel, className: resultClass },
  ];

  const blocked = crossing?.level === "blocked";
  const pendingWarning = crossing?.level === "warning" && !warningAccepted;

  useEffect(() => {
    setWarningAccepted(false);
    setCriticalAccepted(false);
  }, [form.queenId, form.droneCode]);

  const exportPdf = async () => {
    if (!selectedQueen) {
      toast.error("Selecciona la reina para exportar la ficha");
      return;
    }
    try {
      await exportInseminationPdf({ queen: selectedQueen, form });
      toast.success("Ficha PDF generada");
    } catch {
      toast.error("No se pudo generar el PDF");
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload) => {
      if (insemination) {
        await base44.entities.Insemination.update(insemination.id, payload);
      } else {
        await base44.entities.Insemination.create(payload);
      }
      await logAudit({
        module: "Inseminaciones",
        recordCode: payload.queenCode,
        action: insemination ? "actualizado" : "creado",
        detail: [payload.droneCode, payload.result].filter(Boolean).join(" · "),
      });
      if (payload.queenId) {
        await base44.entities.Queen.update(payload.queenId, {
          status: "inseminada",
          inseminationDate: payload.date,
        });
      }
      // Agenda biológica: revisión de aceptación y postura a los 3, 7 y 14 días
      if (!insemination && payload.date) {
        const start = new Date(`${payload.date}T00:00:00`);
        await base44.entities.Task.bulkCreate(
          [3, 7, 14].map((day) => ({
            title: `Revisión día ${day} · ${payload.queenCode}`,
            type: "revision",
            dueDate: new Date(start.getTime() + day * 86400000).toISOString().slice(0, 10),
            queenCode: payload.queenCode,
            done: false,
          }))
        );
      }
      // Descuento de insumos: cada inseminación nueva rebaja el stock del insumo usado
      const used = insumos.find((item) => item.id === payload.inventoryItemId);
      if (!insemination && used && Number(payload.inventoryQty) > 0) {
        await base44.entities.InventoryItem.update(used.id, {
          stock: Math.max(0, Number(used.stock ?? 0) - Number(payload.inventoryQty)),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inseminations"] });
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success(insemination ? "Inseminación actualizada" : "Inseminación registrada");
      onOpenChange(false);
    },
    onError: () => toast.error(insemination ? "No se pudo actualizar la inseminación" : "No se pudo registrar la inseminación"),
  });

  const submit = (event) => {
    event.preventDefault();
    const queen = queens.find((item) => item.id === form.queenId);
    if (!queen) {
      toast.error("Selecciona la reina inseminada");
      return;
    }
    if (!insemination && ["inseminada", "en_postura"].includes(queen.status)) {
      toast.error("Esa reina ya está inseminada");
      return;
    }
    if (!selectedDrone) {
      toast.error("Selecciona el lote de zánganos");
      return;
    }
    if (blocked) {
      toast.error(crossing.message);
      return;
    }
    if (pendingWarning) {
      toast.error("Confirma la advertencia de misma línea");
      return;
    }
    if (criticalLine && !criticalAccepted) {
      toast.error("Confirma la advertencia crítica de consanguinidad");
      return;
    }
    mutation.mutate({
      date: form.date,
      queenId: queen.id,
      queenCode: queen.code,
      line: queen.line ?? "",
      droneCode: selectedDrone.code,
      droneLine: selectedDrone.line ?? "",
      droneCount: form.droneCount ? Number(form.droneCount) : undefined,
      semenVolume: form.semenVolume ? Number(form.semenVolume) : undefined,
      co2Minutes: form.co2Minutes ? Number(form.co2Minutes) : undefined,
      labTime: form.labTime,
      temperature: form.temperature ? Number(form.temperature) : undefined,
      doseType: form.doseType || "simple",
      semenMotility: form.semenMotility ? Number(form.semenMotility) : undefined,
      technician: form.technician,
      sessionCode: form.sessionCode,
      humidity: num(form.humidity),
      co2RealMinutes: num(form.co2RealMinutes),
      reinsemination: !!form.reinsemination,
      incidents: form.incidents,
      collectionCode: form.collectionCode,
      storageTemp: num(form.storageTemp),
      diluted: !!form.diluted,
      semenWaste: num(form.semenWaste),
      cost: num(form.cost),
      result: form.result,
      inventoryItemId: selectedInsumo?.id ?? "",
      inventoryItemName: selectedInsumo?.name ?? "",
      inventoryQty: selectedInsumo ? Number(form.inventoryQty) || 0 : undefined,
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={insemination ? "Editar inseminación" : "Registrar inseminación"}
      description="La reina pasa automáticamente a estado inseminada o en postura."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitDisabled={blocked || pendingWarning || (criticalLine && !criticalAccepted)}
      submitLabel={insemination ? "Guardar" : "Registrar"}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Reina *" className="sm:col-span-2">
          <Select value={form.queenId || undefined} onValueChange={(v) => set("queenId", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona una reina" />
            </SelectTrigger>
            <SelectContent>
              {availableQueens.map((queen) => (
                <SelectItem key={queen.id} value={queen.id}>
                  {queen.code}
                  {queen.line ? ` · ${queen.line}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha de inseminación">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Lote de zánganos *" className="sm:col-span-2">
          <Select value={form.droneCode || undefined} onValueChange={(v) => set("droneCode", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona un lote" />
            </SelectTrigger>
            <SelectContent>
              {droneOptions.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={option.className}
                  disabled={option.disabled}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="mt-2 grid gap-x-4 gap-y-1 rounded-lg border bg-secondary/40 px-3 py-2 sm:grid-cols-2">
            {crossingDetails.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-muted-foreground">{item.label}</span>
                <span className={`num font-semibold ${item.className ?? "text-foreground/80"}`}>
                  {item.value || "—"}
                </span>
              </div>
            ))}
          </div>
        </Field>
        <div className="sm:col-span-2">
          <CrossingSuggestions
            queen={selectedQueen}
            drones={drones}
            selectedCode={form.droneCode}
            onSelect={(code) => set("droneCode", code)}
          />
        </div>
        <Field label="N.º de zánganos">
          <Input
            type="number"
            min="0"
            value={form.droneCount}
            onChange={(e) => set("droneCount", e.target.value)}
            placeholder="12"
          />
        </Field>
        <Field label="Semen (µl)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.semenVolume}
            onChange={(e) => set("semenVolume", e.target.value)}
            placeholder="2.0"
          />
        </Field>
        <Field label="CO₂ (min)">
          <Input
            type="number"
            step="0.5"
            min="0"
            value={form.co2Minutes}
            onChange={(e) => set("co2Minutes", e.target.value)}
            placeholder="4"
          />
        </Field>
        <Field label="Hora del protocolo">
          <Input type="time" value={form.labTime} onChange={(e) => set("labTime", e.target.value)} />
        </Field>
        <Field label="Temperatura (°C)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.temperature}
            onChange={(e) => set("temperature", e.target.value)}
            placeholder="32"
          />
        </Field>
        <Field label="Dosis aplicada">
          <Select value={form.doseType || "simple"} onValueChange={(v) => set("doseType", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="simple">Dosis simple</SelectItem>
              <SelectItem value="doble">Dosis doble</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Motilidad del semen (%)">
          <Input
            type="number"
            step="1"
            min="0"
            max="100"
            value={form.semenMotility}
            onChange={(e) => set("semenMotility", e.target.value)}
            placeholder="85"
          />
        </Field>
        <Field label="Técnico">
          <Select value={form.technician || "none"} onValueChange={(v) => set("technician", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona técnico" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin técnico</SelectItem>
              {technicianOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Insumo descontado">
          <Select
            value={form.inventoryItemId || "none"}
            onValueChange={(v) => set("inventoryItemId", v === "none" ? "" : v)}
            disabled={!!insemination}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sin descuento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No descontar</SelectItem>
              {insumos.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name} · quedan {item.stock ?? 0} {item.unit ?? ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Cantidad de insumo" hint={selectedInsumo ? `Stock actual: ${selectedInsumo.stock ?? 0} ${selectedInsumo.unit ?? ""}` : "Se rebaja del inventario al registrar"}>
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.inventoryQty}
            onChange={(e) => set("inventoryQty", e.target.value)}
            disabled={!selectedInsumo || !!insemination}
          />
        </Field>
        <p className="eyebrow sm:col-span-2">Protocolo de laboratorio</p>
        <Field label="Sesión de laboratorio">
          <Input
            value={form.sessionCode}
            onChange={(e) => set("sessionCode", e.target.value)}
            placeholder="APN-SL-01"
          />
        </Field>
        <Field label="Humedad del laboratorio (%)">
          <Input
            type="number"
            min="0"
            max="100"
            value={form.humidity}
            onChange={(e) => set("humidity", e.target.value)}
            placeholder="55"
          />
        </Field>
        <Field label="CO₂ real medido (min)" hint="Tiempo del cronómetro de la sesión">
          <Input
            type="number"
            step="0.5"
            min="0"
            value={form.co2RealMinutes}
            onChange={(e) => set("co2RealMinutes", e.target.value)}
            placeholder="4.5"
          />
        </Field>
        <Field label="Reinseminación" hint="Segunda dosis a las 24 a 48 horas">
          <div className="flex h-9 items-center">
            <Switch checked={form.reinsemination} onCheckedChange={(v) => set("reinsemination", v)} />
          </div>
        </Field>
        <Field label="Incidencias del protocolo" className="sm:col-span-2">
          <Input
            value={form.incidents}
            onChange={(e) => set("incidents", e.target.value)}
            placeholder="Sin incidencias"
          />
        </Field>
        <p className="eyebrow sm:col-span-2">Trazabilidad del semen</p>
        <Field label="Colecta de origen">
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
        <Field label="Conservación (°C)">
          <Input
            type="number"
            step="0.1"
            value={form.storageTemp}
            onChange={(e) => set("storageTemp", e.target.value)}
            placeholder="16"
          />
        </Field>
        <Field label="Semen diluido">
          <div className="flex h-9 items-center">
            <Switch checked={form.diluted} onCheckedChange={(v) => set("diluted", v)} />
          </div>
        </Field>
        <Field label="Merma de semen (µl)" hint="Semen perdido en la maniobra">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.semenWaste}
            onChange={(e) => set("semenWaste", e.target.value)}
            placeholder="0.3"
          />
        </Field>
        <Field label="Costo de insumos (S/)">
          <Input
            type="number"
            step="0.01"
            min="0"
            value={form.cost}
            onChange={(e) => set("cost", e.target.value)}
            placeholder="4.50"
          />
        </Field>
        <Field label="Resultado">
          <Select value={form.result} onValueChange={(v) => set("result", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RESULT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={exportPdf} disabled={!selectedQueen} className="w-full sm:w-auto">
        <FileDown className="h-3.5 w-3.5" />
        Exportar ficha en PDF
      </Button>
      {criticalLine && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11.5px] font-semibold text-destructive">
          <p>
            ADVERTENCIA CRÍTICA: En tu línea {lineHealth.line} el {lineHealth.share}% de las reinas descienden de la misma
            madre{lineHealth.dominantMother ? ` (${lineHealth.dominantMother})` : ""}. Este cruce dentro de la misma línea
            empeorará la diversidad. ¿Estás seguro?
          </p>
          {criticalAccepted ? (
            <p className="mt-1 font-medium">Advertencia crítica aceptada.</p>
          ) : (
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" onClick={() => setCriticalAccepted(true)}>
                Sí, continuar
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => set("droneCode", "")}>
                No
              </Button>
            </div>
          )}
        </div>
      )}
      {!criticalLine && lineHealth?.level === "red" && crossing?.level === "ok" && (
        <p className="rounded-lg border border-success-border bg-success-soft px-3 py-2 text-[11.5px] font-semibold text-success">
          Tu línea {lineHealth.line} está concentrada ({lineHealth.share}%), pero este cruce con otra línea ayuda a abrir
          sangre.
        </p>
      )}
      {blocked && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11.5px] font-semibold text-destructive">
          {crossing.message}
        </p>
      )}
      {crossing?.level === "warning" && (
        <div className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-[11.5px] font-semibold text-warning">
          <p>{crossing.message}</p>
          {warningAccepted ? (
            <p className="mt-1 font-medium">Advertencia aceptada.</p>
          ) : (
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" onClick={() => setWarningAccepted(true)}>
                Sí
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => set("droneCode", "")}>
                No
              </Button>
            </div>
          )}
        </div>
      )}
      {crossing?.level === "ok" && (
        <p className="rounded-lg border border-success-border bg-success-soft px-3 py-2 text-[11.5px] font-semibold text-success">
          {crossing.message}
        </p>
      )}
      {selectedDrone && crossing?.level !== "blocked" && kinship.level !== "none" && (
        <p className="rounded-lg border border-warning-border bg-warning-soft px-3 py-2 text-[11.5px] font-semibold text-warning">
          Parentesco detectado: {kinship.degree}
          {kinship.sharedAncestor ? ` (ancestro común ${kinship.sharedAncestor})` : ""}. Consanguinidad estimada{" "}
          {formatCoefficient(kinship.coefficient)}. Se recomienda un lote de otra madre.
        </p>
      )}
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}