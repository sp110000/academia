import { count } from "drizzle-orm";
import { db, schema } from "@/db";
import { exigirAdmin } from "@/lib/sesion";
export const dynamic = "force-dynamic";
export const metadata = { title: "Administración" };

export default async function Admin() {
  await exigirAdmin();
  const [{ n }] = await db.select({ n: count() }).from(schema.user);
  return (<>
    <h1>Administración</h1>
    <div className="rejilla"><div className="tarjeta"><h2>Usuarios</h2><p>{n}</p></div></div>
    <p className="ayuda">Cursos, ventas, constancias y solicitudes llegan en las siguientes fases.</p>
  </>);
}
