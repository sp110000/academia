import { asc, desc, eq, ilike, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { NavAdmin } from "@/components/nav-admin";
import { Mensajes } from "@/components/mensajes";
import { matricularCortesia } from "../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Estudiantes" };

export default async function Estudiantes({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string; q?: string }> }) {
  await exigirAdmin();
  const sp = await searchParams;
  const { user, perfil, matricula, curso } = schema;
  const q = sp.q?.trim().slice(0, 80);
  const patron = q ? `%${q.replace(/[%_\\]/g, "\\$&")}%` : null;
  const filas = await db.select({ id: user.id, nombre: user.name, email: user.email, doc: perfil.numeroDocumento, creado: user.createdAt })
    .from(user).leftJoin(perfil, eq(perfil.userId, user.id))
    .where(patron ? or(ilike(user.name, patron), ilike(user.email, patron), ilike(perfil.numeroDocumento, patron)) : eq(user.role, "estudiante"))
    .orderBy(desc(user.createdAt)).limit(200);
  const mats = await db.select({ userId: matricula.userId, titulo: curso.titulo, origen: matricula.origen }).from(matricula).innerJoin(curso, eq(curso.id, matricula.cursoId));
  const cursos = await db.select({ id: curso.id, titulo: curso.titulo }).from(curso).orderBy(asc(curso.titulo));
  return (<>
    <h1>Estudiantes</h1><NavAdmin /><Mensajes ok={sp.ok} error={sp.error} />
    <form className="buscador" action="/admin/estudiantes" role="search">
      <label htmlFor="q" className="saltar">Buscar</label>
      <input id="q" type="search" name="q" defaultValue={q} placeholder="Nombre, correo o documento" />
      <button className="boton">Buscar</button>
    </form>
    <div style={{ overflowX: "auto" }}><table className="tabla">
      <thead><tr><th>Nombre</th><th>Correo</th><th>Documento</th><th>Cursos</th><th>Matrícula de cortesía</th></tr></thead>
      <tbody>{filas.map((f) => (
        <tr key={f.id}>
          <td>{f.nombre}</td><td>{f.email}</td><td>{f.doc ?? "—"}</td>
          <td>{mats.filter((m) => m.userId === f.id).map((m) => `${m.titulo}${m.origen === "cortesia" ? " (cortesía)" : ""}`).join(", ") || "—"}</td>
          <td>
            <form action={matricularCortesia} className="fila">
              <input type="hidden" name="userId" value={f.id} />
              <select name="cursoId" aria-label={`Curso para ${f.nombre}`} required>{cursos.map((c) => <option key={c.id} value={c.id}>{c.titulo}</option>)}</select>
              <input name="motivo" placeholder="Motivo" aria-label="Motivo" required minLength={5} />
              <button className="boton pequeno">Matricular</button>
            </form>
          </td>
        </tr>
      ))}</tbody>
    </table></div>
  </>);
}
