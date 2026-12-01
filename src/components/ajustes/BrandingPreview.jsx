export default function BrandingPreview({ form }) {
  return (
    <div className="panel overflow-hidden">
      <p className="eyebrow px-4 pt-4">Vista previa</p>
      <div className="mt-3 flex h-[168px]" style={{ backgroundColor: form.backgroundColor }}>
        <div className="flex w-28 shrink-0 flex-col gap-2 p-3" style={{ backgroundColor: form.sidebarColor }}>
          <div className="h-5 w-5 rounded-md" style={{ backgroundColor: form.primaryColor }} />
          <p className="truncate text-[10.5px] font-bold text-white">{form.appName || "Apiario"}</p>
          <div className="h-1.5 w-full rounded" style={{ backgroundColor: form.primaryColor }} />
          <div className="h-1 w-3/4 rounded bg-white/25" />
          <div className="h-1 w-2/3 rounded bg-white/20" />
        </div>
        <div className="flex-1 space-y-2 p-3">
          <div className="h-1.5 w-16 rounded bg-black/15" />
          <div className="rounded-lg bg-white p-2 shadow-sm">
            <div className="h-1.5 w-14 rounded bg-black/15" />
            <div className="mt-1.5 h-1 w-20 rounded bg-black/10" />
          </div>
          <div
            className="inline-flex rounded-md px-2.5 py-1 text-[10px] font-semibold"
            style={{ backgroundColor: form.primaryColor, color: "#1c272c" }}
          >
            Guardar
          </div>
        </div>
      </div>
    </div>
  );
}