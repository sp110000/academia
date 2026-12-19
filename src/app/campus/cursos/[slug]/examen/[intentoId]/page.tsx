import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { cursoDelEstudiante } from "@/lib/avance";
import { contenidoIntento, type PreguntaIntento } from "@/lib/examen";
import { constanciaDeCiclo } from "@/lib/constancias";
import { PanelConstancia } from "@/components/panel-constancia";
import { enviarIntento, comenzarIntento } from "../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Examen", robots: { index: false } };

export default async function Intento({ params }: { params: Promise<{ slug: string; intentoId: string }> }) {
  const { slug, intentoId } = await params;
  const s = await exigirSesion(`/campus/cursos/${slug}/examen`);
  const d = await cursoDelEstudiante(s.user.id, slug);
  if (!d) notFound();
  const it = await db.query.intentoExamen.findFirst({ where: and(eq(schema.intentoExamen.id, intentoId), eq(schema.intentoExamen.userId, s.user.id), eq(schema.intentoExamen.cursoId, d.curso.id)) });
  if (!it) notFound();

  if (it.enviadoEn) {
    const k = it.aprobado ? await constanciaDeCiclo(s.user.id, d.curso.id, it.ciclo) : null;
    return (<>
      <h1>{it.aprobado ? "¡Aprobaste el examen!" : "No alcanzaste la nota mínima"}</h1>
      <p className={`alerta ${it.aprobado ? "ok" : "error"}`} role="status">Tu nota: <strong>{it.nota} %</strong> (mínimo {d.curso.notaMinima} %).</p>
      {k && <PanelConstancia k={k} titulo="¡Tu constancia está lista!" />}
      {k && <p className="ayuda">También la enviamos a tu correo y queda en «Mis constancias».</p>}
      {!it.aprobado && (<>
        <p>Repasa las clases y vuelve a intentarlo. Los intentos son ilimitados.</p>
        <form action={comenzarIntento}><input type="hidden" name="slug" value={slug} /><button className="boton">Nuevo intento</button></form>
      </>)}
      <p style={{ marginTop: 16 }}><Link href={`/campus/cursos/${slug}`}>Volver al curso</Link></p>
    </>);
  }

  const preguntas = await contenidoIntento(it.preguntas as PreguntaIntento[]);
  return (<>
    <h1>Examen final: {d.curso.titulo}</h1>
    <form action={enviarIntento} className="formulario ancho">
      <input type="hidden" name="slug" value={slug} /><input type="hidden" name="intentoId" value={it.id} />
      {preguntas.map((p, i) => (
        <fieldset key={p.id} className="tarjeta" style={{ display: "grid", gap: 8 }}>
          <legend><strong>{i + 1}. {p.enunciado}</strong></legend>
          {p.opciones.map((o) => (
            <label key={o.id} className="fila opcion"><input type="radio" name={`p_${p.id}`} value={o.id} required /> {o.texto}</label>
          ))}
        </fieldset>
      ))}
      <button className="boton">Enviar respuestas</button>
    </form>
  </>);
}
