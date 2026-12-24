import Link from "next/link";
import { exigirAdmin } from "@/lib/sesion";
import { listarVentas, fechaBogota } from "@/lib/ventas";
import { formatoCop } from "@/lib/formato";
import { listarTokens } from "@/lib/token";
import { NavAdmin } from "@/components/nav-admin";
export const dynamic = "force-dynamic";
export const metadata = { title: "Ventas" };
const ESTADOS = ["aprobada", "pendiente", "rechazada", "anulada", "error"];

export default async function Ventas({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  await exigirAdmin();
  const { estado } = await searchParams;
  const e = ESTADOS.includes(estado ?? "") ? estado : undefined;
  const ventas = await listarVentas(e);
  const tokens = await listarTokens(e);
  const aprobadas = ventas.filter((v) => v.estado === "aprobada");
  return (<>
    <h1>Ventas</h1><NavAdmin />
    <ul className="chips">
      <li><Link href="/admin/ventas" aria-current={!e ? "true" : undefined}>Todas</Link></li>
      {ESTADOS.map((x) => <li key={x}><Link href={`/admin/ventas?estado=${x}`} aria-current={e === x ? "true" : undefined}>{x}</Link></li>)}
    </ul>
    <p>{ventas.length} órdenes · Aprobado: <strong>{formatoCop(aprobadas.reduce((t, v) => t + v.totalCop, 0))}</strong>
      {" · "}<a href={`/admin/ventas/csv${e ? `?estado=${e}` : ""}`} download>Exportar CSV</a></p>
    <div style={{ overflowX: "auto" }}><table className="tabla">
      <thead><tr><th>Fecha</th><th>Referencia</th><th>Estado</th><th>Cursos</th><th>Total</th><th>Correo de acceso</th></tr></thead>
      <tbody>{ventas.map((v) => (
        <tr key={v.id}>
          <td>{fechaBogota(v.creadoEn)}</td><td>{v.referencia}</td><td>{v.estado}</td>
          <td>{v.items.map((i) => <div key={i.id}>{i.tituloCurso}{i.yaTenia && <strong> (ya lo tenía: revisar reembolso)</strong>}</div>)}</td>
          <td>{formatoCop(v.totalCop)}</td><td>{(v.matriculaDatos as { correo: string }).correo}</td>
        </tr>
      ))}</tbody>
    </table></div>
    <h2>Tokens de historiasclinicas.net</h2>
    <p>{tokens.length} órdenes · Aprobado: <strong>{formatoCop(tokens.filter((v) => v.estado === "aprobada").reduce((t, v) => t + v.totalCop, 0))}</strong></p>
    <div style={{ overflowX: "auto" }}><table className="tabla">
      <thead><tr><th>Fecha</th><th>Referencia</th><th>Estado</th><th>Total</th><th>Correo</th><th>Celular</th></tr></thead>
      <tbody>{tokens.map((v) => (
        <tr key={v.id}><td>{fechaBogota(v.creadoEn)}</td><td>{v.referencia}</td><td>{v.estado}</td><td>{formatoCop(v.totalCop)}</td><td>{v.correo}</td><td>{v.celular}</td></tr>
      ))}</tbody>
    </table></div>
  </>);
}
