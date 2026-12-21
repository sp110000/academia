import { and, desc, eq, isNull, max, sql } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { db, schema } from "@/db";
import { generarPdf, PLANTILLA_VIGENTE, PLANTILLAS_APROBADAS } from "@/constancias";
import { fechaLarga, hoyBogota, vencimiento } from "./fechas";
import { hashDocumento } from "./privacidad";
import { enviarCorreo } from "./correo";
import { AVISO_EDUCACION_INFORMAL } from "./formato";

const { constancia, intentoExamen, perfil, curso, user } = schema;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Constancia = typeof constancia.$inferSelect;

const ALFABETO = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // sin 0/O/1/I
export function nuevoCodigo() {
  const b = randomBytes(10);
  return Array.from(b, (x) => ALFABETO[x % 32]).join("").replace(/^(.{5})(.{5})$/, "$1-$2");
}

/** Realización vigente del curso para el usuario (1 si nunca ha iniciado una nueva). */
export async function cicloActual(userId: string, cursoId: string, conn: Tx | typeof db = db) {
  const [a] = await conn.select({ m: max(intentoExamen.ciclo) }).from(intentoExamen).where(and(eq(intentoExamen.userId, userId), eq(intentoExamen.cursoId, cursoId)));
  return a?.m ?? 1;
}

/** Constancia vigente (no reemplazada) de una realización. */
export async function constanciaDeCiclo(userId: string, cursoId: string, ciclo: number, conn: Tx | typeof db = db) {
  return conn.query.constancia.findFirst({
    where: and(eq(constancia.userId, userId), eq(constancia.cursoId, cursoId), eq(constancia.ciclo, ciclo), isNull(constancia.reemplazadaPorId)),
  });
}

/**
 * Emite la constancia de una realización aprobada. La fecha la pone el sistema (hoy en Bogotá).
 * Bloquea nombre y documento del perfil. Idempotente: si ya existe, la devuelve.
 */
export async function emitirConstancia(t: Tx, p: { userId: string; cursoId: string; ciclo: number; intentoId: string }) {
  // Serializa emisiones del mismo usuario y curso.
  await t.execute(sql`select pg_advisory_xact_lock(hashtext(${`constancia:${p.userId}:${p.cursoId}`}))`);
  const existente = await constanciaDeCiclo(p.userId, p.cursoId, p.ciclo, t);
  if (existente) return { constancia: existente, nueva: false };
  const pf = await t.query.perfil.findFirst({ where: eq(perfil.userId, p.userId) });
  const c = await t.query.curso.findFirst({ where: eq(curso.id, p.cursoId) });
  if (!pf || !c) throw new Error("Faltan datos de perfil o curso");
  const [nueva] = await t.insert(constancia).values({
    id: randomUUID(), codigo: nuevoCodigo(), userId: p.userId, cursoId: p.cursoId, ciclo: p.ciclo, intentoId: p.intentoId,
    nombres: pf.nombres, apellidos: pf.apellidos, tipoDocumento: pf.tipoDocumento, numeroDocumento: pf.numeroDocumento,
    documentoHash: hashDocumento(pf.numeroDocumento), cursoTitulo: c.titulo, intensidadHoras: c.intensidadHoras,
    fechaRealizacion: hoyBogota(), versionPlantilla: PLANTILLA_VIGENTE,
  }).returning();
  if (!pf.bloqueadoEn) await t.update(perfil).set({ bloqueadoEn: new Date() }).where(eq(perfil.userId, p.userId));
  await t.insert(schema.auditoria).values({ actorId: p.userId, accion: "constancia.emitir", entidad: "constancia", entidadId: nueva.id, detalle: JSON.stringify({ codigo: nueva.codigo, ciclo: p.ciclo }) });
  return { constancia: nueva, nueva: true };
}

export function urlVerificacion(codigo: string) {
  return `${(process.env.BETTER_AUTH_URL || "https://academia.historiasclinicas.net").replace(/\/$/, "")}/verificar/${codigo}`;
}

export async function pdfDeConstancia(k: Constancia) {
  const firma = process.env.DIRECTOR_FIRMA_PNG_BASE64;
  return generarPdf(k.versionPlantilla, {
    titulo: "Constancia de asistencia",
    nombreCompleto: `${k.nombres} ${k.apellidos}`,
    tipoDocumento: k.tipoDocumento,
    numeroDocumento: k.numeroDocumento,
    curso: k.cursoTitulo,
    intensidadHoras: k.intensidadHoras,
    fechaRealizacion: fechaLarga(k.fechaRealizacion),
    fechaVencimiento: fechaLarga(vencimiento(k.fechaRealizacion)),
    director: {
      nombre: process.env.DIRECTOR_NOMBRE?.trim() || "Santiago Polo Ballesteros, MD",
      registro: process.env.DIRECTOR_REGISTRO ?? "[Registro profesional]",
      firmaPng: firma ? Uint8Array.from(Buffer.from(firma, "base64")) : undefined,
    },
    codigo: k.codigo,
    urlVerificacion: urlVerificacion(k.codigo),
    leyenda: AVISO_EDUCACION_INFORMAL,
    provisional: !PLANTILLAS_APROBADAS.has(k.versionPlantilla),
  });
}

export async function enviarConstanciaPorCorreo(k: Constancia) {
  const u = await db.query.user.findFirst({ where: eq(user.id, k.userId) });
  if (!u) return;
  const pdf = await pdfDeConstancia(k);
  await enviarCorreo({
    para: u.email,
    asunto: `Tu constancia de asistencia: ${k.cursoTitulo}`,
    texto: `¡Felicitaciones, ${k.nombres}!\n\nAdjuntamos tu constancia de asistencia del curso «${k.cursoTitulo}» (código ${k.codigo}).\n` +
      `Vence el ${fechaLarga(vencimiento(k.fechaRealizacion))}. También la encuentras en «Mis constancias». Verificación: ${urlVerificacion(k.codigo)}\n\n${AVISO_EDUCACION_INFORMAL}`,
    adjuntos: [{ nombre: `constancia-${k.codigo}.pdf`, contenido: pdf, tipo: "application/pdf" }],
  });
}

/**
 * Reemisión por corrección: nueva constancia con los datos actuales del perfil y los registros reales
 * (misma realización y misma fecha). La anterior queda marcada como reemplazada y sigue verificable.
 */
export async function reemitirConstancia(adminId: string, constanciaId: string, motivo: string) {
  return db.transaction(async (t) => {
    const [vieja] = await t.select().from(constancia).where(eq(constancia.id, constanciaId)).for("update");
    if (!vieja || vieja.reemplazadaPorId) throw new Error("La constancia no existe o ya fue reemplazada");
    const pf = await t.query.perfil.findFirst({ where: eq(perfil.userId, vieja.userId) });
    if (!pf) throw new Error("Sin perfil");
    const [nueva] = await t.insert(constancia).values({
      id: randomUUID(), codigo: nuevoCodigo(), userId: vieja.userId, cursoId: vieja.cursoId, ciclo: vieja.ciclo, intentoId: vieja.intentoId,
      nombres: pf.nombres, apellidos: pf.apellidos, tipoDocumento: pf.tipoDocumento, numeroDocumento: pf.numeroDocumento,
      documentoHash: hashDocumento(pf.numeroDocumento), cursoTitulo: vieja.cursoTitulo, intensidadHoras: vieja.intensidadHoras,
      fechaRealizacion: vieja.fechaRealizacion, // de los registros del sistema; nunca escrita a mano
      versionPlantilla: vieja.versionPlantilla, reemplazaId: vieja.id, motivoReemision: motivo,
    }).returning();
    await t.update(constancia).set({ reemplazadaPorId: nueva.id }).where(eq(constancia.id, vieja.id));
    await t.insert(schema.auditoria).values({ actorId: adminId, accion: "constancia.reemitir", entidad: "constancia", entidadId: nueva.id,
      detalle: JSON.stringify({ anterior: vieja.codigo, nueva: nueva.codigo, motivo }) });
    return nueva;
  });
}

export async function constanciasDelUsuario(userId: string) {
  return db.select().from(constancia).where(eq(constancia.userId, userId)).orderBy(desc(constancia.emitidaEn));
}
