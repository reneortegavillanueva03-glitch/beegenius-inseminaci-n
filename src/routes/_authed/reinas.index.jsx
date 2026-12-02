import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import QueenFormDialog from "@/components/queens/QueenFormDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import GeneticHealthPanel from "@/components/genetic/GeneticHealthPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUEEN_STATUS, QUEEN_STATUS_OPTIONS, DRONE_TYPE, fmtDate } from "@/lib/labels";
import { markingForQueen, needsReplacement } from "@/lib/queenMarking";
import useApiaryFilter from "@/hooks/useApiaryFilter";
import { setApiaryFilter } from "@/lib/apiaryFilter";

export const Route = createFileRoute("/_authed/reinas/")({
  head: () => ({ meta: [{ title: "Reinas · Apiario" }] }),
  component: QueensPage,
});

function QueensPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();
  const apiaryFilter = useApiaryFilter();

  const { data: queens = [], isLoading } = useQuery({
    queryKey: ["queens", status, search],
    queryFn: async () => {
      const query = {};
      if (status !== "all") query.status = status;
      if (search.trim()) query.code = { $regex: search.trim(), $options: "i" };
      const page = await base44.entities.Queen.filter(query, { sort: "-created_date", limit: 200 });
      return page.items;
    },
  });

  const { data: lines = [] } = useQuery({
    queryKey: ["lines"],
    queryFn: async () => {
      const page = await base44.entities.BreedingLine.list({ sort: "name", limit: 100 });
      return page.items;
    },
  });

  const { data: apiaries = [] } = useQuery({
    queryKey: ["apiaries"],
    queryFn: async () => {
      const page = await base44.entities.Apiary.list({ sort: "code", limit: 300 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.Queen, id, "Reinas"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["queens"] });
      toast.success("Reina eliminada");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la reina"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (queen) => {
    setEditing(queen);
    setDialogOpen(true);
  };

  // El filtro global guarda el nombre del apiario y la reina guarda su código: se comparan ambos
  const filterApiary = apiaries.find((item) => item.name === apiaryFilter || item.code === apiaryFilter);
  const filterValues = apiaryFilter
    ? [apiaryFilter, filterApiary?.name, filterApiary?.code].filter(Boolean)
    : [];
  const visible = filterValues.length
    ? queens.filter((queen) => filterValues.includes((queen.apiary ?? "").trim()))
    : queens;
  const hiddenByFilter = filterValues.length > 0 && queens.length > 0 && visible.length === 0;

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Reinas"
        description="Registro de reinas del apiario: origen, línea y estado reproductivo."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva reina
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código"
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-full bg-card sm:w-[190px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {QUEEN_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="num text-[12px] text-muted-foreground sm:ml-auto">{visible.length} registros</span>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Crown}
            title={hiddenByFilter ? "Sin reinas en el apiario seleccionado" : "Todavía no hay reinas registradas"}
            description={
              hiddenByFilter
                ? `Tienes ${queens.length} reinas registradas, pero ninguna en ${apiaryFilter}. Cambia el filtro de la cabecera para verlas todas.`
                : "Empieza registrando las reinas vírgenes que entrarán al programa de inseminación."
            }
            action={
              hiddenByFilter ? (
                <Button variant="outline" onClick={() => setApiaryFilter("")}>
                  Ver todos los apiarios
                </Button>
              ) : (
                <Button onClick={openNew}>
                  <Plus className="mr-1.5 h-4 w-4" />
                  Nueva reina
                </Button>
              )
            }
          />
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Código", "Línea", "Estado", "Marcado", "Traslarve", "Enjaulado", "Apiario", "Nacimiento", "Postura", ""].map((head, index) => (
                    <th
                      key={head || `col-${index}`}
                      className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                    >
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((queen) => (
                  <tr key={queen.id} className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40">
                    <td className="px-5 py-3">
                      <Link
                        to="/reinas/$queenId"
                        params={{ queenId: queen.id }}
                        className="num text-[12.5px] font-semibold text-foreground hover:text-primary"
                      >
                        {queen.code}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{queen.line || "—"}</td>
                    <td className="px-5 py-3">
                      <StatusBadge value={queen.status} map={QUEEN_STATUS} />
                    </td>
                    <td className="px-5 py-3">
                      {markingForQueen(queen) ? (
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground/80">
                            <span className={`h-2.5 w-2.5 rounded-full ${markingForQueen(queen).dot}`} />
                            {markingForQueen(queen).label} {markingForQueen(queen).year}
                          </span>
                          {needsReplacement(queen) && (
                            <p className="mt-0.5 text-[10.5px] font-semibold text-destructive">Reemplazo recomendado</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-[12px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(queen.graftDate)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(queen.cageDate)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{queen.apiary || "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(queen.emergenceDate)}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(queen.layingDate)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Reina ${queen.code}`}
                          description={queen.line ? `Línea ${queen.line}` : "Sin línea"}
                          rows={[
                            { label: "Código", value: queen.code },
                            { label: "Línea", value: queen.line },
                            { label: "Tipo", value: DRONE_TYPE[queen.type]?.label },
                            { label: "Estado", value: QUEEN_STATUS[queen.status]?.label ?? queen.status },
                            {
                              label: "Marcado",
                              value: markingForQueen(queen)
                                ? `${markingForQueen(queen).label} (${markingForQueen(queen).year})`
                                : "",
                            },
                            {
                              label: "Reemplazo",
                              value: needsReplacement(queen) ? "Recomendado: más de 2 temporadas" : "",
                            },
                            { label: "Apiario", value: queen.apiary },
                            { label: "Reina madre", value: queen.motherCode },
                            { label: "Núcleo", value: queen.nucCode },
                            { label: "Colmena", value: queen.hiveCode },
                            { label: "Traslarve", value: fmtDate(queen.graftDate) },
                            { label: "Enjaulado", value: fmtDate(queen.cageDate) },
                            { label: "Nacimiento", value: fmtDate(queen.emergenceDate) },
                            { label: "Inseminación", value: fmtDate(queen.inseminationDate) },
                            { label: "Postura", value: fmtDate(queen.layingDate) },
                            { label: "Notas", value: queen.notes },
                          ]}
                        />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(queen)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(queen)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y md:hidden">
            {visible.map((queen) => (
              <li key={queen.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to="/reinas/$queenId"
                      params={{ queenId: queen.id }}
                      className="num text-[13px] font-semibold text-foreground"
                    >
                      {queen.code}
                    </Link>
                    <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                      {queen.line ? `Línea ${queen.line}` : "Sin línea"} · {queen.apiary || "Sin apiario"}
                    </p>
                  </div>
                  <StatusBadge value={queen.status} map={QUEEN_STATUS} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
                  <span>Nac. {fmtDate(queen.emergenceDate)}</span>
                  <span>Postura {fmtDate(queen.layingDate)}</span>
                  {markingForQueen(queen) && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className={`h-2 w-2 rounded-full ${markingForQueen(queen).dot}`} />
                      {markingForQueen(queen).label}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(queen)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground"
                    onClick={() => setDeleting(queen)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          </>
        )}
      </div>

      <div className="mt-4">
        <GeneticHealthPanel />
      </div>

      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`¿Eliminar la reina ${deleting?.code ?? ""}?`}
        description="Se eliminará el registro de la reina. Sus inseminaciones y revisiones quedan en el historial."
        busy={remove.isPending}
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <QueenFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        queen={editing}
        lines={lines}
        apiaries={apiaries}
      />
    </>
  );
}