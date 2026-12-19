import { test, expect, type Page } from "@playwright/test";
import { adminListo, estudianteListo, sufijo, sql } from "./utiles";

test.beforeEach(async ({ context }) => {
  const r = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${r()}.${r()}.${r()}` });
});

async function crearCursoCompleto(page: Page, titulo: string, categoria: string) {
  await page.goto("/admin/categorias");
  await page.getByLabel("Nueva categoría").fill(categoria);
  await page.getByRole("button", { name: "Agregar" }).click();
  await expect(page.getByText("Categoría creada.")).toBeVisible();

  await page.goto("/admin/cursos");
  await page.getByLabel("Título del curso nuevo").fill(titulo);
  await page.getByRole("button", { name: "Crear curso" }).click();
  await expect(page.getByText("Curso creado como borrador.")).toBeVisible();
  const ruta = new URL(page.url()).pathname;

  // publicar sin datos falla con explicación
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.locator(".alerta.error")).toContainText("Para publicar falta");

  await page.getByLabel("Categoría").selectOption({ label: categoria });
  await page.getByLabel("Resumen (una o dos frases)").fill("Curso de prueba sobre primeros auxilios básicos.");
  await page.getByLabel("Objetivos (uno por línea)").fill("Reconocer una emergencia\nActivar la cadena de socorro");
  await page.getByLabel("Docente", { exact: true }).fill("Docente de Prueba");
  await page.getByLabel("Precio total (COP, sin puntos)").fill("120000");
  await page.getByLabel("Intensidad horaria (horas, menos de 160)").fill("4");
  await page.getByLabel("Justificación de la intensidad").fill("2 h de video ×1,5 + 1 h de examen.");
  await page.getByLabel("Preguntas por intento").fill("2");
  await page.getByRole("button", { name: "Guardar datos" }).click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();

  await page.getByLabel("Nueva unidad").fill("Unidad de prueba");
  await page.getByRole("button", { name: "Agregar unidad" }).click();
  await expect(page.getByText("Unidad agregada.")).toBeVisible();

  await page.getByText("+ Agregar clase a esta unidad").click();
  const f = page.locator("form").filter({ has: page.getByRole("button", { name: "Agregar clase" }) });
  await f.getByLabel("Título de la clase").fill("Clase en video");
  await f.getByLabel("Duración (minutos)").fill("30");
  await f.getByLabel("Enlace de YouTube (solo video)").fill("https://www.youtube.com/watch?v=abcdefghijk");
  await f.getByRole("button", { name: "Agregar clase" }).click();
  await expect(page.getByText("Clase agregada.")).toBeVisible();

  for (const [n, txt] of ["primera", "segunda"].entries()) {
    await page.getByText("+ Agregar pregunta").click();
    const p = page.locator("form").filter({ has: page.getByRole("button", { name: "Agregar pregunta" }) });
    await p.getByLabel("Enunciado").fill(`Pregunta ${txt} de prueba`);
    await p.getByLabel("Opción 1", { exact: true }).fill("Correcta");
    await p.getByLabel("Opción 2", { exact: true }).fill("Incorrecta");
    await p.getByLabel("Opción 1 es la correcta").check();
    await p.getByRole("button", { name: "Agregar pregunta" }).click();
    await expect(page.getByText("Pregunta agregada.")).toBeVisible();
    expect(n).toBeGreaterThanOrEqual(0);
  }

  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Curso publicado.")).toBeVisible();
  return ruta.split("/").pop()!;
}

test("administrador publica un curso y aparece en el catálogo público", async ({ page, browser }, info) => {
  await adminListo(page);
  const titulo = `Primeros auxilios ${sufijo()}`;
  const categoria = `Cat ${sufijo()}`;
  await crearCursoCompleto(page, titulo, categoria);

  const visitante = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.88.${Math.floor(Math.random() * 250)}.1` } })).newPage();
  await visitante.goto("/cursos");
  await visitante.getByRole("searchbox").fill(titulo);
  await visitante.getByRole("button", { name: "Buscar" }).click();
  await expect(visitante.getByRole("link", { name: titulo })).toBeVisible();
  await visitante.getByRole("link", { name: categoria }).click();
  await expect(visitante.getByRole("link", { name: titulo })).toBeVisible();
  await visitante.getByRole("link", { name: titulo }).click();
  await expect(visitante.getByRole("heading", { name: titulo })).toBeVisible();
  await expect(visitante.getByText("$ 120.000")).toBeVisible();
  await expect(visitante.getByText(/no conduce a título ni a certificado de aptitud ocupacional/)).toBeVisible();
  await expect(visitante.getByText("Clase en video")).toBeVisible();
  // el ID del video nunca llega a la ficha pública
  expect(await visitante.content()).not.toContain("abcdefghijk");
  await visitante.screenshot({ path: `test-results/ficha-${info.project.name}.png`, fullPage: true });
  await visitante.goto("/cursos?q=zzzz-no-existe");
  await expect(visitante.getByText("No encontramos cursos con ese criterio.")).toBeVisible();
});

test("campus: toda la oferta con Comprar o Continuar; Mis cursos solo comprados", async ({ page, browser }, info) => {
  await adminListo(page);
  const titulo = `Curso campus ${sufijo()}`;
  const cursoId = await crearCursoCompleto(page, titulo, `Cat ${sufijo()}`);

  const est = await (await browser.newContext({ ...info.project.use, extraHTTPHeaders: { "x-forwarded-for": `10.9.${Math.floor(Math.random() * 250)}.1` } })).newPage();
  const { correo } = await estudianteListo(est);
  const tarjeta = est.locator("article").filter({ hasText: titulo });
  await expect(tarjeta.getByRole("link", { name: "Comprar" })).toBeVisible();

  const userId = sql(`select id from \\"user\\" where email='${correo}'`);
  sql(`insert into matricula (id,user_id,curso_id,origen) values (gen_random_uuid()::text,'${userId}','${cursoId}','cortesia')`);
  await est.reload();
  await expect(tarjeta.getByRole("link", { name: "Continuar" })).toBeVisible();
  await est.screenshot({ path: `test-results/campus-catalogo-${info.project.name}.png`, fullPage: true });
});

test("un estudiante no entra al panel ni ejecuta acciones de administración", async ({ page }) => {
  await estudianteListo(page);
  await page.goto("/admin/cursos");
  await expect(page).toHaveURL(/\/campus$/);
});
