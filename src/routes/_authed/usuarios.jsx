import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import DeleteConfirmDialog from "@/components/common/DeleteConfirmDialog";
import InviteUserDialog from "@/components/usuarios/InviteUserDialog";
import LocalUserDialog from "@/components/usuarios/LocalUserDialog";
import UserEditDialog from "@/components/usuarios/UserEditDialog";
import ViewRecordButton from "@/components/common/ViewRecordButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useAppUsers, { userLabel } from "@/lib/useAppUsers";
import { TEAM_ROLE } from "@/lib/labels";

export const Route = createFileRoute("/_authed/usuarios")({
  head: () => ({ meta: [{ title: "Usuarios · Apiario" }] }),
  component: UsersPage,
});

function UsersPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [localOpen, setLocalOpen] = useState(false);
  const [editingLocal, setEditingLocal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { data: users = [], isLoading } = useAppUsers();
  const { user: me } = useAuth();
  const queryClient = useQueryClient();

  const remove = useMutation({
    mutationFn: ({ id, isLocal }) =>
      isLocal ? base44.entities.LocalUser.delete(id) : base44.entities.User.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-users"] });
      toast.success("Usuario eliminado");
      setDeleting(null);
    },
    onError: () => toast.error("No se pudo eliminar el usuario"),
  });

  const openEdit = (user) => {
    if (user.isLocal) {
      setEditingLocal(user);
      setLocalOpen(true);
      return;
    }
    setEditing(user);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title="Usuarios"
        description="Personas con acceso al sistema; se usan como responsables de los apiarios."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditingLocal(null);
                setLocalOpen(true);
              }}
            >
              <UserPlus className="mr-1.5 h-4 w-4" />
              Agregar sin invitación
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Nuevo usuario
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-16 animate-pulse rounded-2xl bg-secondary/60" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={Users}
            title="Todavía no hay usuarios"
            description="Invita a las personas que trabajarán en el apiario para asignarlas como responsables."
            action={
              <Button
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="mr-1.5 h-4 w-4" />
                Nuevo usuario
              </Button>
            }
          />
        </div>
      ) : (
        <div className="panel divide-y">
          {users.map((item) => (
            <div key={item.id} className="flex items-center gap-3 px-5 py-4">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-[12px] font-semibold">
                {userLabel(item).slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold">{userLabel(item)}</p>
                <p className="truncate text-[11.5px] text-muted-foreground">{item.email}</p>
              </div>
              <Badge variant="secondary" className="shrink-0 text-[10.5px] uppercase tracking-wide">
                {item.role === "admin" ? "Administrador" : "Usuario"}
              </Badge>
              {item.puesto && (
                <Badge variant="secondary" className="shrink-0 text-[10.5px]">
                  {TEAM_ROLE[item.puesto]?.label ?? item.puesto}
                </Badge>
              )}
              {item.isLocal && (
                <Badge variant="outline" className="shrink-0 text-[10.5px] uppercase tracking-wide text-muted-foreground">
                  Sin acceso
                </Badge>
              )}
              <div className="flex shrink-0 items-center gap-1.5">
                <ViewRecordButton
                  title={userLabel(item)}
                  description={item.isLocal ? "Registro sin acceso" : "Usuario del sistema"}
                  rows={[
                    { label: "Nombre", value: userLabel(item) },
                    { label: "Correo", value: item.email },
                    { label: "Rol", value: item.role === "admin" ? "Administrador" : "Usuario" },
                    { label: "Puesto", value: TEAM_ROLE[item.puesto]?.label },
                    { label: "Acceso", value: item.isLocal ? "Sin acceso" : "Con acceso" },
                    { label: "Notas", value: item.notes },
                  ]}
                />
                <Button variant="outline" size="sm" className="h-8" onClick={() => openEdit(item)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-muted-foreground"
                  disabled={item.id === me?.id}
                  title={item.id === me?.id ? "No puedes eliminar tu propia cuenta" : "Eliminar usuario"}
                  onClick={() => setDeleting(item)}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={!!deleting}
        onOpenChange={(value) => !value && setDeleting(null)}
        title={`¿Eliminar a ${deleting ? userLabel(deleting) : ""}?`}
        description={
          deleting?.isLocal
            ? "Se quitará del registro de personas. No tiene acceso al sistema."
            : "La persona perderá el acceso al sistema. Sus registros de apiario se mantienen."
        }
        busy={remove.isPending}
        onConfirm={() => remove.mutate({ id: deleting.id, isLocal: !!deleting.isLocal })}
      />

      <InviteUserDialog open={dialogOpen && !editing} onOpenChange={setDialogOpen} />
      <UserEditDialog open={dialogOpen && !!editing} onOpenChange={setDialogOpen} user={editing} />
      <LocalUserDialog open={localOpen} onOpenChange={setLocalOpen} user={editingLocal} />
    </>
  );
}