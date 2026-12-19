"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { esquemaPerfil, camposEditables } from "@/lib/perfil";
import { registrarAuditoria } from "@/lib/cuentas";

export type EstadoPerfil = { ok?: boolean; error?: string };

export async function guardarPerfil(_: EstadoPerfil, form: FormData): Promise<EstadoPerfil> {
  const s = await exigirSesion("/campus/perfil");
  const actual = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) });
  const bloqueado = !!actual?.bloqueadoEn;

  // Campos bloqueados se toman de la base de datos, nunca del formulario.
  const entrada: Record<string, unknown> = Object.fromEntries(form);
  if (bloqueado && actual) {
    for (const k of ["nombres", "apellidos", "tipoDocumento", "numeroDocumento"] as const) entrada[k] = actual[k];
  }
  const r = esquemaPerfil.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Datos no válidos" };

  const cambios = Object.fromEntries(camposEditables(bloqueado).map((k) => [k, r.data[k]]));
  try {
    await db.insert(schema.perfil)
      .values({ userId: s.user.id, ...r.data })
      .onConflictDoUpdate({ target: schema.perfil.userId, set: { ...cambios, actualizadoEn: new Date() } });
  } catch (e) {
    if ((e as { cause?: { code?: string } }).cause?.code === "23505" || (e as { code?: string }).code === "23505")
      return { error: "Ese documento ya está registrado en otra cuenta. Escríbenos para revisarlo." };
    throw e;
  }
  if (!bloqueado) {
    await db.update(schema.user).set({ name: `${r.data.nombres} ${r.data.apellidos}`, updatedAt: new Date() })
      .where(eq(schema.user.id, s.user.id));
  }
  await registrarAuditoria({ actorId: s.user.id, accion: "perfil.actualizar", entidad: "perfil", entidadId: s.user.id, detalle: Object.keys(cambios) });
  revalidatePath("/campus/perfil");
  return { ok: true };
}

export type EstadoSolicitud = { ok?: boolean; error?: string };
const TIPOS_SOLICITUD = ["correccion", "ocultar_consulta", "mostrar_consulta"] as const;

export async function crearSolicitud(_: EstadoSolicitud, form: FormData): Promise<EstadoSolicitud> {
  const s = await exigirSesion("/campus/perfil");
  const tipo = String(form.get("tipo"));
  const detalle = String(form.get("detalle") ?? "").trim().slice(0, 2000);
  if (!TIPOS_SOLICITUD.includes(tipo as never)) return { error: "Tipo de solicitud no válido." };
  if (tipo === "correccion" && detalle.length < 10) return { error: "Describe qué dato hay que corregir y cuál es el correcto." };
  const { randomUUID } = await import("node:crypto");
  await db.insert(schema.solicitud).values({ id: randomUUID(), userId: s.user.id, tipo, detalle: detalle || "(sin detalle)" });
  await registrarAuditoria({ actorId: s.user.id, accion: "solicitud.crear", entidad: "solicitud", detalle: { tipo } });
  return { ok: true };
}
