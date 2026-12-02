const balanceTone = (balance) => {
  if (balance < 0) return "text-destructive";
  if (balance === 0) return "text-[hsl(32_65%_30%)]";
  return "text-[hsl(155_45%_26%)]";
};

const add = (map, key, value = 1) => map.set(key, (map.get(key) ?? 0) + value);

// Cobertura de reinas disponibles frente a lo comprometido en pedidos, por línea,
// con la proyección de las reinas que aún están en cría o recién inseminadas.
export default function QueenCoverage({ orders = [], queens = [] }) {
  const available = new Map();
  queens
    .filter((queen) => queen.status === "en_postura" && !queen.hiveCode && !queen.nucCode)
    .forEach((queen) => add(available, queen.line || "Sin línea"));

  const inProcess = new Map();
  queens
    .filter((queen) => ["virgen", "inseminada"].includes(queen.status))
    .forEach((queen) => add(inProcess, queen.line || "Sin línea"));

  const committed = new Map();
  orders
    .filter((order) => ["pendiente", "reservado"].includes(order.status))
    .forEach((order) => add(committed, order.line || "Sin línea", Number(order.quantity) || 0));

  const lines = [...new Set([...available.keys(), ...committed.keys(), ...inProcess.keys()])].sort();
  const totals = lines.reduce(
    (acc, line) => ({
      free: acc.free + (available.get(line) ?? 0),
      process: acc.process + (inProcess.get(line) ?? 0),
      promised: acc.promised + (committed.get(line) ?? 0),
    }),
    { free: 0, process: 0, promised: 0 }
  );
  const missing = totals.free - totals.promised;

  return (
    <div className="panel mt-4 overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-5">
        <div>
          <h2 className="font-heading text-[15px] font-bold tracking-tight">Cobertura y proyección por línea</h2>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            Reinas en postura sin asignar y reinas en proceso (vírgenes o inseminadas) frente a lo comprometido
          </p>
        </div>
      </div>

      {lines.length === 0 ? (
        <p className="px-5 pb-5 text-[12.5px] text-muted-foreground">
          Sin reinas libres ni pedidos abiertos por ahora.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-y bg-secondary/50">
                  {["Línea", "Disponibles", "En proceso", "Comprometidas", "Balance"].map((head, index) => (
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
                  const process = inProcess.get(line) ?? 0;
                  const promised = committed.get(line) ?? 0;
                  const balance = free - promised;
                  return (
                    <tr key={line} className="border-b border-border last:border-0">
                      <td className="px-5 py-3 text-[12.5px] font-medium text-foreground">{line}</td>
                      <td className="num px-5 py-3 text-right text-[12.5px] text-foreground/80">{free}</td>
                      <td className="num px-5 py-3 text-right text-[12.5px] text-muted-foreground">{process || "—"}</td>
                      <td className="num px-5 py-3 text-right text-[12.5px] text-foreground/80">{promised}</td>
                      <td className={`num px-5 py-3 text-right text-[12.5px] font-semibold ${balanceTone(balance)}`}>
                        {balance > 0 ? `+${balance}` : balance}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-secondary/40">
                  <td className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                    Total
                  </td>
                  <td className="num px-5 py-2.5 text-right text-[12.5px] font-semibold">{totals.free}</td>
                  <td className="num px-5 py-2.5 text-right text-[12.5px] font-semibold text-muted-foreground">
                    {totals.process}
                  </td>
                  <td className="num px-5 py-2.5 text-right text-[12.5px] font-semibold">{totals.promised}</td>
                  <td className={`num px-5 py-2.5 text-right text-[12.5px] font-semibold ${balanceTone(missing)}`}>
                    {missing > 0 ? `+${missing}` : missing}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="border-t px-5 py-3 text-[11.5px] text-muted-foreground">
            {missing < 0
              ? `Faltan ${Math.abs(missing)} reinas en postura para cubrir los pedidos abiertos; las ${totals.process} en proceso pueden cerrar la brecha cuando terminen su ciclo.`
              : "Las reinas disponibles cubren todos los pedidos abiertos."}
          </p>
        </>
      )}
    </div>
  );
}