"use server";
import { headers } from "next/headers";
import { verificarCaptcha } from "@/lib/turnstile";
import { consultarPorDocumento, type ResultadoConsulta } from "@/lib/consulta";

export type EstadoConsulta = { error?: string; resultado?: ResultadoConsulta; documento?: string };

/** El número llega en el cuerpo de la petición (acción de servidor, POST), nunca en la URL. */
export async function consultar(_: EstadoConsulta, form: FormData): Promise<EstadoConsulta> {
  const numero = String(form.get("documento") ?? "").trim().toUpperCase();
  if (!/^[0-9A-Z]{4,20}$/.test(numero)) return { error: "Escribe el número de documento completo, sin puntos ni espacios." };
  const h = await headers();
  const ip = h.get("x-nf-client-connection-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
  if (!(await verificarCaptcha(String(form.get("cf-turnstile-response") ?? ""), ip))) return { error: "Completa la verificación «no soy un robot»." };
  const resultado = await consultarPorDocumento(numero, ip);
  if ("limite" in resultado) return { error: "Has hecho demasiadas consultas. Intenta de nuevo en una hora." };
  return { resultado };
}
