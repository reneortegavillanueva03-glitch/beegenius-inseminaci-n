import { RESULT, fmtDate } from "@/lib/labels";
import { createPdfReport } from "@/lib/exportPdf";

// Ficha técnica en PDF de una inseminación (datos del formulario en curso).
export async function exportInseminationPdf({ queen, form }) {
  const pdf = await createPdfReport({
    title: `Inseminación instrumental · ${queen.code}`,
    subtitle: "Ficha técnica del registro de inseminación",
  });

  pdf.section("Reina");
  pdf.rows([
    ["Código", queen.code],
    ["Línea", queen.line],
    ["Reina madre", queen.motherCode],
    ["Apiario", queen.apiary],
  ]);

  pdf.section("Inseminación");
  pdf.rows([
    ["Fecha", form.date ? fmtDate(form.date) : ""],
    ["Lote de zánganos", form.droneCode],
    ["Línea de zánganos", form.droneLine],
    ["N.º de zánganos", form.droneCount],
    ["Semen (µl)", form.semenVolume],
    ["CO₂ (min)", form.co2Minutes],
    ["Hora del protocolo", form.labTime],
    ["Temperatura (°C)", form.temperature],
    ["Dosis aplicada", form.doseType === "doble" ? "Doble" : form.doseType === "simple" ? "Simple" : ""],
    ["Motilidad del semen (%)", form.semenMotility],
    ["Técnico", form.technician],
    ["Resultado", RESULT[form.result]?.label ?? form.result],
  ]);

  pdf.section("Notas");
  pdf.paragraph(form.notes);

  pdf.save(`Inseminacion-${queen.code}${form.date ? `-${form.date}` : ""}.pdf`);
}