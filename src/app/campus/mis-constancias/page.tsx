import Link from "next/link";
import { exigirSesion } from "@/lib/sesion";
import { constanciasDelUsuario } from "@/lib/constancias";
import { PanelConstancia } from "@/components/panel-constancia";
export const metadata = { title: "Mis constancias" };

export default async function MisConstancias() {
  const s = await exigirSesion("/campus/mis-constancias");
  const ks = await constanciasDelUsuario(s.user.id);
  const vigentes = ks.filter((k) => !k.reemplazadaPorId);
  const reemplazadas = ks.filter((k) => k.reemplazadaPorId);
  return (<>
    <h1>Mis constancias</h1>
    {vigentes.length === 0 ? <p className="ayuda">Todavía no tienes constancias. Al aprobar el examen final de un curso aparece aquí. <Link href="/campus/mis-cursos">Ir a mis cursos</Link></p>
      : <div style={{ display: "grid", gap: 12 }}>{vigentes.map((k) => <PanelConstancia key={k.id} k={k} titulo={k.cursoTitulo} />)}</div>}
    {reemplazadas.length > 0 && (<>
      <h2>Reemplazadas por corrección</h2>
      <ul>{reemplazadas.map((k) => <li key={k.id}>{k.cursoTitulo} — código {k.codigo}</li>)}</ul>
    </>)}
  </>);
}
