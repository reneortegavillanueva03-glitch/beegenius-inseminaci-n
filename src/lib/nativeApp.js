// Detecta si la app se está ejecutando dentro de la app de tienda (iOS/Android).
// En el sitio web (escritorio o navegador móvil) siempre devuelve false.
let nativeFromUrl = null;

function readNativeFlag() {
  if (nativeFromUrl !== null) return nativeFromUrl;
  try {
    nativeFromUrl = new URLSearchParams(window.location.search).get("base44_native") === "1";
  } catch {
    nativeFromUrl = false;
  }
  return nativeFromUrl;
}

export function isNativeApp() {
  if (typeof window === "undefined") return false;
  // window.base44App se revisa en cada llamada; la marca de la URL se lee una sola vez al cargar.
  if (window.base44App) return true;
  return readNativeFlag();
}