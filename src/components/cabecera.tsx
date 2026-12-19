import Link from "next/link";
import { obtenerSesion } from "@/lib/sesion";
import { NavCampus } from "./nav-campus";

export async function Cabecera() {
  const s = await obtenerSesion();
  const esAdmin = (s?.user as { role?: string } | undefined)?.role === "admin";
  return (
    <header className="cabecera">
      <div className="contenedor">
        <Link href="/" className="marca"><span className="punto" aria-hidden />Academia Historias Clínicas</Link>
        {s ? <NavCampus esAdmin={esAdmin} /> : (
          <nav className="nav" aria-label="Principal">
            <Link href="/cursos">Cursos</Link>
            <Link href="/carrito">Carrito</Link>
            <Link href="/ingresar">Ingresar</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
