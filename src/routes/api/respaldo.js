import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date()
  );

const cell = (value) => {
  const text = value == null ? "" : String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const toCsv = (rows, fields) =>
  [fields.join(","), ...rows.map((row) => fields.map((field) => cell(row[field])).join(","))].join("\n");

const toBase64 = (text) => {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

// Respaldo mensual: envía por correo un CSV de las tablas principales del apiario.
export const Route = createFileRoute("/api/respaldo")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user.role !== "admin") {
          return Response.json({ error: "Solo administradores" }, { status: 403 });
        }

        const base44 = context.getBase44().asServiceRole;
        const date = today();

        const [queens, inseminations, harvests, orders, finance] = await Promise.all([
          base44.entities.Queen.list({ sort: "-created_date", limit: 2000 }),
          base44.entities.Insemination.list({ sort: "-date", limit: 2000 }),
          base44.entities.Harvest.list({ sort: "-date", limit: 2000 }),
          base44.entities.QueenOrder.list({ sort: "-created_date", limit: 2000 }),
          base44.entities.FinanceRecord.list({ sort: "-date", limit: 2000 }),
        ]);

        const files = [
          {
            filename: `reinas-${date}.csv`,
            rows: queens.items ?? [],
            fields: ["code", "line", "type", "status", "apiary", "motherCode", "graftDate", "cageDate", "emergenceDate", "inseminationDate", "layingDate", "nucCode", "hiveCode", "notes"],
          },
          {
            filename: `inseminaciones-${date}.csv`,
            rows: inseminations.items ?? [],
            fields: ["date", "queenCode", "line", "droneCode", "droneLine", "semenVolume", "doseType", "technician", "result", "notes"],
          },
          {
            filename: `cosechas-${date}.csv`,
            rows: harvests.items ?? [],
            fields: ["date", "hiveCode", "line", "kg", "notes"],
          },
          {
            filename: `pedidos-${date}.csv`,
            rows: orders.items ?? [],
            fields: ["code", "customer", "contact", "line", "quantity", "unitPrice", "deliveryDate", "status", "notes"],
          },
          {
            filename: `finanzas-${date}.csv`,
            rows: finance.items ?? [],
            fields: ["date", "kind", "category", "amount", "line", "description", "reference"],
          },
        ].map((file) => ({
          filename: file.filename,
          content: toBase64(toCsv(file.rows, file.fields)),
        }));

        await base44.integrations.Core.SendEmail({
          to: context.user.email,
          subject: `Respaldo mensual del apiario · ${date}`,
          html: `
            <div style="font-family:Arial,Helvetica,sans-serif;color:#1c272c;font-size:14px;line-height:1.6">
              <p style="margin:0 0 10px">Respaldo del ${date}.</p>
              <p style="margin:0 0 10px">Se adjuntan cinco archivos CSV con reinas, inseminaciones, cosechas, pedidos y finanzas, listos para abrir en Excel.</p>
              <p style="margin:0;color:#5c6a70;font-size:12px">ApiNoah · Inseminación instrumental</p>
            </div>`,
          attachments: files,
          category: "transactional",
        });

        return Response.json({ sent: true, date, files: files.map((file) => file.filename) });
      },
    },
  },
});