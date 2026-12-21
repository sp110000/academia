import { vencimiento, estadoConstancia } from "@/lib/fechas";
import { desc, eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { NavAdmin } from "@/components/nav-admin";
import { hashDocumento } from "@/lib/privacidad";
export const dynamic = "force-dynamic";
export const metadata = { title: "Constancias" };

export default async function Constancias({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await exigirAdmin();
  const q = (await searchParams).q?.trim().toUpperCase();
  const { constancia } = schema;
  const filas = await db.select().from(constancia)
    .where(q ? or(eq(constancia.codigo, q), eq(constancia.documentoHash, hashDocumento(q))) : undefined)
    .orderBy(desc(constancia.emitidaEn)).limit(300);
  return (<>
    <h1>Constancias</h1><NavAdmin />
    <form className="buscador" role="search"><label htmlFor="q" className="saltar">Buscar</label>
      <input id="q" type="search" name="q" defaultValue={q} placeholder="Código o número de documento" /><button className="boton">Buscar</button></form>
    <div style={{ overflowX: "auto" }}><table className="tabla">
      <thead><tr><th>Código</th><th>Titular</th><th>Curso</th><th>Fecha</th><th>Vencimiento</th><th>Realización</th><th>Plantilla</th><th>Estado</th></tr></thead>
      <tbody>{filas.map((k) => (
        <tr key={k.id}>
          <td><a href={`/campus/constancias/${k.codigo}/pdf`} target="_blank" rel="noopener">{k.codigo}</a></td>
          <td>{k.nombres} {k.apellidos}<br /><span className="ayuda">{k.tipoDocumento} {k.numeroDocumento}</span></td>
          <td>{k.cursoTitulo}</td><td>{k.fechaRealizacion}</td><td>{vencimiento(k.fechaRealizacion)}</td><td>{k.ciclo}</td><td>{k.versionPlantilla}</td>
          <td>{estadoConstancia(k)}{k.motivoReemision && <><br /><span className="ayuda">Reemisión: {k.motivoReemision}</span></>}</td>
        </tr>
      ))}</tbody>
    </table></div>
  </>);
}
