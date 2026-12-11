import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";
import NativeShell from "@/components/layout/NativeShell";
import NativeTabBar from "@/components/layout/NativeTabBar";
import { useBranding } from "@/lib/appSettings";
import { isNativeApp } from "@/lib/nativeApp";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "apn:menu-minimizado";

export default function AppShell({ children }) {
  const [open, setOpen] = useState(false);
  // En escritorio el menú se ve siempre; solo se minimiza a iconos si el usuario lo indica
  const [collapsed, setCollapsed] = useState(false);
  // Solo la app de tienda usa la barra inferior y el resto de mejoras nativas.
  const [native, setNative] = useState(false);
  const { pathname } = useLocation();
  useBranding();

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    setNative(isNativeApp());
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
      <NativeShell />
      <Sidebar open={open} onClose={() => setOpen(false)} collapsed={collapsed} />
      <div className={cn("transition-[padding] duration-300", collapsed ? "md:pl-[76px]" : "md:pl-[264px]")}>
        <Topbar onMenu={() => setOpen(true)} onToggleSidebar={toggleCollapsed} collapsed={collapsed} />
        <main
          className={cn(
            "mx-auto w-full max-w-[1320px] px-4 pt-6 sm:px-6 lg:px-10 lg:pt-8",
            native ? "pb-28" : "pb-20"
          )}
        >
          <div key={pathname} className={native ? "native-route" : undefined}>
            {children}
          </div>
        </main>
      </div>
      {native && <NativeTabBar />}
    </div>
  );
}