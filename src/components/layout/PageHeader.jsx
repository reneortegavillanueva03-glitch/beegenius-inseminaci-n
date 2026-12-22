import { useLocation } from "@tanstack/react-router";
import { navGroupFor } from "@/lib/navigation";

export default function PageHeader({ eyebrow, title, description, actions }) {
  const { pathname } = useLocation();
  // El grupo se toma del menú para no repetirlo con otro nombre en la página.
  const group = navGroupFor(pathname) || eyebrow;

  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {group && <p className="eyebrow mb-2">{group}</p>}
        <h1 className="font-heading text-[26px] font-extrabold leading-tight tracking-tight text-foreground sm:text-[30px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}