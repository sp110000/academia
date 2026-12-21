import { doradaV1 } from "./plantillas/dorada-v1";
import type { DatosConstancia, Plantilla } from "./datos";
import { provisionalV1 } from "./plantillas/provisional-v1";

/** Registro de plantillas por versión. Cada constancia guarda la versión con la que se emitió. */
const PLANTILLAS: Record<string, Plantilla> = {
  "dorada-v1": doradaV1,
  "provisional-v1": provisionalV1,
};
/** Versión que se usa para constancias nuevas. Cambiar aquí cuando el director apruebe su diseño. */
export const PLANTILLA_VIGENTE = "dorada-v1";
export const PLANTILLAS_APROBADAS = new Set<string>([PLANTILLA_VIGENTE]);

export function generarPdf(version: string, d: DatosConstancia) {
  const p = PLANTILLAS[version];
  if (!p) throw new Error(`Plantilla desconocida: ${version}`);
  return p(d);
}
export type { DatosConstancia };
