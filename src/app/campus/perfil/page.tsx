import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { FormularioPerfil } from "./formulario";
export const metadata = { title: "Perfil" };

export default async function Perfil() {
  const s = await exigirSesion("/campus/perfil");
  const p = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) });
  const vacio = { nombres: "", apellidos: "", tipoDocumento: "CC", numeroDocumento: "", ciudadExpedicion: "", whatsapp: "" };
  return (<><h1>Perfil</h1><FormularioPerfil perfil={p ?? vacio} bloqueado={!!p?.bloqueadoEn} correo={s.user.email} /></>);
}
