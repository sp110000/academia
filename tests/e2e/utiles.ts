import fs from "node:fs";
import { execSync } from "node:child_process";

export function ultimoEnlace(correo: string) {
  const lineas = fs.readFileSync(".correos/buzon.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const m = lineas.filter((l) => l.para === correo && /reset-password/.test(l.texto)).pop();
  return m.texto.match(/https?:\/\/\S+/)[0] as string;
}
export function crear(script: string, correo: string, nombre: string) {
  execSync(`npm run -s ${script} -- ${correo} "${nombre}"`, { stdio: "pipe" });
}
export function sql(q: string) {
  return execSync(`psql postgresql://academia:academia@localhost:5432/academia -Atc "${q}"`).toString().trim();
}

import type { Page } from "@playwright/test";
import { symmetricDecrypt } from "better-auth/crypto";
import { createOTP } from "@better-auth/utils/otp";

export const sufijo = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

export async function definirContrasena(page: Page, correo: string, clave: string) {
  await page.goto(ultimoEnlace(correo));
  await page.getByLabel("Nueva contraseña").fill(clave);
  await page.getByLabel("Repite la contraseña").fill(clave);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await page.getByText("Contraseña guardada").waitFor();
}
export async function ingresar(page: Page, correo: string, clave: string, siguiente = "/campus") {
  await page.goto(`/ingresar?siguiente=${siguiente}`);
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Ingresar" }).click();
}
export async function codigoTotp(correo: string) {
  const secreto = sql(`select secret from two_factor t join \\"user\\" u on u.id=t.user_id where u.email='${correo}'`);
  const key = fs.readFileSync(".env.local", "utf8").match(/^BETTER_AUTH_SECRET=(.*)$/m)![1];
  return createOTP(await symmetricDecrypt({ key, data: secreto })).totp();
}
/** Crea un administrador con 2FA activa y deja la sesión abierta en /admin. */
export async function adminListo(page: Page) {
  const correo = `adm${sufijo()}@ejemplo.test`, clave = "ClaveAdmin1234";
  crear("crear-admin", correo, "Admin");
  await definirContrasena(page, correo, clave);
  await ingresar(page, correo, clave, "/admin");
  await page.waitForURL(/\/admin\/dos-pasos/);
  await page.getByLabel("Confirma tu contraseña").fill(clave);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByAltText(/Código QR/).waitFor();
  await page.getByLabel("Código de 6 dígitos").fill(await codigoTotp(correo));
  await page.getByRole("button", { name: "Verificar y activar" }).click();
  await page.getByText("Verificación en dos pasos activada.").waitFor();
  return { correo, clave };
}
/** Estudiante con contraseña definida y sesión abierta. */
export async function estudianteListo(page: Page) {
  const correo = `est${sufijo()}@ejemplo.test`, clave = "ClaveSegura123";
  crear("crear-estudiante", correo, "Estudiante Prueba");
  await definirContrasena(page, correo, clave);
  await ingresar(page, correo, clave);
  await page.getByRole("heading", { name: /Hola/ }).waitFor();
  return { correo, clave };
}

import { createHash, randomUUID } from "node:crypto";

/** Crea un curso publicado directamente en la base de datos (para pruebas de compra). */
export function cursoPublicado(precio = 50000) {
  const id = randomUUID(), titulo = `Curso compra ${sufijo()}`, slug = `curso-compra-${sufijo()}`;
  sql(`insert into curso (id,slug,titulo,resumen,precio_cop,intensidad_horas,justificacion_intensidad,docente,publicado) values ('${id}','${slug}','${titulo}','Resumen',${precio},3,'x','Docente',true)`);
  return { id, titulo, slug, precio };
}
/** Aviso de Wompi firmado con el secreto del modo simulado. */
export function eventoFirmado(tx: { id: string; status: string; reference: string; amount_in_cents: number; currency?: string }, secreto = "simulado-WOMPI_EVENTS_SECRET") {
  const t = { currency: "COP", ...tx };
  const timestamp = Math.floor(Date.now() / 1000);
  const props = ["transaction.id", "transaction.status", "transaction.amount_in_cents"];
  const checksum = createHash("sha256").update(`${t.id}${t.status}${t.amount_in_cents}${timestamp}${secreto}`).digest("hex");
  return { event: "transaction.updated", data: { transaction: t }, environment: "test", signature: { properties: props, checksum }, timestamp, sent_at: new Date().toISOString() };
}
export function nuevoIdTx() { return `TX-${randomUUID().slice(0, 12)}`; }

/** Curso publicado con 1 unidad y 3 clases (video de 1 min, texto, PDF). */
export function cursoConClases() {
  const c = cursoPublicado();
  const u = randomUUID();
  sql(`insert into unidad (id,curso_id,titulo,orden) values ('${u}','${c.id}','Unidad uno',0)`);
  const v = randomUUID(), t = randomUUID(), p = randomUUID();
  sql(`insert into clase (id,unidad_id,titulo,tipo,youtube_id,duracion_min,orden) values ('${v}','${u}','Clase video','video','abcdefghijk',1,0)`);
  sql(`insert into clase (id,unidad_id,titulo,tipo,contenido,duracion_min,orden) values ('${t}','${u}','Clase texto','texto','Contenido de la clase de texto.',10,1)`);
  sql(`insert into clase (id,unidad_id,titulo,tipo,pdf_url,duracion_min,orden) values ('${p}','${u}','Clase PDF','pdf','https://ejemplo.test/guia.pdf',10,2)`);
  return { ...c, unidad: u, video: v, texto: t, pdf: p };
}
export function matricular(correo: string, cursoId: string) {
  sql(`insert into matricula (id,user_id,curso_id,origen) select gen_random_uuid()::text, id, '${cursoId}', 'cortesia' from \\"user\\" where email='${correo}'`);
}

/** Curso listo para examen: clases ya completadas por el estudiante, perfil y 3 preguntas (2 por intento). */
export function listoParaExamen(correo: string, doc: string, nombres = "Ana María", apellidos = "Gómez Ruiz") {
  const c = cursoConClases();
  sql(`update curso set preguntas_por_intento=2, nota_minima=80 where id='${c.id}'`);
  for (let i = 0; i < 3; i++) {
    const p = randomUUID();
    sql(`insert into pregunta (id,curso_id,enunciado,orden) values ('${p}','${c.id}','Pregunta ${i}',${i})`);
    sql(`insert into opcion (id,pregunta_id,texto,correcta,orden) values (gen_random_uuid()::text,'${p}','Correcta',true,0),(gen_random_uuid()::text,'${p}','Incorrecta',false,1)`);
  }
  matricular(correo, c.id);
  const uid = sql(`select id from \\"user\\" where email='${correo}'`);
  sql(`insert into progreso_clase (user_id,clase_id,completada_en) select '${uid}', id, now() from clase where unidad_id='${c.unidad}'`);
  sql(`insert into perfil (user_id,nombres,apellidos,tipo_documento,numero_documento) values ('${uid}','${nombres}','${apellidos}','CC','${doc}') on conflict (user_id) do nothing`);
  return { ...c, uid };
}
export const documentoNuevo = () => `9${String(Date.now()).slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
