import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { consultarTransaccion } from "@/lib/wompi";
import { procesarTransaccion } from "@/lib/pagos";
import { formatoCop } from "@/lib/formato";
export const dynamic = "force-dynamic";
export const metadata = { title: "Resultado del pago", robots: { index: false } };

const TEXTOS: Record<string, { titulo: string; texto: string; ok?: boolean }> = {
  aprobada: { titulo: "¡Pago aprobado!", texto: "Tus cursos ya están activos. Revisa tu correo: si es tu primera compra, te enviamos el enlace para definir tu contraseña.", ok: true },
  pendiente: { titulo: "Pago en proceso", texto: "Tu pago está pendiente de confirmación (por ejemplo, pago en efectivo o PSE). Te avisaremos por correo cuando se apruebe." },
  rechazada: { titulo: "Pago rechazado", texto: "La entidad no aprobó el pago. No se hizo ningún cobro. Puedes intentarlo de nuevo con otro medio." },
  error: { titulo: "No se pudo completar el pago", texto: "Hubo un error con la transacción. No se hizo ningún cobro. Intenta de nuevo." },
  anulada: { titulo: "Pago anulado", texto: "Esta transacción fue anulada o reversada." },
};

export default async function Resultado({ searchParams }: { searchParams: Promise<{ ref?: string; id?: string }> }) {
  const { ref, id } = await searchParams;
  // Si Wompi devuelve el id de la transacción, la consultamos directamente (no confiamos en parámetros de la URL).
  if (id) {
    const tx = await consultarTransaccion(id);
    if (tx && (!ref || tx.reference === ref)) await procesarTransaccion(tx, "consulta");
  }
  const o = ref ? await db.query.orden.findFirst({ where: eq(schema.orden.referencia, ref) }) : null;
  if (!o) return (<><h1>Resultado del pago</h1><p>No encontramos esta compra. <Link href="/cursos">Volver a los cursos</Link></p></>);
  const t = TEXTOS[o.estado] ?? TEXTOS.pendiente;
  return (<>
    <h1>{t.titulo}</h1>
    <p className={`alerta ${t.ok ? "ok" : o.estado === "pendiente" ? "" : "error"}`} role="status">{t.texto}</p>
    <p>Referencia: <strong>{o.referencia}</strong> · Total: <strong>{formatoCop(o.totalCop)}</strong></p>
    <div className="acciones">
      {t.ok ? <Link className="boton" href="/campus/mis-cursos">Ir a mis cursos</Link> : <Link className="boton" href="/cursos">Volver a los cursos</Link>}
    </div>
  </>);
}
