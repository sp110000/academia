import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export async function obtenerSesion() {
  return auth.api.getSession({ headers: await headers() });
}

/** Exige sesión en el servidor; si no hay, envía a /ingresar. */
export async function exigirSesion(destino = "/campus") {
  const s = await obtenerSesion();
  if (!s) redirect(`/ingresar?siguiente=${encodeURIComponent(destino)}`);
  return s;
}

/** Exige administrador con verificación en dos pasos activa. */
export async function exigirAdmin() {
  const s = await exigirSesion("/admin");
  if ((s.user as { role?: string }).role !== "admin") redirect("/campus");
  if (!s.user.twoFactorEnabled) redirect("/admin/dos-pasos");
  return s;
}
