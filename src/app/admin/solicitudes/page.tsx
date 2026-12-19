import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { NavAdmin } from "@/components/nav-admin";
import { Mensajes } from "@/components/mensajes";
import { TIPOS_DOCUMENTO } from "@/lib/perfil";
import { aprobarSolicitud, rechazarSolicitud, corregirYReemitir } from "../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Solicitudes" };
const NOMBRES = { correccion: "Corrección de datos", ocultar_consulta: "Ocultar de la consulta pública", mostrar_consulta: "Volver a mostrar en la consulta pública" } as Record<string, string>;

export default async function Solicitudes({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await exigirAdmin();
  const filas = await db.select({ s: schema.solicitud, email: schema.user.email, p: schema.perfil })
    .from(schema.solicitud).innerJoin(schema.user, eq(schema.user.id, schema.solicitud.userId))
    .leftJoin(schema.perfil, eq(schema.perfil.userId, schema.solicitud.userId))
    .orderBy(desc(schema.solicitud.creadoEn)).limit(200);
  const pendientes = filas.filter((f) => f.s.estado === "pendiente");
  return (<>
    <h1>Solicitudes</h1><NavAdmin /><Mensajes {...await searchParams} />
    {pendientes.length === 0 && <p className="ayuda">No hay solicitudes pendientes.</p>}
    {pendientes.map(({ s, email, p }) => (
      <details key={s.id} className="bloque" open style={{ marginBottom: 12 }}>
        <summary>{NOMBRES[s.tipo]} — {email}</summary>
        <p style={{ whiteSpace: "pre-wrap" }}>{s.detalle}</p>
        {s.tipo === "correccion" && p && (
          <form action={corregirYReemitir} className="formulario ancho">
            <input type="hidden" name="userId" value={s.userId} /><input type="hidden" name="solicitudId" value={s.id} />
            <div className="fila">
              <div className="campo"><label htmlFor={`n-${s.id}`}>Nombres</label><input id={`n-${s.id}`} name="nombres" defaultValue={p.nombres} /></div>
              <div className="campo"><label htmlFor={`a-${s.id}`}>Apellidos</label><input id={`a-${s.id}`} name="apellidos" defaultValue={p.apellidos} /></div>
            </div>
            <div className="fila">
              <div className="campo"><label htmlFor={`t-${s.id}`}>Tipo</label>
                <select id={`t-${s.id}`} name="tipoDocumento" defaultValue={p.tipoDocumento}>{Object.entries(TIPOS_DOCUMENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
              <div className="campo"><label htmlFor={`d-${s.id}`}>Número</label><input id={`d-${s.id}`} name="numeroDocumento" defaultValue={p.numeroDocumento} /></div>
            </div>
            <div className="campo"><label htmlFor={`m-${s.id}`}>Motivo de la corrección (queda en auditoría)</label><input id={`m-${s.id}`} name="motivo" required minLength={10} /></div>
            <button className="boton">Corregir y reemitir constancias</button>
            <p className="ayuda">La fecha de realización se conserva de los registros del sistema; no se puede escribir.</p>
          </form>
        )}
        <form className="fila" style={{ marginTop: 8 }}>
          <input type="hidden" name="id" value={s.id} />
          <input name="respuesta" placeholder="Respuesta al estudiante" aria-label="Respuesta" />
          {s.tipo !== "correccion" && <button className="boton pequeno" formAction={aprobarSolicitud}>Aprobar</button>}
          <button className="boton pequeno peligro" formAction={rechazarSolicitud}>Rechazar</button>
        </form>
      </details>
    ))}
    <h2>Historial</h2>
    <table className="tabla"><tbody>{filas.filter((f) => f.s.estado !== "pendiente").map(({ s, email }) => (
      <tr key={s.id}><td>{NOMBRES[s.tipo]}</td><td>{email}</td><td>{s.estado}</td><td>{s.respuesta}</td></tr>
    ))}</tbody></table>
  </>);
}
