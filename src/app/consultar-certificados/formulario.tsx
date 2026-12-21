"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { vencimiento } from "@/lib/fechas";
import Script from "next/script";
import { consultar, type EstadoConsulta } from "./acciones";

const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const fecha = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return `${d} de ${MESES[m - 1]} de ${a}`; };

export function FormularioConsulta({ siteKey }: { siteKey?: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoConsulta, FormData>(consultar, {});
  const caja = useRef<HTMLDivElement>(null);
  const [cargado, cargar] = useState(false);
  const [listo, validar] = useState(false);
  const [fallo, fallar] = useState(false);

  // Un reto por respuesta, incluso al volver mediante navegación de Next.
  useEffect(() => {
    if (!siteKey || !cargado || !caja.current) return;
    const api = (window as Window & { turnstile?: {
      render: (el: HTMLElement, opciones: Record<string, unknown>) => string;
      remove: (id: string) => void;
    } }).turnstile;
    if (!api) { fallar(true); return; }
    const id = api.render(caja.current, {
      sitekey: siteKey, action: "consulta_documento", language: "es", size: "flexible",
      callback: () => { validar(true); fallar(false); },
      "expired-callback": () => validar(false),
      "error-callback": () => { validar(false); fallar(true); },
    });
    return () => { api.remove(id); validar(false); };
  }, [cargado, siteKey, estado]);
  const r = estado.resultado && !("limite" in estado.resultado) ? estado.resultado : null;
  return (<>
    {siteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => cargar(true)} onError={() => fallar(true)} />}
    <form action={accion} className="formulario" autoComplete="off">
      <div className="campo">
        <label htmlFor="documento">Número de documento</label>
        <input id="documento" name="documento" inputMode="numeric" required pattern="[0-9A-Za-z]{4,20}" />
        <span className="ayuda">Completo, sin puntos ni espacios.</span>
      </div>
      {siteKey && <div ref={caja} />}
      {fallo && <p role="alert">No se pudo completar la verificación. Recarga la página o utiliza el código del diploma.</p>}
      <button className="boton" disabled={pendiente || (!!siteKey && !listo)}>{pendiente ? "Consultando…" : "Consultar"}</button>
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
