import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";

// Fecha de hoy en la zona del apiario (UTC-5), para no adelantar vencimientos.
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date()
  );

// Resumen diario de pendientes técnicos: tareas vencidas, tratamientos por aplicar,
// pedidos atrasados e insumos bajo mínimo. Lo dispara el flujo programado.
export const Route = createFileRoute("/api/recordatorios")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ context }) => {
        if (context.user.role !== "admin") {
          return Response.json({ error: "Solo administradores" }, { status: 403 });
        }

        const base44 = context.getBase44().asServiceRole;
        const date = today();

        const [tasksPage, treatmentsPage, ordersPage, itemsPage] = await Promise.all([
          base44.entities.Task.filter({ done: false, dueDate: { $lt: date } }, { sort: "dueDate", limit: 50 }),
          base44.entities.Treatment.filter(
            { nextDate: { $lt: date }, status: { $in: ["programado", "aplicado"] } },
            { sort: "nextDate", limit: 50 }
          ),
          base44.entities.QueenOrder.filter(
            { deliveryDate: { $lt: date }, status: { $in: ["pendiente", "reservado"] } },
            { sort: "deliveryDate", limit: 50 }
          ),
          base44.entities.InventoryItem.list({ sort: "name", limit: 300 }),
        ]);

        const tasks = tasksPage.items ?? [];
        const treatments = treatmentsPage.items ?? [];
        const orders = ordersPage.items ?? [];
        const lowStock = (itemsPage.items ?? []).filter(
          (item) => Number(item.stock ?? 0) <= Number(item.minStock ?? 0)
        );

        const counts = {
          date,
          tasks: tasks.length,
          treatments: treatments.length,
          orders: orders.length,
          lowStock: lowStock.length,
        };
        if (!tasks.length && !treatments.length && !orders.length && !lowStock.length) {
          return Response.json({ sent: false, counts });
        }

        const blocks = [
          block(
            "Tareas vencidas",
            tasks.map((task) => `${task.title} · ${task.dueDate}${task.queenCode ? ` · ${task.queenCode}` : ""}`)
          ),
          block(
            "Tratamientos por aplicar",
            treatments.map(
              (item) => `${item.code} · ${item.product ?? item.type} · ${item.target ?? "sin destino"} · ${item.nextDate}`
            )
          ),
          block(
            "Pedidos con entrega vencida",
            orders.map((order) => `${order.code} · ${order.customer} · ${order.quantity} reinas · ${order.deliveryDate}`)
          ),
          block(
            "Insumos bajo mínimo",
            lowStock.map((item) => `${item.name} · quedan ${item.stock} ${item.unit ?? ""} (mínimo ${item.minStock})`)
          ),
        ].join("");

        const html = `
          <div style="font-family:Arial,Helvetica,sans-serif;background:#edf1f2;padding:24px">
            <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:11px;overflow:hidden">
              <div style="background:#da9916;color:#1c272c;padding:18px 24px">
                <p style="margin:0;font-size:17px;font-weight:700">ApiNoah · Recordatorios técnicos</p>
                <p style="margin:4px 0 0;font-size:12px">Resumen del ${date}</p>
              </div>
              <div style="padding:20px 24px;color:#1c272c;font-size:14px;line-height:1.6">
                <p style="margin:0 0 14px">Estos puntos requieren atención en el apiario:</p>
                ${blocks}
                <p style="margin:18px 0 0;font-size:12px;color:#5c6a70">Revisa el panel del sistema para resolverlos.</p>
              </div>
            </div>
          </div>`;

        await base44.integrations.Core.SendEmail({
          to: context.user.email,
          subject: `Recordatorios técnicos · ${date}`,
          html,
          category: "transactional",
        });

        return Response.json({ sent: true, counts });
      },
    },
  },
});

function block(title, lines) {
  if (!lines.length) return "";
  return `
    <h3 style="margin:16px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:0.08em;color:#5c6a70">${title}</h3>
    <ul style="margin:0;padding-left:18px;font-size:13px">
      ${lines.map((line) => `<li style="margin-bottom:3px">${escapeHtml(line)}</li>`).join("")}
    </ul>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}