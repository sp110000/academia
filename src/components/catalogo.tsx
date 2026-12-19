import Link from "next/link";
import { listarCategorias, listarCursosPublicados } from "@/lib/catalogo";
import { TarjetaCurso } from "./tarjeta-curso";

/** Buscador + categorías + rejilla. Reutilizado en /cursos y en la página principal del campus. */
export async function Catalogo({ base, q, cat, comprados }: { base: string; q?: string; cat?: string; comprados?: Set<string> }) {
  const [categorias, cursos] = await Promise.all([listarCategorias(), listarCursosPublicados({ q, categoria: cat })]);
  const url = (c?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (c) p.set("categoria", c);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  return (<>
    <form className="buscador" role="search" action={base}>
      <label htmlFor="q" className="saltar">Buscar cursos</label>
      <input id="q" name="q" type="search" placeholder="Buscar cursos" defaultValue={q} />
      {cat && <input type="hidden" name="categoria" value={cat} />}
      <button className="boton">Buscar</button>
    </form>
    {categorias.length > 0 && (
      <ul className="chips" aria-label="Categorías">
        <li><Link href={url()} aria-current={!cat ? "true" : undefined}>Todas</Link></li>
        {categorias.map((c) => <li key={c.id}><Link href={url(c.slug)} aria-current={cat === c.slug ? "true" : undefined}>{c.nombre}</Link></li>)}
      </ul>
    )}
    {cursos.length === 0
      ? <p className="ayuda">{q || cat ? "No encontramos cursos con ese criterio." : "Pronto publicaremos nuestros cursos."}</p>
      : <div className="rejilla">{cursos.map((c) => (
          <TarjetaCurso key={c.id} c={c} accion={comprados ? (comprados.has(c.id) ? "Continuar" : "Comprar") : undefined} />
        ))}</div>}
  </>);
}
