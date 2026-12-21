import { afterEach, expect, it, vi } from "vitest";
import { configuracionCaptcha, verificarCaptcha } from "../src/lib/turnstile";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("mantiene cerrada la consulta pública si faltan claves o son de prueba", async () => {
  vi.stubEnv("NETLIFY", "true");
  vi.stubEnv("BETTER_AUTH_URL", "http://localhost:3000");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  expect(await verificarCaptcha("", "desconocida")).toBe(false);
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "1x" + "0".repeat(20) + "AA");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "ejemplo");
  expect(configuracionCaptcha().activo).toBe(false);
});

it("valida el dominio, la acción y la respuesta de Siteverify", async () => {
  vi.stubEnv("NETLIFY", "true");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "sitio");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "ejemplo");
  const correcto = { success: true, hostname: "academia.historiasclinicas.net", action: "consulta_documento" };
  const post = vi.fn();
  vi.stubGlobal("fetch", post);
  expect(await verificarCaptcha("", "desconocida")).toBe(false);
  expect(post).not.toHaveBeenCalled();
  for (const dato of [{ hostname: "otro.example" }, { action: "otra" }, { success: false }, { metadata: { result_with_testing_key: true } }]) {
    post.mockResolvedValueOnce(Response.json({ ...correcto, ...dato }));
    expect(await verificarCaptcha("token", "desconocida")).toBe(false);
  }
  post.mockResolvedValueOnce(Response.json(correcto));
  expect(await verificarCaptcha("token", "desconocida")).toBe(true);
  post.mockRejectedValueOnce(new Error("Sin red"));
  expect(await verificarCaptcha("token", "desconocida")).toBe(false);
});
