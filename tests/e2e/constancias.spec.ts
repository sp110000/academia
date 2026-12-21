import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { estudianteListo, listoParaExamen, documentoNuevo, sql, adminListo } from "./utiles";

test.beforeEach(async ({ context }) => {
  const r = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${r()}.${r()}.${r()}` });
});

async function presentar(page: Page, slug: string, acertar: boolean, nueva = false) {
  await page.goto(`/campus/cursos/${slug}/examen`);
  await page.getByRole("button", { name: nueva ? "Iniciar nueva realización" : /Comenzar examen|Presentar examen|Nuevo intento/ }).click();
  await expect(page.getByRole("button", { name: "Enviar respuestas" })).toBeVisible();
  for (const g of await page.locator("fieldset").all()) await g.getByLabel(acertar ? "Correcta" : "Incorrecta", { exact: true }).check();
  await page.getByRole("button", { name: "Enviar respuestas" }).click();
}

async function consultaPublica(page: Page, doc: string) {
  await page.goto("/consultar-certificados");
  await page.getByLabel("Número de documento").fill(doc);
  await page.getByRole("button", { name: "Consultar" }).click();
  await expect(page.getByRole("button", { name: "Consultar" })).toBeEnabled();
}

test("examen: reprueba, aprueba y la constancia aparece de inmediato, descargable solo por su titular", async ({ page, browser }, info) => {
  const { correo } = await estudianteListo(page);
  const doc = documentoNuevo();
  const c = listoParaExamen(correo, doc);

  await presentar(page, c.slug, false);
  await expect(page.getByRole("heading", { name: "No alcanzaste la nota mínima" })).toBeVisible();
  await expect(page.getByText("Tu nota: 0 %")).toBeVisible();

  await page.getByRole("button", { name: "Nuevo intento" }).click();
  await expect(page.getByRole("button", { name: "Enviar respuestas" })).toBeVisible();
  for (const g of await page.locator("fieldset").all()) await g.getByLabel("Correcta", { exact: true }).check();
  await page.getByRole("button", { name: "Enviar respuestas" }).click();
  await expect(page.getByRole("heading", { name: "¡Aprobaste el examen!" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "¡Tu constancia está lista!" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Descargar PDF" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver e imprimir" })).toBeVisible();
  await page.screenshot({ path: `test-results/aprobado-${info.project.name}.png`, fullPage: true });

  const codigo = sql(`select codigo from constancia where user_id='${c.uid}'`);
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
  expect(sql(`select fecha_realizacion||'|'||version_plantilla from constancia where codigo='${codigo}'`)).toBe(`${hoy}|dorada-v1`);
  expect(sql(`select bloqueado_en is not null from perfil where user_id='${c.uid}'`)).toBe("t");

  const pdf = await page.request.get(`/campus/constancias/${codigo}/pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  const bytes = await pdf.body();
  expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  fs.writeFileSync(`test-results/constancia-${info.project.name}.pdf`, bytes);

  const otro = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.55.${Math.floor(Math.random() * 250)}.9` } })).newPage();
  expect((await otro.request.get(`/campus/constancias/${codigo}/pdf`)).status()).toBe(401);
  await estudianteListo(otro);
  expect((await otro.request.get(`/campus/constancias/${codigo}/pdf`)).status()).toBe(404);

  const correoK = fs.readFileSync(".correos/buzon.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l))
    .filter((m) => m.para === correo && m.asunto.startsWith("Tu constancia")).pop();
  expect(correoK.adjuntos[0].nombre).toBe(`constancia-${codigo}.pdf`);

  await page.goto("/campus/mis-constancias");
  await expect(page.getByText(`Código ${codigo}`)).toBeVisible();
  await page.goto("/campus/perfil");
  await expect(page.getByLabel("Nombres")).toHaveAttribute("readonly", "");

  await page.goto("/consultar-certificados");
  await page.getByLabel("Código de verificación").fill(codigo.toLowerCase().replace("-", ""));
  await page.getByRole("button", { name: "Verificar constancia" }).click();
  await expect(page).toHaveURL(new RegExp(`/verificar/${codigo}$`));
  await expect(page.getByRole("heading", { name: "Constancia de asistencia verificada" })).toBeVisible();
  await expect(page.getByText(`******${doc.slice(-4)}`)).toBeVisible();
  expect(await page.content()).not.toContain(doc);
});

test("consulta pública por cédula: datos mínimos, fecha más reciente, POST, sin resultados, límite", async ({ page, browser }, info) => {
  const { correo } = await estudianteListo(page);
  const doc = documentoNuevo();
  const c = listoParaExamen(correo, doc);
  await presentar(page, c.slug, true);
  await expect(page.getByRole("heading", { name: "¡Aprobaste el examen!" })).toBeVisible();
  const primero = sql(`select codigo from constancia where user_id='${c.uid}'`);
  sql(`update constancia set fecha_realizacion='2020-03-01' where codigo='${primero}'`); // simula realización antigua

  // Actualizar fecha: nueva realización, sin pagar, nueva constancia con la fecha de hoy
  await presentar(page, c.slug, true, true);
  await expect(page.getByRole("heading", { name: "¡Tu constancia está lista!" })).toBeVisible();
  expect(sql(`select count(*) from constancia where user_id='${c.uid}'`)).toBe("2");
  const segundo = sql(`select codigo from constancia where user_id='${c.uid}' and ciclo=2`);

  const v = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.66.${Math.floor(Math.random() * 250)}.7` } })).newPage();
  await consultaPublica(v, doc);
  await expect(v.getByText("Titular: Ana G. R.")).toBeVisible();
  const filas = v.locator("tbody tr");
  await expect(filas).toHaveCount(1);
  await expect(filas.first()).toContainText(segundo);
  await expect(filas.first()).toContainText(c.titulo);
  await expect(filas.first()).toContainText("3 h");
  expect(new URL(v.url()).search).toBe("");
  const html = await v.content();
  for (const prohibido of [correo, "Gómez", doc, primero]) expect(html).not.toContain(prohibido);
  await v.screenshot({ path: `test-results/consulta-${info.project.name}.png`, fullPage: true });
  // la anterior sigue verificable
  await v.goto(`/verificar/${primero}`);
  await expect(v.getByRole("heading", { name: "Constancia de asistencia verificada" })).toBeVisible();
  await expect(v.getByRole("status")).toContainText("Vencida");
  await expect(v.getByText("1 de marzo de 2022")).toBeVisible();

  // registro sin la cédula en claro
  expect(sql(`select count(*) from consulta_publica where documento_hash='${doc}'`)).toBe("0");
  const cabeceras = (await v.request.get("/consultar-certificados")).headers();
  expect(cabeceras["x-robots-tag"]).toContain("noindex");
  expect(cabeceras["cache-control"]).toContain("no-store");

  await consultaPublica(v, "123987456001");
  await expect(v.getByText("No encontramos certificados para este documento")).toBeVisible();
  await consultaPublica(v, doc.slice(0, 6)); // parte del número: no encuentra
  await expect(v.getByText("No encontramos certificados para este documento")).toBeVisible();
  for (let i = 0; i < 8; i++) await consultaPublica(v, `55500${i}`);
  await expect(v.getByText("Has hecho demasiadas consultas")).toBeVisible();
});

test("admin: corrección reemite con la misma fecha y ocultar retira de la consulta", async ({ page, browser }, info) => {
  const est = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.44.${Math.floor(Math.random() * 250)}.3` } })).newPage();
  const { correo } = await estudianteListo(est);
  const doc = documentoNuevo();
  const c = listoParaExamen(correo, doc, "Ana Maria", "Gomez Ruiz");
  await presentar(est, c.slug, true);
  await expect(est.getByRole("heading", { name: "¡Aprobaste el examen!" })).toBeVisible();
  const viejo = sql(`select codigo from constancia where user_id='${c.uid}'`);
  sql(`update constancia set fecha_realizacion='2025-06-15' where codigo='${viejo}'`);

  await est.goto("/campus/perfil");
  await est.getByLabel("Detalle").fill("Mi nombre lleva tilde: Ana María Gómez Ruiz");
  await est.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(est.getByText("Recibimos tu solicitud")).toBeVisible();

  await adminListo(page);
  await page.goto("/admin/solicitudes");
  const bloque = page.locator("details").filter({ hasText: correo });
  await bloque.getByLabel("Nombres").fill("Ana María");
  await bloque.getByLabel("Apellidos").fill("Gómez Ruiz");
  await bloque.getByLabel(/Motivo de la corrección/).fill("Tildes según documento de identidad");
  await bloque.getByRole("button", { name: "Corregir y reemitir constancias" }).click();
  await expect(page.getByText("1 constancia(s) reemitida(s)")).toBeVisible();
  const nuevo = sql(`select codigo from constancia where user_id='${c.uid}' and reemplazada_por_id is null`);
  expect(sql(`select fecha_realizacion||'|'||nombres||'|'||motivo_reemision from constancia where codigo='${nuevo}'`)).toBe("2025-06-15|Ana María|Tildes según documento de identidad");
  await page.goto(`/verificar/${viejo}`);
  await expect(page.getByText(`Constancia de reemplazo: ${nuevo}`)).toBeVisible();

  // ocultar de la consulta pública
  await est.goto("/campus/perfil");
  await est.getByLabel("¿Qué necesitas?").selectOption("ocultar_consulta");
  await est.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(est.getByText("Recibimos tu solicitud")).toBeVisible();
  await page.goto("/admin/solicitudes");
  await page.locator("details").filter({ hasText: correo }).getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByText("Solicitud actualizada.")).toBeVisible();
  await consultaPublica(page, doc);
  await expect(page.getByText("No encontramos certificados para este documento")).toBeVisible();
});
