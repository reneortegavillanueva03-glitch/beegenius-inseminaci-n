import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { monthLabel } from "@/lib/geneticHistory";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function DiversityHistory({ snapshots }) {
  const lineNames = [...new Set(snapshots.map((item) => item.line))];
  const months = [...new Set(snapshots.map((item) => item.month))].sort().slice(-12);
  const data = months.map((month) => {
    const row = { mes: monthLabel(month) };
    lineNames.forEach((line) => {
      const snapshot = snapshots.find((item) => item.month === month && item.line === line);
      row[line] = snapshot ? snapshot.diversity : null;
    });
    return row;
  });

  return (
    <div className="panel p-4 sm:p-5">
      <div>
        <h3 className="font-heading text-[14px] font-bold tracking-tight">Historial mensual de diversidad</h3>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
          % de diversidad por línea; se guarda automáticamente cada mes para ver si mejora o empeora
        </p>
      </div>

      {data.length === 0 ? (
        <p className="mt-4 rounded-lg border bg-secondary/40 px-3 py-4 text-[12px] text-muted-foreground">
          Todavía no hay meses guardados. El primer registro se crea automáticamente al abrir este panel.
        </p>
      ) : (
        <div className="mt-3 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 10, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="mes"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                dy={8}
              />
              <YAxis
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                width={44}
                tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
              />
              <Tooltip
                formatter={(value, name) => [`${value}% diversidad`, `Línea ${name}`]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid hsl(var(--border))",
                  fontSize: 12,
                  boxShadow: "0 8px 24px rgba(20,32,40,0.08)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {lineNames.map((line, index) => (
                <Line
                  key={line}
                  type="monotone"
                  dataKey={line}
                  name={line}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}