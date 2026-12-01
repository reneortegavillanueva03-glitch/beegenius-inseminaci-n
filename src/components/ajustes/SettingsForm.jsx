import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Field from "@/components/common/Field";
import ColorField from "@/components/ajustes/ColorField";
import BrandingPreview from "@/components/ajustes/BrandingPreview";
import { DEFAULT_SETTINGS } from "@/lib/appSettings";

export default function SettingsForm({ settings, canEdit }) {
  const [form, setForm] = useState({ ...DEFAULT_SETTINGS, ...(settings ?? {}) });
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    setForm({ ...DEFAULT_SETTINGS, ...(settings ?? {}) });
  }, [settings]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = useMutation({
    mutationFn: (payload) =>
      settings?.id
        ? base44.entities.AppSettings.update(settings.id, payload)
        : base44.entities.AppSettings.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
      toast.success("Ajustes guardados");
    },
    onError: () => toast.error("No se pudieron guardar los ajustes"),
  });

  const uploadLogo = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      set("logoUrl", file_url);
      toast.success("Logo cargado");
    } catch {
      toast.error("No se pudo cargar el logo");
    } finally {
      setUploading(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    save.mutate({
      appName: form.appName.trim() || DEFAULT_SETTINGS.appName,
      tagline: form.tagline.trim(),
      logoUrl: form.logoUrl,
      primaryColor: form.primaryColor,
      sidebarColor: form.sidebarColor,
      backgroundColor: form.backgroundColor,
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-5">
        <section className="panel space-y-4 p-5">
          <div>
            <h2 className="font-heading text-[15px] font-bold">Identidad</h2>
            <p className="text-[12px] text-muted-foreground">Logo y nombre que aparecen en el menú del sistema.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-secondary">
              {form.logoUrl ? (
                <Image src={form.logoUrl} alt="Logo" className="h-full w-full object-cover" fittingType="fill" />
              ) : (
                <span className="text-[10px] text-muted-foreground">Sin logo</span>
              )}
            </div>
            <div className="space-y-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-input px-3 py-2 text-[12.5px] font-medium hover:bg-secondary">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "Subiendo…" : "Subir logo"}
                <input type="file" accept="image/*" className="hidden" onChange={uploadLogo} disabled={!canEdit || uploading} />
              </label>
              {form.logoUrl && (
                <Button type="button" variant="ghost" size="sm" className="h-7 text-[11.5px]" onClick={() => set("logoUrl", "")} disabled={!canEdit}>
                  Quitar logo
                </Button>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del sistema">
              <Input value={form.appName} onChange={(event) => set("appName", event.target.value)} placeholder="Apiario" disabled={!canEdit} />
            </Field>
            <Field label="Texto del menú">
              <Input value={form.tagline} onChange={(event) => set("tagline", event.target.value)} placeholder="Inseminación instrumental" disabled={!canEdit} />
            </Field>
          </div>
        </section>

        <section className="panel space-y-4 p-5">
          <div>
            <h2 className="font-heading text-[15px] font-bold">Colores</h2>
            <p className="text-[12px] text-muted-foreground">El color principal se usa en botones, enlaces y resaltados.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <ColorField label="Principal" value={form.primaryColor} onChange={(value) => canEdit && set("primaryColor", value)} />
            <ColorField label="Menú lateral" value={form.sidebarColor} onChange={(value) => canEdit && set("sidebarColor", value)} />
            <ColorField label="Fondo" value={form.backgroundColor} onChange={(value) => canEdit && set("backgroundColor", value)} />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={!canEdit || save.isPending}>
            {save.isPending ? "Guardando…" : "Guardar ajustes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canEdit || save.isPending}
            onClick={() => setForm({ ...DEFAULT_SETTINGS, logoUrl: form.logoUrl })}
          >
            Restaurar colores
          </Button>
          {!canEdit && <span className="text-[11.5px] text-muted-foreground">Solo un administrador puede cambiar los ajustes.</span>}
        </div>
      </div>

      <BrandingPreview form={form} />
    </form>
  );
}