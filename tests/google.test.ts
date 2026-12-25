import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GET, POST } from "../src/app/api/google/route";

const pedir = (cuerpo: unknown, origen = "https://www.historiasclinicas.net") =>
  POST(new Request("https://academia.historiasclinicas.net/api/google", { method: "POST", headers: { origin: origen }, body: JSON.stringify(cuerpo) }));

beforeEach(() => { vi.stubEnv("GOOGLE_CLIENT_ID", "id-publico"); vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-x"); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("sin configurar lo dice, y nunca muestra el secreto", async () => {
  const listo = await GET().text();
  expect(JSON.parse(listo)).toEqual({ cliente: "id-publico" });
  expect(listo).not.toContain("secreto-x");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "");
  expect(await GET().json()).toEqual({ cliente: null });
  expect((await pedir({ renovar: "r" })).status).toBe(503);
});

test("solo la app puede canjear, con PKCE y el regreso fijo", async () => {
  const google = vi.fn<(u: string, o: { body: URLSearchParams }) => Promise<Response>>(async () => Response.json({ access_token: "a", expires_in: 3599, refresh_token: "r", scope: "s" }));
  vi.stubGlobal("fetch", google);
  const v = "v".repeat(43);
  expect((await pedir({ codigo: "c", verificador: v }, "https://otro.com")).status).toBe(403);
  expect((await pedir({ codigo: "c" })).status).toBe(400);
  expect((await pedir({ codigo: "c", verificador: v, redirect_uri: "https://otro.com" })).status).toBe(400);
  expect(google).not.toHaveBeenCalled();
  const r = await pedir({ codigo: "c", verificador: v });
  expect(await r.json()).toEqual({ acceso: "a", segundos: 3599, renovar: "r", permisos: "s" });
  const enviado = google.mock.calls[0]![1].body;
  expect(enviado.get("redirect_uri")).toBe("https://www.historiasclinicas.net/google.html");
  expect(enviado.get("code_verifier")).toBe(v);
});

test("permiso quitado: pide conectar de nuevo", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: "invalid_grant" }, { status: 400 }));
  const r = await pedir({ renovar: "viejo" });
  expect([r.status, await r.json()]).toEqual([401, { error: "reconectar" }]);
});
