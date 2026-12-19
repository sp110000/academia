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
