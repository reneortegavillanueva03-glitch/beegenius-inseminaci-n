import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { jsPDF } from "jspdf";
import { Printer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { appUrl, loadQr, publicQueenUrl } from "@/lib/qr";

export const Route = createFileRoute("/_authed/etiquetas")({
  head: () => ({ meta: [{ title: "Etiquetas · Apiario" }] }),
  component: LabelsPage,
});

const TYPES = [
  { value: "reinas", label: "Reinas" },
  { value: "nucleos", label: "Núcleos" },
  { value: "colmenas", label: "Colmenas" },
];

function LabelsPage() {
  const [type, setType] = useState("reinas");
  const [selected, setSelected] = useState([]);

  const { data: records = [] } = useQuery({
    queryKey: ["labels", type],
    queryFn: async () => {
      if (type === "reinas") {
        const page = await base44.entities.Queen.list({ sort: "code", limit: 300 });
        return page.items.map((item) => ({ id: item.id, code: item.code, detail: item.line, date: item.emergenceDate }));
      }
      if (type === "nucleos") {
        const page = await base44.entities.MatingNuc.list({ sort: "number", limit: 300 });
        return page.items.map((item) => ({ id: item.id, code: item.number, detail: item.line, date: item.installedDate }));
      }
      const page = await base44.entities.Hive.list({ sort: "code", limit: 300 });
      return page.items.map((item) => ({ id: item.id, code: item.code, detail: item.line, date: item.installedDate }));
    },
  });

  const selectedRecords = useMemo(
    () => records.filter((item) => selected.includes(item.id)),
    [records, selected]
  );

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const print = async () => {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    // Todas las etiquetas llevan QR: reinas a su ficha pública, colmenas y núcleos a su registro.
    const qrTarget = (item) => {
      if (type === "reinas") return publicQueenUrl(item.code);
      if (type === "colmenas") return appUrl(`/colmenas/${item.id}`);
      return appUrl("/nucleos");
    };
    const qrs = await Promise.all(selectedRecords.map((item) => loadQr(qrTarget(item), 240)));
    let x = 12;
    let y = 14;
    selectedRecords.forEach((item, index) => {
      if (index > 0 && index % 24 === 0) {
        doc.addPage();
        x = 12;
        y = 14;
      }
      const qr = qrs[index];
      doc.setDrawColor(190);
      doc.roundedRect(x, y, 62, 30, 2, 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text(String(item.code || ""), x + 4, y + 9);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(String(item.detail || "").slice(0, qr ? 24 : 34), x + 4, y + 16);
      doc.text(item.date ? `Alta ${item.date}` : "", x + 4, y + 21);
      doc.setFontSize(7);
      doc.setTextColor(130);
      doc.text(qr ? "Escanea para abrir el registro" : "ApiNoah · Inseminación instrumental", x + 4, y + 26);
      doc.setTextColor(0);
      if (qr) doc.addImage(qr, "PNG", x + 40, y + 5, 18, 18);
      if ((index + 1) % 3 === 0) {
        x = 12;
        y += 34;
      } else {
        x += 66;
      }
    });
    doc.save(`etiquetas-${type}.pdf`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Gestión"
        title="Etiquetas"
        description="Hojas de etiquetas con código, línea, fecha y QR: las de reinas abren su ficha pública de trazabilidad, y las de colmenas y núcleos su registro en el sistema."
        actions={
          <Button onClick={print} disabled={selectedRecords.length === 0}>
            <Printer className="mr-1.5 h-4 w-4" />
            Generar PDF ({selectedRecords.length})
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Select
          value={type}
          onValueChange={(value) => {
            setType(value);
            setSelected([]);
          }}
        >
          <SelectTrigger className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPES.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => setSelected(records.map((item) => item.id))}>
          Seleccionar todos
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setSelected([])}>
          Quitar selección
        </Button>
        <span className="num ml-auto text-[12px] text-muted-foreground">{records.length} registros</span>
      </div>

      <div className="panel overflow-hidden">
        {records.length === 0 ? (
          <EmptyState
            icon={Printer}
            title="Sin registros para etiquetar"
            description="Registra reinas, núcleos o colmenas para generar sus etiquetas."
          />
        ) : (
          <ul className="divide-y">
            {records.map((item) => (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-secondary/40">
                  <input
                    type="checkbox"
                    checked={selected.includes(item.id)}
                    onChange={() => toggle(item.id)}
                    className="h-4 w-4 accent-[hsl(var(--honey))]"
                  />
                  <span className="num text-[13px] font-semibold">{item.code}</span>
                  <span className="text-[12px] text-muted-foreground">{item.detail || "—"}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}