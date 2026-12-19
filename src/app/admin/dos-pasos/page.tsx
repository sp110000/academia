import { redirect } from "next/navigation";
import { exigirSesion } from "@/lib/sesion";
import { ActivarDosPasos } from "./activar";
export const dynamic = "force-dynamic";

export default async function Pagina() {
  const s = await exigirSesion("/admin/dos-pasos");
  if ((s.user as { role?: string }).role !== "admin") redirect("/campus");
  if (s.user.twoFactorEnabled) redirect("/admin");
  return (<>
    <h1>Activa la verificación en dos pasos</h1>
    <p>El panel de administración exige un código de una aplicación autenticadora (Google Authenticator, Microsoft Authenticator, 2FAS…).</p>
    <ActivarDosPasos />
  </>);
}
