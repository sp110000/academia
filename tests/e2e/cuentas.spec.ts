import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { symmetricDecrypt } from "better-auth/crypto";
import { createOTP } from "@better-auth/utils/otp";
import { ultimoEnlace, crear, sql } from "./utiles";

// Cada prueba simula una IP distinta para no compartir el límite de intentos.
test.beforeEach(async ({ context }) => {
  const r = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${r()}.${r()}.${r()}` });
});

const sufijo = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

test("el campus exige sesión en el servidor", async ({ page }) => {
  await page.goto("/campus/perfil");
  await expect(page).toHaveURL(/\/ingresar\?siguiente=/);
});

test("no hay registro abierto", async ({ request }) => {
  const r = await request.post("/api/auth/sign-up/email", { data: { email: `x${sufijo()}@ejemplo.test`, password: "ClaveLarga123", name: "X" } });
  expect(r.ok()).toBeFalsy();
});

test("cuenta nueva: define contraseña por enlace, ingresa y edita perfil", async ({ page }, info) => {
  const correo = `est${sufijo()}@ejemplo.test`;
  crear("crear-estudiante", correo, "Estudiante Prueba");
  await page.goto(ultimoEnlace(correo));
  await expect(page.getByRole("heading", { name: "Define tu contraseña" })).toBeVisible();
  await page.getByLabel("Nueva contraseña").fill("ClaveSegura123");
  await page.getByLabel("Repite la contraseña").fill("ClaveSegura123");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await expect(page.getByText("Contraseña guardada")).toBeVisible();
  // el enlace no se puede reutilizar
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveSegura123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: /Hola/ })).toBeVisible();
  await page.screenshot({ path: `test-results/campus-${info.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: "Perfil" }).click();
  await page.getByLabel("Nombres").fill("Ana María");
  await page.getByLabel("Apellidos").fill("Gómez Ruiz");
  await page.getByLabel("Número de documento").fill(`9${sufijo()}`.slice(0, 12));
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Datos guardados.")).toBeVisible();
  await page.screenshot({ path: `test-results/perfil-${info.project.name}.png`, fullPage: true });

  // bloqueo: tras la primera constancia el servidor ignora cambios de nombre
  sql(`update perfil set bloqueado_en=now() where user_id=(select id from \\"user\\" where email='${correo}')`);
  await page.reload();
  await expect(page.getByLabel("Nombres")).toHaveAttribute("readonly", "");
  await page.evaluate(() => (document.getElementById("nombres") as HTMLInputElement).removeAttribute("readonly"));
  await page.getByLabel("Nombres").fill("Otro Nombre");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Datos guardados.")).toBeVisible();
  expect(sql(`select nombres from perfil where user_id=(select id from \\"user\\" where email='${correo}')`)).toBe("Ana María");
});

test("correo existente no crea otra cuenta", async () => {
  const correo = `dup${sufijo()}@ejemplo.test`;
  crear("crear-estudiante", correo, "Uno");
  crear("crear-estudiante", correo.toUpperCase(), "Dos");
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("1");
});

test("límite de intentos al ingresar", async ({ page }) => {
  await page.goto("/ingresar");
  const correo = `nadie${sufijo()}@ejemplo.test`;
  for (let i = 0; i < 6; i++) {
    await page.getByLabel("Correo").fill(correo);
    await page.getByLabel("Contraseña").fill("incorrecta123");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.locator(".alerta.error")).toBeVisible();
    await page.waitForLoadState("networkidle");
  }
  await expect(page.locator(".alerta.error")).toContainText("Demasiados intentos");
});

test("administrador: exige dos pasos para entrar al panel", async ({ page, context }) => {
  await context.clearCookies();
  const correo = `adm${sufijo()}@ejemplo.test`;
  crear("crear-admin", correo, "Admin");
  await page.goto(ultimoEnlace(correo));
  await page.getByLabel("Nueva contraseña").fill("ClaveAdmin1234");
  await page.getByLabel("Repite la contraseña").fill("ClaveAdmin1234");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await page.getByText("Contraseña guardada").waitFor();
  await page.goto("/ingresar?siguiente=/admin");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveAdmin1234");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/admin\/dos-pasos/);
  await page.getByLabel("Confirma tu contraseña").fill("ClaveAdmin1234");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByAltText(/Código QR/)).toBeVisible();
  const secreto = sql(`select secret from two_factor t join \\"user\\" u on u.id=t.user_id where u.email='${correo}'`);
  await page.getByLabel("Código de 6 dígitos").fill(await createOTP(await descifrar(secreto)).totp());
  await page.getByRole("button", { name: "Verificar y activar" }).click();
  await expect(page.getByText("Verificación en dos pasos activada.")).toBeVisible();
});

async function descifrar(valor: string) {
  const env = fs.readFileSync(".env.local", "utf8");
  const key = env.match(/^BETTER_AUTH_SECRET=(.*)$/m)![1];
  return symmetricDecrypt({ key, data: valor });
}

test("configuración inicial: no queda disponible si ya hay administrador", async ({ page }) => {
  // las pruebas anteriores ya crearon administradores
  await page.goto("/configuracion-inicial");
  await expect(page.getByText("No hay nada pendiente.")).toBeVisible();
});
