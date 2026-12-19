import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { formatoCop } from "@/lib/formato";
import { NavAdmin } from "@/components/nav-admin";
import { Mensajes } from "@/components/mensajes";
import { crearCurso, mover } from "../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Cursos" };

export default async function CursosAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await exigirAdmin();
  const cursos = await db.select().from(schema.curso).orderBy(asc(schema.curso.orden), asc(schema.curso.titulo));
  return (<>
    <h1>Cursos</h1><NavAdmin /><Mensajes {...await searchParams} />
    <form action={crearCurso} className="fila" style={{ marginBottom: 16 }}>
      <div className="campo" style={{ flex: "1 1 260px" }}><label htmlFor="titulo">Título del curso nuevo</label><input id="titulo" name="titulo" required minLength={3} /></div>
      <button className="boton" style={{ alignSelf: "end" }}>Crear curso</button>
    </form>
    {cursos.length === 0 ? <p className="ayuda">Aún no hay cursos.</p> : (
      <table className="tabla">
        <thead><tr><th>Orden</th><th>Curso</th><th>Precio</th><th>Estado</th></tr></thead>
        <tbody>{cursos.map((c) => (
          <tr key={c.id}>
            <td><div className="fila">
              {(["arriba", "abajo"] as const).map((dir) => (
                <form key={dir} action={mover}>
                  <input type="hidden" name="tipo" value="curso" /><input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="dir" value={dir} /><input type="hidden" name="volver" value="/admin/cursos" />
                  <button className="boton pequeno secundario" aria-label={`Mover ${c.titulo} ${dir}`}>{dir === "arriba" ? "↑" : "↓"}</button>
                </form>
              ))}
            </div></td>
            <td><Link href={`/admin/cursos/${c.id}`}>{c.titulo}</Link></td>
            <td>{formatoCop(c.precioCop)}</td>
            <td>{c.publicado ? "Publicado" : "Borrador"}</td>
          </tr>
        ))}</tbody>
      </table>
    )}
  </>);
}
