import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { Button } from "@/components/ui/button";
import { NUC_STATUS_OPTIONS, NUC_TYPE_OPTIONS } from "@/lib/labels";
import { assignmentMessage, queenAssignment } from "@/lib/queenAssignment";
import { evaluateQueenAssignment } from "@/lib/assignmentRules";

const EMPTY = {
  number: "",
  location: "",
  originHive: "",
  type: "fecundacion",
  status: "libre",
  queenCode: "",
  line: "",
  honeyKg: "",
  installedDate: "",
  lastRevision: "",
  notes: "",
};

export default function NucFormDialog({ open, onOpenChange, nuc, queens = [], lines = [] }) {
  const [form, setForm] = useState(EMPTY);
  const [warningAccepted, setWarningAccepted] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setWarningAccepted(false);
      setForm(
        nuc
          ? {
              number: nuc.number ?? "",
              location: nuc.location ?? "",
              originHive: nuc.originHive ?? "",
              type: nuc.type ?? "fecundacion",
              status: nuc.status ?? "libre",
              queenCode: nuc.queenCode ?? "",
              line: nuc.line ?? "",
              honeyKg: nuc.honeyKg ?? "",
              installedDate: nuc.installedDate ?? "",
              lastRevision: nuc.lastRevision ?? "",
              notes: nuc.notes ?? "",
            }
          : EMPTY
      );
    }
  }, [open, nuc]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: places = [] } = useQuery({
    queryKey: ["places"],
    queryFn: async () => {
      const page = await base44.entities.Place.list({ sort: "name", limit: 300 });
      return page.items;
    },
  });

  const placeOptions = useMemo(() => {
    const options = places.map((place) => ({
      value: place.name,
      label: place.code ? `${place.code} · ${place.name}` : place.name,
    }));
    if (form.location && !options.some((option) => option.value === form.location)) {
      options.unshift({ value: form.location, label: form.location });
    }
    return options;
  }, [places, form.location]);

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: assignments = [], refetch: refetchAssignments } = useQuery({
    queryKey: ["queen-assignments"],
    queryFn: async () => {
      const [hivePage, nucPage] = await Promise.all([
        base44.entities.Hive.list({ sort: "-created_date", limit: 500 }),
        base44.entities.MatingNuc.list({ sort: "-created_date", limit: 500 }),
      ]);
      return [
        ...hivePage.items.map((item) => ({ queenCode: item.queenCode, id: item.id, kind: "hive" })),
        ...nucPage.items.map((item) => ({ queenCode: item.queenCode, id: item.id, kind: "nuc" })),
      ].filter((item) => item.queenCode);
    },
  });

  useEffect(() => {
    if (open) refetchAssignments();
  }, [open]);

  // Reinas que ya están instaladas en otra colmena o núcleo
  const assignedElsewhere = new Set(
    assignments
      .filter((item) => !(item.kind === "nuc" && item.id === nuc?.id))
      .map((item) => item.queenCode)
  );

  const currentQueenCode = nuc?.queenCode ?? "";
  const changed = form.queenCode !== currentQueenCode;
  const originHiveQueenCode = hives.find((hive) => hive.code === form.originHive)?.queenCode ?? "";

  // Reina anterior: la asignada hoy y la que quedó guardada en el historial
  const storedPreviousCode = nuc?.previousQueenCode ?? "";
  const previousQueenCodeLabel = currentQueenCode || storedPreviousCode;

  const previousQueens = useMemo(() => {
    const codes = [currentQueenCode, storedPreviousCode].filter(Boolean);
    return codes.map((code) => {
      const found = queens.find((queen) => queen.code === code);
      return { code, line: found?.line ?? "", motherCode: found?.motherCode ?? "" };
    });
  }, [currentQueenCode, storedPreviousCode, queens]);

  const evaluate = (queen) => {
    if (queen.code === currentQueenCode) return null;
    return evaluateQueenAssignment({
      queen,
      previousQueens,
      originHiveQueenCode,
      assignedElsewhere: assignedElsewhere.has(queen.code),
    });
  };

  const selectedQueen = queens.find((queen) => queen.code === form.queenCode);
  const evaluation = changed && selectedQueen ? evaluate(selectedQueen) : null;
  const blocked = evaluation?.level === "blocked";
  const pendingWarning = evaluation?.level === "warning" && !warningAccepted;

  // Todas las reinas visibles: rojo bloqueada, amarillo advertencia, verde apta
  const queenOptions = queens.map((queen) => {
    const result = evaluate(queen);
    const base = [queen.code, queen.line].filter(Boolean).join(" · ");
    const className =
      result?.level === "blocked"
        ? "text-destructive font-semibold"
        : result?.level === "warning"
          ? "text-[hsl(32_70%_28%)] font-semibold"
          : "text-[hsl(150_45%_26%)] font-semibold";
    return {
      value: queen.code,
      label: result ? `${base} — ${result.tag}` : base,
      className: result ? className : "",
      disabled: result?.level === "blocked",
    };
  });

  const newQueenMother = (selectedQueen?.motherCode ?? "").trim();
  const isDaughter =
    !!newQueenMother &&
    !!previousQueenCodeLabel &&
    newQueenMother.toLowerCase() === previousQueenCodeLabel.toLowerCase();
  const resultLabel =
    evaluation?.level === "blocked"
      ? "BLOQUEADO"
      : evaluation?.level === "warning"
        ? "ADVERTENCIA"
        : evaluation?.level === "ok"
          ? "APTO"
          : "—";
  const resultClass =
    evaluation?.level === "blocked"
      ? "text-destructive"
      : evaluation?.level === "warning"
        ? "text-[hsl(32_70%_28%)]"
        : "text-[hsl(155_45%_24%)]";
  const assignmentDetails = [
    { label: "Reina anterior", value: previousQueenCodeLabel },
    { label: "Madre de la reina nueva", value: newQueenMother },
    { label: "¿Es su hija?", value: isDaughter ? "SÍ" : "NO" },
    { label: "Resultado", value: resultLabel, className: resultClass },
  ];

  useEffect(() => {
    setWarningAccepted(false);
  }, [form.queenCode]);

  const mutation = useMutation({
    mutationFn: (payload) =>
      nuc ? base44.entities.MatingNuc.update(nuc.id, payload) : base44.entities.MatingNuc.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nucs"] });
      queryClient.invalidateQueries({ queryKey: ["queen-assignments"] });
      toast.success(nuc ? "Núcleo actualizado" : "Núcleo registrado");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar el núcleo"),
  });

  const submit = async (event) => {
    event.preventDefault();
    if (!form.number.trim()) {
      toast.error("El número del núcleo es obligatorio");
      return;
    }
    if (blocked) {
      toast.error(evaluation.message);
      return;
    }
    if (pendingWarning) {
      toast.error("Confirma la advertencia de misma línea");
      return;
    }
    const assignment = await queenAssignment(form.queenCode, { nucId: nuc?.id, nucCode: nuc?.number });
    if (assignment) {
      toast.error(assignmentMessage(assignment));
      return;
    }
    mutation.mutate({
      ...form,
      number: form.number.trim(),
      honeyKg: form.honeyKg === "" ? null : Number(form.honeyKg),
      previousQueenCode: changed && currentQueenCode ? currentQueenCode : nuc?.previousQueenCode ?? "",
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={nuc ? "Editar núcleo" : "Nuevo núcleo"}
      description="Núcleos de fecundación, bancos de reinas y colonias de cría."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitDisabled={blocked || pendingWarning}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Número *">
          <Input value={form.number} onChange={(e) => set("number", e.target.value)} placeholder="APN-N-12" />
        </Field>
        <Field label="Ubicación">
          <Select value={form.location || "none"} onValueChange={(v) => set("location", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona un lugar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin lugar</SelectItem>
              {placeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tipo">
          <Select value={form.type} onValueChange={(v) => set("type", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NUC_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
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
              {NUC_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Reina asignada" className="sm:col-span-2">
          <Select
            value={form.queenCode || "none"}
            onValueChange={(v) => set("queenCode", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sin reina" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin reina</SelectItem>
              {queenOptions.map((option) => (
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
            {assignmentDetails.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-muted-foreground">{item.label}</span>
                <span className={`num font-semibold ${item.className ?? "text-foreground/80"}`}>
                  {item.value || "—"}
                </span>
              </div>
            ))}
          </div>
        </Field>
        <Field label="Colmena de origen">
          <Select value={form.originHive || "none"} onValueChange={(v) => set("originHive", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin colmena" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin colmena</SelectItem>
              {hives.map((hive) => (
                <SelectItem key={hive.id} value={hive.code}>
                  {hive.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
        <Field label="Miel acumulada (kg)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.honeyKg}
            onChange={(e) => set("honeyKg", e.target.value)}
            placeholder="0"
          />
        </Field>
        <Field label="Instalación">
          <Input type="date" value={form.installedDate} onChange={(e) => set("installedDate", e.target.value)} />
        </Field>
        <Field label="Última revisión">
          <Input type="date" value={form.lastRevision} onChange={(e) => set("lastRevision", e.target.value)} />
        </Field>
      </div>
      {blocked && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11.5px] font-semibold text-destructive">
          {evaluation.message}
        </p>
      )}
      {evaluation?.level === "warning" && (
        <div className="rounded-lg border border-[hsl(40_82%_55%)] bg-[hsl(40_84%_93%)] px-3 py-2 text-[11.5px] font-semibold text-[hsl(32_70%_26%)]">
          <p>{evaluation.message}</p>
          {warningAccepted ? (
            <p className="mt-1 font-medium">Advertencia aceptada.</p>
          ) : (
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" onClick={() => setWarningAccepted(true)}>
                Sí
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => set("queenCode", currentQueenCode)}>
                No
              </Button>
            </div>
          )}
        </div>
      )}
      {evaluation?.level === "ok" && (
        <p className="rounded-lg border border-[hsl(150_35%_72%)] bg-[hsl(150_40%_93%)] px-3 py-2 text-[11.5px] font-semibold text-[hsl(155_45%_24%)]">
          {evaluation.message}
        </p>
      )}
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  );
}