// Solo para pruebas mientras no existe la compra (fase 3).
import { obtenerOCrearCuenta } from "../src/lib/cuentas";
const [correo, nombre] = process.argv.slice(2);
const r = await obtenerOCrearCuenta({ correo, nombre });
console.log(r.creada ? "Cuenta creada; enlace enviado." : "La cuenta ya existía.");
process.exit(0);
