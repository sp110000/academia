import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { obtenerOCrearCuenta, enviarEnlaceContrasena, registrarAuditoria } from "@/lib/cuentas";
export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración inicial", robots: { index: false, follow: false } };

async function hayAdmin() {
  return !!(await db.query.user.findFirst({ where: eq(schema.user.role, "admin") }));
}

/**
 * Crea el primer administrador con el correo de la variable ADMIN_INICIAL.
 * Solo funciona mientras no exista ningún administrador; luego queda inactiva.
 */
async function crearAdmin() {
  "use server";
  const correo = process.env.ADMIN_INICIAL;
  if (!correo || (await hayAdmin())) return;
  const { usuario, creada } = await obtenerOCrearCuenta({ correo, nombre: "Administrador" });
  await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, usuario.id));
  if (!creada) await enviarEnlaceContrasena(usuario.email);
  await registrarAuditoria({ accion: "usuario.admin_inicial", entidad: "user", entidadId: usuario.id });
}

export default async function ConfiguracionInicial({ searchParams }: { searchParams: Promise<{ enviado?: string }> }) {
  const { enviado } = await searchParams;
  if (enviado) return (<><h1>Configuración inicial</h1>
    <p className="alerta ok">Si la configuración estaba pendiente, enviamos el enlace al correo de administración.</p></>);
  if (!process.env.ADMIN_INICIAL || (await hayAdmin()))
    return (<><h1>Configuración inicial</h1><p>No hay nada pendiente.</p></>);
  return (<>
    <h1>Configuración inicial</h1>
    <p>Esto crea la cuenta de administración y envía el enlace para definir la contraseña al correo configurado.</p>
    <form action={async () => { "use server"; await crearAdmin(); const { redirect } = await import("next/navigation"); redirect("/configuracion-inicial?enviado=1"); }}>
      <button className="boton">Crear administrador</button>
    </form>
  </>);
}
