import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { avancePorCurso } from "@/lib/avance";
export const metadata = { title: "Mis cursos" };

export default async function MisCursos() {
  const s = await exigirSesion("/campus/mis-cursos");
  const { matricula, curso } = schema;
  const cursos = await db.select({ id: curso.id, slug: curso.slug, titulo: curso.titulo })
    .from(matricula).innerJoin(curso, eq(curso.id, matricula.cursoId))
    .where(eq(matricula.userId, s.user.id)).orderBy(asc(curso.titulo));
  const avance = await avancePorCurso(s.user.id, cursos.map((c) => c.id));
  return (<>
    <h1>Mis cursos</h1>
    {cursos.length === 0
      ? <p className="ayuda">Todavía no tienes cursos. <Link href="/campus">Ver la oferta</Link>.</p>
      : <div className="rejilla">{cursos.map((c) => (
          <article key={c.id} className="tarjeta curso">
            <h2>{c.titulo}</h2>
            <p className="ayuda">Avance: {avance.get(c.id) ?? 0} %</p>
            <div className="barra" role="progressbar" aria-valuenow={avance.get(c.id) ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label={`Avance de ${c.titulo}`}><span style={{ width: `${avance.get(c.id) ?? 0}%` }} /></div>
            <div className="pie-tarjeta"><span /><Link className="boton" href={`/campus/cursos/${c.slug}`}>Continuar</Link></div>
          </article>
        ))}</div>}
  </>);
}
