"use client";
import { useActionState, useEffect } from "react";
import { vencimiento } from "@/lib/fechas";
import Script from "next/script";
import { consultar, type EstadoConsulta } from "./acciones";

const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const fecha = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };

export function FormularioConsulta({ siteKey }: { siteKey?: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoConsulta, FormData>(consultar, {});
  // Tras cada consulta se renueva el captcha (cada token sirve una vez).
  useEffect(() => { (window as unknown as { turnstile?: { reset(): void } }).turnstile?.reset(); }, [estado]);
  const r = estado.resultado && !("limite" in estado.resultado) ? estado.resultado : null;
  return (<>
    {siteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
    <form action={accion} className="formulario" autoComplete="off">
      <div className="campo">
        <label htmlFor="documento">Número de documento</label>
        <input id="documento" name="documento" inputMode="numeric" required pattern="[0-9A-Za-z]{4,20}" />
        <span className="ayuda">Completo, sin puntos ni espacios.</span>
      </div>
      {siteKey && <div className="cf-turnstile" data-sitekey={siteKey} data-language="es" />}
      <button className="boton" disabled={pendiente}>{pendiente ? "Consultando…" : "Consultar"}</button>
    </form>
    <div aria-live="polite" style={{ marginTop: 20 }}>
      {estado.error && <p role="alert" className="alerta error">{estado.error}</p>}
      {r && r.filas.length === 0 && <p className="alerta">No encontramos certificados para este documento.</p>}
      {r && r.filas.length > 0 && (<>
        <p>Titular: <strong>{r.titular}</strong></p>
        <div style={{ overflowX: "auto" }}><table className="tabla">
          <thead><tr><th>Curso</th><th>Intensidad</th><th>Última fecha de realización</th><th>Vencimiento</th><th>Código de verificación</th></tr></thead>
          <tbody>{r.filas.map((f) => (
            <tr key={f.codigo}><td>{f.curso}</td><td>{f.intensidadHoras} h</td><td>{fecha(f.fechaRealizacion)}</td><td>{fecha(vencimiento(f.fechaRealizacion))}</td><td><a href={`/verificar/${f.codigo}`}>{f.codigo}</a></td></tr>
          ))}</tbody>
        </table></div>
      </>)}
    </div>
  </>);
}
