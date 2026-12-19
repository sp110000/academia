"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { randomBytes, randomUUID } from "node:crypto";
import { db, schema } from "@/db";
import { cursosDelCarrito, guardarCarrito } from "@/lib/carrito";
import { cursosMatriculados } from "@/lib/catalogo";
import { obtenerSesion } from "@/lib/sesion";
import { esquemaCompra } from "@/lib/compra";
import { VERSION_DATOS, VERSION_TERMINOS } from "@/lib/legal";
import { urlCheckout } from "@/lib/wompi";

export type EstadoCompra = { error?: string };

export async function crearOrden(_: EstadoCompra, form: FormData): Promise<EstadoCompra> {
  const r = esquemaCompra.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa los datos." };
  const d = r.data;

  const s = await obtenerSesion();
  const cursos = await cursosDelCarrito();
  if (!cursos.length) return { error: "Tu carrito está vacío." };
  if (s) {
    const tengo = await cursosMatriculados(s.user.id);
    if (cursos.some((c) => tengo.has(c.id))) return { error: "Ya tienes alguno de estos cursos. Quítalo del carrito." };
  }
  if (cursos.some((c) => c.precioCop <= 0)) return { error: "Hay un curso sin precio. Escríbenos." };

  // El documento no puede pertenecer a otra cuenta (no se revela cuál).
  const doc = await db.select({ email: schema.user.email }).from(schema.perfil)
    .innerJoin(schema.user, eq(schema.user.id, schema.perfil.userId))
    .where(and(eq(schema.perfil.tipoDocumento, d.mTipoDocumento), eq(schema.perfil.numeroDocumento, d.mNumeroDocumento)));
  if (doc.length && doc[0].email !== d.mCorreo) {
    return { error: "Ese documento ya está asociado a otra cuenta. Usa el correo de esa cuenta o escríbenos por WhatsApp." };
  }

  const total = cursos.reduce((t, c) => t + c.precioCop, 0);
  const id = randomUUID();
  const referencia = `AHC-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;

  await db.transaction(async (t) => {
    await t.insert(schema.orden).values({
      id, referencia, totalCop: total, compradorId: s?.user.id ?? null,
      facturacion: { nombres: d.fNombres, apellidos: d.fApellidos, pais: d.fPais, departamento: d.fDepartamento, municipio: d.fMunicipio, celular: d.fCelular, correo: d.fCorreo },
      matriculaDatos: { nombres: d.mNombres, apellidos: d.mApellidos, tipoDocumento: d.mTipoDocumento, numeroDocumento: d.mNumeroDocumento,
        ciudadExpedicion: d.mCiudadExpedicion, whatsapp: d.mWhatsapp, correo: d.mCorreo },
      versionTerminos: VERSION_TERMINOS, versionDatos: VERSION_DATOS, aceptadoEn: new Date(), ipAceptacion: ip,
    });
    await t.insert(schema.ordenItem).values(cursos.map((c) => ({ id: randomUUID(), ordenId: id, cursoId: c.id, tituloCurso: c.titulo, precioCop: c.precioCop })));
  });

  await guardarCarrito([]);
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  redirect(urlCheckout({ referencia, montoCentavos: total * 100, urlRetorno: `${base}/compra/resultado?ref=${referencia}`, correo: d.fCorreo }));
}
