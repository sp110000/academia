import Link from "next/link";
import { cursosDelCarrito } from "@/lib/carrito";
import { cursosMatriculados } from "@/lib/catalogo";
import { obtenerSesion } from "@/lib/sesion";
import { formatoCop, AVISO_EDUCACION_INFORMAL } from "@/lib/formato";
import { quitarDelCarrito } from "./acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Carrito", robots: { index: false } };

export default async function Carrito() {
  const cursos = await cursosDelCarrito();
  const s = await obtenerSesion();
  const tengo = s ? await cursosMatriculados(s.user.id) : new Set<string>();
  const repetidos = cursos.filter((c) => tengo.has(c.id));
  const total = cursos.filter((c) => !tengo.has(c.id)).reduce((t, c) => t + c.precioCop, 0);
  return (<>
    <h1>Carrito</h1>
    {cursos.length === 0 ? <p>Tu carrito está vacío. <Link href="/cursos">Ver cursos</Link></p> : (<>
      {repetidos.length > 0 && <p role="alert" className="alerta error">Ya tienes {repetidos.map((c) => `«${c.titulo}»`).join(", ")}. Quítalo del carrito para continuar.</p>}
      <table className="tabla">
        <thead><tr><th>Curso</th><th>Precio</th><th><span className="saltar">Acciones</span></th></tr></thead>
        <tbody>{cursos.map((c) => (
          <tr key={c.id}>
            <td><Link href={`/cursos/${c.slug}`}>{c.titulo}</Link><br /><span className="ayuda">{c.intensidadHoras} horas · 1 acceso permanente</span></td>
            <td>{formatoCop(c.precioCop)}</td>
            <td><form action={quitarDelCarrito}><input type="hidden" name="cursoId" value={c.id} /><button className="boton pequeno secundario">Quitar</button></form></td>
          </tr>
        ))}</tbody>
        <tfoot><tr><th>Total</th><th colSpan={2}>{formatoCop(total)}</th></tr></tfoot>
      </table>
      <p className="ayuda">Precio total en pesos colombianos.</p>
      <p className="aviso-legal">{AVISO_EDUCACION_INFORMAL}</p>
      <div className="acciones" style={{ marginTop: 16 }}>
        {repetidos.length === 0 && <Link className="boton" href="/compra">Continuar con la compra</Link>}
        <Link className="boton secundario" href="/cursos">Seguir viendo cursos</Link>
      </div>
      {!s && <p className="ayuda" style={{ marginTop: 12 }}>¿Ya tienes cuenta? <Link href="/ingresar?siguiente=/carrito">Ingresa</Link> para ver si ya tienes alguno de estos cursos.</p>}
    </>)}
  </>);
}
