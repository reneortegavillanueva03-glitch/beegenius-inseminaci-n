import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export const userLabel = (user) => user?.full_name || user?.email || "Sin nombre";

const toItems = (result) => (Array.isArray(result) ? result : result?.items ?? []);

// Personas registradas localmente (sin cuenta ni invitación por correo).
export const useLocalUsers = () =>
  useQuery({
    queryKey: ["local-users"],
    queryFn: async () => toItems(await base44.entities.LocalUser.list()),
    staleTime: 60 * 1000,
  });

// Lista de usuarios de la app. Si el usuario actual no puede listar a todos,
// se usa su propia cuenta para que los selectores sigan funcionando.
export default function useAppUsers() {
  return useQuery({
    queryKey: ["app-users"],
    queryFn: async () => {
      let appUsers = [];
      try {
        appUsers = toItems(await base44.entities.User.list());
      } catch {
        const me = await base44.auth.me().catch(() => null);
        appUsers = me ? [me] : [];
      }

      const locals = await base44.entities.LocalUser.list().catch(() => []);
      const localItems = toItems(locals).map((item) => ({
        id: item.id,
        full_name: item.full_name,
        email: item.email,
        role: item.role,
        notes: item.notes,
        isLocal: true,
      }));

      return [...appUsers, ...localItems];
    },
    staleTime: 60 * 1000,
  });
}