"use server";
import { and, asc, eq, isNull, max } from "drizzle-orm";
import { reemitirConstancia } from "@/lib/constancias";
import { esquemaPerfil } from "@/lib/perfil";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { registrarAuditoria } from "@/lib/cuentas";
import { crearSlug, idYoutube } from "@/lib/formato";

const { curso, categoria, unidad, clase, pregunta, opcion, matricula } = schema;
const txt = (max = 200) => z.string().trim().max(max);
const ent = (min = 0, max = 100_000_000) => z.coerce.number().int().min(min).max(max);

function volver(ruta: string, msg?: { ok?: string; error?: string }): never {
  const p = new URLSearchParams(msg as Record<string, string>);
  revalidatePath(ruta);
  redirect(p.toString() ? `${ruta}?${p}` : ruta);
}
function leer<T extends z.ZodTypeAny>(esq: T, form: FormData, ruta: string): z.infer<T> {
  const r = esq.safeParse(Object.fromEntries(form));
  if (!r.success) volver(ruta, { error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") });
  return r.data;
}
async function slugLibre(base: string, excepto?: string) {
  let s = crearSlug(base), n = 1;
  for (;;) {
    const e = await db.query.curso.findFirst({ where: eq(curso.slug, s) });
    if (!e || e.id === excepto) return s;
    s = `${crearSlug(base)}-${++n}`;
  }
}

// ---------- Categorías ----------
export async function crearCategoria(form: FormData) {
  const s = await exigirAdmin();
  const d = leer(z.object({ nombre: txt(60).min(2) }), form, "/admin/categorias");
  const [{ m }] = await db.select({ m: max(categoria.orden) }).from(categoria);
  const id = randomUUID();
  try {
    await db.insert(categoria).values({ id, nombre: d.nombre, slug: crearSlug(d.nombre), orden: (m ?? 0) + 1 });
  } catch { volver("/admin/categorias", { error: "Ya existe una categoría con ese nombre." }); }
  await registrarAuditoria({ actorId: s.user.id, accion: "categoria.crear", entidad: "categoria", entidadId: id });
  volver("/admin/categorias", { ok: "Categoría creada." });
}
export async function eliminarCategoria(form: FormData) {
  const s = await exigirAdmin();
  const id = String(form.get("id"));
  await db.delete(categoria).where(eq(categoria.id, id));
  await registrarAuditoria({ actorId: s.user.id, accion: "categoria.eliminar", entidad: "categoria", entidadId: id });
  volver("/admin/categorias", { ok: "Categoría eliminada (sus cursos quedan sin categoría)." });
}

// ---------- Cursos ----------
export async function crearCurso(form: FormData) {
  const s = await exigirAdmin();
  const d = leer(z.object({ titulo: txt(150).min(3) }), form, "/admin/cursos");
  const id = randomUUID();
  const [{ m }] = await db.select({ m: max(curso.orden) }).from(curso);
  await db.insert(curso).values({ id, titulo: d.titulo, slug: await slugLibre(d.titulo), orden: (m ?? 0) + 1 });
  await registrarAuditoria({ actorId: s.user.id, accion: "curso.crear", entidad: "curso", entidadId: id });
  volver(`/admin/cursos/${id}`, { ok: "Curso creado como borrador." });
}

const esqCurso = z.object({
  id: z.string().uuid(),
  titulo: txt(150).min(3),
  slug: txt(80).optional(),
  resumen: txt(300),
  descripcion: txt(10000),
  objetivos: txt(5000),
  docente: txt(200),
  categoriaId: z.string().optional(),
  precioCop: ent(0, 50_000_000),
  intensidadHoras: ent(0, 159), // educación informal: < 160 h
  justificacionIntensidad: txt(2000),
  notaMinima: ent(1, 100),
  preguntasPorIntento: ent(1, 200),
});
export async function guardarCurso(form: FormData) {
  const s = await exigirAdmin();
  const id = String(form.get("id"));
  const ruta = `/admin/cursos/${id}`;
  const d = leer(esqCurso, form, ruta);
  await db.update(curso).set({
    titulo: d.titulo, slug: await slugLibre(d.slug || d.titulo, d.id), resumen: d.resumen, descripcion: d.descripcion,
    objetivos: d.objetivos, docente: d.docente, categoriaId: d.categoriaId || null, precioCop: d.precioCop,
    intensidadHoras: d.intensidadHoras, justificacionIntensidad: d.justificacionIntensidad,
    notaMinima: d.notaMinima, preguntasPorIntento: d.preguntasPorIntento, actualizadoEn: new Date(),
  }).where(eq(curso.id, d.id));
  await registrarAuditoria({ actorId: s.user.id, accion: "curso.editar", entidad: "curso", entidadId: d.id });
  volver(ruta, { ok: "Cambios guardados." });
}

/** Publicar exige datos mínimos para no vender un curso incompleto. */
export async function cambiarPublicacion(form: FormData) {
  const s = await exigirAdmin();
  const id = String(form.get("id"));
  const ruta = `/admin/cursos/${id}`;
  const c = await db.query.curso.findFirst({ where: eq(curso.id, id) });
  if (!c) volver("/admin/cursos", { error: "Curso no encontrado." });
  const publicar = !c.publicado;
  if (publicar) {
    const faltas: string[] = [];
    if (c.precioCop <= 0) faltas.push("precio");
    if (c.intensidadHoras <= 0) faltas.push("intensidad horaria");
    if (!c.justificacionIntensidad.trim()) faltas.push("justificación de la intensidad");
    if (!c.docente.trim()) faltas.push("docente");
    const nClases = await db.select({ id: clase.id }).from(clase).innerJoin(unidad, eq(clase.unidadId, unidad.id)).where(eq(unidad.cursoId, id));
    if (nClases.length === 0) faltas.push("al menos una clase");
    const nPreg = await db.select({ id: pregunta.id }).from(pregunta).where(and(eq(pregunta.cursoId, id), eq(pregunta.activa, true)));
    if (nPreg.length < c.preguntasPorIntento) faltas.push(`${c.preguntasPorIntento} preguntas activas (hay ${nPreg.length})`);
    if (faltas.length) volver(ruta, { error: `Para publicar falta: ${faltas.join(", ")}.` });
  }
  await db.update(curso).set({ publicado: publicar, actualizadoEn: new Date() }).where(eq(curso.id, id));
  await registrarAuditoria({ actorId: s.user.id, accion: publicar ? "curso.publicar" : "curso.despublicar", entidad: "curso", entidadId: id });
  volver(ruta, { ok: publicar ? "Curso publicado." : "Curso retirado del catálogo." });
}

export async function eliminarCurso(form: FormData) {
  const s = await exigirAdmin();
  const id = String(form.get("id"));
  const vendidos = await db.select({ id: matricula.id }).from(matricula).where(eq(matricula.cursoId, id)).limit(1);
  if (vendidos.length) volver(`/admin/cursos/${id}`, { error: "No se puede eliminar: tiene estudiantes. Retíralo del catálogo." });
  await db.delete(curso).where(eq(curso.id, id));
  await registrarAuditoria({ actorId: s.user.id, accion: "curso.eliminar", entidad: "curso", entidadId: id });
  volver("/admin/cursos", { ok: "Curso eliminado." });
}

// ---------- Orden genérico ----------
type Ordenable = typeof curso | typeof unidad | typeof clase | typeof pregunta;
const TABLAS: Record<string, { t: Ordenable; grupo?: "cursoId" | "unidadId" }> = {
  curso: { t: curso }, unidad: { t: unidad, grupo: "cursoId" }, clase: { t: clase, grupo: "unidadId" }, pregunta: { t: pregunta, grupo: "cursoId" },
};
export async function mover(form: FormData) {
  await exigirAdmin();
  const tipo = String(form.get("tipo")), id = String(form.get("id")), dir = form.get("dir") === "arriba" ? -1 : 1;
  const volverA = String(form.get("volver") || "/admin/cursos");
  const def = TABLAS[tipo];
  if (!def) volver(volverA);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = def.t as any;
  const [fila] = await db.select().from(t).where(eq(t.id, id));
  if (!fila) volver(volverA);
  const hermanos = await db.select().from(t).where(def.grupo ? eq(t[def.grupo], (fila as Record<string, string>)[def.grupo]) : undefined).orderBy(asc(t.orden), asc(t.id));
  const i = hermanos.findIndex((h) => h.id === id), j = i + dir;
  if (j >= 0 && j < hermanos.length) {
    hermanos.splice(j, 0, hermanos.splice(i, 1)[0]);
    await db.transaction(async (tx) => {
      for (let k = 0; k < hermanos.length; k++) await tx.update(t).set({ orden: k }).where(eq(t.id, hermanos[k].id));
    });
  }
  volver(volverA);
}

// ---------- Unidades ----------
export async function crearUnidad(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId"));
  const d = leer(z.object({ titulo: txt(150).min(2) }), form, `/admin/cursos/${cursoId}`);
  const [{ m }] = await db.select({ m: max(unidad.orden) }).from(unidad).where(eq(unidad.cursoId, cursoId));
  await db.insert(unidad).values({ id: randomUUID(), cursoId, titulo: d.titulo, orden: (m ?? -1) + 1 });
  volver(`/admin/cursos/${cursoId}`, { ok: "Unidad agregada." });
}
export async function guardarUnidad(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId"));
  const d = leer(z.object({ id: z.string().uuid(), titulo: txt(150).min(2) }), form, `/admin/cursos/${cursoId}`);
  await db.update(unidad).set({ titulo: d.titulo }).where(eq(unidad.id, d.id));
  volver(`/admin/cursos/${cursoId}`, { ok: "Unidad guardada." });
}
export async function eliminarUnidad(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId"));
  await db.delete(unidad).where(eq(unidad.id, String(form.get("id"))));
  volver(`/admin/cursos/${cursoId}`, { ok: "Unidad eliminada." });
}

// ---------- Clases ----------
const esqClase = z.object({
  titulo: txt(150).min(2),
  tipo: z.enum(["video", "texto", "pdf"]),
  youtube: txt(300).optional().default(""),
  contenido: txt(50000).optional().default(""),
  pdfUrl: z.string().trim().url().or(z.literal("")).optional().default(""),
  duracionMin: ent(0, 600),
});
function validarClase(d: z.infer<typeof esqClase>, ruta: string) {
  const yt = d.youtube ? idYoutube(d.youtube) : null;
  if (d.tipo === "video" && !yt) volver(ruta, { error: "Escribe un enlace de YouTube válido para la clase en video." });
  if (d.tipo === "pdf" && !d.pdfUrl) volver(ruta, { error: "Escribe el enlace del PDF." });
  if (d.tipo === "texto" && !d.contenido) volver(ruta, { error: "Escribe el texto de la clase." });
  return { titulo: d.titulo, tipo: d.tipo, youtubeId: yt, contenido: d.contenido, pdfUrl: d.pdfUrl || null, duracionMin: d.duracionMin };
}
export async function crearClase(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId")), unidadId = String(form.get("unidadId"));
  const ruta = `/admin/cursos/${cursoId}`;
  const v = validarClase(leer(esqClase, form, ruta), ruta);
  const [{ m }] = await db.select({ m: max(clase.orden) }).from(clase).where(eq(clase.unidadId, unidadId));
  await db.insert(clase).values({ id: randomUUID(), unidadId, ...v, orden: (m ?? -1) + 1 });
  volver(ruta, { ok: "Clase agregada." });
}
export async function guardarClase(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId"));
  const ruta = `/admin/cursos/${cursoId}`;
  const v = validarClase(leer(esqClase, form, ruta), ruta);
  await db.update(clase).set(v).where(eq(clase.id, String(form.get("id"))));
  volver(ruta, { ok: "Clase guardada." });
}
export async function eliminarClase(form: FormData) {
  await exigirAdmin();
  await db.delete(clase).where(eq(clase.id, String(form.get("id"))));
  volver(`/admin/cursos/${form.get("cursoId")}`, { ok: "Clase eliminada." });
}

// ---------- Preguntas ----------
function leerPregunta(form: FormData, ruta: string) {
  const enunciado = String(form.get("enunciado") ?? "").trim();
  const opciones = form.getAll("opcion").map((o) => String(o).trim());
  const correcta = Number(form.get("correcta"));
  const validas = opciones.map((texto, i) => ({ texto, correcta: i === correcta })).filter((o) => o.texto);
  if (enunciado.length < 5) volver(ruta, { error: "Escribe el enunciado de la pregunta." });
  if (validas.length < 2) volver(ruta, { error: "La pregunta necesita al menos 2 opciones." });
  if (validas.filter((o) => o.correcta).length !== 1) volver(ruta, { error: "Marca exactamente una opción correcta (que no esté vacía)." });
  return { enunciado: enunciado.slice(0, 2000), opciones: validas.map((o) => ({ ...o, texto: o.texto.slice(0, 500) })) };
}
export async function crearPregunta(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId"));
  const ruta = `/admin/cursos/${cursoId}`;
  const d = leerPregunta(form, ruta);
  const [{ m }] = await db.select({ m: max(pregunta.orden) }).from(pregunta).where(eq(pregunta.cursoId, cursoId));
  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(pregunta).values({ id, cursoId, enunciado: d.enunciado, orden: (m ?? -1) + 1 });
    await tx.insert(opcion).values(d.opciones.map((o, i) => ({ id: randomUUID(), preguntaId: id, texto: o.texto, correcta: o.correcta, orden: i })));
  });
  volver(ruta, { ok: "Pregunta agregada." });
}
export async function guardarPregunta(form: FormData) {
  await exigirAdmin();
  const cursoId = String(form.get("cursoId")), id = String(form.get("id"));
  const ruta = `/admin/cursos/${cursoId}`;
  const d = leerPregunta(form, ruta);
  const activa = form.get("activa") === "on";
  await db.transaction(async (tx) => {
    await tx.update(pregunta).set({ enunciado: d.enunciado, activa }).where(eq(pregunta.id, id));
    await tx.delete(opcion).where(eq(opcion.preguntaId, id));
    await tx.insert(opcion).values(d.opciones.map((o, i) => ({ id: randomUUID(), preguntaId: id, texto: o.texto, correcta: o.correcta, orden: i })));
  });
  volver(ruta, { ok: "Pregunta guardada." });
}
export async function eliminarPregunta(form: FormData) {
  await exigirAdmin();
  await db.delete(pregunta).where(eq(pregunta.id, String(form.get("id"))));
  volver(`/admin/cursos/${form.get("cursoId")}`, { ok: "Pregunta eliminada." });
}

// ---------- Estudiantes ----------
/** Matrícula de cortesía (sin pago), con motivo y auditoría. */
export async function matricularCortesia(form: FormData) {
  const s = await exigirAdmin();
  const d = leer(z.object({ userId: z.string().min(1), cursoId: z.string().uuid(), motivo: txt(300).min(5) }), form, "/admin/estudiantes");
  await db.insert(matricula).values({ id: randomUUID(), userId: d.userId, cursoId: d.cursoId, origen: "cortesia" }).onConflictDoNothing();
  await registrarAuditoria({ actorId: s.user.id, accion: "matricula.cortesia", entidad: "matricula", entidadId: `${d.userId}:${d.cursoId}`, detalle: { motivo: d.motivo } });
  volver("/admin/estudiantes", { ok: "Matrícula registrada." });
}

// ---------- Solicitudes y constancias ----------

export async function aprobarSolicitud(form: FormData) { await resolverSolicitud(form, "aprobar"); }
export async function rechazarSolicitud(form: FormData) { await resolverSolicitud(form, "rechazar"); }

async function resolverSolicitud(form: FormData, decision: "aprobar" | "rechazar") {
  const s = await exigirAdmin();
  const id = String(form.get("id")), respuesta = String(form.get("respuesta") ?? "").trim().slice(0, 2000);
  const sol = await db.query.solicitud.findFirst({ where: eq(schema.solicitud.id, id) });
  if (!sol || sol.estado !== "pendiente") volver("/admin/solicitudes", { error: "La solicitud no está pendiente." });
  if (decision === "aprobar" && (sol.tipo === "ocultar_consulta" || sol.tipo === "mostrar_consulta")) {
    await db.update(schema.perfil).set({ ocultarConsulta: sol.tipo === "ocultar_consulta" }).where(eq(schema.perfil.userId, sol.userId));
  }
  await db.update(schema.solicitud).set({ estado: decision === "aprobar" ? "resuelta" : "rechazada", respuesta, resueltaPor: s.user.id, resueltaEn: new Date() }).where(eq(schema.solicitud.id, id));
  await registrarAuditoria({ actorId: s.user.id, accion: `solicitud.${decision}`, entidad: "solicitud", entidadId: id, detalle: { tipo: sol.tipo, respuesta } });
  volver("/admin/solicitudes", { ok: "Solicitud actualizada." });
}

/**
 * Corrección: el administrador corrige nombre/documento (con motivo) y se reemiten las constancias vigentes
 * con los registros reales del sistema (misma fecha de realización). La fecha nunca se escribe a mano.
 */
export async function corregirYReemitir(form: FormData) {
  const s = await exigirAdmin();
  const userId = String(form.get("userId"));
  const motivo = String(form.get("motivo") ?? "").trim();
  if (motivo.length < 10) volver("/admin/solicitudes", { error: "Escribe el motivo de la corrección (mínimo 10 caracteres)." });
  const r = esquemaPerfil.pick({ nombres: true, apellidos: true, tipoDocumento: true, numeroDocumento: true }).safeParse(Object.fromEntries(form));
  if (!r.success) volver("/admin/solicitudes", { error: r.error.issues[0]?.message ?? "Datos no válidos" });
  const antes = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, userId) });
  try {
    await db.update(schema.perfil).set({ ...r.data, actualizadoEn: new Date() }).where(eq(schema.perfil.userId, userId));
  } catch { volver("/admin/solicitudes", { error: "Ese documento ya pertenece a otra cuenta." }); }
  await db.update(schema.user).set({ name: `${r.data.nombres} ${r.data.apellidos}` }).where(eq(schema.user.id, userId));
  await registrarAuditoria({ actorId: s.user.id, accion: "perfil.corregir", entidad: "perfil", entidadId: userId,
    detalle: { motivo, antes: antes && { nombres: antes.nombres, apellidos: antes.apellidos, tipo: antes.tipoDocumento, numero: antes.numeroDocumento }, despues: r.data } });
  const vigentes = await db.select({ id: schema.constancia.id }).from(schema.constancia)
    .where(and(eq(schema.constancia.userId, userId), isNull(schema.constancia.reemplazadaPorId)));
  for (const k of vigentes) await reemitirConstancia(s.user.id, k.id, motivo);
  const solId = String(form.get("solicitudId") ?? "");
  if (solId) await db.update(schema.solicitud).set({ estado: "resuelta", respuesta: `Corregido y reemitido: ${motivo}`, resueltaPor: s.user.id, resueltaEn: new Date() }).where(eq(schema.solicitud.id, solId));
  volver("/admin/solicitudes", { ok: `Datos corregidos. ${vigentes.length} constancia(s) reemitida(s).` });
}
