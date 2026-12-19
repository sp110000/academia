import { z } from "zod";

export const TIPOS_DOCUMENTO = {
  CC: "Cédula de ciudadanía",
  TI: "Tarjeta de identidad",
  CE: "Cédula de extranjería",
  PPT: "Permiso por protección temporal",
  PA: "Pasaporte",
} as const;

const soloTexto = z.string().trim().min(2, "Mínimo 2 caracteres").max(80);
export const esquemaPerfil = z.object({
  nombres: soloTexto,
  apellidos: soloTexto,
  tipoDocumento: z.enum(Object.keys(TIPOS_DOCUMENTO) as [keyof typeof TIPOS_DOCUMENTO]),
  // Sin puntos ni espacios; pasaporte admite letras.
  numeroDocumento: z.string().trim().toUpperCase().regex(/^[0-9A-Z]{4,20}$/, "Escribe el número sin puntos ni espacios"),
  ciudadExpedicion: z.string().trim().max(80).default(""),
  whatsapp: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, "Número no válido").or(z.literal("")).default(""),
});
export type DatosPerfil = z.infer<typeof esquemaPerfil>;

/** Una vez bloqueado, nombre y documento solo cambian por solicitud al administrador. */
export function camposEditables(bloqueado: boolean) {
  return bloqueado
    ? (["ciudadExpedicion", "whatsapp"] as const)
    : (["nombres", "apellidos", "tipoDocumento", "numeroDocumento", "ciudadExpedicion", "whatsapp"] as const);
}
