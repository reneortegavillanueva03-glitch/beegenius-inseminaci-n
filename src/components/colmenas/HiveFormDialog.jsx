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
import { HIVE_STATUS_OPTIONS } from "@/lib/labels";
import { assignmentMessage, queenAssignment } from "@/lib/queenAssignment";
import { evaluateQueenAssignment } from "@/lib/assignmentRules";
import { logAudit } from "@/lib/audit";

const EMPTY = {
  code: "",
  location: "",
  line: "",
  queenCode: "",
  status: "activa",
  honeyKg: "",
  installedDate: "",
  lastRevision: "",
  notes: "",
};

export default function HiveFormDialog({ open, onOpenChange, hive, queens = [], lines = [] }) {
  const [form, setForm] = useState(EMPTY);
  const [warningAccepted, setWarningAccepted] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (open) {
      setWarningAccepted(false);
      setForm(
        hive
          ? {
              code: hive.code ?? "",
              location: hive.location ?? "",
              line: hive.line ?? "",
              queenCode: hive.queenCode ?? "",
              status: hive.status ?? "activa",
              honeyKg: hive.honeyKg ?? "",
              installedDate: hive.installedDate ?? "",
              lastRevision: hive.lastRevision ?? "",
              notes: hive.notes ?? "",
            }
          : EMPTY
      );
    }
  }, [open, hive]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const { data: apiaries = [] } = useQuery({
    queryKey: ["apiaries"],
    queryFn: async () => {
      const page = await base44.entities.Apiary.list({ sort: "name", limit: 200 });
      return page.items;
    },
  });

  const apiaryOptions = useMemo(() => {
    const options = apiaries.map((apiary) => ({
      value: apiary.name,
      label: apiary.code ? `${apiary.code} · ${apiary.name}` : apiary.name,
    }));
    if (form.location && !options.some((option) => option.value === form.location)) {
      options.unshift({ value: form.location, label: form.location });
    }
    return options;
  }, [apiaries, form.location]);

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
      .filter((item) => !(item.kind === "hive" && item.id === hive?.id))
      .map((item) => item.queenCode)
  );

  const currentQueenCode = hive?.queenCode ?? "";
  const changed = form.queenCode !== currentQueenCode;

  // Reina anterior: la instalada hoy y la que quedó guardada en el historial
  const storedPreviousCode = hive?.previousQueenCode ?? "";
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
    mutationFn: async (payload) => {
      const record = hive
        ? await base44.entities.Hive.update(hive.id, payload)
        : await base44.entities.Hive.create(payload);
      await logAudit({
        module: "Colmenas",
        recordCode: payload.code,
        action: hive ? "actualizado" : "creado",
        detail: payload.queenCode
          ? `Reina ${payload.queenCode}${changed && currentQueenCode ? ` · reemplaza a ${currentQueenCode}` : ""}`
          : "Sin reina asignada",
      });
      return record;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hives"] });
      queryClient.invalidateQueries({ queryKey: ["queen-assignments"] });
      toast.success(hive ? "Colmena actualizada" : "Colmena registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la colmena"),
  });

  const submit = async (event) => {
    event.preventDefault();
    if (!form.code.trim()) {
      toast.error("El código de la colmena es obligatorio");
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
    const assignment = await queenAssignment(form.queenCode, { hiveId: hive?.id, hiveCode: hive?.code });
    if (assignment) {
      toast.error(assignmentMessage(assignment));
      return;
    }
    mutation.mutate({
      ...form,
      code: form.code.trim(),
      honeyKg: form.honeyKg === "" ? null : Number(form.honeyKg),
      previousQueenCode: changed && currentQueenCode ? currentQueenCode : hive?.previousQueenCode ?? "",
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={hive ? "Editar colmena" : "Nueva colmena"}
      description="Colmenas de producción: reina instalada, estado de la colonia y miel acumulada."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitDisabled={blocked || pendingWarning}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Código *">
          <Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="APN-C-07" />
        </Field>
        <Field label="Ubicación">
          <Select value={form.location || "none"} onValueChange={(v) => set("location", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona un apiario" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin apiario</SelectItem>
              {apiaryOptions.map((option) => (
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
              {HIVE_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Reina instalada" className="sm:col-span-2">
          <Select value={form.queenCode || "none"} onValueChange={(v) => set("queenCode", v === "none" ? "" : v)}>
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