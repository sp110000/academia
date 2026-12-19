import Link from "next/link";

export default function Portada() {
  return (
    <section className="hero">
      <h1>Cursos virtuales de salud, a tu ritmo</h1>
      <p>Clases grabadas, acceso permanente y constancia de asistencia descargable.</p>
      <div className="acciones">
        <Link className="boton" href="/cursos">Ver cursos</Link>
        <Link className="boton secundario" href="/consultar-certificados">Consultar certificados</Link>
      </div>
      <p className="ayuda">El catálogo se publica en la fase 2.</p>
    </section>
  );
}
