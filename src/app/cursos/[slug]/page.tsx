import { notFound } from "next/navigation";
import Link from "next/link";
import { fichaCurso } from "@/lib/catalogo";
import { formatoCop, AVISO_EDUCACION_INFORMAL } from "@/lib/formato";
import { obtenerSesion } from "@/lib/sesion";
import { cursosMatriculados } from "@/lib/catalogo";
import { agregarAlCarrito } from "@/app/carrito/acciones";

export const dynamic = "force-dynamic";
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P) {
  const c = await fichaCurso((await params).slug);
  return { title: c?.titulo ?? "Curso", description: c?.resumen };
}

export default async function Ficha({ params }: P) {
  const c = await fichaCurso((await params).slug);
  if (!c) notFound();
  const s = await obtenerSesion();
  const comprado = s ? (await cursosMatriculados(s.user.id)).has(c.id) : false;
  const objetivos = c.objetivos.split("\n").map((x) => x.trim()).filter(Boolean);
  return (
    <div className="ficha">
      <div>
        {c.categoria && <p className="etiqueta">{c.categoria}</p>}
        <h1>{c.titulo}</h1>
        {c.resumen && <p style={{ fontSize: "1.1rem" }}>{c.resumen}</p>}
        {c.descripcion && c.descripcion.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
        {objetivos.length > 0 && (<><h2>Objetivos</h2><ul>{objetivos.map((o, i) => <li key={i}>{o}</li>)}</ul></>)}
        <h2>Temario</h2>
        {c.temario.length === 0 ? <p className="ayuda">Temario en preparación.</p> : (
          <ol className="temario">
            {c.temario.map((u) => (
              <li key={u.id}><strong>{u.titulo}</strong>
                <ol>{u.clases.map((cl) => <li key={cl.id}>{cl.titulo}</li>)}</ol>
              </li>
            ))}
          </ol>
        )}
        {c.docente && (<><h2>Docente</h2><p>{c.docente}</p></>)}
      </div>
      <aside className="tarjeta" style={{ display: "grid", gap: 12 }}>
        <p className="precio">{formatoCop(c.precioCop)}</p>
        <p className="ayuda" style={{ margin: 0 }}>Precio total en pesos colombianos. Pago único, acceso permanente.</p>
        <p style={{ margin: 0 }}><strong>Intensidad:</strong> {c.intensidadHoras} horas</p>
        <p className="ayuda">Al completar las clases y aprobar el examen, recibirás automáticamente una constancia con QR. Su vigencia es de dos años desde la realización.</p>
        {comprado
          ? <Link className="boton" href={`/campus/cursos/${c.slug}`}>Continuar</Link>
          : <form action={agregarAlCarrito}><input type="hidden" name="cursoId" value={c.id} /><button className="boton" style={{ width: "100%" }}>Comprar</button></form>}
        <p className="aviso-legal">{AVISO_EDUCACION_INFORMAL}</p>
      </aside>
    </div>
  );
}
