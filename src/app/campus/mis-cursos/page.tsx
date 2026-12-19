import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Mis cursos" };

export default async function MisCursos() {
  const s = await exigirSesion("/campus/mis-cursos");
  const { matricula, curso } = schema;
  const cursos = await db.select({ id: curso.id, slug: curso.slug, titulo: curso.titulo })
    .from(matricula).innerJoin(curso, eq(curso.id, matricula.cursoId))
    .where(eq(matricula.userId, s.user.id)).orderBy(asc(curso.titulo));
  return (<>
    <h1>Mis cursos</h1>
    {cursos.length === 0
      ? <p className="ayuda">Todavía no tienes cursos. <Link href="/campus">Ver la oferta</Link>.</p>
      : <div className="rejilla">{cursos.map((c) => (
          <article key={c.id} className="tarjeta curso">
            <h2>{c.titulo}</h2>
            {/* El porcentaje real llega con el seguimiento de clases (fase 4). */}
            <p className="ayuda">Avance: 0 %</p>
            <div className="pie-tarjeta"><span /><Link className="boton" href={`/campus/cursos/${c.slug}`}>Continuar</Link></div>
          </article>
        ))}</div>}
  </>);
}
