import Link from "next/link";
import { Catalogo } from "@/components/catalogo";

export default function Portada() {
  return (<>
    <section className="hero">
      <h1>Cursos virtuales de salud, a tu ritmo</h1>
      <p>Clases grabadas, acceso permanente y constancia de asistencia descargable.</p>
      <div className="acciones">
        <Link className="boton" href="/cursos">Ver cursos</Link>
        <Link className="boton secundario" href="/consultar-certificados">Consultar certificados</Link>
      </div>
    </section>
    <h2>Cursos disponibles</h2>
    <Catalogo base="/cursos" />
  </>);
}
