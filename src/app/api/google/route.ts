import { NextResponse } from "next/server";
import { z } from "zod";

// Sincronizar equipos por el Google Drive del médico (historiasclinicas.net).
// Google exige un secreto para canjear el permiso y ese secreto no puede ir en
// una página pública: aquí solo se canjea. No se guarda ni se registra nada, y
// por aquí nunca pasan datos del consultorio (van cifrados del navegador al
// Drive del médico). Ver docs/google-drive.md.

const APP = "https://www.historiasclinicas.net";
const REGRESO = `${APP}/google.html`;

const esquema = z.union([
  z.object({ codigo: z.string().min(1).max(2048), verificador: z.string().regex(/^[A-Za-z0-9._~-]{43,128}$/) }).strict(),
  z.object({ renovar: z.string().min(1).max(2048) }).strict(),
]);

const cabeceras = {
  "Access-Control-Allow-Origin": APP,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
  Vary: "Origin",
};
const json = (cuerpo: object, status = 200) => NextResponse.json(cuerpo, { status, headers: cabeceras });
const cliente = () => ({ id: process.env.GOOGLE_CLIENT_ID?.trim(), secreto: process.env.GOOGLE_CLIENT_SECRET?.trim() });

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cabeceras });
}

/** El id del cliente (público), o null mientras no esté configurado. */
export function GET() {
  const c = cliente();
  const r = json({ cliente: c.id && c.secreto ? c.id : null });
  r.headers.set("Access-Control-Allow-Origin", "*"); // es público
  return r;
}

export async function POST(req: Request) {
  if (req.headers.get("origin") !== APP) return json({ error: "origen" }, 403);
  const c = cliente();
  if (!c.id || !c.secreto) return json({ error: "sin_configurar" }, 503);
  const r = esquema.safeParse(await req.json().catch(() => null));
  if (!r.success) return json({ error: "pedido" }, 400);
  const d = r.data;
  const datos = new URLSearchParams({ client_id: c.id, client_secret: c.secreto });
  if ("codigo" in d) {
    datos.set("grant_type", "authorization_code");
    datos.set("code", d.codigo);
    datos.set("code_verifier", d.verificador);
    datos.set("redirect_uri", REGRESO);
  } else {
    datos.set("grant_type", "refresh_token");
    datos.set("refresh_token", d.renovar);
  }
  let respuesta: Response;
  try {
    respuesta = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: datos, signal: AbortSignal.timeout(8000) });
  } catch {
    return json({ error: "google" }, 502);
  }
  const t = (await respuesta.json().catch(() => ({}))) as Record<string, unknown>;
  if (!respuesta.ok) {
    // invalid_grant: el médico quitó el permiso o venció; hay que conectar de nuevo.
    return t.error === "invalid_grant" ? json({ error: "reconectar" }, 401) : json({ error: "google" }, 502);
  }
  return json({ acceso: t.access_token, segundos: t.expires_in, renovar: t.refresh_token ?? null, permisos: t.scope ?? "" });
}
