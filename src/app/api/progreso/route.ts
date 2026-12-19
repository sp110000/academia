import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { tieneAcceso, unirTramos, TRAMO_SEG, UMBRAL_VISTO } from "@/lib/avance";

const esquema = z.object({
  claseId: z.string().uuid(),
  tramos: z.array(z.number().int().min(0).max(5000)).max(400).default([]),
  posicion: z.number().min(0).max(36000).default(0),
  duracion: z.number().min(0).max(36000).default(0),
  completar: z.boolean().default(false), // texto y PDF
});

export async function POST(req: Request) {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return NextResponse.json({ ok: false }, { status: 401 });
  const r = esquema.safeParse(await req.json().catch(() => null));
  if (!r.success) return NextResponse.json({ ok: false }, { status: 400 });
  const d = r.data;

  const [c] = await db.select({ id: schema.clase.id, tipo: schema.clase.tipo, duracionMin: schema.clase.duracionMin, cursoId: schema.unidad.cursoId })
    .from(schema.clase).innerJoin(schema.unidad, eq(schema.unidad.id, schema.clase.unidadId)).where(eq(schema.clase.id, d.claseId));
  if (!c || !(await tieneAcceso(s.user.id, c.cursoId))) return NextResponse.json({ ok: false }, { status: 403 });

  const { progresoClase } = schema;
  const previo = await db.query.progresoClase.findFirst({ where: and(eq(progresoClase.userId, s.user.id), eq(progresoClase.claseId, c.id)) });
  let vistos = previo?.vistos ?? "", duracionSeg = previo?.duracionSeg ?? 0, completa = !!previo?.completadaEn;

  if (c.tipo === "video") {
    // La duración la informa el reproductor; si la clase tiene duración registrada, no se acepta una mucho menor.
    const dur = Math.round(d.duracion || duracionSeg);
    const minimo = c.duracionMin * 60 * 0.5;
    if (dur > 0 && dur >= minimo) duracionSeg = dur;
    if (duracionSeg > 0) {
      const u = unirTramos(vistos, d.tramos, Math.ceil(duracionSeg / TRAMO_SEG));
      vistos = u.vistos;
      if (u.fraccion >= UMBRAL_VISTO) completa = true;
    }
  } else if (d.completar) {
    completa = true;
  }

  const valores = { vistos, duracionSeg, posicionSeg: Math.floor(d.posicion), completadaEn: completa ? (previo?.completadaEn ?? new Date()) : null, actualizadoEn: new Date() };
  await db.insert(progresoClase).values({ userId: s.user.id, claseId: c.id, ...valores })
    .onConflictDoUpdate({ target: [progresoClase.userId, progresoClase.claseId], set: valores });
  const visto = duracionSeg ? vistos.split("").filter((x) => x === "1").length / Math.ceil(duracionSeg / TRAMO_SEG) : 0;
  return NextResponse.json({ ok: true, completa, porcentajeVisto: Math.round(visto * 100) });
}
