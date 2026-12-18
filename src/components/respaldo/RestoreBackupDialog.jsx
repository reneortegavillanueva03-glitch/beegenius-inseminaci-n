import { useRef, useState } from "react";
import { FileJson, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BACKUP_ENTITIES } from "@/lib/backupEntities";

const BUILT_IN = ["id", "created_date", "updated_date", "created_by_id"];
const CHUNK = 100;

const clean = (record) => {
  const data = { ...record };
  BUILT_IN.forEach((field) => delete data[field]);
  return data;
};

const norm = (value) => (value == null ? "" : String(value).trim().toLowerCase());

// Firma de un registro para no duplicar los que ya existen.
const recordKey = (entity, record) => {
  const parts = (entity.unique ?? []).map((field) => norm(record[field]));
  return parts.some(Boolean) ? parts.join("|") : `sig:${JSON.stringify(clean(record))}`;
};

export default function RestoreBackupDialog({ open, onOpenChange, onImported }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const reset = () => {
    setFileName("");
    setGroups([]);
    setError("");
    setBusy("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = async (file) => {
    reset();
    if (!file) return;
    setFileName(file.name);
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("formato");
      const found = BACKUP_ENTITIES.filter((entity) => Array.isArray(parsed[entity.key])).map(
        (entity) => ({ ...entity, records: parsed[entity.key] })
      );
      if (!found.length) throw new Error("vacío");
      setGroups(found);
    } catch {
      setGroups([]);
      setError("El archivo no es un respaldo válido del sistema.");
    }
  };

  const total = groups.reduce((sum, group) => sum + group.records.length, 0);

  const importar = async () => {
    setBusy("Preparando…");
    let added = 0;
    let skipped = 0;
    try {
      for (const group of groups) {
        setBusy(`Revisando ${group.label}…`);
        const existing = await base44.entities[group.key].list({ limit: 1000 });

        // Ajustes es un registro único: si ya hay uno configurado, no se toca.
        if (!(group.unique ?? []).length && existing.items.length) {
          skipped += group.records.length;
          continue;
        }

        const seen = new Set(existing.items.map((record) => recordKey(group, record)));
        const nuevos = [];
        for (const record of group.records) {
          const key = recordKey(group, record);
          if (seen.has(key)) {
            skipped += 1;
            continue;
          }
          seen.add(key);
          nuevos.push(clean(record));
        }

        if (nuevos.length) {
          setBusy(`Agregando ${group.label}…`);
          for (let index = 0; index < nuevos.length; index += CHUNK) {
            await base44.entities[group.key].bulkCreate(nuevos.slice(index, index + CHUNK));
          }
        }
        added += nuevos.length;
      }
      toast.success(
        `Respaldo cargado: ${added} ${added === 1 ? "registro nuevo" : "registros nuevos"}${
          skipped ? ` · ${skipped} ya existían` : ""
        }`
      );
      onImported?.();
      onOpenChange(false);
      reset();
    } catch {
      setError(`No se pudo completar la carga. Se agregaron ${added} registros nuevos.`);
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (busy) return;
        onOpenChange(value);
        if (!value) reset();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-[17px] font-bold">Cargar respaldo</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            Sube el archivo JSON generado con «Respaldo completo». Solo se agregan los registros que todavía no existen: no se borra ni se reemplaza nada.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />

        <div>
          <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={!!busy}>
            <FileJson className="mr-1.5 h-4 w-4" />
            {fileName || "Elegir archivo JSON"}
          </Button>

          {groups.length > 0 && (
            <>
              <div className="mt-3 max-h-52 overflow-y-auto rounded-lg border">
                {groups.map((group) => (
                  <div
                    key={group.key}
                    className="flex items-center justify-between border-b border-border px-3 py-2 text-[12.5px] last:border-0"
                  >
                    <span className="font-medium text-foreground">{group.label}</span>
                    <span className="num text-muted-foreground">{group.records.length}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
                Los registros que ya estén en el sistema se omiten; el resto se agrega como nuevo.
              </p>
            </>
          )}

          {error && (
            <p className="mt-3 flex items-start gap-1.5 text-[12px] font-medium text-destructive">
              <FileJson className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={!!busy}>
            Cancelar
          </Button>
          <Button onClick={importar} disabled={!groups.length || !!busy}>
            {busy ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                {busy}
              </>
            ) : (
              <>
                <Upload className="mr-1.5 h-4 w-4" />
                Agregar {total} {total === 1 ? "registro" : "registros"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}