import { cookies } from "next/headers";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

const COOKIE = "carrito";
const MAX = 20;
const esId = (s: string) => /^[0-9a-f-]{36}$/.test(s);

export async function leerCarrito(): Promise<string[]> {
  const v = (await cookies()).get(COOKIE)?.value ?? "";
  return [...new Set(v.split(",").filter(esId))].slice(0, MAX);
}
export async function guardarCarrito(ids: string[]) {
  (await cookies()).set(COOKIE, [...new Set(ids)].slice(0, MAX).join(","), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
}

/** Cursos del carrito con precio actual desde la base de datos (nunca desde el navegador). */
export async function cursosDelCarrito() {
  const ids = await leerCarrito();
  if (!ids.length) return [];
  return db.select({ id: schema.curso.id, slug: schema.curso.slug, titulo: schema.curso.titulo, precioCop: schema.curso.precioCop, intensidadHoras: schema.curso.intensidadHoras })
    .from(schema.curso).where(and(inArray(schema.curso.id, ids), eq(schema.curso.publicado, true)));
}
