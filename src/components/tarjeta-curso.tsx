import Link from "next/link";
import { formatoCop } from "@/lib/formato";

type C = { slug: string; titulo: string; resumen: string; precioCop: number; intensidadHoras: number; docente: string; categoria: string | null };

export function TarjetaCurso({ c, accion }: { c: C; accion?: "Continuar" | "Comprar" }) {
  return (
    <article className="tarjeta curso">
      {c.categoria && <p className="etiqueta">{c.categoria}</p>}
      <h2><Link href={`/cursos/${c.slug}`}>{c.titulo}</Link></h2>
      {c.resumen && <p>{c.resumen}</p>}
      <p className="ayuda">{c.intensidadHoras} horas{c.docente ? ` · ${c.docente}` : ""}</p>
      <div className="pie-tarjeta">
        <strong>{formatoCop(c.precioCop)}</strong>
        {accion === "Continuar"
          ? <Link className="boton" href={`/campus/cursos/${c.slug}`}>Continuar</Link>
          : <Link className="boton" href={`/cursos/${c.slug}`}>{accion ?? "Ver curso"}</Link>}
      </div>
    </article>
  );
}
