// Uso: npm run crear-admin -- correo@ejemplo.com "Nombre Apellido"
// Crea (o promueve) la cuenta de administrador y envía el enlace para definir la contraseña.
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { obtenerOCrearCuenta, enviarEnlaceContrasena, registrarAuditoria } from "../src/lib/cuentas";

const [correo, nombre] = process.argv.slice(2);
if (!correo || !nombre) { console.error("Uso: npm run crear-admin -- correo \"Nombre\""); process.exit(1); }
const { usuario, creada } = await obtenerOCrearCuenta({ correo, nombre });
await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, usuario.id));
if (!creada) await enviarEnlaceContrasena(usuario.email);
await registrarAuditoria({ accion: "usuario.promover_admin", entidad: "user", entidadId: usuario.id });
console.log(`Administrador listo: ${usuario.email}. Se envió el enlace para definir la contraseña.`);
process.exit(0);
