const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const formatoCop = (n: number) => cop.format(n);

export function crearSlug(texto: string) {
  return texto
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "curso";
}

/** Extrae el ID de un video de YouTube desde una URL o un ID suelto. */
export function idYoutube(entrada: string): string | null {
  const t = entrada.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return t;
  try {
    const u = new URL(t);
    if (u.hostname === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (u.hostname.endsWith("youtube.com") || u.hostname.endsWith("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v) return v.slice(0, 11);
      const m = u.pathname.match(/\/(embed|shorts|live)\/([A-Za-z0-9_-]{11})/);
      return m?.[2] ?? null;
    }
  } catch {}
  return null;
}

export const AVISO_EDUCACION_INFORMAL =
  "Educación informal (Decreto 1075 de 2015). Este curso no conduce a título ni a certificado de aptitud ocupacional. Al terminar recibes una constancia de asistencia.";

/** Sugerencia de intensidad: video ×1,5 (estudio y repaso) + lecturas + 1 h de evaluación. */
export function intensidadSugerida(clases: { tipo: string; duracionMin: number }[]) {
  const min = clases.reduce((s, c) => s + (c.tipo === "video" ? c.duracionMin * 1.5 : c.duracionMin), 0);
  return Math.max(1, Math.ceil(min / 60) + 1);
}
