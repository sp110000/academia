import Link from "next/link";
import { enlaceActivacion, equipoValido, firmarToken, ordenDelEquipo } from "@/lib/token";
import { procesarTransaccion } from "@/lib/pagos";
import { consultarTransaccion } from "@/lib/wompi";
import { Seguir } from "./seguir";
export const dynamic = "force-dynamic";
export const metadata = { title: "Tu token", robots: { index: false }, referrer: "no-referrer" as const };

const FALLOS: Record<string, string> = {
  rechazada: "La entidad no aprobó el pago. Puedes intentarlo de nuevo con otro medio.",
  error: "Hubo un error con la transacción. Puedes intentarlo de nuevo.",
  anulada: "Este pago fue anulado o reversado.",
};

/** Se puede abrir las veces que haga falta: si se cayó internet al volver del pago, el token sigue aquí. */
export default async function Resultado({ searchParams }: { searchParams: Promise<{ equipo?: string; id?: string }> }) {
  const { equipo, id } = await searchParams;
  let o = equipoValido(equipo) ? await ordenDelEquipo(equipo) : null;
  if (o && id && o.estado !== "aprobada") {
    const tx = await consultarTransaccion(id).catch(() => null);
    if (tx?.reference.startsWith("HCT-")) {
      await procesarTransaccion(tx, "consulta");
      o = await ordenDelEquipo(o.equipo);
    }
  }
  if (!o) return (<><h1>Tu token</h1><p>Todavía no hay una compra para este equipo.</p>
    {equipoValido(equipo) && <Link className="boton" href={`/token?equipo=${equipo}`}>Comprar token</Link>}</>);
  if (o.estado === "aprobada") {
    const destino = enlaceActivacion(o.equipo);
    return (<>
      <h1>¡Pago aprobado!</h1>
      <p className="alerta ok" role="status">Volviendo a historiasclinicas.net para activar la app…</p>
      <p><a className="boton" href={destino}>Activar la app</a></p>
      <p>Si no se activa sola, copia este token y pégalo en «Token de un solo uso»:</p>
      <p><code data-testid="token" style={{ overflowWrap: "anywhere" }}>{firmarToken(o.equipo)}</code></p>
      <p className="ayuda">Referencia: {o.referencia}. Enviamos una copia a {o.correo}.</p>
      <Seguir destino={destino} />
    </>);
  }
  if (FALLOS[o.estado]) return (<><h1>El pago no se completó</h1><p className="alerta error" role="status">{FALLOS[o.estado]}</p>
    <Link className="boton" href={`/token?equipo=${o.equipo}`}>Intentar de nuevo</Link></>);
  return (<>
    <h1>Pago en proceso</h1>
    <p className="alerta" role="status">Estamos esperando la confirmación de Wompi. Esta página se actualiza sola.</p>
    <p>Puedes cerrarla: el token te llegará al correo, y en la app el botón «Ya pagué» lo trae cuando esté listo.</p>
    <p><Link href={`/token?equipo=${o.equipo}`}>No terminé el pago: intentarlo de nuevo</Link></p>
    <Seguir />
  </>);
}
