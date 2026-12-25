import { test, expect, type Page } from "@playwright/test";
import { cursoPublicado, eventoFirmado, nuevoIdTx, sql, sufijo, ultimoEnlace, estudianteListo } from "./utiles";

test.beforeEach(async ({ context }) => {
  const r = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${r()}.${r()}.${r()}` });
});

const doc = () => String(Date.now()).slice(-10) + String(Math.floor(Math.random() * 90 + 10));

async function llenarCompra(page: Page, correo: string, documento = doc()) {
  await expect(page.locator('input[name="terminos"]')).not.toBeChecked();
  await expect(page.locator('input[name="datos"]')).not.toBeChecked();
  await page.getByLabel("Nombres", { exact: true }).fill("Ana María");
  await page.getByLabel("Apellidos", { exact: true }).fill("Gómez Ruiz");
  await page.getByLabel("Departamento").fill("Antioquia");
  await page.getByLabel("Municipio").fill("Medellín");
  await page.getByLabel("Celular").fill("3001234567");
  await page.getByLabel("Correo", { exact: true }).fill(correo);
  await page.getByLabel("Usar los mismos datos de facturación").check();
  await expect(page.getByLabel("Correo de acceso")).toHaveValue(correo);
  await page.getByLabel("Número de documento (sin puntos)").fill(documento);
  await page.getByLabel("Ciudad de expedición").fill("Medellín");
  await page.locator('input[name="terminos"]').check();
  await page.locator('input[name="datos"]').check();
}

async function comprar(page: Page, slug: string, correo: string, resultado: "Aprobar" | "Rechazar" | "Dejar pendiente", documento?: string) {
  await page.goto(`/cursos/${slug}`);
  await page.getByRole("button", { name: "Comprar" }).click();
  await expect(page).toHaveURL(/\/carrito/);
  await page.getByRole("link", { name: "Continuar con la compra" }).click();
  await llenarCompra(page, correo, documento);
  await page.getByRole("button", { name: /^Pagar/ }).click();
  await expect(page.getByRole("heading", { name: "Pasarela simulada" })).toBeVisible();
  await page.getByRole("button", { name: resultado }).click();
  await page.waitForURL(/\/compra\/resultado/);
  return new URL(page.url()).searchParams.get("ref")!;
}

const matriculas = (correo: string, cursoId: string) =>
  sql(`select count(*) from matricula m join \\"user\\" u on u.id=m.user_id where u.email='${correo}' and m.curso_id='${cursoId}'`);

test("visitante compra: pago aprobado crea cuenta, matrícula y enlace (sin contraseña por correo)", async ({ page }, info) => {
  const c = cursoPublicado(85000);
  const correo = `comp${sufijo()}@ejemplo.test`;
  await page.goto(`/cursos/${c.slug}`);
  await page.getByRole("button", { name: "Comprar" }).click();
  await expect(page.getByText("$ 85.000").first()).toBeVisible();
  await page.screenshot({ path: `test-results/carrito-${info.project.name}.png`, fullPage: true });
  await page.getByRole("link", { name: "Continuar con la compra" }).click();
  await llenarCompra(page, correo);
  await page.screenshot({ path: `test-results/pago-${info.project.name}.png`, fullPage: true });
  await page.getByRole("button", { name: /^Pagar/ }).click();
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible();
  expect(matriculas(correo, c.id)).toBe("1");
  expect(sql(`select nombres||' '||apellidos from perfil p join \\"user\\" u on u.id=p.user_id where u.email='${correo}'`)).toBe("Ana María Gómez Ruiz");
  const orden = sql(`select version_terminos||'|'||version_datos||'|'||(aceptado_en is not null) from orden where referencia='${new URL(page.url()).searchParams.get("ref")}'`);
  expect(orden).toMatch(/^\d{4}-\d\d-\d\d(\.\d)?\|\d{4}-\d\d-\d\d(\.\d)?\|true$/);
  // enlace para definir contraseña, y ningún correo contiene una contraseña
  const enlace = ultimoEnlace(correo);
  expect(enlace).toContain("reset-password");
  await page.goto(enlace);
  await page.getByLabel("Nueva contraseña").fill("ClaveSegura123");
  await page.getByLabel("Repite la contraseña").fill("ClaveSegura123");
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
  await page.getByText("Contraseña guardada").waitFor();
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill("ClaveSegura123");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.getByRole("link", { name: "Mis cursos" }).click();
  await expect(page.getByRole("heading", { name: c.titulo })).toBeVisible();
});

test("pago rechazado no da acceso; pendiente tampoco hasta que se aprueba", async ({ page, request }) => {
  const c = cursoPublicado();
  const correo = `rech${sufijo()}@ejemplo.test`;
  await comprar(page, c.slug, correo, "Rechazar");
  await expect(page.getByRole("heading", { name: "Pago rechazado" })).toBeVisible();
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("0");

  const ref = await comprar(page, c.slug, correo, "Dejar pendiente");
  await expect(page.getByRole("heading", { name: "Pago en proceso" })).toBeVisible();
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("0");
  const r = await request.post("/api/pagos/wompi", { data: eventoFirmado({ id: nuevoIdTx(), status: "APPROVED", reference: ref, amount_in_cents: c.precio * 100 }) });
  expect((await r.json()).resultado).toBe("aprobada");
  expect(matriculas(correo, c.id)).toBe("1");
});

test("avisos: firma inválida, monto distinto, duplicado y reversión", async ({ page, request }) => {
  const c = cursoPublicado(40000);
  const correo = `aviso${sufijo()}@ejemplo.test`;
  const ref = await comprar(page, c.slug, correo, "Dejar pendiente");
  const id = nuevoIdTx();

  const falsa = eventoFirmado({ id, status: "APPROVED", reference: ref, amount_in_cents: 4000000 }, "secreto-equivocado");
  expect((await request.post("/api/pagos/wompi", { data: falsa })).status()).toBe(401);

  const monto = await request.post("/api/pagos/wompi", { data: eventoFirmado({ id: nuevoIdTx(), status: "APPROVED", reference: ref, amount_in_cents: 100 }) });
  expect((await monto.json()).resultado).toBe("monto_invalido");
  const moneda = await request.post("/api/pagos/wompi", { data: eventoFirmado({ id: nuevoIdTx(), status: "APPROVED", reference: ref, amount_in_cents: 4000000, currency: "USD" }) });
  expect((await moneda.json()).resultado).toBe("monto_invalido");
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("0");

  const bueno = eventoFirmado({ id, status: "APPROVED", reference: ref, amount_in_cents: 4000000 });
  const [a, b] = await Promise.all([request.post("/api/pagos/wompi", { data: bueno }), request.post("/api/pagos/wompi", { data: bueno })]);
  const res = [(await a.json()).resultado, (await b.json()).resultado].sort();
  expect(res).toEqual(["aprobada", "duplicado"]);
  // mismo pago aprobado otra vez con otra huella (p. ej. reenvío tras consulta): no duplica
  await request.post("/api/pagos/wompi", { data: eventoFirmado({ id: nuevoIdTx(), status: "APPROVED", reference: ref, amount_in_cents: 4000000 }) });
  expect(matriculas(correo, c.id)).toBe("1");
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("1");

  const rev = await request.post("/api/pagos/wompi", { data: eventoFirmado({ id, status: "VOIDED", reference: ref, amount_in_cents: 4000000 }) });
  expect((await rev.json()).resultado).toBe("anulada");
  expect(matriculas(correo, c.id)).toBe("0");
  expect(sql(`select estado from orden where referencia='${ref}'`)).toBe("anulada");
});

test("correo existente: el curso se agrega a la misma cuenta", async ({ page, browser }, info) => {
  const est = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.77.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` } })).newPage();
  const { correo } = await estudianteListo(est);
  const c = cursoPublicado();
  await comprar(page, c.slug, correo, "Aprobar");
  await expect(page.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible();
  expect(sql(`select count(*) from \\"user\\" where email='${correo}'`)).toBe("1");
  expect(matriculas(correo, c.id)).toBe("1");
  // el estudiante ve el aviso si intenta comprar otra vez el mismo curso
  await est.goto(`/cursos/${c.slug}`);
  await expect(est.getByRole("link", { name: "Continuar" })).toBeVisible();
  await est.goto("/campus");
  await expect(est.locator("article").filter({ hasText: c.titulo }).getByRole("link", { name: "Continuar" })).toBeVisible();
});

test("ventas exportables a CSV solo para administrador", async ({ request }) => {
  expect((await request.get("/admin/ventas/csv")).status()).toBe(403);
});
