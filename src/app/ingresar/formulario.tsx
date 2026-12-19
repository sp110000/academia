"use client";
import { useState } from "react";
import Link from "next/link";
import { authCliente } from "@/lib/auth-cliente";

export function FormularioIngreso({ siguiente }: { siguiente: string }) {
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      setError(""); setCargando(true);
      const f = new FormData(e.currentTarget);
      const { data, error } = await authCliente.signIn.email({
        email: String(f.get("correo")), password: String(f.get("contrasena")),
      });
      setCargando(false);
      if (error) {
        setError(error.status === 429 ? "Demasiados intentos. Espera unos minutos e inténtalo de nuevo." : "Correo o contraseña incorrectos.");
        return;
      }
      if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return; // lo maneja el cliente
      window.location.href = siguiente;
    }}>
      {error && <p role="alert" className="alerta error">{error}</p>}
      <div className="campo"><label htmlFor="correo">Correo</label>
        <input id="correo" name="correo" type="email" autoComplete="email" required /></div>
      <div className="campo"><label htmlFor="contrasena">Contraseña</label>
        <input id="contrasena" name="contrasena" type="password" autoComplete="current-password" required /></div>
      <button className="boton" disabled={cargando}>{cargando ? "Ingresando…" : "Ingresar"}</button>
      <Link href="/recuperar">¿Olvidaste tu contraseña?</Link>
    </form>
  );
}
