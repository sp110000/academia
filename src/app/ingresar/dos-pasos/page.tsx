"use client";
import { useState } from "react";
import { authCliente } from "@/lib/auth-cliente";

export default function DosPasos() {
  const [error, setError] = useState("");
  return (<>
    <h1>Verificación en dos pasos</h1>
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const codigo = String(new FormData(e.currentTarget).get("codigo"));
      const { error } = await authCliente.twoFactor.verifyTotp({ code: codigo });
      if (error) { setError(error.status === 429 ? "Demasiados intentos. Espera unos minutos." : "Código incorrecto."); return; }
      window.location.href = "/admin";
    }}>
      {error && <p role="alert" className="alerta error">{error}</p>}
      <div className="campo"><label htmlFor="codigo">Código de tu aplicación autenticadora</label>
        <input id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></div>
      <button className="boton">Verificar</button>
    </form>
  </>);
}
