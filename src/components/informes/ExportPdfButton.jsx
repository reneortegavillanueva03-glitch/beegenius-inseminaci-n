import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createPdfReport } from "@/lib/exportPdf";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

const monthLabel = (value) => {
  const [year, month] = String(value ?? "").split("-");
  const index = Number(month) - 1;
  return MONTHS[index] ? `${MONTHS[index]}. ${year}` : String(value ?? "");
};

export default function ExportPdfButton({ data }) {
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    if (!data) {
      toast.error("Los datos del informe aún no están listos");
      return;
    }
    setBusy(true);
    try {
      const rate = data.total ? Math.round((data.accepted / data.total) * 100) : 0;
      const pdf = await createPdfReport({
        title: "Informe del programa de cría",
        subtitle: "Aceptación de inseminaciones, avance mensual y rendimiento por línea",
      });

      pdf.section("Resumen");
      pdf.rows([
        ["Inseminaciones registradas", data.total],
        ["Aceptadas", data.accepted],
        ["Tasa de aceptación", `${rate}%`],
        ["Pendientes de revisión", data.pending],
        ["Reinas en postura", data.inLaying],
      ]);

      pdf.section("Inseminaciones por mes");
      pdf.table(
        [
          { label: "Mes", width: 3 },
          { label: "Inseminaciones", width: 1, align: "right" },
        ],
        (data.monthly ?? []).map((row) => [monthLabel(row.label), row.count])
      );

      pdf.section("Inseminaciones por línea");
      pdf.table(
        [
          { label: "Línea", width: 3 },
          { label: "Inseminaciones", width: 1, align: "right" },
        ],
        (data.byLine ?? []).map((row) => [row.line, row.count])
      );

      pdf.save(`Informe-programa-cria-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast.success("Informe PDF generado");
    } catch {
      toast.error("No se pudo generar el PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="outline" onClick={handleExport} disabled={busy || !data}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
      {busy ? "Generando…" : "Exportar a PDF"}
    </Button>
  );
}