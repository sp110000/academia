"use client";
import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { crearOrden, type EstadoCompra } from "./acciones";
import { DEPARTAMENTOS } from "@/lib/compra";
import { TIPOS_DOCUMENTO } from "@/lib/perfil";

type Inicial = Partial<Record<"nombres" | "apellidos" | "tipoDocumento" | "numeroDocumento" | "ciudadExpedicion" | "whatsapp" | "correo", string>>;

function Campo({ id, label, ...p }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <div className="campo"><label htmlFor={id}>{label}</label><input id={id} name={id} required {...p} /></div>;
}

export function FormularioCompra({ inicial, total }: { inicial: Inicial; total: string }) {
  const [estado, accion, pendiente] = useActionState<EstadoCompra, FormData>(crearOrden, {});
  const [mismos, setMismos] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function copiar(marcado: boolean) {
    setMismos(marcado);
    if (!marcado || !form.current) return;
    const f = form.current.elements as unknown as Record<string, HTMLInputElement>;
    f.mNombres.value = f.fNombres.value; f.mApellidos.value = f.fApellidos.value;
    f.mWhatsapp.value = f.fCelular.value; f.mCorreo.value = f.fCorreo.value;
  }

  return (
    <form ref={form} action={accion} className="formulario ancho">
      {estado.error && <p role="alert" className="alerta error">{estado.error}</p>}
      <fieldset className="tarjeta formulario ancho"><legend><h2 style={{ margin: 0 }}>Datos de facturación</h2></legend>
        <Campo id="fNombres" label="Nombres" autoComplete="given-name" defaultValue={inicial.nombres} />
        <Campo id="fApellidos" label="Apellidos" autoComplete="family-name" defaultValue={inicial.apellidos} />
        <Campo id="fPais" label="País" autoComplete="country-name" defaultValue="Colombia" />
        <Campo id="fDepartamento" label="Departamento" list="departamentos" />
        <datalist id="departamentos">{DEPARTAMENTOS.map((d) => <option key={d} value={d} />)}</datalist>
        <Campo id="fMunicipio" label="Municipio" autoComplete="address-level2" />
        <Campo id="fCelular" label="Celular" type="tel" autoComplete="tel" defaultValue={inicial.whatsapp} />
        <Campo id="fCorreo" label="Correo" type="email" autoComplete="email" defaultValue={inicial.correo} />
      </fieldset>

      <fieldset className="tarjeta formulario ancho"><legend><h2 style={{ margin: 0 }}>Datos de matrícula</h2></legend>
        <p className="ayuda" style={{ margin: 0 }}>Estos datos aparecerán en tu constancia. El correo de acceso será tu usuario.</p>
        <label className="fila"><input type="checkbox" checked={mismos} onChange={(e) => copiar(e.target.checked)} /> Usar los mismos datos de facturación</label>
        <Campo id="mNombres" label="Nombres (como en el documento)" defaultValue={inicial.nombres} />
        <Campo id="mApellidos" label="Apellidos (como en el documento)" defaultValue={inicial.apellidos} />
        <div className="campo"><label htmlFor="mTipoDocumento">Tipo de documento</label>
          <select id="mTipoDocumento" name="mTipoDocumento" defaultValue={inicial.tipoDocumento ?? "CC"}>
            {Object.entries(TIPOS_DOCUMENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <Campo id="mNumeroDocumento" label="Número de documento (sin puntos)" defaultValue={inicial.numeroDocumento} />
        <Campo id="mCiudadExpedicion" label="Ciudad de expedición" defaultValue={inicial.ciudadExpedicion} />
        <Campo id="mWhatsapp" label="WhatsApp" type="tel" defaultValue={inicial.whatsapp} />
        <Campo id="mCorreo" label="Correo de acceso" type="email" defaultValue={inicial.correo} />
      </fieldset>

      <div className="formulario ancho">
        <label className="fila" style={{ alignItems: "flex-start" }}><input type="checkbox" name="terminos" required style={{ marginTop: 5 }} />
          <span>Acepto los <Link href="/politicas" target="_blank">términos y condiciones</Link>, incluido el derecho de retracto.</span></label>
        <label className="fila" style={{ alignItems: "flex-start" }}><input type="checkbox" name="datos" required style={{ marginTop: 5 }} />
          <span>Autorizo el <Link href="/politicas#datos" target="_blank">tratamiento de mis datos personales</Link>, incluida la consulta pública de mis constancias por número de documento (solo primer nombre, iniciales de apellidos, curso, intensidad, fecha y código).</span></label>
      </div>
      <p className="precio">Total: {total}</p>
      <button className="boton" disabled={pendiente}>{pendiente ? "Redirigiendo al pago…" : `Pagar ${total}`}</button>
      <p className="ayuda">Pagarás en Wompi (Bancolombia) con tarjeta, PSE, Nequi o efectivo. No guardamos datos de tarjetas.</p>
    </form>
  );
}
