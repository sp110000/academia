import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db, schema } from "@/db";
import { auth } from "./auth";

export function normalizarCorreo(correo: string) {
  return correo.trim().toLowerCase();
}

/**
 * Devuelve la cuenta del correo o la crea sin contraseña y envía el enlace para definirla.
 * Lo usa el flujo de pago aprobado (fase 3) y el script de administración.
 */
export async function obtenerOCrearCuenta(datos: { correo: string; nombre: string }) {
  const correo = normalizarCorreo(datos.correo);
  const existente = await db.query.user.findFirst({ where: eq(schema.user.email, correo) });
  if (existente) return { usuario: existente, creada: false };

  const [usuario] = await db
    .insert(schema.user)
    .values({ id: randomUUID(), email: correo, name: datos.nombre.trim(), emailVerified: true })
    .onConflictDoNothing({ target: schema.user.email })
    .returning();
  if (!usuario) {
    // Carrera: otro proceso la creó a la vez.
    const u = await db.query.user.findFirst({ where: eq(schema.user.email, correo) });
    return { usuario: u!, creada: false };
  }
  await enviarEnlaceContrasena(correo);
  return { usuario, creada: true };
}

export async function enviarEnlaceContrasena(correo: string) {
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  await auth.api.requestPasswordReset({ body: { email: correo, redirectTo: `${base}/restablecer` } });
}

export async function registrarAuditoria(a: { actorId?: string | null; accion: string; entidad: string; entidadId?: string; detalle?: unknown }) {
  await db.insert(schema.auditoria).values({
    actorId: a.actorId ?? null,
    accion: a.accion,
    entidad: a.entidad,
    entidadId: a.entidadId,
    detalle: a.detalle === undefined ? null : JSON.stringify(a.detalle),
  });
}
