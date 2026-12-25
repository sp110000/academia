// Versiones vigentes de los textos que el comprador acepta. Cambia la versión cuando cambie el texto.
// PENDIENTE: revisión por abogado.
export const VERSION_TERMINOS = "2026-12-25.2";
export const VERSION_DATOS = "2026-12-24";

/** Identificación del vendedor (Ley 1480 de 2011, art. 50). En variables: el repositorio es público. */
export function vendedor() {
  const v = (k: string) => process.env[k]?.trim() || null;
  return {
    nombre: v("VENDEDOR_NOMBRE") ?? "Santiago Polo",
    documento: v("VENDEDOR_DOCUMENTO"),
    direccion: v("VENDEDOR_DIRECCION"),
    correo: v("NEXT_PUBLIC_CORREO_CONTACTO"),
    whatsapp: v("NEXT_PUBLIC_WHATSAPP")?.replace(/\D/g, "") || null,
  };
}
