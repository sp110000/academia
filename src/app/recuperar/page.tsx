"use client";
import { useState } from "react";
import { authCliente } from "@/lib/auth-cliente";

export default function Recuperar() {
  const [estado, setEstado] = useState<"" | "enviado" | "limite">("");
  return (<>
    <h1>Recuperar contraseña</h1>
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const correo = String(new FormData(e.currentTarget).get("correo"));
      const { error } = await authCliente.requestPasswordReset({ email: correo, redirectTo: "/restablecer" });
      setEstado(error?.status === 429 ? "limite" : "enviado");
    }}>
      {estado === "enviado" && <p role="status" className="alerta ok">Si el correo está registrado, te enviamos un enlace para restablecer la contraseña.</p>}
      {estado === "limite" && <p role="alert" className="alerta error">Demasiadas solicitudes. Espera unos minutos.</p>}
      <div className="campo"><label htmlFor="correo">Correo de acceso</label>
        <input id="correo" name="correo" type="email" autoComplete="email" required /></div>
      <button className="boton">Enviar enlace</button>
    </form>
  </>);
}
