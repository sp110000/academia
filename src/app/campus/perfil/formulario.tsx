"use client";
import { useActionState } from "react";
import { guardarPerfil, type EstadoPerfil } from "./acciones";
import { TIPOS_DOCUMENTO } from "@/lib/perfil";

type P = { nombres: string; apellidos: string; tipoDocumento: string; numeroDocumento: string; ciudadExpedicion: string; whatsapp: string };

export function FormularioPerfil({ perfil, bloqueado, correo }: { perfil: P; bloqueado: boolean; correo: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoPerfil, FormData>(guardarPerfil, {});
  return (
    <form action={accion} className="formulario">
      {estado.ok && <p role="status" className="alerta ok">Datos guardados.</p>}
      {estado.error && <p role="alert" className="alerta error">{estado.error}</p>}
      {bloqueado && <p className="ayuda">Tu nombre y documento ya aparecen en una constancia. Para corregirlos, envía una solicitud.</p>}
      <div className="campo"><label htmlFor="correo">Correo de acceso</label><input id="correo" value={correo} readOnly /></div>
      <div className="campo"><label htmlFor="nombres">Nombres</label>
        <input id="nombres" name="nombres" defaultValue={perfil.nombres} readOnly={bloqueado} required autoComplete="given-name" /></div>
      <div className="campo"><label htmlFor="apellidos">Apellidos</label>
        <input id="apellidos" name="apellidos" defaultValue={perfil.apellidos} readOnly={bloqueado} required autoComplete="family-name" /></div>
      <div className="campo"><label htmlFor="tipoDocumento">Tipo de documento</label>
        <select id="tipoDocumento" name="tipoDocumento" defaultValue={perfil.tipoDocumento || "CC"} disabled={bloqueado}>
          {Object.entries(TIPOS_DOCUMENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></div>
      <div className="campo"><label htmlFor="numeroDocumento">Número de documento</label>
        <input id="numeroDocumento" name="numeroDocumento" defaultValue={perfil.numeroDocumento} readOnly={bloqueado} required inputMode="text" />
        <span className="ayuda">Sin puntos ni espacios.</span></div>
      <div className="campo"><label htmlFor="ciudadExpedicion">Ciudad de expedición</label>
        <input id="ciudadExpedicion" name="ciudadExpedicion" defaultValue={perfil.ciudadExpedicion} /></div>
      <div className="campo"><label htmlFor="whatsapp">WhatsApp</label>
        <input id="whatsapp" name="whatsapp" type="tel" defaultValue={perfil.whatsapp} autoComplete="tel" /></div>
      <button className="boton" disabled={pendiente}>{pendiente ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}
