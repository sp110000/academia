"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { authCliente } from "@/lib/auth-cliente";

function Formulario() {
  const token = useSearchParams().get("token");
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);
  if (!token) return <p className="alerta error">El enlace no es válido o venció. <Link href="/recuperar">Solicita uno nuevo</Link>.</p>;
  if (listo) return <p className="alerta ok">Contraseña guardada. <Link href="/ingresar">Ingresar</Link></p>;
  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const a = String(f.get("contrasena")), b = String(f.get("confirmar"));
      if (a !== b) { setError("Las contraseñas no coinciden."); return; }
      const { error } = await authCliente.resetPassword({ newPassword: a, token });
      if (error) { setError(error.status === 429 ? "Demasiados intentos." : "El enlace no es válido o venció. Solicita uno nuevo."); return; }
      setListo(true);
    }}>
      {error && <p role="alert" className="alerta error">{error}</p>}
      <div className="campo"><label htmlFor="contrasena">Nueva contraseña</label>
        <input id="contrasena" name="contrasena" type="password" minLength={10} autoComplete="new-password" required />
        <span className="ayuda">Mínimo 10 caracteres.</span></div>
      <div className="campo"><label htmlFor="confirmar">Repite la contraseña</label>
        <input id="confirmar" name="confirmar" type="password" minLength={10} autoComplete="new-password" required /></div>
      <button className="boton">Guardar contraseña</button>
    </form>
  );
}
export default function Restablecer() {
  return (<><h1>Define tu contraseña</h1><Suspense><Formulario /></Suspense></>);
}
