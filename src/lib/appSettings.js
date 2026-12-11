import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export const DEFAULT_SETTINGS = {
  appName: "Apiario",
  tagline: "Inseminación instrumental",
  logoUrl: "",
  primaryColor: "#D99A16",
  sidebarColor: "#263238",
  backgroundColor: "#ECEFF1",
};

// Convierte un hex (#D99A16) a canales HSL, que es el formato de los tokens del tema.
export function hexToHsl(hex) {
  const raw = (hex || DEFAULT_SETTINGS.primaryColor).replace("#", "").trim();
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

const channels = ({ h, s, l }) => `${h} ${Math.max(0, Math.min(100, Math.round(s)))}% ${Math.max(0, Math.min(100, Math.round(l)))}%`;

const tint = (base, l, sFactor = 1) => ({ h: base.h, s: Math.round(base.s * sFactor), l });

const BRAND_PROPS = [
  "--primary",
  "--honey",
  "--ring",
  "--primary-foreground",
  "--accent",
  "--accent-foreground",
  "--honey-soft",
  "--sidebar-background",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--sidebar-ring",
  "--sidebar-foreground",
  "--sidebar-accent",
  "--sidebar-accent-foreground",
  "--sidebar-border",
  "--background",
  "--secondary",
  "--muted",
  "--border",
  "--input",
];

// Aplica el logo/nombre y los colores guardados a los tokens del tema.
export function applyBranding(settings) {
  if (typeof document === "undefined") return;
  const values = { ...DEFAULT_SETTINGS, ...(settings ?? {}) };
  const root = document.documentElement;
  // En modo oscuro (solo app de tienda) se usan los tokens oscuros: la paleta clara no los sobrescribe.
  if (root.classList.contains("dark")) {
    BRAND_PROPS.forEach((name) => root.style.removeProperty(name));
    return;
  }
  const primary = hexToHsl(values.primaryColor);
  const sidebar = hexToHsl(values.sidebarColor);
  const background = hexToHsl(values.backgroundColor);
  const set = (name, value) => root.style.setProperty(name, value);

  const primaryInk = primary.l >= 55 ? "199 22% 14%" : "0 0% 100%";
  set("--primary", channels(primary));
  set("--honey", channels(primary));
  set("--ring", channels(primary));
  set("--primary-foreground", primaryInk);
  set("--accent", channels(tint(primary, 92, 0.8)));
  set("--accent-foreground", channels(tint(primary, 24, 0.7)));
  set("--honey-soft", channels(tint(primary, 93, 0.9)));

  const darkSidebar = sidebar.l < 55;
  set("--sidebar-background", channels(sidebar));
  set("--sidebar-primary", channels(primary));
  set("--sidebar-primary-foreground", primaryInk);
  set("--sidebar-ring", channels(primary));
  set("--sidebar-foreground", darkSidebar ? "200 12% 74%" : `${sidebar.h} 15% 30%`);
  set("--sidebar-accent", channels(tint(sidebar, darkSidebar ? sidebar.l + 5 : sidebar.l - 6, 0.95)));
  set("--sidebar-accent-foreground", darkSidebar ? "0 0% 100%" : `${sidebar.h} 18% 18%`);
  set("--sidebar-border", channels(tint(sidebar, darkSidebar ? sidebar.l + 6 : sidebar.l - 8, 0.95)));

  set("--background", channels(background));
  set("--secondary", channels(tint(background, background.l - 4, 0.9)));
  set("--muted", channels(tint(background, background.l - 3, 0.9)));
  set("--border", channels(tint(background, background.l - 8, 0.75)));
  set("--input", channels(tint(background, background.l - 10, 0.75)));
}

export function useAppSettings() {
  return useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const page = await base44.entities.AppSettings.list({ limit: 1 });
      return page.items[0] ?? null;
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Devuelve los ajustes y los aplica al tema del sistema.
export function useBranding() {
  const { data } = useAppSettings();
  useEffect(() => {
    applyBranding(data);
    const reapply = () => applyBranding(data);
    window.addEventListener("apn:theme-change", reapply);
    return () => window.removeEventListener("apn:theme-change", reapply);
  }, [data]);
  return data ?? DEFAULT_SETTINGS;
}