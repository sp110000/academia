import { and, eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, schema } from "@/db";
import type { Transaccion } from "./wompi";
import { obtenerOCrearCuenta, registrarAuditoria, enviarEnlaceContrasena } from "./cuentas";
import { enviarCorreo } from "./correo";
import { formatoCop } from "./formato";
import { PREFIJO_TOKEN, procesarToken } from "./token";

const { orden, ordenItem, eventoPago, matricula, perfil, user } = schema;

const ESTADOS: Record<Transaccion["status"], string> = {
  APPROVED: "aprobada", DECLINED: "rechazada", VOIDED: "anulada", ERROR: "error", PENDING: "pendiente",
};

export type DatosMatricula = {
  nombres: string; apellidos: string; tipoDocumento: string; numeroDocumento: string;
  ciudadExpedicion: string; whatsapp: string; correo: string;
};

/**
 * Aplica una transacción verificada (por firma del aviso o por consulta directa a Wompi).
 * Idempotente: el mismo (transacción, estado) se registra una sola vez y la orden se bloquea
 * con FOR UPDATE, así que avisos duplicados o simultáneos no crean dos matrículas.
 */
export async function procesarTransaccion(tx: Transaccion, origen: "webhook" | "consulta" | "simulado", cuerpo?: unknown) {
  if (tx.reference?.startsWith(PREFIJO_TOKEN)) return procesarToken(tx, origen, cuerpo);
  const huella = `${tx.id}:${tx.status}`;
  const correos: Array<() => Promise<void>> = [];

  const resultado = await db.transaction(async (t) => {
    const ins = await t.insert(eventoPago).values({
      id: randomUUID(), huella, referencia: tx.reference, transaccionId: tx.id, estado: tx.status,
      montoCentavos: tx.amount_in_cents, moneda: tx.currency, origen, resultado: "procesando", cuerpo: cuerpo ?? null,
    }).onConflictDoNothing({ target: eventoPago.huella }).returning({ id: eventoPago.id });
    if (ins.length === 0) return "duplicado";
    const eventoId = ins[0].id;
    const marcar = (r: string) => t.update(eventoPago).set({ resultado: r }).where(eq(eventoPago.id, eventoId));

    const [o] = await t.select().from(orden).where(eq(orden.referencia, tx.reference)).for("update");
    if (!o) { await marcar("rechazado: referencia desconocida"); return "desconocida"; }
    if (tx.currency !== o.moneda || tx.amount_in_cents !== o.totalCop * 100) {
      await marcar(`rechazado: monto o moneda no coinciden (${tx.amount_in_cents} ${tx.currency})`);
      await registrarAuditoriaTx(t, "pago.monto_invalido", o.id, { tx: tx.id, monto: tx.amount_in_cents, moneda: tx.currency });
      return "monto_invalido";
    }

    const nuevo = ESTADOS[tx.status] ?? "error";
    // Transiciones válidas: pendiente → cualquiera; aprobada → anulada. Lo demás se ignora (avisos tardíos o desordenados).
    const permitido = o.estado === "pendiente" || o.estado === "error" || (o.estado === "aprobada" && nuevo === "anulada") || (o.estado === "rechazada" && nuevo === "aprobada");
    if (!permitido || nuevo === o.estado) { await marcar(`ignorado: ${o.estado} → ${nuevo}`); return "ignorado"; }

    if (nuevo === "aprobada") {
      const datos = o.matriculaDatos as DatosMatricula;
      const { usuario, creada } = await obtenerOCrearCuenta({ correo: datos.correo, nombre: `${datos.nombres} ${datos.apellidos}` }, t);
      // Perfil: se crea con los datos de matrícula si no existe; si existe no se sobrescribe.
      const existe = await t.query.perfil.findFirst({ where: eq(perfil.userId, usuario.id) });
      if (!existe) {
        const choque = await t.query.perfil.findFirst({ where: and(eq(perfil.tipoDocumento, datos.tipoDocumento), eq(perfil.numeroDocumento, datos.numeroDocumento)) });
        if (!choque) {
          await t.insert(perfil).values({ userId: usuario.id, nombres: datos.nombres, apellidos: datos.apellidos, tipoDocumento: datos.tipoDocumento,
            numeroDocumento: datos.numeroDocumento, ciudadExpedicion: datos.ciudadExpedicion, whatsapp: datos.whatsapp });
          await t.update(user).set({ name: `${datos.nombres} ${datos.apellidos}` }).where(eq(user.id, usuario.id));
        }
      }
      const items = await t.select().from(ordenItem).where(eq(ordenItem.ordenId, o.id));
      const yaTenia = new Set((await t.select({ c: matricula.cursoId }).from(matricula)
        .where(and(eq(matricula.userId, usuario.id), inArray(matricula.cursoId, items.map((i) => i.cursoId))))).map((r) => r.c));
      for (const it of items) {
        if (yaTenia.has(it.cursoId)) { await t.update(ordenItem).set({ yaTenia: true }).where(eq(ordenItem.id, it.id)); continue; }
        await t.insert(matricula).values({ id: randomUUID(), userId: usuario.id, cursoId: it.cursoId, origen: "pago", ordenId: o.id }).onConflictDoNothing();
      }
      await t.update(orden).set({ estado: "aprobada", usuarioId: usuario.id, transaccionId: tx.id, medioPago: tx.payment_method_type ?? null,
        aprobadaEn: new Date(), actualizadoEn: new Date() }).where(eq(orden.id, o.id));
      await registrarAuditoriaTx(t, "pago.aprobado", o.id, { tx: tx.id, usuario: usuario.id, yaTenia: [...yaTenia] });
      if (creada) correos.push(() => enviarEnlaceContrasena(usuario.email));
      correos.push(() => correoCompraAprobada(datos.correo, items.map((i) => ({ titulo: i.tituloCurso, precio: i.precioCop })), o.totalCop, o.referencia, creada));
    } else if (nuevo === "anulada" && o.estado === "aprobada") {
      // Reversión o anulación: se retira el acceso dado por esta orden.
      await t.delete(matricula).where(and(eq(matricula.ordenId, o.id), eq(matricula.origen, "pago")));
      await t.update(orden).set({ estado: "anulada", actualizadoEn: new Date() }).where(eq(orden.id, o.id));
      await registrarAuditoriaTx(t, "pago.anulado", o.id, { tx: tx.id });
    } else {
      await t.update(orden).set({ estado: nuevo, transaccionId: tx.id, medioPago: tx.payment_method_type ?? null, actualizadoEn: new Date() }).where(eq(orden.id, o.id));
    }
    await marcar(`aplicado: ${o.estado} → ${nuevo}`);
    return nuevo;
  });

  // Los correos van después de confirmar la transacción de base de datos.
  for (const enviar of correos) await enviar().catch((e) => console.error("Error enviando correo de compra", e));
  return resultado;
}

async function registrarAuditoriaTx(t: Parameters<Parameters<typeof db.transaction>[0]>[0], accion: string, ordenId: string, detalle: unknown) {
  await t.insert(schema.auditoria).values({ accion, entidad: "orden", entidadId: ordenId, detalle: JSON.stringify(detalle) });
}

async function correoCompraAprobada(para: string, items: { titulo: string; precio: number }[], total: number, referencia: string, cuentaNueva: boolean) {
  const base = process.env.BETTER_AUTH_URL ?? "";
  await enviarCorreo({
    para,
    asunto: "Tu compra fue aprobada",
    texto:
      `¡Gracias por tu compra!\n\nReferencia: ${referencia}\n` +
      items.map((i) => `- ${i.titulo}: ${formatoCop(i.precio)}`).join("\n") +
      `\nTotal: ${formatoCop(total)}\n\n` +
      (cuentaNueva
        ? "Te enviamos en otro correo el enlace para definir tu contraseña.\n"
        : `Los cursos ya están en tu cuenta. Ingresa en ${base}/ingresar\n`) +
      "\nAl completar las clases y aprobar el examen recibirás tu constancia con QR, válida por dos años desde la realización.\n" +
      "\nEducación informal: los cursos no conducen a título ni a certificado de aptitud ocupacional.",
  });
}

export { registrarAuditoria };
