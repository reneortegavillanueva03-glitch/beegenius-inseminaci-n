import { Lock } from "lucide-react";

export default function AccessDenied() {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-muted-foreground">
        <Lock className="h-5 w-5" />
      </span>
      <p className="font-heading text-[15px] font-bold tracking-tight">Módulo fuera de tu puesto</p>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
        Tu puesto en el apiario no incluye este módulo. Si necesitas acceso, pídeselo a un administrador.
      </p>
    </div>
  );
}