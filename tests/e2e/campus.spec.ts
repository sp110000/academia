import { test, expect } from "@playwright/test";
import { cursoConClases, estudianteListo, matricular, sql } from "./utiles";

test.beforeEach(async ({ context }) => {
  const r = () => Math.floor(Math.random() * 250) + 1;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${r()}.${r()}.${r()}` });
});

test("sin matrícula el servidor niega la clase y el registro de avance aunque se conozca la URL", async ({ page }) => {
  const c = cursoConClases();
  await estudianteListo(page);
  const r = await page.goto(`/campus/cursos/${c.slug}/clase/${c.texto}`);
  expect(r?.status()).toBe(404);
  expect(await page.content()).not.toContain("Contenido de la clase de texto.");
  const api = await page.request.post("/api/progreso", { data: { claseId: c.texto, completar: true } });
  expect(api.status()).toBe(403);
  // sin sesión
  const anon = await page.context().request.fetch("/api/progreso", { method: "POST", data: { claseId: c.texto }, headers: { cookie: "" } });
  expect([401, 403]).toContain(anon.status());
});

test("avance: video al 90 % de tramos vistos, texto y PDF al marcar; retoma posición; porcentaje", async ({ page }, info) => {
  const c = cursoConClases();
  const { correo } = await estudianteListo(page);
  matricular(correo, c.id);

  await page.goto(`/campus/cursos/${c.slug}`);
  await expect(page).toHaveURL(new RegExp(`/clase/${c.video}$`));
  await expect(page.getByRole("navigation", { name: "Índice del curso" })).toContainText("Unidad 1. Unidad uno");
  await expect(page.getByText(/ver al menos el 90 %/)).toBeVisible();
  await page.screenshot({ path: `test-results/clase-${info.project.name}.png`, fullPage: true });

  const enviar = (d: object) => page.request.post("/api/progreso", { data: { claseId: c.video, ...d } });
  // duración inventada muy corta (5 s frente a 1 min registrado) no sirve para completar
  expect((await (await enviar({ tramos: [0], duracion: 5, posicion: 5 })).json()).completa).toBe(false);
  // 60 s = 12 tramos; 6 vistos = 50 %
  let j = await (await enviar({ tramos: [0, 1, 2, 3, 4, 5], duracion: 60, posicion: 30 })).json();
  expect(j.completa).toBe(false);
  expect(j.porcentajeVisto).toBe(50);
  await page.reload();
  await expect(page.getByText("Retomamos donde quedaste.")).toBeVisible();
  j = await (await enviar({ tramos: [6, 7, 8, 9, 10], duracion: 60, posicion: 55 })).json();
  expect(j.completa).toBe(true); // 11/12 ≈ 92 %

  await page.goto(`/campus/cursos/${c.slug}/clase/${c.video}`);
  await page.getByRole("link", { name: "Siguiente →" }).click();
  await expect(page.getByText("Contenido de la clase de texto.")).toBeVisible();
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  await expect(page.getByText("Clase completada ✓")).toBeVisible();
  await page.getByRole("link", { name: "Siguiente →" }).click();
  await expect(page.getByRole("link", { name: "Abrir el PDF de la clase" })).toBeVisible();
  await expect(page.getByText("El examen final se habilita al completar todas las clases.")).toBeVisible();
  await page.getByRole("link", { name: "← Anterior" }).click();
  await expect(page).toHaveURL(new RegExp(`/clase/${c.texto}$`));

  await page.goto("/campus/mis-cursos");
  await expect(page.getByText("Avance: 67 %")).toBeVisible();
  await page.goto(`/campus/cursos/${c.slug}/clase/${c.pdf}`);
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  await expect(page.getByRole("link", { name: "Presentar examen final" })).toBeVisible();
  await page.goto("/campus/mis-cursos");
  await expect(page.getByText("Avance: 100 %")).toBeVisible();
  expect(sql(`select count(*) from progreso_clase p join \\"user\\" u on u.id=p.user_id where u.email='${correo}' and completada_en is not null`)).toBe("3");
});

test("la página de clase no falla al navegar entre clases (sin errores en el navegador)", async ({ page }) => {
  const c = cursoConClases();
  const { correo } = await estudianteListo(page);
  matricular(correo, c.id);
  const errores: string[] = [];
  // Solo los de nuestra página: «pageerror» también trae los internos del marco de YouTube, ajenos a la academia.
  await page.exposeFunction("anotarError", (m: string) => { errores.push(m); });
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const anotar = (window as unknown as { anotarError: (m: string) => void }).anotarError;
    addEventListener("error", (e) => { if (e.message) anotar(`${e.message} @ ${e.filename}:${e.lineno}`); });
    addEventListener("unhandledrejection", (e) => anotar(`${e.reason?.message ?? e.reason} @ promesa`));
  });
  page.on("pageerror", (e) => console.log("pageerror (cualquier marco):", e.name, e.message));
  await page.goto(`/campus/cursos/${c.slug}/clase/${c.video}`);
  await page.waitForTimeout(1500);
  await page.getByRole("link", { name: "Siguiente →" }).click();
  await expect(page.getByText("Contenido de la clase de texto.")).toBeVisible();
  await page.getByRole("link", { name: "← Anterior" }).click();
  await expect(page.getByText(/ver al menos el 90 %/)).toBeVisible();
  if (errores.length) console.log("ERRORES", errores);
  expect(errores).toEqual([]);
});
