import { createHmac } from "node:crypto";

function clave() {
  const k = process.env.CONSULTA_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!k) throw new Error("Falta BETTER_AUTH_SECRET");
  return k;
}
/** HMAC del número de documento normalizado: permite buscar sin guardar la cédula en los registros de consulta. */
export function hashDocumento(numero: string) {
  return createHmac("sha256", clave()).update(`doc:${numero.replace(/[^0-9A-Za-z]/g, "").toUpperCase()}`).digest("hex");
}
export function hashIp(ip: string) {
  return createHmac("sha256", clave()).update(`ip:${ip}`).digest("hex").slice(0, 32);
}
/** «Ana María» «Gómez Ruiz» → «Ana G. R.» */
export function nombreReservado(nombres: string, apellidos: string) {
  const primero = nombres.trim().split(/\s+/)[0] ?? "";
  const ini = apellidos.trim().split(/\s+/).filter(Boolean).map((a) => `${a[0].toUpperCase()}.`).join(" ");
  return `${primero} ${ini}`.trim();
}
/** 1012345678 → ******5678 */
export function documentoOculto(numero: string) {
  return numero.length <= 4 ? "****" : `${"*".repeat(Math.max(4, numero.length - 4))}${numero.slice(-4)}`;
}
