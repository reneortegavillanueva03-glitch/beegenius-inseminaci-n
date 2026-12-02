import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Database, Download, FileJson, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/respaldo")({
  head: () => ({ meta: [{ title: "Respaldo y exportación · Apiario" }] }),
  component: BackupPage,
});

const ENTITIES = [
  { key: "BreedingLine", label: "Líneas" },
  { key: "MotherQueen", label: "Reinas madres" },
  { key: "Queen", label: "Reinas" },
  { key: "Drone", label: "Zánganos" },
  { key: "Insemination", label: "Inseminaciones" },
  { key: "FollowUp", label: "Revisiones de reina" },
  { key: "MatingNuc", label: "Núcleos" },
  { key: "Hive", label: "Colmenas" },
  { key: "HiveInspection", label: "Revisiones de campo" },
  { key: "Harvest", label: "Cosechas" },
  { key: "Treatment", label: "Tratamientos" },
  { key: "Apiary", label: "Apiarios" },
  { key: "Place", label: "Lugares" },
  { key: "BreedingBatch", label: "Lotes de cría" },
  { key: "SemenCollection", label: "Banco de semen" },
  { key: "Task", label: "Tareas" },
  { key: "QueenOrder", label: "Pedidos" },
  { key: "GeneticHealthSnapshot", label: "Salud genética" },
  { key: "LocalUser", label: "Usuarios locales" },
];

const download = (content, filename, mime) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const cellValue = (value) => {
  if (value == null) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
};

const toCsv = (records) => {
  const keys = [...new Set(records.flatMap((record) => Object.keys(record)))];
  const escape = (value) => `"${cellValue(value).replace(/"/g, '""')}"`;
  const lines = [keys.map(escape).join(",")];
  records.forEach((record) => lines.push(keys.map((key) => escape(record[key])).join(",")));
  return lines.join("\n");
};

const fetchAll = async (key) => {
  const page = await base44.entities[key].list({ sort: "-created_date", limit: 1000 });
  return page.items;
};

function BackupPage() {
  const [busy, setBusy] = useState("");

  const exportEntity = async (entity, format) => {
    setBusy(`${entity.key}-${format}`);
    try {
      const records = await fetchAll(entity.key);
      const stamp = new Date().toISOString().slice(0, 10);
      if (format === "csv") {
        download(toCsv(records), `${entity.key}-${stamp}.csv`, "text/csv;charset=utf-8;");
      } else {
        download(JSON.stringify(records, null, 2), `${entity.key}-${stamp}.json`, "application/json");
      }
      toast.success(`${entity.label}: ${records.length} registros exportados`);
    } catch {
      toast.error(`No se pudo exportar ${entity.label}`);
    } finally {
      setBusy("");
    }
  };

  const exportEverything = async () => {
    setBusy("all");
    try {
      const entries = await Promise.all(
        ENTITIES.map(async (entity) => [entity.key, await fetchAll(entity.key)])
      );
      const payload = Object.fromEntries(entries);
      download(JSON.stringify(payload, null, 2), `respaldo-apiario-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
      toast.success("Respaldo completo descargado");
    } catch {
      toast.error("No se pudo generar el respaldo completo");
    } finally {
      setBusy("");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Respaldo y exportación"
        description="Descarga cada registro del sistema en CSV para trabajar en Excel o en JSON para conservar una copia íntegra."
        actions={
          <Button onClick={exportEverything} disabled={busy === "all"}>
            <Database className="mr-1.5 h-4 w-4" />
            {busy === "all" ? "Generando…" : "Respaldo completo"}
          </Button>
        }
      />

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead>
              <tr className="border-b bg-secondary/50">
                {["Registro", "Formatos"].map((head, index) => (
                  <th
                    key={head}
                    className={`px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                      index === 1 ? "text-right" : ""
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ENTITIES.map((entity) => (
                <tr key={entity.key} className="border-b border-border last:border-0 hover:bg-secondary/40">
                  <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{entity.label}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportEntity(entity, "csv")}
                        disabled={busy === `${entity.key}-csv`}
                      >
                        <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" />
                        {busy === `${entity.key}-csv` ? "…" : "CSV"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => exportEntity(entity, "json")}
                        disabled={busy === `${entity.key}-json`}
                      >
                        <FileJson className="mr-1.5 h-3.5 w-3.5" />
                        {busy === `${entity.key}-json` ? "…" : "JSON"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
        <Download className="h-3.5 w-3.5" />
        Cada archivo incluye hasta 1000 registros por módulo. El respaldo completo reúne todos los módulos en un solo JSON.
      </p>
    </>
  );
}