import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Integración con Wompi (checkout alojado). Modos:
 *  - "sandbox" / "production": llaves reales de Wompi (WOMPI_*).
 *  - "simulado": pasarela local para desarrollo y pruebas; nunca disponible en producción.
 */
export type ModoPago = "simulado" | "sandbox" | "production";

export function modoPago(): ModoPago {
  const m = process.env.WOMPI_ENV;
  if (m === "sandbox" || m === "production") return m;
  // El simulador nunca funciona en el dominio definitivo.
  if ((process.env.BETTER_AUTH_URL ?? "").includes("academia.historiasclinicas.net")) {
    throw new Error("Configura WOMPI_ENV (sandbox o production)");
  }
  return "simulado";
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function secreto(nombre: "WOMPI_INTEGRITY_SECRET" | "WOMPI_EVENTS_SECRET") {
  const v = process.env[nombre];
  if (v) return v;
  if (modoPago() === "simulado") return `simulado-${nombre}`;
  throw new Error(`Falta ${nombre}`);
}

/** Firma de integridad: SHA256(referencia + montoEnCentavos + moneda + secretoIntegridad). */
export function firmaIntegridad(referencia: string, montoCentavos: number, moneda = "COP") {
  return sha256(`${referencia}${montoCentavos}${moneda}${secreto("WOMPI_INTEGRITY_SECRET")}`);
}

export function urlCheckout(p: { referencia: string; montoCentavos: number; urlRetorno: string; correo: string }) {
  if (modoPago() === "simulado") {
    const q = new URLSearchParams({ referencia: p.referencia, monto: String(p.montoCentavos), retorno: p.urlRetorno });
    return `/compra/simulador?${q}`;
  }
  const q = new URLSearchParams({
    "public-key": process.env.WOMPI_PUBLIC_KEY ?? "",
    currency: "COP",
    "amount-in-cents": String(p.montoCentavos),
    reference: p.referencia,
    "signature:integrity": firmaIntegridad(p.referencia, p.montoCentavos),
    "redirect-url": p.urlRetorno,
    "customer-data:email": p.correo,
  });
  return `https://checkout.wompi.co/p/?${q}`;
}

export type Transaccion = {
  id: string;
  status: "APPROVED" | "DECLINED" | "VOIDED" | "ERROR" | "PENDING";
  reference: string;
  amount_in_cents: number;
  currency: string;
  payment_method_type?: string;
};

type Evento = {
  event: string;
  data: { transaction: Transaccion } & Record<string, unknown>;
  signature: { properties: string[]; checksum: string };
  timestamp: number;
};

function valor(obj: unknown, ruta: string): unknown {
  return ruta.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

/** Checksum de eventos: SHA256(valores de properties en orden + timestamp + secretoEventos). */
export function checksumEvento(e: Pick<Evento, "data" | "signature" | "timestamp">) {
  const concat = e.signature.properties.map((p) => String(valor(e.data, p) ?? "")).join("");
  return sha256(`${concat}${e.timestamp}${secreto("WOMPI_EVENTS_SECRET")}`);
}

/** Devuelve la transacción si el aviso es auténtico; null si no. */
export function verificarEvento(cuerpo: unknown): Transaccion | null {
  const e = cuerpo as Evento;
  if (!e || e.event !== "transaction.updated" || !e.data?.transaction || !e.signature?.checksum || !Array.isArray(e.signature.properties)) return null;
  const esperado = Buffer.from(checksumEvento(e));
  const recibido = Buffer.from(String(e.signature.checksum).toLowerCase());
  if (esperado.length !== recibido.length || !timingSafeEqual(esperado, recibido)) return null;
  return e.data.transaction;
}

/** Consulta la transacción directamente a Wompi (fuente de verdad al volver del checkout). */
export async function consultarTransaccion(id: string): Promise<Transaccion | null> {
  const modo = modoPago();
  if (modo === "simulado" || !/^[A-Za-z0-9-]{5,80}$/.test(id)) return null;
  const base = modo === "production" ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1";
  const r = await fetch(`${base}/transactions/${encodeURIComponent(id)}`, {
    cache: "no-store",
    // Wompi ya no responde esta consulta sin la llave privada; sin ella queda el aviso (webhook).
    headers: process.env.WOMPI_PRIVATE_KEY ? { Authorization: `Bearer ${process.env.WOMPI_PRIVATE_KEY}` } : undefined,
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { data?: Transaccion };
  return j.data ?? null;
}
