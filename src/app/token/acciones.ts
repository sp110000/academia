"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { VERSION_DATOS, VERSION_TERMINOS } from "@/lib/legal";
import { crearOrdenToken, equipoValido, ordenDelEquipo, ventaAbierta } from "@/lib/token";
import { urlCheckout } from "@/lib/wompi";

const esquema = z.object({
  equipo: z.string().refine(equipoValido, "Vuelve a historiasclinicas.net y pulsa «Comprar token»."),
  correo: z.string().trim().toLowerCase().email("Correo no válido").max(200),
  celular: z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, "Celular no válido"),
  terminos: z.literal("on", { message: "Debes aceptar los términos y la entrega inmediata" }),
  datos: z.literal("on", { message: "Debes autorizar el tratamiento de datos personales" }),
});
export type EstadoToken = { error?: string };

export async function comprarToken(_: EstadoToken, form: FormData): Promise<EstadoToken> {
  const r = esquema.safeParse(Object.fromEntries(form));
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa los datos." };
  if (!ventaAbierta()) return { error: "La venta todavía no está disponible." };
  const { equipo, correo, celular } = r.data;
  const retorno = `/token/resultado?equipo=${equipo}`;
  // Ya lo pagó: no se cobra dos veces por el mismo equipo.
  if ((await ordenDelEquipo(equipo))?.estado === "aprobada") redirect(retorno);
  const o = await crearOrdenToken({ equipo, correo, celular, versionTerminos: VERSION_TERMINOS, versionDatos: VERSION_DATOS });
  if (!o) return { error: "Hiciste muchos intentos. Espera una hora y vuelve a probar." };
  const base = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  redirect(urlCheckout({ referencia: o.referencia, montoCentavos: o.totalCop * 100, urlRetorno: `${base}${retorno}`, correo }));
}
