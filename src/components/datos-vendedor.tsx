import { vendedor } from "@/lib/legal";

/** Quién vende y cómo contactarlo. Lo que falte no se muestra. */
export function DatosVendedor() {
  const v = vendedor();
  return (<ul>
    <li>{v.nombre}{v.documento && ` · NIT o cédula ${v.documento}`}</li>
    {v.direccion && <li>Dirección para notificaciones: {v.direccion}</li>}
    {v.correo && <li>Correo: <a href={`mailto:${v.correo}`}>{v.correo}</a></li>}
    {v.whatsapp && <li>WhatsApp: <a href={`https://wa.me/${v.whatsapp}`} target="_blank" rel="noopener noreferrer">+{v.whatsapp}</a></li>}
  </ul>);
}
