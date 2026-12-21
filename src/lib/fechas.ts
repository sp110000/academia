export const ZONA = "America/Bogota";
/** Fecha de hoy en Bogotá, AAAA-MM-DD. */
export function hoyBogota(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
export function fechaLarga(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

/** Dos años calendario desde la realización, incluido el día de vencimiento en Bogotá. */
export function vencimiento(fecha: string) {
  const anio = Number(fecha.slice(0, 4)) + 2;
  return anio + (fecha.endsWith("-02-29") ? "-02-28" : fecha.slice(4));
}

export function estadoConstancia(k: { fechaRealizacion: string; reemplazadaPorId?: string | null; versionPlantilla?: string }, hoy = hoyBogota()) {
  if (k.reemplazadaPorId) return "Reemplazada";
  if (k.versionPlantilla === "provisional-v1") return "Provisional";
  return hoy > vencimiento(k.fechaRealizacion) ? "Vencida" : "Vigente";
}
