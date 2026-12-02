import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Droplet, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { deleteWithAudit } from "@/lib/audit";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import CollectionFormDialog from "@/components/semen/CollectionFormDialog";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/labels";

export const Route = createFileRoute("/_authed/semen")({
  head: () => ({ meta: [{ title: "Banco de semen · Apiario" }] }),
  component: SemenPage,
});

function SemenPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const queryClient = useQueryClient();

  const { data: collections = [], isLoading } = useQuery({
    queryKey: ["semen-collections"],
    queryFn: async () => {
      const page = await base44.entities.SemenCollection.list({ sort: "-date", limit: 200 });
      return page.items;
    },
  });

  const { data: inseminations = [] } = useQuery({
    queryKey: ["inseminations", "by-drone"],
    queryFn: async () => {
      const page = await base44.entities.Insemination.list({ sort: "-date", limit: 500 });
      return page.items;
    },
  });

  const remove = useMutation({
    mutationFn: (id) => deleteWithAudit(base44.entities.SemenCollection, id, "Banco de semen"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["semen-collections"] });
      toast.success("Colecta eliminada");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar la colecta"),
  });

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (collection) => {
    setEditing(collection);
    setDialogOpen(true);
  };

  const usageOf = (collection) => {
    const list = inseminations.filter((item) => item.droneCode && item.droneCode === collection.droneCode);
    const accepted = list.filter((item) => item.result === "aceptada").length;
    return { queens: list.length, acceptance: list.length ? Math.round((accepted / list.length) * 100) : null };
  };

  const totalVolume = collections.reduce((sum, item) => sum + (Number(item.volume) || 0), 0);
  const withUsage = collections.map((collection) => ({ collection, usage: usageOf(collection) }));
  const rated = withUsage.filter((item) => item.usage.acceptance != null);
  const averageAcceptance = rated.length
    ? Math.round(rated.reduce((sum, item) => sum + item.usage.acceptance, 0) / rated.length)
    : null;
  const suggestedCode = `APN-SM-${String(collections.length + 1).padStart(2, "0")}`;

  return (
    <>
      <PageHeader
        eyebrow="Programa de cría"
        title="Banco de semen"
        description="Colectas por lote de zánganos y su rendimiento real: cuántas reinas se inseminaron y cuántas aceptaron."
        actions={
          <Button onClick={openNew}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nueva colecta
          </Button>
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Colectas</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{collections.length}</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Registradas en el banco</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Semen colectado</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">{totalVolume.toFixed(1)} µl</p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">Volumen total</p>
        </div>
        <div className="panel p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Aceptación media</p>
          <p className="num mt-2 font-heading text-[24px] font-extrabold tracking-tight">
            {averageAcceptance == null ? "—" : `${averageAcceptance}%`}
          </p>
          <p className="mt-1 text-[11.5px] text-muted-foreground">De las reinas inseminadas con estos lotes</p>
        </div>
      </div>

      <div className="panel overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-9 animate-pulse rounded-lg bg-secondary" />
            ))}
          </div>
        ) : collections.length === 0 ? (
          <EmptyState
            icon={Droplet}
            title="Todavía no hay colectas registradas"
            description="Registra cada colecta con su lote de zánganos y su volumen para evaluar la calidad del semen."
            action={
              <Button onClick={openNew}>
                <Plus className="mr-1.5 h-4 w-4" />
                Nueva colecta
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-b bg-secondary/50">
                  {["Código", "Fecha", "Lote de zánganos", "Línea", "Volumen", "Dosis", "Reinas inseminadas", "Aceptación", ""].map(
                    (head, index) => (
                      <th
                        key={head || `col-${index}`}
                        className="px-5 py-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
                      >
                        {head}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {withUsage.map(({ collection, usage }) => (
                  <tr
                    key={collection.id}
                    className="border-b border-border transition-colors last:border-0 hover:bg-secondary/40"
                  >
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground">{collection.code}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted-foreground">{fmtDate(collection.date)}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{collection.droneCode || "—"}</td>
                    <td className="px-5 py-3 text-[12.5px] text-foreground/80">{collection.droneLine || "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">
                      {collection.volume == null ? "—" : `${collection.volume} µl`}
                    </td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{collection.doses ?? "—"}</td>
                    <td className="num px-5 py-3 text-[12.5px] text-foreground/80">{usage.queens}</td>
                    <td className="num px-5 py-3 text-[12.5px] font-semibold text-foreground/80">
                      {usage.acceptance == null ? "—" : `${usage.acceptance}%`}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <ViewRecordButton
                          title={`Colecta ${collection.code}`}
                          description={collection.droneCode || "Sin lote"}
                          rows={[
                            { label: "Código", value: collection.code },
                            { label: "Fecha", value: fmtDate(collection.date) },
                            { label: "Lote de zánganos", value: collection.droneCode },
                            { label: "Línea", value: collection.droneLine },
                            { label: "Volumen (µl)", value: collection.volume },
                            { label: "Concentración (millones/ml)", value: collection.concentration },
                            { label: "Motilidad (%)", value: collection.motility },
                            { label: "Dosis preparadas", value: collection.doses },
                            { label: "Reinas inseminadas", value: usage.queens },
                            {
                              label: "Aceptación",
                              value: usage.acceptance == null ? "" : `${usage.acceptance}%`,
                            },
                            { label: "Notas", value: collection.notes },
                          ]}
                        />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(collection)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground"
                          onClick={() => setDeleting(collection)}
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
        )}
      </div>

      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`¿Eliminar la colecta ${deleting?.code ?? ""}?`}
        description="Se eliminará el registro de la colecta. Las inseminaciones ya hechas no cambian."
        onConfirm={() => remove.mutate(deleting.id)}
      />

      <CollectionFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        collection={editing}
        suggestedCode={suggestedCode}
      />
    </>
  );
}