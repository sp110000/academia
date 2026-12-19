import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirSesion } from "@/lib/sesion";
import { FormularioPerfil } from "./formulario";
import { FormularioSolicitud } from "./solicitud";
export const metadata = { title: "Perfil" };

export default async function Perfil({ searchParams }: { searchParams: Promise<{ falta?: string }> }) {
  const { falta } = await searchParams;
  const s = await exigirSesion("/campus/perfil");
  const p = await db.query.perfil.findFirst({ where: eq(schema.perfil.userId, s.user.id) });
  const vacio = { nombres: "", apellidos: "", tipoDocumento: "CC", numeroDocumento: "", ciudadExpedicion: "", whatsapp: "" };
  return (<>
    <h1>Perfil</h1>
    {falta && <p className="alerta error">Completa tu nombre y documento antes de presentar el examen: aparecerán en tu constancia.</p>}
    <FormularioPerfil perfil={p ?? vacio} bloqueado={!!p?.bloqueadoEn} correo={s.user.email} />
    <h2>Solicitudes</h2>
    <p className="ayuda">Para corregir tu nombre o documento después de recibir una constancia, o para no aparecer en la consulta pública.</p>
    <FormularioSolicitud oculto={!!p?.ocultarConsulta} />
  </>);
}
