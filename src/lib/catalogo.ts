import { and, asc, eq, ilike, or, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

const { curso, categoria, unidad, clase, matricula } = schema;

export async function listarCategorias() {
  return db.select().from(categoria).orderBy(asc(categoria.orden), asc(categoria.nombre));
}

/** Cursos publicados, con filtro opcional por texto y categoría. */
export async function listarCursosPublicados(filtro: { q?: string; categoria?: string } = {}) {
  const condiciones = [eq(curso.publicado, true)];
  const q = filtro.q?.trim().slice(0, 80);
  if (q) {
    const patron = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    condiciones.push(or(ilike(curso.titulo, patron), ilike(curso.resumen, patron), ilike(curso.docente, patron))!);
  }
  if (filtro.categoria) {
    const cat = await db.query.categoria.findFirst({ where: eq(categoria.slug, filtro.categoria) });
    if (!cat) return [];
    condiciones.push(eq(curso.categoriaId, cat.id));
  }
  return db
    .select({
      id: curso.id, slug: curso.slug, titulo: curso.titulo, resumen: curso.resumen, precioCop: curso.precioCop,
      intensidadHoras: curso.intensidadHoras, docente: curso.docente, categoria: categoria.nombre,
    })
    .from(curso)
    .leftJoin(categoria, eq(curso.categoriaId, categoria.id))
    .where(and(...condiciones))
    .orderBy(asc(curso.orden), asc(curso.titulo));
}

/** Ficha pública: temario sin IDs de video ni contenido. */
export async function fichaCurso(slug: string) {
  const c = await db.query.curso.findFirst({ where: and(eq(curso.slug, slug), eq(curso.publicado, true)) });
  if (!c) return null;
  const cat = c.categoriaId ? await db.query.categoria.findFirst({ where: eq(categoria.id, c.categoriaId) }) : null;
  const unidades = await db.select().from(unidad).where(eq(unidad.cursoId, c.id)).orderBy(asc(unidad.orden));
  const clases = unidades.length
    ? await db.select({ id: clase.id, unidadId: clase.unidadId, titulo: clase.titulo, tipo: clase.tipo, duracionMin: clase.duracionMin, orden: clase.orden })
        .from(clase).where(inArray(clase.unidadId, unidades.map((u) => u.id))).orderBy(asc(clase.orden))
    : [];
  return {
    ...c,
    categoria: cat?.nombre ?? null,
    temario: unidades.map((u) => ({ id: u.id, titulo: u.titulo, clases: clases.filter((x) => x.unidadId === u.id) })),
  };
}

export async function cursosMatriculados(userId: string) {
  const filas = await db.select({ cursoId: matricula.cursoId }).from(matricula).where(eq(matricula.userId, userId));
  return new Set(filas.map((f) => f.cursoId));
}
