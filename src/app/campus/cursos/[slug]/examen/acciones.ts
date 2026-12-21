"use server";
import { redirect, notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { cursoDelEstudiante } from "@/lib/avance";
import { abrirIntento, calificar } from "@/lib/examen";
import { enviarConstanciaPorCorreo } from "@/lib/constancias";

async function contexto(slug: string) {
  const s = await exigirSesion(`/campus/cursos/${slug}/examen`);
  const d = await cursoDelEstudiante(s.user.id, slug);
  if (!d) notFound();
  return { s, d };
}

export async function comenzarIntento(form: FormData) {
  const slug = String(form.get("slug"));
  const { s, d } = await contexto(slug);
  if (!d.todasCompletas) redirect(`/campus/cursos/${slug}/examen`);
  const pf = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) });
  if (!pf) redirect(`/campus/perfil?falta=1`);
  const r = await abrirIntento(s.user.id, d.curso.id, d.curso.preguntasPorIntento, form.get("nueva") === "1");
  if ("error" in r) redirect(`/campus/cursos/${slug}/examen`);
  redirect(`/campus/cursos/${slug}/examen/${r.intento.id}`);
}

export async function enviarIntento(form: FormData) {
  const slug = String(form.get("slug")), intentoId = String(form.get("intentoId"));
  const { s, d } = await contexto(slug);
  const respuestas: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (k.startsWith("p_")) respuestas[k.slice(2)] = String(v);
  if (!d.todasCompletas) notFound();
  const r = await calificar(s.user.id, d.curso.id, intentoId, respuestas, d.curso.notaMinima);
  if (!r) notFound();
  if (r.nueva && r.constancia) await enviarConstanciaPorCorreo(r.constancia).catch((e) => console.error("Correo de constancia", e));
  redirect(`/campus/cursos/${slug}/examen/${intentoId}?enviado=1`);
}
