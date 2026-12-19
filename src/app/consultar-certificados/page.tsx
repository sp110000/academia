import { FormularioConsulta } from "./formulario";
export const dynamic = "force-dynamic";
export const metadata = { title: "Consultar certificados", robots: { index: false, follow: false } };

export default function Consultar() {
  return (<>
    <h1>Consultar certificados</h1>
    <p>Consulta las constancias de asistencia expedidas a una persona escribiendo su número de documento completo.
      Se muestran el primer nombre, las iniciales de los apellidos y, por cada curso, la fecha de realización más reciente.</p>
    <FormularioConsulta siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
  </>);
}
