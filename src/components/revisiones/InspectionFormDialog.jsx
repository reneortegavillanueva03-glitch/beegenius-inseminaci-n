import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { COLONY_OPTIONS, INSPECTION_TYPE_OPTIONS } from "@/lib/labels";
import InspectionPhotos from "@/components/revisiones/InspectionPhotos";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  hiveCode: "",
  date: today(),
  type: "rutina",
  colony: "",
  broodFrames: "",
  honeyFrames: "",
  queenSeen: "",
  queenCells: "",
  varroaCount: "",
  technician: "",
  photoUris: [],
  notes: "",
};

export default function InspectionFormDialog({ open, onOpenChange, inspection, defaultHiveCode = "" }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  const { data: hives = [] } = useQuery({
    queryKey: ["hives"],
    queryFn: async () => {
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const { data: nucs = [] } = useQuery({
    queryKey: ["nucs"],
    queryFn: async () => {
      const page = await base44.entities.MatingNuc.list({ sort: "number", limit: 300 });
      return page.items;
    },
  });

  useEffect(() => {
    if (!open) return;
    setForm(
      inspection
        ? {
            hiveCode: inspection.hiveCode ?? "",
            date: inspection.date ?? "",
            type: inspection.type ?? "rutina",
            colony: inspection.colony ?? "",
            broodFrames: inspection.broodFrames ?? "",
            honeyFrames: inspection.honeyFrames ?? "",
            queenSeen: inspection.queenSeen == null ? "" : inspection.queenSeen ? "si" : "no",
            queenCells: inspection.queenCells == null ? "" : inspection.queenCells ? "si" : "no",
            varroaCount: inspection.varroaCount ?? "",
            technician: inspection.technician ?? "",
            photoUris: inspection.photoUris ?? [],
            notes: inspection.notes ?? "",
          }
        : { ...EMPTY, hiveCode: defaultHiveCode }
    );
  }, [open, inspection, defaultHiveCode]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const [uploading, setUploading] = useState(false);

  const { data: users = [] } = useAppUsers();
  const responsibleOptions = [...new Set(users.map((user) => userLabel(user)))].map((label) => ({
    value: label,
    label,
  }));
  if (form.technician && !responsibleOptions.some((option) => option.value === form.technician)) {
    responsibleOptions.unshift({ value: form.technician, label: form.technician });
  }

  const uploadPhotos = async (event) => {
    const files = [...event.target.files].slice(0, 4);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
        uploaded.push(file_uri);
      }
      set("photoUris", [...(form.photoUris ?? []), ...uploaded].slice(0, 4));
    } catch {
      toast.error("No se pudieron subir las fotos");
    } finally {
      setUploading(false);
    }
  };

  const mutation = useMutation({
    mutationFn: async (payload) => {
      if (inspection) {
        await base44.entities.HiveInspection.update(inspection.id, payload);
      } else {
        await base44.entities.HiveInspection.create(payload);
      }
      // La última revisión de la colmena queda actualizada con la fecha más reciente
      const hive = hives.find((item) => item.code === payload.hiveCode);
      if (hive && (!hive.lastRevision || payload.date >= hive.lastRevision)) {
        await base44.entities.Hive.update(hive.id, { lastRevision: payload.date });
      }
      const nuc = nucs.find((item) => item.number === payload.hiveCode);
      if (nuc && (!nuc.lastRevision || payload.date >= nuc.lastRevision)) {
        await base44.entities.MatingNuc.update(nuc.id, { lastRevision: payload.date });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inspections"] });
      queryClient.invalidateQueries({ queryKey: ["hives"] });
      queryClient.invalidateQueries({ queryKey: ["nucs"] });
      toast.success(inspection ? "Revisión actualizada" : "Revisión registrada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la revisión"),
  });

  const submit = (event) => {
    event.preventDefault();
    if (!form.hiveCode) {
      toast.error("Selecciona la colmena o núcleo revisado");
      return;
    }
    if (!form.date) {
      toast.error("Indica la fecha de la revisión");
      return;
    }
    mutation.mutate({
      hiveCode: form.hiveCode,
      date: form.date,
      type: form.type,
      colony: form.colony || undefined,
      broodFrames: form.broodFrames === "" ? undefined : Number(form.broodFrames),
      honeyFrames: form.honeyFrames === "" ? undefined : Number(form.honeyFrames),
      queenSeen: form.queenSeen === "" ? undefined : form.queenSeen === "si",
      queenCells: form.queenCells === "" ? undefined : form.queenCells === "si",
      varroaCount: form.varroaCount === "" ? undefined : Number(form.varroaCount),
      technician: form.technician,
      photoUris: form.photoUris ?? [],
      notes: form.notes,
    });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={inspection ? "Editar revisión" : "Nueva revisión de campo"}
      description="Lo que se ve en la colmena: cría, reservas, reina, celdas reales y varroa."
      onSubmit={submit}
      submitting={mutation.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Colmena o núcleo *">
          <Select value={form.hiveCode || undefined} onValueChange={(v) => set("hiveCode", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecciona colmena o núcleo" />
            </SelectTrigger>
            <SelectContent>
              {hives.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Colmenas</SelectLabel>
                  {hives.map((hive) => (
                    <SelectItem key={hive.id} value={hive.code}>
                      {hive.code}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
              {nucs.length > 0 && (
                <SelectGroup>
                  <SelectLabel>Núcleos</SelectLabel>
                  {nucs.map((nuc) => (
                    <SelectItem key={nuc.id} value={nuc.number}>
                      {nuc.number}
                    </SelectItem>
                  ))}
                </SelectGroup>
              )}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fecha *">
          <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label="Tipo de revisión">
          <Select value={form.type} onValueChange={(v) => set("type", v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INSPECTION_TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Fuerza de la colonia">
          <Select value={form.colony || "none"} onValueChange={(v) => set("colony", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin evaluar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin evaluar</SelectItem>
              {COLONY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Panales con cría">
          <Input
            type="number"
            min="0"
            value={form.broodFrames}
            onChange={(e) => set("broodFrames", e.target.value)}
            placeholder="5"
          />
        </Field>
        <Field label="Panales con miel">
          <Input
            type="number"
            min="0"
            value={form.honeyFrames}
            onChange={(e) => set("honeyFrames", e.target.value)}
            placeholder="4"
          />
        </Field>
        <Field label="¿Reina vista?">
          <Select value={form.queenSeen || "none"} onValueChange={(v) => set("queenSeen", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin dato" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin dato</SelectItem>
              <SelectItem value="si">Sí</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="¿Celdas reales?">
          <Select value={form.queenCells || "none"} onValueChange={(v) => set("queenCells", v === "none" ? "" : v)}>
            <SelectTrigger>
              <SelectValue placeholder="Sin dato" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin dato</SelectItem>
              <SelectItem value="si">Sí</SelectItem>
              <SelectItem value="no">No</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Varroa (ácaros / 100 abejas)">
          <Input
            type="number"
            step="0.1"
            min="0"
            value={form.varroaCount}
            onChange={(e) => set("varroaCount", e.target.value)}
            placeholder="2.5"
          />
        </Field>
        <Field label="Responsable">
          <Select
            value={form.technician || "none"}
            onValueChange={(v) => set("technician", v === "none" ? "" : v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecciona responsable" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Sin responsable</SelectItem>
              {responsibleOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Fotos del cuadro de cría" hint="Hasta 4 imágenes por revisión.">
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={uploadPhotos}
            className="block w-full text-[12px] file:mr-3 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-[12px] file:font-semibold file:text-primary-foreground"
          />
          {uploading && <p className="text-[11px] text-muted-foreground">Subiendo fotos…</p>}
          <InspectionPhotos
            uris={form.photoUris ?? []}
            onRemove={(uri) => set("photoUris", (form.photoUris ?? []).filter((item) => item !== uri))}
          />
        </div>
      </Field>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}