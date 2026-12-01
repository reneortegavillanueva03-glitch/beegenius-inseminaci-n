import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";

const EMPTY = { full_name: "", email: "", role: "user", notes: "" };

export default function LocalUserDialog({ open, onOpenChange, user }) {
  const [form, setForm] = useState(EMPTY);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) return;
    setForm(
      user
        ? {
            full_name: user.full_name ?? "",
            email: user.email ?? "",
            role: user.role ?? "user",
            notes: user.notes ?? "",
          }
        : EMPTY,
    );
  }, [open, user]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const mutation = useMutation({
    mutationFn: (payload) =>
      user ? base44.entities.LocalUser.update(user.id, payload) : base44.entities.LocalUser.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-users"] });
      queryClient.invalidateQueries({ queryKey: ["local-users"] });
      toast.success(user ? "Persona actualizada" : "Persona agregada");
      onOpenChange(false);
    },
    onError: () => toast.error("No se pudo guardar la persona"),
  });

  const submit = (event) => {
    event.preventDefault();
    const full_name = form.full_name.trim();
    const email = form.email.trim();
    if (!full_name) {
      toast.error("Escribe el nombre de la persona");
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("El correo no es válido");
      return;
    }
    mutation.mutate({ full_name, email, role: form.role, notes: form.notes.trim() });
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={user ? "Editar persona" : "Agregar sin invitación"}
      description="Se guarda solo en el sistema, sin enviar correo. Podrás asignarla como responsable, pero no podrá iniciar sesión."
      onSubmit={submit}
      submitting={mutation.isPending}
      submitLabel={user ? "Guardar cambios" : "Agregar persona"}
    >
      <Field label="Nombre completo *">
        <Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Nombre y apellidos" />
      </Field>
      <Field label="Correo (opcional)">
        <Input
          type="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="apicultor@correo.com"
        />
      </Field>
      <Field label="Rol">
        <Select value={form.role} onValueChange={(v) => set("role", v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="user">Usuario</SelectItem>
            <SelectItem value="admin">Administrador</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field label="Notas">
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />
      </Field>
    </FormDialog>
  );
}