import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { createPrivateKey, createPublicKey, randomBytes, verify } from "node:crypto";
import { eventoFirmado, nuevoIdTx, sql, sufijo } from "./utiles";

// Necesita TOKEN_PRECIO_COP=60000 y TOKEN_LLAVE_PRIVADA de prueba en .env.local (la CI los pone).
const env = (k: string) => fs.readFileSync(".env.local", "utf8").match(new RegExp(`^${k}=(.*)$`, "m"))![1];
const nuevoEquipo = () => randomBytes(8).toString("hex");
const referencia = (equipo: string) => sql(`select referencia from orden_token where equipo='${equipo}' order by creado_en desc limit 1`);
const valido = (token: string, equipo: string) => {
  const privada = createPrivateKey({ key: Buffer.from(env("TOKEN_LLAVE_PRIVADA"), "hex"), format: "der", type: "pkcs8" });
  return verify(null, Buffer.from(`historiasclinicas.net/acceso/1/${equipo}`), createPublicKey(privada), Buffer.from(token, "hex"));
};

async function comprar(page: Page, equipo: string, resultado: string) {
  const correo = `tok${sufijo()}@ejemplo.test`;
  await page.goto(`/token?equipo=${equipo}#c=3001234567`);
  await expect(page.getByLabel("Celular")).toHaveValue("3001234567");
  await page.getByLabel(/^Correo/).fill(correo);
  await page.locator('input[name="terminos"]').check();
  await page.locator('input[name="datos"]').check();
  await page.getByRole("button", { name: /^Pagar \$/ }).click();
  await page.getByRole("button", { name: resultado }).click();
  return correo;
}

test.beforeEach(async ({ page }) => {
  await page.route("https://www.historiasclinicas.net/**", (r) => r.fulfill({ body: "app" }));
});

test("pago aprobado: vuelve a la app con el token firmado y deja copia en el correo", async ({ page }) => {
  const equipo = nuevoEquipo();
  const correo = await comprar(page, equipo, "Aprobar");
  await expect(page.getByRole("heading", { name: "¡Pago aprobado!" })).toBeVisible();
  await page.waitForURL(/www\.historiasclinicas\.net\/\?token=/);
  const token = new URL(page.url()).searchParams.get("token")!;
  expect(valido(token, equipo)).toBe(true);
  const enviado = fs.readFileSync(".correos/buzon.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((l) => l.para === correo);
  expect(enviado).toHaveLength(1);
  expect(enviado[0].texto).toContain(token);
  // Se cayó internet al volver: el token sigue ahí y no se cobra otra vez.
  await page.goto(`/token?equipo=${equipo}`);
  await expect(page.getByTestId("token")).toHaveText(token);
  expect(sql(`select count(*) from orden_token where equipo='${equipo}'`)).toBe("1");
});

test("pendiente: sin token hasta un aviso auténtico, del monto exacto y una sola vez", async ({ page, request }) => {
  const equipo = nuevoEquipo();
  await comprar(page, equipo, "Dejar pendiente");
  await expect(page.getByRole("heading", { name: "Pago en proceso" })).toBeVisible();
  await expect(page.getByTestId("token")).toHaveCount(0);
  const reference = referencia(equipo);
  const avisar = async (d: object, secreto?: string) => {
    const r = await request.post("/api/pagos/wompi", { data: eventoFirmado({ id: nuevoIdTx(), status: "APPROVED", reference, amount_in_cents: 6000000, ...d }, secreto) });
    return r.status() === 200 ? (await r.json()).resultado : r.status();
  };
  expect(await avisar({}, "otro-secreto")).toBe(401);
  expect(await avisar({ amount_in_cents: 100 })).toBe("monto_invalido");
  expect(await avisar({ currency: "USD" })).toBe("monto_invalido");
  expect(await avisar({ reference: "HCT-NO-EXISTE" })).toBe("desconocida");
  const id = nuevoIdTx();
  expect((await Promise.all([avisar({ id }), avisar({ id })])).sort()).toEqual(["aprobada", "duplicado"]);
  expect(await avisar({ status: "DECLINED" })).toBe("ignorado");
  // La página abierta se entera sola.
  await page.waitForURL(/www\.historiasclinicas\.net\/\?token=/, { timeout: 15000 });
  expect(await avisar({ id, status: "VOIDED" })).toBe("anulada");
  await page.goto(`/token/resultado?equipo=${equipo}`);
  await expect(page.getByText("anulado o reversado")).toBeVisible();
});

test("rechazado: se puede intentar de nuevo; equipo no válido no compra", async ({ page }) => {
  const equipo = nuevoEquipo();
  await comprar(page, equipo, "Rechazar");
  await page.getByRole("link", { name: "Intentar de nuevo" }).click();
  await expect(page.getByRole("button", { name: /^Pagar \$/ })).toBeVisible();
  await page.goto("/token?equipo=x");
  await expect(page.getByText("Para comprarlo, entra a")).toBeVisible();
});

test("precio: equivalente en la moneda del país, con opción de cambiarla", async ({ browser }, info) => {
  // La CI fija las tasas con TASAS_URL: 1 COP = 0,0003 USD, 0,005 MXN y 0,00025 EUR.
  const abrir = async (extraHTTPHeaders: Record<string, string>) =>
    (await browser.newContext({ ...info.project.use, locale: undefined, extraHTTPHeaders })).newPage();
  const geo = (code: string) => ({ "x-nf-geo": Buffer.from(JSON.stringify({ country: { code } })).toString("base64") });
  const mx = await abrir(geo("MX"));
  await mx.goto("/token#c=+525512345678");
  await expect(mx.getByText("$ 60.000 COP")).toBeVisible();
  await expect(mx.getByTestId("equivalencia")).toContainText(/MXN\s300,00/);
  await expect(mx.getByText("Activa el navegador desde el que compras")).toBeVisible();
  await expect(mx.getByText("2 salarios mínimos")).toBeVisible();
  await mx.screenshot({ path: `test-results/token-${info.project.name}.png`, fullPage: true });
  await mx.getByLabel("Ver el precio en").selectOption("EUR");
  await expect(mx.getByTestId("equivalencia")).toContainText(/EUR\s15,00/);
  await expect(mx).toHaveURL(/moneda=EUR#c=\+525512345678$/);
  const es = await abrir({ "accept-language": "es-ES,es;q=0.9" });
  await es.goto("/token");
  await expect(es.getByTestId("equivalencia")).toContainText("EUR");
  const co = await abrir(geo("CO"));
  await co.goto("/token");
  await expect(co.getByText("$ 60.000 COP")).toBeVisible();
  await expect(co.getByTestId("equivalencia")).toHaveCount(0);
});
