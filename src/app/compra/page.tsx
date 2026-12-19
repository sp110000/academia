import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { cursosDelCarrito } from "@/lib/carrito";
import { obtenerSesion } from "@/lib/sesion";
import { formatoCop, AVISO_EDUCACION_INFORMAL } from "@/lib/formato";
import { modoPago } from "@/lib/wompi";
import { FormularioCompra } from "./formulario";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pago", robots: { index: false } };

export default async function Compra() {
  const cursos = await cursosDelCarrito();
  if (!cursos.length) redirect("/carrito");
  const s = await obtenerSesion();
  const p = s ? await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) }) : null;
  const total = formatoCop(cursos.reduce((t, c) => t + c.precioCop, 0));
  return (<>
    <h1>Finalizar compra</h1>
    {modoPago() !== "production" && <p className="alerta error">Modo de prueba: no se cobra dinero real.</p>}
    <div className="ficha compra">
      <FormularioCompra total={total} inicial={{ ...(p ?? {}), correo: s?.user.email }} />
      <aside className="tarjeta" style={{ display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Resumen</h2>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{cursos.map((c) => <li key={c.id}>{c.titulo} — {formatoCop(c.precioCop)}</li>)}</ul>
        <p className="precio">{total}</p>
        <p className="ayuda" style={{ margin: 0 }}>Precio total en pesos colombianos. <Link href="/carrito">Editar carrito</Link></p>
        <p className="aviso-legal">{AVISO_EDUCACION_INFORMAL}</p>
      </aside>
    </div>
  </>);
}
