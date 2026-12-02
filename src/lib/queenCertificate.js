import { LAYING, QUEEN_STATUS, RESULT, fmtDate } from "@/lib/labels";
import { ageMonths, markingForQueen } from "@/lib/queenMarking";
import { createPdfReport } from "@/lib/exportPdf";

const LINK_LABELS = ["Madre", "Abuela", "Bisabuela"];
const APP_URL = "https://imaginary-bee-gen-pro.base44.app";

// QR de verificación: abre la ficha de trazabilidad de la reina.
async function loadQr(text) {
  try {
    const response = await fetch(
      `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=${encodeURIComponent(text)}`
    );
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// Cadena materna de la reina, subiendo hasta tres generaciones.
function maternalChain(queen, queens) {
  const byCode = new Map(queens.map((item) => [item.code, item]));
  const chain = [];
  let current = queen?.motherCode ? byCode.get(queen.motherCode) : null;
  while (current && chain.length < 3) {
    chain.push(current);
    current = current.motherCode ? byCode.get(current.motherCode) : null;
  }
  return chain;
}

// Certificado de reina: identificación, genealogía materna y resultados.
export async function exportQueenCertificate({ queen, inseminations = [], followUps = [], queens = [] }) {
  const pdf = await createPdfReport({
    title: `Certificado de reina · ${queen.code}`,
    subtitle: "Trazabilidad genética y resultados del programa de inseminación",
  });

  const marking = markingForQueen(queen);
  const months = ageMonths(queen);

  pdf.section("Identificación");
  pdf.rows([
    ["Código", queen.code],
    ["Tipo", queen.type ? queen.type.charAt(0).toUpperCase() + queen.type.slice(1) : ""],
    ["Línea", queen.line],
    ["Estado", QUEEN_STATUS[queen.status]?.label ?? queen.status],
    ["Marcado", marking ? `${marking.label} (${marking.year})` : ""],
    ["Edad", months == null ? "" : `${months} meses`],
    ["Apiario", queen.apiary],
    ["Núcleo asignado", queen.nucCode],
    ["Colmena asignada", queen.hiveCode],
  ]);

  pdf.section("Fechas del ciclo");
  pdf.rows([
    ["Traslarve", fmtDate(queen.graftDate)],
    ["Enjaulado", fmtDate(queen.cageDate)],
    ["Nacimiento", fmtDate(queen.emergenceDate)],
    ["Inseminación", fmtDate(queen.inseminationDate)],
    ["Inicio de postura", fmtDate(queen.layingDate)],
  ]);

  pdf.section("Genealogía materna");
  const chain = maternalChain(queen, queens);
  if (chain.length === 0) {
    pdf.rows([["Reina madre", queen.motherCode || "Sin registrar"]]);
  } else {
    pdf.rows(
      chain.map((item, index) => [
        LINK_LABELS[index] ?? `Generación ${index + 1}`,
        `${item.code}${item.line ? ` · Línea ${item.line}` : ""}${item.apiary ? ` · ${item.apiary}` : ""}`,
      ])
    );
  }

  pdf.section("Inseminaciones");
  pdf.table(
    [
      { label: "Fecha", width: 1.1 },
      { label: "Lote de zánganos", width: 1.3 },
      { label: "Línea", width: 1.1 },
      { label: "Semen (µl)", width: 0.9, align: "right" },
      { label: "Resultado", width: 1 },
    ],
    inseminations.map((item) => [
      fmtDate(item.date),
      item.droneCode,
      item.droneLine,
      item.semenVolume,
      RESULT[item.result]?.label ?? item.result,
    ])
  );

  pdf.section("Revisiones posteriores");
  pdf.table(
    [
      { label: "Fecha", width: 1 },
      { label: "Día", width: 0.6, align: "right" },
      { label: "Aceptada", width: 0.9 },
      { label: "Postura", width: 1.3 },
      { label: "Huevos", width: 0.8, align: "right" },
    ],
    followUps.map((item) => [
      fmtDate(item.date),
      item.day,
      item.accepted ? "Sí" : "No",
      LAYING[item.laying]?.label ?? item.laying,
      item.eggs,
    ])
  );

  pdf.section("Verificación");
  const link = queen.id ? `${APP_URL}/reinas/${queen.id}` : "";
  const qr = link ? await loadQr(link) : null;
  if (qr) {
    pdf.image(qr, 96, `Escanea para abrir la ficha de trazabilidad de ${queen.code} y comprobar su genealogía. ${link}`);
  } else {
    pdf.rows([["Ficha de trazabilidad", link || "No disponible"]]);
  }

  if (queen.notes) {
    pdf.section("Notas");
    pdf.paragraph(queen.notes);
  }

  pdf.save(`Certificado-${queen.code}.pdf`);
}