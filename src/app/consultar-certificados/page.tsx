import { redirect } from "next/navigation";
import { FormularioConsulta } from "./formulario";
export const dynamic = "force-dynamic";
export const metadata = { title: "Consultar certificados", robots: { index: false, follow: false } };

async function verificarCodigo(form: FormData) {
  "use server";
  const codigo = String(form.get("codigo") ?? "").toUpperCase().replace(/[\s-]/g, "");
  if (!/^[A-Z0-9]{10}$/.test(codigo)) redirect("/consultar-certificados?error=codigo");
  redirect(`/verificar/${codigo.slice(0, 5)}-${codigo.slice(5)}`);
}

export default async function Consultar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(process.env.BETTER_AUTH_URL ?? "");
  const porDocumento = local || Boolean(siteKey && process.env.TURNSTILE_SECRET_KEY);
  return (<>
    <h1>Consultar certificados</h1>
    <p>Escanea el QR del diploma o escribe el código que aparece debajo para comprobar su autenticidad y vigencia.</p>
    <form action={verificarCodigo} className="formulario" autoComplete="off">
      <div className="campo">
        <label htmlFor="codigo">Código de verificación</label>
        <input id="codigo" name="codigo" required maxLength={20} placeholder="ABCDE-23456" autoCapitalize="characters" spellCheck={false} />
        <span className="ayuda">Diez letras o números, con o sin guion.</span>
      </div>
      {error === "codigo" && <p className="alerta error" role="alert">Revisa el código de diez caracteres del diploma.</p>}
      <button className="boton">Verificar constancia</button>
    </form>
    {porDocumento && <>
      <h2>Consulta por documento</h2>
      <p>Escribe el número completo para ver la realización más reciente de cada curso.</p>
      <FormularioConsulta siteKey={siteKey} />
    </>}
  </>);
}
