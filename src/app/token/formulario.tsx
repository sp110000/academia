"use client";
import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { comprarToken, type EstadoToken } from "./acciones";

export function FormularioToken({ equipo, total }: { equipo: string; total: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoToken, FormData>(comprarToken, {});
  const celular = useRef<HTMLInputElement>(null);
  // La app manda el celular tras «#»: así no llega a los registros del servidor.
  useEffect(() => {
    const c = /^#c=(3\d{9}|\+\d{8,15})$/.exec(location.hash)?.[1];
    if (c && celular.current && !celular.current.value) celular.current.value = c;
  }, []);
  return (
    <form action={accion} className="formulario ancho">
      {estado.error && <p role="alert" className="alerta error">{estado.error}</p>}
      <input type="hidden" name="equipo" value={equipo} />
      <div className="campo"><label htmlFor="correo">Correo (te llega una copia del token)</label>
        <input id="correo" name="correo" type="email" autoComplete="email" required /></div>
      <div className="campo"><label htmlFor="celular">Celular</label>
        <input id="celular" name="celular" type="tel" autoComplete="tel" required ref={celular} /></div>
      <label className="fila" style={{ alignItems: "flex-start" }}><input type="checkbox" name="terminos" required style={{ marginTop: 5 }} />
        <span>Acepto los <Link href="/politicas#token" target="_blank">términos y condiciones</Link>. Pido que el token se entregue y active de inmediato, y acepto que <strong>después de activarlo no hay devolución por cambio de opinión</strong>.</span></label>
      <label className="fila" style={{ alignItems: "flex-start" }}><input type="checkbox" name="datos" required style={{ marginTop: 5 }} />
        <span>Autorizo el <Link href="/politicas#datos" target="_blank">tratamiento de mis datos personales</Link> para entregarme el token.</span></label>
      <button className="boton" disabled={pendiente}>{pendiente ? "Redirigiendo al pago…" : `Pagar ${total}`}</button>
      <p className="ayuda">Pagarás en Wompi (Bancolombia). No guardamos datos de tarjetas.</p>
    </form>
  );
}
