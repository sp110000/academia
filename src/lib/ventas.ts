import { desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";

export async function listarVentas(estado?: string) {
  const { orden, ordenItem } = schema;
  const ordenes = await db.select().from(orden).where(estado ? eq(orden.estado, estado) : undefined).orderBy(desc(orden.creadoEn)).limit(2000);
  const items = ordenes.length ? await db.select().from(ordenItem).where(inArray(ordenItem.ordenId, ordenes.map((o) => o.id))) : [];
  return ordenes.map((o) => ({ ...o, items: items.filter((i) => i.ordenId === o.id) }));
}

const fechaBogota = (d: Date | null) => d ? d.toLocaleString("sv-SE", { timeZone: "America/Bogota" }) : "";
function celda(v: unknown) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // evita inyección de fórmulas en Excel
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function ventasCsv(ventas: Awaited<ReturnType<typeof listarVentas>>) {
  const cab = ["fecha", "referencia", "estado", "total_cop", "medio", "cursos", "fact_nombres", "fact_apellidos", "fact_pais", "fact_departamento", "fact_municipio", "fact_celular", "fact_correo", "correo_acceso", "documento", "transaccion", "version_terminos", "version_datos"];
  const filas = ventas.map((v) => {
    const f = v.facturacion as Record<string, string>, m = v.matriculaDatos as Record<string, string>;
    return [fechaBogota(v.creadoEn), v.referencia, v.estado, v.totalCop, v.medioPago, v.items.map((i) => i.tituloCurso).join(" | "),
      f.nombres, f.apellidos, f.pais, f.departamento, f.municipio, f.celular, f.correo, m.correo, `${m.tipoDocumento} ${m.numeroDocumento}`,
      v.transaccionId, v.versionTerminos, v.versionDatos].map(celda).join(",");
  });
  return "\uFEFF" + [cab.join(","), ...filas].join("\r\n");
}
export { fechaBogota };
