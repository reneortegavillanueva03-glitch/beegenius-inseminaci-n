import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import { useBranding } from "@/lib/appSettings";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "apn:menu-minimizado";

export default function AppShell({ children }) {
  const [open, setOpen] = useState(false);
  // En escritorio el menú se ve siempre; solo se minimiza a iconos si el usuario lo indica
  const [collapsed, setCollapsed] = useState(false);
  useBranding();

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={open} onClose={() => setOpen(false)} collapsed={collapsed} />
      <div className={cn("transition-[padding] duration-300", collapsed ? "md:pl-[76px]" : "md:pl-[264px]")}>
        <Topbar onMenu={() => setOpen(true)} onToggleSidebar={toggleCollapsed} collapsed={collapsed} />
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-8">{children}</main>
      </div>
    </div>
  );
}