import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { randomInt, randomUUID } from "node:crypto";
import { db, schema } from "@/db";
import { cicloActual, constanciaDeCiclo, emitirConstancia } from "./constancias";

const { pregunta, opcion, intentoExamen } = schema;

function barajar<T>(a: T[]) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = randomInt(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export type PreguntaIntento = { preguntaId: string; opciones: string[] };

/** Abre un intento (o devuelve el abierto). `nuevaRealizacion` inicia otra realización para actualizar la fecha. */
export async function abrirIntento(userId: string, cursoId: string, preguntasPorIntento: number, nuevaRealizacion: boolean) {
  let ciclo = await cicloActual(userId, cursoId);
  const yaAprobado = await constanciaDeCiclo(userId, cursoId, ciclo);
  if (yaAprobado && !nuevaRealizacion) return { error: "ya_aprobado" as const };
  if (yaAprobado && nuevaRealizacion) ciclo += 1;

  const abierto = await db.query.intentoExamen.findFirst({
    where: and(eq(intentoExamen.userId, userId), eq(intentoExamen.cursoId, cursoId), eq(intentoExamen.ciclo, ciclo), isNull(intentoExamen.enviadoEn)),
  });
  if (abierto) return { intento: abierto };

  const banco = await db.select({ id: pregunta.id }).from(pregunta).where(and(eq(pregunta.cursoId, cursoId), eq(pregunta.activa, true)));
  if (banco.length === 0) return { error: "sin_preguntas" as const };
  const elegidas = barajar(banco).slice(0, Math.min(preguntasPorIntento, banco.length));
  const ops = await db.select({ id: opcion.id, preguntaId: opcion.preguntaId }).from(opcion).where(inArray(opcion.preguntaId, elegidas.map((p) => p.id)));
  const preguntas: PreguntaIntento[] = elegidas.map((p) => ({ preguntaId: p.id, opciones: barajar(ops.filter((o) => o.preguntaId === p.id).map((o) => o.id)) }));
  const [intento] = await db.insert(intentoExamen).values({ id: randomUUID(), userId, cursoId, ciclo, preguntas }).returning();
  return { intento };
}

/** Enunciados y opciones de un intento, sin revelar cuál es la correcta. */
export async function contenidoIntento(preguntas: PreguntaIntento[]) {
  const ids = preguntas.map((p) => p.preguntaId);
  const [ps, os] = await Promise.all([
    db.select({ id: pregunta.id, enunciado: pregunta.enunciado }).from(pregunta).where(inArray(pregunta.id, ids)),
    db.select({ id: opcion.id, texto: opcion.texto }).from(opcion).where(inArray(opcion.preguntaId, ids)).orderBy(asc(opcion.orden)),
  ]);
  return preguntas.map((p) => ({
    id: p.preguntaId,
    enunciado: ps.find((x) => x.id === p.preguntaId)?.enunciado ?? "",
    opciones: p.opciones.map((oid) => ({ id: oid, texto: os.find((o) => o.id === oid)?.texto ?? "" })).filter((o) => o.texto),
  }));
}

/** Califica en el servidor; si aprueba, emite la constancia en la misma transacción. */
export async function calificar(userId: string, cursoId: string, intentoId: string, respuestas: Record<string, string>, notaMinima: number) {
  const r = await db.transaction(async (t) => {
    const [it] = await t.select().from(intentoExamen).where(and(eq(intentoExamen.id, intentoId), eq(intentoExamen.cursoId, cursoId), eq(intentoExamen.userId, userId))).for("update");
    if (!it) return null;
    if (it.enviadoEn) return { intento: it, constancia: await constanciaDeCiclo(userId, it.cursoId, it.ciclo, t), nueva: false };
    const preguntas = it.preguntas as PreguntaIntento[];
    const correctas = await t.select({ id: opcion.id, preguntaId: opcion.preguntaId }).from(opcion)
      .where(and(inArray(opcion.preguntaId, preguntas.map((p) => p.preguntaId)), eq(opcion.correcta, true)));
    const aciertos = preguntas.filter((p) => {
      const elegida = respuestas[p.preguntaId];
      return elegida && p.opciones.includes(elegida) && correctas.some((c) => c.preguntaId === p.preguntaId && c.id === elegida);
    }).length;
    const nota = Math.round((aciertos / preguntas.length) * 100);
    const aprobado = nota >= notaMinima;
    const [act] = await t.update(intentoExamen).set({ respuestas, nota, aprobado, enviadoEn: new Date() }).where(eq(intentoExamen.id, it.id)).returning();
    if (!aprobado) return { intento: act, constancia: null, nueva: false };
    const e = await emitirConstancia(t, { userId, cursoId: it.cursoId, ciclo: it.ciclo, intentoId: it.id });
    return { intento: act, constancia: e.constancia, nueva: e.nueva };
  });
  return r;
}
