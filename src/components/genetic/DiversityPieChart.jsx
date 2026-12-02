import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { LEVEL_INFO } from "@/lib/geneticHealth";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function DiversityPieChart({ lines }) {
  const data = lines.map((item) => ({ name: item.line, value: item.total }));

  return (
    <div className="panel p-4 sm:p-5">
      <div>
        <h3 className="font-heading text-[14px] font-bold tracking-tight">Diversidad por línea</h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          Proporción de reinas activas por línea; el % es la diversidad (100 − hijas de la misma madre)
        </p>
      </div>

      <div className="mt-2 h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={44} outerRadius={72} paddingAngle={2}>
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${value} reinas activas`, `Línea ${name}`]}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid hsl(var(--border))",
                fontSize: 12,
                boxShadow: "0 8px 24px rgba(20,32,40,0.08)",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-2 space-y-1.5">
        {lines.map((item, index) => {
          const info = LEVEL_INFO[item.level];
          return (
            <li key={item.line} className="flex items-center justify-between gap-2 text-[11.5px]">
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="truncate font-semibold text-foreground/80">Línea {item.line}</span>
                <span className="num text-muted-foreground">{item.total} reinas</span>
              </span>
              <span className={`num rounded-full px-2 py-0.5 text-[10.5px] font-bold ${info.badge}`}>
                {item.diversity}% div.
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}