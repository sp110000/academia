import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { cursoDelEstudiante } from "@/lib/avance";
import { cicloActual, constanciaDeCiclo } from "@/lib/constancias";
import { PanelConstancia } from "@/components/panel-constancia";
import { comenzarIntento } from "./acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Examen final", robots: { index: false } };

export default async function Examen({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await exigirSesion(`/campus/cursos/${slug}/examen`);
  const d = await cursoDelEstudiante(s.user.id, slug);
  if (!d) notFound();
  const ciclo = await cicloActual(s.user.id, d.curso.id);
  const k = await constanciaDeCiclo(s.user.id, d.curso.id, ciclo);
  const pf = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) });
  const intentos = await db.select().from(schema.intentoExamen)
    .where(and(eq(schema.intentoExamen.userId, s.user.id), eq(schema.intentoExamen.cursoId, d.curso.id))).orderBy(desc(schema.intentoExamen.iniciadoEn)).limit(10);

  return (<>
    <p><Link href={`/campus/cursos/${slug}`}>← {d.curso.titulo}</Link></p>
    <h1>Examen final</h1>
    <p>Nota mínima: <strong>{d.curso.notaMinima} %</strong> · {d.curso.preguntasPorIntento} preguntas al azar · intentos ilimitados.</p>
    {k ? (<>
      <PanelConstancia k={k} />
      <h2>Actualizar la fecha de realización</h2>
      <p>Si quieres una constancia con fecha más reciente, inicia una nueva realización: repasa el curso y vuelve a aprobar el examen. Se emitirá una constancia nueva con la fecha de ese día; la anterior sigue siendo verificable. No tiene costo.</p>
      <form action={comenzarIntento}><input type="hidden" name="slug" value={slug} /><input type="hidden" name="nueva" value="1" />
        <button className="boton secundario">Iniciar nueva realización</button></form>
    </>) : !d.todasCompletas ? (
      <p className="alerta error">Completa todas las clases para presentar el examen (avance {d.porcentaje} %).</p>
    ) : !pf ? (
      <p className="alerta error">Antes del examen completa tu <Link href="/campus/perfil">perfil</Link>: nombre y documento aparecerán en la constancia.</p>
    ) : (<>
      <p className="ayuda">Tu constancia saldrá a nombre de <strong>{pf.nombres} {pf.apellidos}</strong>, {pf.tipoDocumento} {pf.numeroDocumento}. Si hay un error, corrígelo en tu <Link href="/campus/perfil">perfil</Link> antes de aprobar.</p>
      <form action={comenzarIntento}><input type="hidden" name="slug" value={slug} />
        <button className="boton">{ciclo > 1 ? "Presentar examen (nueva realización)" : "Comenzar examen"}</button></form>
    </>)}
    {intentos.some((i) => i.enviadoEn) && (<>
      <h2>Intentos anteriores</h2>
      <ul>{intentos.filter((i) => i.enviadoEn).map((i) => <li key={i.id}>Realización {i.ciclo}: {i.nota} % {i.aprobado ? "— aprobado" : "— no aprobado"}</li>)}</ul>
    </>)}
  </>);
}
