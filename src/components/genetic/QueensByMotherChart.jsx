import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function QueensByMotherChart({ lines }) {
  const [selected, setSelected] = useState(lines[0]?.line ?? "");
  const current = lines.find((item) => item.line === selected) ?? lines[0];
  const data = (current?.mothers ?? []).map((mother) => ({
    madre: mother.mother,
    hijas: mother.count,
    destacada: mother.mother === current?.dominantMother,
  }));

  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-[14px] font-bold tracking-tight">Reinas por madre</h3>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">Hijas activas de cada madre, por línea</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {lines.map((item) => (
            <button
              key={item.line}
              type="button"
              onClick={() => setSelected(item.line)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                current?.line === item.line
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.line}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis
              type="number"
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            />
            <YAxis
              type="category"
              dataKey="madre"
              width={104}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10.5, fill: "hsl(var(--muted-foreground))" }}
            />
            <Tooltip
              formatter={(value) => [`${value} hijas`, "Reinas"]}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid hsl(var(--border))",
                fontSize: 12,
                boxShadow: "0 8px 24px rgba(20,32,40,0.08)",
              }}
            />
            <Bar dataKey="hijas" radius={[0, 6, 6, 0]} barSize={14}>
              {data.map((entry) => (
                <Cell
                  key={entry.madre}
                  fill={entry.destacada ? "hsl(var(--chart-5))" : "hsl(var(--chart-1))"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">La barra destacada es la madre dominante de la línea.</p>
    </div>
  );
}