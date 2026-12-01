import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Field from "@/components/common/Field";
import FormDialog from "@/components/common/FormDialog";
import { useLocalUserForm } from "@/lib/localUsers";

export default function LocalUserDialog({ open, onOpenChange, user }) {
  const [form, setForm] = useLocalUserForm(open, user);
  const queryClient = useQueryClient();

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
    const first_name = form.first_name.trim();
    const last_name = form.last_name.trim();
    const email = form.email.trim();
    if (!first_name) {
      toast.error("Escribe el nombre de la persona");
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("El correo no es válido");
      return;
    }
    mutation.mutate({ first_name, last_name, email, role: form.role });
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre *">
          <Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} placeholder="Nombre" />
        </Field>
        <Field label="Apellidos">
          <Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} placeholder="Apellidos" />
        </Field>
      </div>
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
      <p className="rounded-lg bg-secondary px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
        Esta ficha no guarda contraseñas ni concede acceso. Para acceder sin invitación, cada persona debe crear su cuenta y verificar su correo en el{" "}
        <Link to="/register" className="font-semibold text-foreground underline underline-offset-2">registro con contraseña</Link>.
      </p>
    </FormDialog>
  );
}