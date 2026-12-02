const HONEY = [218, 153, 22];
const INK = [28, 39, 44];
const MUTED = [92, 106, 112];
const LINE = [222, 227, 230];
const BAND = [236, 239, 241];

const clean = (value) =>
  value === null || value === undefined || String(value).trim() === "" ? "—" : String(value);

/**
 * Crea un informe PDF con encabezado, secciones, filas de datos y tablas.
 * Devuelve un objeto con section / rows / paragraph / table / save.
 */
export async function createPdfReport({ title, subtitle = "", brand = "Apiario" }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = width - margin * 2;
  const stamp = new Date().toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "America/Lima",
  });
  let y = 0;

  doc.setFillColor(...HONEY);
  doc.rect(0, 0, width, 76, "F");
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(brand, margin, 34);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  if (subtitle) doc.text(subtitle, margin, 50);
  doc.setFontSize(8.5);
  doc.text(stamp, width - margin, 50, { align: "right" });

  y = 110;
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, margin, y);
  y += 6;

  const ensure = (needed) => {
    if (y + needed > height - 60) {
      doc.addPage();
      y = margin + 6;
    }
  };

  return {
    section(label) {
      ensure(46);
      y += 24;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...INK);
      doc.text(String(label).toUpperCase(), margin, y);
      y += 7;
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.8);
      doc.line(margin, y, margin + contentWidth, y);
      y += 16;
    },

    rows(pairs) {
      pairs.forEach(([label, value]) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        const lines = doc.splitTextToSize(clean(value), contentWidth - 180);
        ensure(lines.length * 12 + 8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...MUTED);
        doc.text(String(label), margin, y);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...INK);
        doc.text(lines, margin + 180, y);
        y += lines.length * 12 + 4;
      });
      y += 4;
    },

    paragraph(text) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(clean(text), contentWidth);
      ensure(lines.length * 13 + 6);
      doc.setTextColor(...INK);
      doc.text(lines, margin, y);
      y += lines.length * 13 + 6;
    },

    table(columns, rows) {
      const totalWeight = columns.reduce((sum, column) => sum + (column.width ?? 1), 0);
      const widths = columns.map((column) => ((column.width ?? 1) / totalWeight) * contentWidth);

      const header = () => {
        doc.setFillColor(...BAND);
        doc.rect(margin, y - 11, contentWidth, 20, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(...INK);
        let x = margin + 7;
        columns.forEach((column, index) => {
          const align = column.align === "right" ? "right" : "left";
          doc.text(String(column.label).toUpperCase(), align === "right" ? x + widths[index] - 14 : x, y + 3, {
            align,
          });
          x += widths[index];
        });
        y += 17;
      };

      ensure(40);
      header();

      if (!rows.length) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(...MUTED);
        doc.text("Sin datos registrados", margin + 7, y + 8);
        y += 24;
        return;
      }

      rows.forEach((row) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const cells = row.map((value, index) => doc.splitTextToSize(clean(value), widths[index] - 14));
        const rowHeight = Math.max(...cells.map((cell) => cell.length)) * 11 + 9;
        if (y + rowHeight > height - 60) {
          doc.addPage();
          y = margin + 6;
          header();
        }
        let x = margin + 7;
        row.forEach((value, index) => {
          const align = columns[index].align === "right" ? "right" : "left";
          doc.setTextColor(...INK);
          doc.text(cells[index], align === "right" ? x + widths[index] - 14 : x, y + 9, { align });
          x += widths[index];
        });
        y += rowHeight;
        doc.setDrawColor(...LINE);
        doc.setLineWidth(0.6);
        doc.line(margin, y - 4, margin + contentWidth, y - 4);
      });
      y += 6;
    },

    image(dataUrl, size = 96, caption = "") {
      ensure(size + 24);
      doc.addImage(dataUrl, "PNG", margin, y, size, size);
      if (caption) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        const lines = doc.splitTextToSize(caption, contentWidth - size - 18);
        doc.text(lines, margin + size + 18, y + 16);
      }
      y += size + 18;
    },

    save(filename) {
      const pages = doc.internal.getNumberOfPages();
      for (let page = 1; page <= pages; page += 1) {
        doc.setPage(page);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        doc.text(`${brand} · ${stamp}`, margin, height - 30);
        doc.text(`Página ${page} de ${pages}`, width - margin, height - 30, { align: "right" });
      }
      doc.save(filename);
    },
  };
}