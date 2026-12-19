import { notFound } from "next/navigation";
import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
import { listarCategorias } from "@/lib/catalogo";
import { intensidadSugerida } from "@/lib/formato";
import { NavAdmin } from "@/components/nav-admin";
import { Mensajes } from "@/components/mensajes";
import * as A from "../../acciones";
export const dynamic = "force-dynamic";
export const metadata = { title: "Editar curso" };

type Clase = typeof schema.clase.$inferSelect;
const OPCIONES_VACIAS = 4;

function Mover({ tipo, id, volver, etiqueta }: { tipo: string; id: string; volver: string; etiqueta: string }) {
  return (<>{(["arriba", "abajo"] as const).map((dir) => (
    <form key={dir} action={A.mover}>
      <input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} />
      <input type="hidden" name="dir" value={dir} /><input type="hidden" name="volver" value={volver} />
      <button className="boton pequeno secundario" aria-label={`Mover ${etiqueta} ${dir}`}>{dir === "arriba" ? "↑" : "↓"}</button>
    </form>
  ))}</>);
}

function CamposClase({ c, prefijo }: { c?: Clase; prefijo: string }) {
  return (<>
    <div className="campo"><label htmlFor={`${prefijo}-titulo`}>Título de la clase</label><input id={`${prefijo}-titulo`} name="titulo" defaultValue={c?.titulo} required /></div>
    <div className="fila">
      <div className="campo"><label htmlFor={`${prefijo}-tipo`}>Tipo</label>
        <select id={`${prefijo}-tipo`} name="tipo" defaultValue={c?.tipo ?? "video"}>
          <option value="video">Video (YouTube)</option><option value="texto">Texto</option><option value="pdf">PDF</option>
        </select></div>
      <div className="campo"><label htmlFor={`${prefijo}-dur`}>Duración (minutos)</label>
        <input id={`${prefijo}-dur`} name="duracionMin" type="number" min={0} max={600} defaultValue={c?.duracionMin ?? 0} /></div>
    </div>
    <div className="campo"><label htmlFor={`${prefijo}-yt`}>Enlace de YouTube (solo video)</label>
      <input id={`${prefijo}-yt`} name="youtube" defaultValue={c?.youtubeId ? `https://youtu.be/${c.youtubeId}` : ""} placeholder="https://youtu.be/…" />
      <span className="ayuda">El video debe estar como «Oculto» o «Público» en YouTube; los privados no se reproducen.</span></div>
    <div className="campo"><label htmlFor={`${prefijo}-txt`}>Texto (clase de texto, o notas bajo el video)</label>
      <textarea id={`${prefijo}-txt`} name="contenido" defaultValue={c?.contenido} /></div>
    <div className="campo"><label htmlFor={`${prefijo}-pdf`}>Enlace del PDF (solo PDF)</label>
      <input id={`${prefijo}-pdf`} name="pdfUrl" type="url" defaultValue={c?.pdfUrl ?? ""} /></div>
  </>);
}

export default async function EditarCurso({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  await exigirAdmin();
  const { id } = await params;
  const c = await db.query.curso.findFirst({ where: eq(schema.curso.id, id) });
  if (!c) notFound();
  const ruta = `/admin/cursos/${id}`;
  const [cats, unidades, preguntas] = await Promise.all([
    listarCategorias(),
    db.select().from(schema.unidad).where(eq(schema.unidad.cursoId, id)).orderBy(asc(schema.unidad.orden)),
    db.select().from(schema.pregunta).where(eq(schema.pregunta.cursoId, id)).orderBy(asc(schema.pregunta.orden)),
  ]);
  const clases = unidades.length ? await db.select().from(schema.clase).where(inArray(schema.clase.unidadId, unidades.map((u) => u.id))).orderBy(asc(schema.clase.orden)) : [];
  const opciones = preguntas.length ? await db.select().from(schema.opcion).where(inArray(schema.opcion.preguntaId, preguntas.map((p) => p.id))).orderBy(asc(schema.opcion.orden)) : [];
  const sugerida = intensidadSugerida(clases);
  const minVideo = clases.filter((x) => x.tipo === "video").reduce((s, x) => s + x.duracionMin, 0);
  const minOtros = clases.filter((x) => x.tipo !== "video").reduce((s, x) => s + x.duracionMin, 0);
  const activas = preguntas.filter((p) => p.activa).length;

  return (<>
    <p><Link href="/admin/cursos">← Cursos</Link></p>
    <h1>{c.titulo}</h1>
    <NavAdmin />
    <Mensajes {...await searchParams} />
    <div className="fila" style={{ marginBottom: 16 }}>
      <strong>{c.publicado ? "Publicado" : "Borrador"}</strong>
      <form action={A.cambiarPublicacion}><input type="hidden" name="id" value={c.id} />
        <button className={c.publicado ? "boton secundario" : "boton"}>{c.publicado ? "Retirar del catálogo" : "Publicar"}</button></form>
      {c.publicado && <Link href={`/cursos/${c.slug}`}>Ver ficha pública</Link>}
    </div>

    <details className="bloque" open>
      <summary>Datos del curso</summary>
      <form action={A.guardarCurso} className="formulario ancho" style={{ marginTop: 12 }}>
        <input type="hidden" name="id" value={c.id} />
        <div className="campo"><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" defaultValue={c.titulo} required /></div>
        <div className="campo"><label htmlFor="slug">Dirección (slug)</label><input id="slug" name="slug" defaultValue={c.slug} />
          <span className="ayuda">/cursos/{c.slug}</span></div>
        <div className="campo"><label htmlFor="categoriaId">Categoría</label>
          <select id="categoriaId" name="categoriaId" defaultValue={c.categoriaId ?? ""}>
            <option value="">Sin categoría</option>{cats.map((k) => <option key={k.id} value={k.id}>{k.nombre}</option>)}
          </select></div>
        <div className="campo"><label htmlFor="resumen">Resumen (una o dos frases)</label><input id="resumen" name="resumen" defaultValue={c.resumen} maxLength={300} /></div>
        <div className="campo"><label htmlFor="descripcion">Descripción</label><textarea id="descripcion" name="descripcion" defaultValue={c.descripcion} rows={6} /></div>
        <div className="campo"><label htmlFor="objetivos">Objetivos (uno por línea)</label><textarea id="objetivos" name="objetivos" defaultValue={c.objetivos} rows={5} /></div>
        <div className="campo"><label htmlFor="docente">Docente</label><input id="docente" name="docente" defaultValue={c.docente} /></div>
        <div className="campo"><label htmlFor="precioCop">Precio total (COP, sin puntos)</label>
          <input id="precioCop" name="precioCop" type="number" min={0} step={1} defaultValue={c.precioCop} required /></div>
        <div className="campo"><label htmlFor="intensidadHoras">Intensidad horaria (horas, menos de 160)</label>
          <input id="intensidadHoras" name="intensidadHoras" type="number" min={0} max={159} defaultValue={c.intensidadHoras} required />
          <span className="ayuda">Sugerida según el contenido: <strong>{sugerida} h</strong> = video {minVideo} min × 1,5 (estudio y repaso) + lecturas/PDF {minOtros} min + 1 h de evaluación, redondeado hacia arriba.</span></div>
        <div className="campo"><label htmlFor="justificacionIntensidad">Justificación de la intensidad</label>
          <textarea id="justificacionIntensidad" name="justificacionIntensidad" defaultValue={c.justificacionIntensidad} required /></div>
        <div className="fila">
          <div className="campo"><label htmlFor="notaMinima">Nota mínima del examen (%)</label><input id="notaMinima" name="notaMinima" type="number" min={1} max={100} defaultValue={c.notaMinima} /></div>
          <div className="campo"><label htmlFor="preguntasPorIntento">Preguntas por intento</label><input id="preguntasPorIntento" name="preguntasPorIntento" type="number" min={1} max={200} defaultValue={c.preguntasPorIntento} /></div>
        </div>
        <button className="boton">Guardar datos</button>
      </form>
    </details>

    <h2>Unidades y clases</h2>
    {unidades.map((u, ui) => (
      <details key={u.id} className="bloque" open style={{ marginBottom: 12 }}>
        <summary>Unidad {ui + 1}: {u.titulo}</summary>
        <div className="fila" style={{ margin: "12px 0" }}>
          <form action={A.guardarUnidad} className="fila">
            <input type="hidden" name="id" value={u.id} /><input type="hidden" name="cursoId" value={id} />
            <label className="saltar" htmlFor={`u-${u.id}`}>Título de la unidad</label>
            <input id={`u-${u.id}`} name="titulo" defaultValue={u.titulo} className="campo" style={{ minHeight: 36 }} />
            <button className="boton pequeno">Renombrar</button>
          </form>
          <Mover tipo="unidad" id={u.id} volver={ruta} etiqueta={`unidad ${u.titulo}`} />
          <form action={A.eliminarUnidad}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="cursoId" value={id} />
            <button className="boton pequeno peligro">Eliminar unidad</button></form>
        </div>
        <ol>
          {clases.filter((x) => x.unidadId === u.id).map((cl) => (
            <li key={cl.id} style={{ marginBottom: 8 }}>
              <details><summary>{cl.titulo} <span className="ayuda">({cl.tipo}, {cl.duracionMin} min)</span></summary>
                <form action={A.guardarClase} className="formulario ancho" style={{ marginTop: 8 }}>
                  <input type="hidden" name="id" value={cl.id} /><input type="hidden" name="cursoId" value={id} />
                  <CamposClase c={cl} prefijo={cl.id} />
                  <button className="boton">Guardar clase</button>
                </form>
                <div className="fila" style={{ marginTop: 8 }}>
                  <Mover tipo="clase" id={cl.id} volver={ruta} etiqueta={`clase ${cl.titulo}`} />
                  <form action={A.eliminarClase}><input type="hidden" name="id" value={cl.id} /><input type="hidden" name="cursoId" value={id} />
                    <button className="boton pequeno peligro">Eliminar clase</button></form>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <details><summary>+ Agregar clase a esta unidad</summary>
          <form action={A.crearClase} className="formulario ancho" style={{ marginTop: 8 }}>
            <input type="hidden" name="unidadId" value={u.id} /><input type="hidden" name="cursoId" value={id} />
            <CamposClase prefijo={`nueva-${u.id}`} />
            <button className="boton">Agregar clase</button>
          </form>
        </details>
      </details>
    ))}
    <form action={A.crearUnidad} className="fila" style={{ marginBottom: 24 }}>
      <input type="hidden" name="cursoId" value={id} />
      <div className="campo" style={{ flex: "1 1 260px" }}><label htmlFor="nueva-unidad">Nueva unidad</label><input id="nueva-unidad" name="titulo" required /></div>
      <button className="boton" style={{ alignSelf: "end" }}>Agregar unidad</button>
    </form>

    <h2>Banco de preguntas del examen</h2>
    <p className="ayuda">{activas} activas · se sortean {c.preguntasPorIntento} por intento · nota mínima {c.notaMinima} %.</p>
    <ol>
      {preguntas.map((p) => {
        const ops = opciones.filter((o) => o.preguntaId === p.id);
        const correcta = ops.findIndex((o) => o.correcta);
        return (
          <li key={p.id} style={{ marginBottom: 8 }}>
            <details><summary>{p.enunciado}{!p.activa && <span className="ayuda"> (inactiva)</span>}</summary>
              <form action={A.guardarPregunta} className="formulario ancho" style={{ marginTop: 8 }}>
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="cursoId" value={id} />
                <CamposPregunta enunciado={p.enunciado} opciones={ops.map((o) => o.texto)} correcta={correcta} prefijo={p.id} />
                <label className="fila"><input type="checkbox" name="activa" defaultChecked={p.activa} /> Activa</label>
                <button className="boton">Guardar pregunta</button>
              </form>
              <div className="fila" style={{ marginTop: 8 }}>
                <Mover tipo="pregunta" id={p.id} volver={ruta} etiqueta="pregunta" />
                <form action={A.eliminarPregunta}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="cursoId" value={id} />
                  <button className="boton pequeno peligro">Eliminar pregunta</button></form>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
    <details className="bloque" style={{ marginBottom: 24 }}><summary>+ Agregar pregunta</summary>
      <form action={A.crearPregunta} className="formulario ancho" style={{ marginTop: 8 }}>
        <input type="hidden" name="cursoId" value={id} />
        <CamposPregunta prefijo="nueva" />
        <button className="boton">Agregar pregunta</button>
      </form>
    </details>

    <details className="bloque"><summary>Zona de peligro</summary>
      <form action={A.eliminarCurso} style={{ marginTop: 12 }}><input type="hidden" name="id" value={c.id} />
        <p className="ayuda">Solo se puede eliminar un curso sin estudiantes.</p>
        <button className="boton peligro">Eliminar curso</button></form>
    </details>
  </>);
}

function CamposPregunta({ enunciado = "", opciones = [], correcta = 0, prefijo }: { enunciado?: string; opciones?: string[]; correcta?: number; prefijo: string }) {
  const filas = [...opciones, ...Array(Math.max(0, OPCIONES_VACIAS - opciones.length)).fill("")];
  return (<>
    <div className="campo"><label htmlFor={`${prefijo}-enun`}>Enunciado</label><textarea id={`${prefijo}-enun`} name="enunciado" defaultValue={enunciado} required /></div>
    <fieldset className="campo" style={{ border: 0, padding: 0 }}>
      <legend><strong>Opciones</strong> (marca la correcta; deja vacías las que no uses)</legend>
      {filas.map((t, i) => (
        <div key={i} className="fila">
          <input type="radio" name="correcta" value={i} defaultChecked={i === correcta} aria-label={`Opción ${i + 1} es la correcta`} />
          <input name="opcion" defaultValue={t} aria-label={`Opción ${i + 1}`} style={{ flex: 1, minHeight: 40, padding: "6px 10px", border: "1px solid #a8a29e", borderRadius: 8, font: "inherit" }} />
        </div>
      ))}
    </fieldset>
  </>);
}
