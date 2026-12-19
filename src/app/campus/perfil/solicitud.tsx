"use client";
import { useActionState } from "react";
import { crearSolicitud, type EstadoSolicitud } from "./acciones";

export function FormularioSolicitud({ oculto }: { oculto: boolean }) {
  const [estado, accion, pendiente] = useActionState<EstadoSolicitud, FormData>(crearSolicitud, {});
  if (estado.ok) return <p className="alerta ok" role="status">Recibimos tu solicitud. Te responderemos por correo.</p>;
  return (
    <form action={accion} className="formulario">
      {estado.error && <p role="alert" className="alerta error">{estado.error}</p>}
      <div className="campo"><label htmlFor="tipo">¿Qué necesitas?</label>
        <select id="tipo" name="tipo" defaultValue="correccion">
          <option value="correccion">Corregir un dato de mi constancia</option>
          {oculto ? <option value="mostrar_consulta">Volver a aparecer en la consulta pública</option>
            : <option value="ocultar_consulta">No aparecer en la consulta pública por documento</option>}
        </select></div>
      <div className="campo"><label htmlFor="detalle">Detalle</label><textarea id="detalle" name="detalle" maxLength={2000} /></div>
      <button className="boton secundario" disabled={pendiente}>Enviar solicitud</button>
    </form>
  );
}
