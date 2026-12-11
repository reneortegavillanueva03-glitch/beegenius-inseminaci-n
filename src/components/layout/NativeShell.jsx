import { useEffect } from "react";
import { isNativeApp } from "@/lib/nativeApp";

// Ajustes exclusivos de la app de tienda: tema oscuro del sistema y área segura de la pantalla.
// El sitio web no ejecuta nada de esto y conserva su apariencia actual.
export default function NativeShell() {
  useEffect(() => {
    if (!isNativeApp()) return;
    const root = document.documentElement;
    root.classList.add("native");

    const meta = document.querySelector('meta[name="viewport"]');
    if (meta) meta.setAttribute("content", "width=device-width, initial-scale=1, viewport-fit=cover");

    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      root.classList.toggle("dark", query.matches);
      // La paleta de marca se recalcula para no pisar los tokens oscuros.
      window.dispatchEvent(new Event("apn:theme-change"));
    };
    apply();
    query.addEventListener("change", apply);

    return () => {
      query.removeEventListener("change", apply);
      root.classList.remove("native");
    };
  }, []);

  return null;
}