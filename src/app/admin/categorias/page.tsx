import { exigirAdmin } from "@/lib/sesion";
import { listarCategorias } from "@/lib/catalogo";
import { NavAdmin } from "@/components/nav-admin";
import { Mensajes } from "@/components/mensajes";
import { crearCategoria, eliminarCategoria } from "../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Categorías" };

export default async function Categorias({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await exigirAdmin();
  const cats = await listarCategorias();
  return (<>
    <h1>Categorías</h1><NavAdmin /><Mensajes {...await searchParams} />
    <form action={crearCategoria} className="fila" style={{ marginBottom: 16 }}>
      <div className="campo"><label htmlFor="nombre">Nueva categoría</label><input id="nombre" name="nombre" required minLength={2} /></div>
      <button className="boton" style={{ alignSelf: "end" }}>Agregar</button>
    </form>
    <table className="tabla"><tbody>
      {cats.map((c) => (
        <tr key={c.id}><td>{c.nombre}</td><td style={{ textAlign: "right" }}>
          <form action={eliminarCategoria}><input type="hidden" name="id" value={c.id} />
            <button className="boton pequeno peligro">Eliminar</button></form>
        </td></tr>
      ))}
    </tbody></table>
  </>);
}
