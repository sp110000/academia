import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export const TRAMO_SEG = 5;
export const UMBRAL_VISTO = 0.9; // 90 % de cada clase

const { curso, unidad, clase, matricula, progresoClase } = schema;

/** true si el usuario tiene acceso (matrícula) al curso. Se verifica SIEMPRE en el servidor. */
export async function tieneAcceso(userId: string, cursoId: string) {
  const m = await db.query.matricula.findFirst({ where: and(eq(matricula.userId, userId), eq(matricula.cursoId, cursoId)) });
  return !!m;
}

/** Curso con índice y avance del usuario. Devuelve null si no existe o el usuario no tiene matrícula. */
export async function cursoDelEstudiante(userId: string, slug: string) {
  const c = await db.query.curso.findFirst({ where: eq(curso.slug, slug) });
  if (!c || !(await tieneAcceso(userId, c.id))) return null;
  const unidades = await db.select().from(unidad).where(eq(unidad.cursoId, c.id)).orderBy(asc(unidad.orden));
  const clases = unidades.length ? await db.select().from(clase).where(inArray(clase.unidadId, unidades.map((u) => u.id))).orderBy(asc(clase.orden)) : [];
  const ordenUnidad = new Map(unidades.map((u, i) => [u.id, i]));
  clases.sort((a, b) => ordenUnidad.get(a.unidadId)! - ordenUnidad.get(b.unidadId)! || a.orden - b.orden);
  const prog = clases.length ? await db.select().from(progresoClase).where(and(eq(progresoClase.userId, userId), inArray(progresoClase.claseId, clases.map((x) => x.id)))) : [];
  const porClase = new Map(prog.map((p) => [p.claseId, p]));
  const completadas = clases.filter((x) => porClase.get(x.id)?.completadaEn).length;
  return {
    curso: c,
    unidades: unidades.map((u) => ({ ...u, clases: clases.filter((x) => x.unidadId === u.id).map((x) => ({ id: x.id, titulo: x.titulo, tipo: x.tipo, completada: !!porClase.get(x.id)?.completadaEn })) })),
    clases, porClase,
    porcentaje: clases.length ? Math.round((completadas / clases.length) * 100) : 0,
    todasCompletas: clases.length > 0 && completadas === clases.length,
  };
}

/** Porcentaje de avance por curso para "Mis cursos". */
export async function avancePorCurso(userId: string, cursoIds: string[]) {
  if (!cursoIds.length) return new Map<string, number>();
  const filas = await db.select({ cursoId: unidad.cursoId, claseId: clase.id, completadaEn: progresoClase.completadaEn })
    .from(clase).innerJoin(unidad, eq(unidad.id, clase.unidadId))
    .leftJoin(progresoClase, and(eq(progresoClase.claseId, clase.id), eq(progresoClase.userId, userId)))
    .where(inArray(unidad.cursoId, cursoIds));
  const r = new Map<string, number>();
  for (const id of cursoIds) {
    const f = filas.filter((x) => x.cursoId === id);
    r.set(id, f.length ? Math.round((f.filter((x) => x.completadaEn).length / f.length) * 100) : 0);
  }
  return r;
}

/** Une tramos vistos al mapa guardado y dice si ya se cumplió el umbral. */
export function unirTramos(actual: string, tramos: number[], total: number) {
  const n = Math.max(0, Math.min(total, 5000));
  const m = actual.padEnd(n, "0").slice(0, n).split("");
  for (const t of tramos) if (Number.isInteger(t) && t >= 0 && t < n) m[t] = "1";
  const vistos = m.join("");
  const cuenta = vistos.split("").filter((x) => x === "1").length;
  return { vistos, fraccion: n ? cuenta / n : 0 };
}
