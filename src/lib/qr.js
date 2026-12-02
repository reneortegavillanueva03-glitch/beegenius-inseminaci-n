// Genera el QR de una etiqueta o certificado y lo devuelve como imagen lista para el PDF.
export async function loadQr(text, size = 180) {
  if (!text) return null;
  try {
    const response = await fetch(
      `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=0&data=${encodeURIComponent(text)}`
    );
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

// Enlace a la ficha pública de la reina en el dominio donde se está generando el documento.
export function publicQueenUrl(code) {
  if (!code) return "";
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}/reina/${encodeURIComponent(code)}`;
}

// Enlace a una ruta interna del sistema, para el QR de las etiquetas de colmenas y núcleos.
export function appUrl(path) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${path}`;
}