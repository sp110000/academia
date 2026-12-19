import { notFound, redirect } from "next/navigation";
import { exigirSesion } from "@/lib/sesion";
import { cursoDelEstudiante } from "@/lib/avance";
export const dynamic = "force-dynamic";

/** Entra al curso: abre la primera clase sin completar (o la primera). */
export default async function EntrarCurso({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await exigirSesion(`/campus/cursos/${slug}`);
  const d = await cursoDelEstudiante(s.user.id, slug);
  if (!d) notFound();
  const siguiente = d.clases.find((c) => !d.porClase.get(c.id)?.completadaEn) ?? d.clases[0];
  if (!siguiente) return (<><h1>{d.curso.titulo}</h1><p className="ayuda">Este curso todavía no tiene clases.</p></>);
  redirect(`/campus/cursos/${slug}/clase/${siguiente.id}`);
}
