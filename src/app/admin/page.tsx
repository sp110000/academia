import { count, eq } from "drizzle-orm";
import Link from "next/link";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { NavAdmin } from "@/components/nav-admin";
export const dynamic = "force-dynamic";
export const metadata = { title: "Administración" };

export default async function Admin() {
  await exigirAdmin();
  const [[u], [c], [p], [m]] = await Promise.all([
    db.select({ n: count() }).from(schema.user).where(eq(schema.user.role, "estudiante")),
    db.select({ n: count() }).from(schema.curso),
    db.select({ n: count() }).from(schema.curso).where(eq(schema.curso.publicado, true)),
    db.select({ n: count() }).from(schema.matricula),
  ]);
  return (<>
    <h1>Administración</h1>
    <NavAdmin />
    <div className="rejilla">
      <Link className="tarjeta" href="/admin/estudiantes"><h2>Estudiantes</h2><p className="precio">{u.n}</p></Link>
      <Link className="tarjeta" href="/admin/cursos"><h2>Cursos</h2><p className="precio">{c.n}</p><p className="ayuda">{p.n} publicados</p></Link>
      <div className="tarjeta"><h2>Matrículas</h2><p className="precio">{m.n}</p></div>
    </div>
    <p className="ayuda">Ventas, constancias y solicitudes llegan en las fases 3 y 5.</p>
  </>);
}
