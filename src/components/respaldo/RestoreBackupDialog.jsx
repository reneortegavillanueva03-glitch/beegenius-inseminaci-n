import { useRef, useState } from "react";
import { AlertTriangle, FileJson, Loader2, Upload } from "lucide-react";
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

export default function RestoreBackupDialog({ open, onOpenChange, onImported }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [groups, setGroups] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmado, setConfirmado] = useState(false);

  const reset = () => {
    setFileName("");
    setGroups([]);
    setError("");
    setBusy("");
    setConfirmado(false);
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
    let imported = 0;
    try {
      for (const group of groups) {
        setBusy(`Reemplazando ${group.label}…`);
        await base44.entities[group.key].deleteMany({});
        for (let index = 0; index < group.records.length; index += CHUNK) {
          await base44.entities[group.key].bulkCreate(
            group.records.slice(index, index + CHUNK).map(clean)
          );
        }
        imported += group.records.length;
      }
      toast.success(`Base de datos reemplazada: ${imported} registros`);
      onImported?.();
      onOpenChange(false);
      reset();
    } catch {
      setError(`No se pudo completar el reemplazo. Se cargaron ${imported} registros.`);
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
            Sube el archivo JSON generado con «Respaldo completo». Los registros actuales se borran y el sistema queda igual al respaldo.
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
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <p className="text-[11.5px] leading-relaxed text-foreground">
                  Se borran todos los registros actuales de estos módulos y se reemplazan por los del archivo.
                  Los módulos que no vienen en el respaldo (finanzas, inventario, auditoría) no se modifican.
                </p>
              </div>
              <label className="mt-3 flex cursor-pointer items-start gap-2 text-[12px] font-medium text-foreground">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                  checked={confirmado}
                  onChange={(event) => setConfirmado(event.target.checked)}
                  disabled={!!busy}
                />
                Confirmo que se reemplacen los datos actuales.
              </label>
            </>
          )}

          {error && (
            <p className="mt-3 flex items-start gap-1.5 text-[12px] font-medium text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={!!busy}>
            Cancelar
          </Button>
          <Button onClick={importar} disabled={!groups.length || !!busy || !confirmado}>
            {busy ? (
              <>
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                {busy}
              </>
            ) : (
              <>
                <Upload className="mr-1.5 h-4 w-4" />
                Reemplazar con {total} {total === 1 ? "registro" : "registros"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}