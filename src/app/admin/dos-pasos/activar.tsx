"use client";
import { useState } from "react";
import QRCode from "qrcode";
import { authCliente } from "@/lib/auth-cliente";

export function ActivarDosPasos() {
  const [qr, setQr] = useState("");
  const [codigos, setCodigos] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);

  if (listo) return (<div className="formulario">
    <p className="alerta ok">Verificación en dos pasos activada.</p>
    <p>Guarda estos códigos de respaldo en un lugar seguro (sirven una sola vez cada uno):</p>
    <pre className="tarjeta">{codigos.join("\n")}</pre>
    <a className="boton" href="/admin">Ir al panel</a>
  </div>);

  if (!qr) return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const { data, error } = await authCliente.twoFactor.enable({ password: String(new FormData(e.currentTarget).get("contrasena")) });
      if (error || !data || !("totpURI" in data)) { setError("Contraseña incorrecta."); return; }
      setQr(await QRCode.toDataURL(data.totpURI)); setCodigos(data.backupCodes);
    }}>
      {error && <p role="alert" className="alerta error">{error}</p>}
      <div className="campo"><label htmlFor="contrasena">Confirma tu contraseña</label>
        <input id="contrasena" name="contrasena" type="password" autoComplete="current-password" required /></div>
      <button className="boton">Continuar</button>
    </form>);

  return (
    <form className="formulario" onSubmit={async (e) => {
      e.preventDefault();
      const { error } = await authCliente.twoFactor.verifyTotp({ code: String(new FormData(e.currentTarget).get("codigo")) });
      if (error) { setError("Código incorrecto."); return; }
      setListo(true);
    }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} alt="Código QR para la aplicación autenticadora" width={200} height={200} />
      {error && <p role="alert" className="alerta error">{error}</p>}
      <div className="campo"><label htmlFor="codigo">Código de 6 dígitos</label>
        <input id="codigo" name="codigo" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" required /></div>
      <button className="boton">Verificar y activar</button>
    </form>);
}
