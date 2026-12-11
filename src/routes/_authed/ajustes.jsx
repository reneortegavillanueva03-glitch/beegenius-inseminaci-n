import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/layout/PageHeader";
import SettingsForm from "@/components/ajustes/SettingsForm";
import { useAuth } from "@/lib/AuthContext";
import { useAppSettings } from "@/lib/appSettings";

export const Route = createFileRoute("/_authed/ajustes")({
  head: () => ({ meta: [{ title: "Ajustes · Apiario" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: settings, isLoading } = useAppSettings();
  const { user } = useAuth();
  // Sin sesión (acceso libre por enlace) cualquiera puede personalizar el sistema.
  const canEdit = !user || user.role === "admin";

  return (
    <>
      <PageHeader
        eyebrow="Sistema"
        title="Ajustes"
        description="Personaliza el logo, el nombre y los colores con los que se muestra el sistema."
      />
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-secondary/60" />
      ) : (
        <SettingsForm settings={settings} canEdit={canEdit} />
      )}
    </>
  );
}