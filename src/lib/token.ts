import { and, desc, eq, gt, sql } from "drizzle-orm";
import { createPrivateKey, randomBytes, randomUUID, sign } from "node:crypto";
import { db, schema } from "@/db";
import { enviarCorreo } from "./correo";
import { formatoCop } from "./formato";
import { PRECIO_TOKEN } from "./precio";
import { modoPago, type Transaccion } from "./wompi";

/**
 * Venta del token de acceso de historiasclinicas.net. El token es una firma Ed25519 del
 * identificador del equipo: la app lo verifica sin conexión con la clave pública.
 * Contraparte: docs/ACCESO.md y lib/core/consultorio/acceso/token_acceso.dart de historiasclinicas_net.
 */
const { ordenToken, eventoPago } = schema;
export const PREFIJO_TOKEN = "HCT-";
export const equipoValido = (e: unknown): e is string => typeof e === "string" && /^[0-9a-f]{16}$/.test(e);

function llavePrivada() {
  return createPrivateKey({ key: Buffer.from(process.env.TOKEN_LLAVE_PRIVADA ?? "", "hex"), format: "der", type: "pkcs8" });
}

/** Precio en COP: el de lib/precio.ts, salvo que TOKEN_PRECIO_COP traiga otro válido. */
export function montoToken() {
  const n = Number(process.env.TOKEN_PRECIO_COP);
  return Number.isInteger(n) && n > 0 ? n : PRECIO_TOKEN;
}

/**
 * Sin una llave válida no se cobra: no se podría entregar el token. En el dominio público tampoco se
 * vende con Wompi en modo de prueba: una tarjeta de prueba daría un token de verdad.
 */
export function ventaAbierta() {
  const publico = /^https:\/\/academia\.historiasclinicas\.net(\/|$)/.test(process.env.BETTER_AUTH_URL ?? "") || !!process.env.NETLIFY;
  if (publico && modoPago() !== "production") return false;
  try {
    return llavePrivada().asymmetricKeyType === "ed25519";
  } catch {
    return false;
  }
}

export const firmarToken = (equipo: string) =>
  sign(null, Buffer.from(`historiasclinicas.net/acceso/1/${equipo}`), llavePrivada()).toString("hex");

/** Dirección que vuelve a la app y la activa sola. */
export const enlaceActivacion = (equipo: string) => {
  const u = new URL(process.env.TOKEN_RETORNO || "https://www.historiasclinicas.net/");
  u.searchParams.set("token", firmarToken(equipo));
  return u.href;
};

/** La orden del equipo: la aprobada si la hay; si no, la más reciente. */
export async function ordenDelEquipo(equipo: string) {
  const [o] = await db.select().from(ordenToken).where(eq(ordenToken.equipo, equipo))
    .orderBy(sql`(${ordenToken.estado} = 'aprobada') desc`, desc(ordenToken.creadoEn)).limit(1);
  return o ?? null;
}

export const listarTokens = (estado?: string) =>
  db.select().from(ordenToken).where(estado ? eq(ordenToken.estado, estado) : undefined).orderBy(desc(ordenToken.creadoEn)).limit(2000);

export async function crearOrdenToken(d: { equipo: string; correo: string; celular: string; versionTerminos: string; versionDatos: string }) {
  const totalCop = montoToken();
  if (!ventaAbierta()) throw new Error("La venta del token no está configurada");
  const recientes = await db.select({ id: ordenToken.id }).from(ordenToken)
    .where(and(eq(ordenToken.equipo, d.equipo), gt(ordenToken.creadoEn, new Date(Date.now() - 3600_000)))).limit(10);
  if (recientes.length >= 10) return null;
  const referencia = `${PREFIJO_TOKEN}${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  await db.insert(ordenToken).values({ id: randomUUID(), referencia, totalCop, ...d });
  return { referencia, totalCop };
}

const ESTADOS: Record<Transaccion["status"], string> = {
  APPROVED: "aprobada", DECLINED: "rechazada", VOIDED: "anulada", ERROR: "error", PENDING: "pendiente",
};

/** Aplica una transacción ya verificada. Idempotente, igual que `procesarTransaccion`. */
export async function procesarToken(tx: Transaccion, origen: string, cuerpo?: unknown) {
  const { resultado, orden } = await db.transaction(async (t) => {
    const [ev] = await t.insert(eventoPago).values({
      id: randomUUID(), huella: `${tx.id}:${tx.status}`, referencia: tx.reference, transaccionId: tx.id, estado: tx.status,
      montoCentavos: tx.amount_in_cents, moneda: tx.currency, origen, resultado: "procesando", cuerpo: cuerpo ?? null,
    }).onConflictDoNothing({ target: eventoPago.huella }).returning({ id: eventoPago.id });
    if (!ev) return { resultado: "duplicado" };
    const terminar = async (r: string, detalle = r) => {
      await t.update(eventoPago).set({ resultado: detalle }).where(eq(eventoPago.id, ev.id));
      return r;
    };
    const [o] = await t.select().from(ordenToken).where(eq(ordenToken.referencia, tx.reference)).for("update");
    if (!o) return { resultado: await terminar("desconocida", "rechazado: referencia desconocida") };
    if (tx.currency !== "COP" || tx.amount_in_cents !== o.totalCop * 100) {
      return { resultado: await terminar("monto_invalido", `rechazado: monto o moneda no coinciden (${tx.amount_in_cents} ${tx.currency})`) };
    }
    const nuevo = ESTADOS[tx.status] ?? "error";
    // Una orden aprobada solo puede anularse, y solo por la misma transacción; una anulada no revive.
    const permitido = o.estado === "aprobada" ? nuevo === "anulada" && tx.id === o.transaccionId
      : o.estado !== "anulada" && (o.estado !== "rechazada" || nuevo === "aprobada");
    if (!permitido || nuevo === o.estado) return { resultado: await terminar("ignorado", `ignorado: ${o.estado} → ${nuevo}`) };
    await t.update(ordenToken).set({ estado: nuevo, transaccionId: tx.id, medioPago: tx.payment_method_type ?? null,
      ...(nuevo === "aprobada" ? { aprobadaEn: new Date() } : {}) }).where(eq(ordenToken.id, o.id));
    return { resultado: await terminar(nuevo, `aplicado: ${o.estado} → ${nuevo}`), orden: o };
  });
  if (resultado === "aprobada" && orden) {
    // Si el correo falla no pasa nada: el token se muestra en /token/resultado.
    await correoToken(orden).catch((e) => console.error("Error enviando el token por correo", e));
  }
  return resultado;
}

function correoToken(o: typeof ordenToken.$inferSelect) {
  return enviarCorreo({
    para: o.correo,
    asunto: "Tu token de historiasclinicas.net",
    texto:
      `¡Gracias por tu compra!\n\nReferencia: ${o.referencia}\nTotal: ${formatoCop(o.totalCop)}\n\n` +
      `Abre este enlace en el MISMO navegador y equipo desde el que compraste:\n${enlaceActivacion(o.equipo)}\n\n` +
      `O copia el token y pégalo en «Token de un solo uso»:\n${firmarToken(o.equipo)}\n\n` +
      "El token funciona únicamente en ese navegador. Una vez activada, la app funciona sin internet. Guarda este correo.",
  });
}
