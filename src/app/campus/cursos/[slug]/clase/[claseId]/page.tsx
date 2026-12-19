import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSesion } from "@/lib/sesion";
import { cursoDelEstudiante } from "@/lib/avance";
import { ReproductorYoutube } from "@/components/reproductor";
import { MarcarCompletada } from "@/components/marcar-completada";
export const dynamic = "force-dynamic";
export const metadata = { title: "Clase", robots: { index: false } };

export default async function Clase({ params }: { params: Promise<{ slug: string; claseId: string }> }) {
  const { slug, claseId } = await params;
  const s = await exigirSesion(`/campus/cursos/${slug}`);
  const d = await cursoDelEstudiante(s.user.id, slug);
  if (!d) notFound(); // sin matrícula: el servidor no entrega el contenido aunque se conozca la URL
  const i = d.clases.findIndex((c) => c.id === claseId);
  if (i < 0) notFound();
  const c = d.clases[i], prev = d.clases[i - 1], sig = d.clases[i + 1];
  const p = d.porClase.get(c.id);
  const base = `/campus/cursos/${slug}`;

  return (
    <div className="curso-layout">
      <nav className="indice" aria-label="Índice del curso">
        <details open>
          <summary><strong>{d.curso.titulo}</strong><br /><span className="ayuda">Avance {d.porcentaje} %</span></summary>
          <div className="barra" role="progressbar" aria-valuenow={d.porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del curso"><span style={{ width: `${d.porcentaje}%` }} /></div>
          {d.unidades.map((u, ui) => (
            <div key={u.id}>
              <p className="unidad-titulo">Unidad {ui + 1}. {u.titulo}</p>
              <ol>
                {u.clases.map((x) => (
                  <li key={x.id}>
                    <Link href={`${base}/clase/${x.id}`} aria-current={x.id === c.id ? "page" : undefined}>
                      <span aria-hidden className={x.completada ? "check si" : "check"}>{x.completada ? "✓" : ""}</span>
                      {x.titulo}{x.completada && <span className="saltar"> (completada)</span>}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {d.todasCompletas
            ? <Link className="boton" href={`${base}/examen`}>Presentar examen final</Link>
            : <p className="ayuda">El examen final se habilita al completar todas las clases.</p>}
        </details>
      </nav>
      <article className="contenido-clase">
        <h1>{c.titulo}</h1>
        {c.tipo === "video" && c.youtubeId && (
          <ReproductorYoutube claseId={c.id} videoId={c.youtubeId} inicio={p?.completadaEn ? 0 : (p?.posicionSeg ?? 0)} completada={!!p?.completadaEn} />
        )}
        {c.tipo === "pdf" && c.pdfUrl && (
          <p><a className="boton secundario" href={c.pdfUrl} target="_blank" rel="noopener noreferrer">Abrir el PDF de la clase</a></p>
        )}
        {c.contenido && <div className="texto-clase">{c.contenido.split("\n\n").map((t, k) => <p key={k}>{t}</p>)}</div>}
        {c.tipo !== "video" && <MarcarCompletada claseId={c.id} completada={!!p?.completadaEn} />}
        <div className="navegacion-clase">
          {prev ? <Link className="boton secundario" href={`${base}/clase/${prev.id}`}>← Anterior</Link> : <span />}
          {sig ? <Link className="boton" href={`${base}/clase/${sig.id}`}>Siguiente →</Link>
            : d.todasCompletas ? <Link className="boton" href={`${base}/examen`}>Ir al examen →</Link> : <span />}
        </div>
      </article>
    </div>
  );
}
