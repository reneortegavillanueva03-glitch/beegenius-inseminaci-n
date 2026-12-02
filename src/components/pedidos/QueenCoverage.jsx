const balanceTone = (balance) => {
  if (balance < 0) return "text-destructive";
  if (balance === 0) return "text-[hsl(32_65%_30%)]";
  return "text-[hsl(155_45%_26%)]";
};

// Cobertura de reinas disponibles frente a lo comprometido en pedidos, por línea.
export default function QueenCoverage({ orders = [], queens = [] }) {
  const available = new Map();
  queens
    .filter((queen) => queen.status === "en_postura" && !queen.hiveCode && !queen.nucCode)
    .forEach((queen) => {
      const key = queen.line || "Sin línea";
      available.set(key, (available.get(key) ?? 0) + 1);
    });

  const committed = new Map();
  orders
    .filter((order) => ["pendiente", "reservado"].includes(order.status))
    .forEach((order) => {
      const key = order.line || "Sin línea";
      committed.set(key, (committed.get(key) ?? 0) + (Number(order.quantity) || 0));
    });

  const lines = [...new Set([...available.keys(), ...committed.keys()])].sort();

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-5">
        <div>
          <h2 className="font-heading text-[15px] font-bold tracking-tight">Cobertura por línea</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Reinas en postura sin asignar frente a las comprometidas en pedidos abiertos
          </p>
        </div>
      </div>

      {lines.length === 0 ? (
        <p className="px-5 pb-5 text-[12.5px] text-muted-foreground">
          Sin reinas libres ni pedidos abiertos por ahora.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead>
              <tr className="border-y bg-secondary/50">
                {["Línea", "Disponibles", "Comprometidas", "Balance"].map((head, index) => (
                  <th
                    key={head}
                    className={`px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground ${
                      index > 0 ? "text-right" : ""
                    }`}
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((line) => {
                const free = available.get(line) ?? 0;
                const promised = committed.get(line) ?? 0;
                const balance = free - promised;
                return (
                  <tr key={line} className="border-b border-border last:border-0">
                    <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{line}</td>
                    <td className="num px-5 py-3 text-right text-[12.5px] text-foreground/80">{free}</td>
                    <td className="num px-5 py-3 text-right text-[12.5px] text-foreground/80">{promised}</td>
                    <td className={`num px-5 py-3 text-right text-[12.5px] font-semibold ${balanceTone(balance)}`}>
                      {balance > 0 ? `+${balance}` : balance}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}