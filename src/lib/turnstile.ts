/** Solo un servidor local sin claves puede omitir el reto en desarrollo y pruebas. */
export function configuracionCaptcha() {
  const local = !process.env.NETLIFY && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(process.env.BETTER_AUTH_URL ?? "");
  const sitio = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secreto = process.env.TURNSTILE_SECRET_KEY?.trim();
  const sinReto = local && !sitio && !secreto;
  const prueba = (clave: string) => /^[123]x0{18,}/.test(clave);
  const activo = !!(sitio && secreto && (local || (!prueba(sitio) && !prueba(secreto))));
  return { local, sinReto, activo, sitio, secreto };
}

export async function verificarCaptcha(token: string, ip: string) {
  const { local, sinReto, activo, secreto } = configuracionCaptcha();
  if (sinReto) return true;
  if (!activo || !secreto || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret: secreto, response: token });
  if (ip !== "desconocida") body.set("remoteip", ip);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body, cache: "no-store", signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return false;
    const j = await r.json();
    if (j?.success !== true) return false;
    if (j.metadata?.result_with_testing_key) return local;
    const dominio = local ? new URL(process.env.BETTER_AUTH_URL!).hostname : "academia.historiasclinicas.net";
    return j.hostname === dominio && j.action === "consulta_documento";
  } catch {
    return false;
  }
}
