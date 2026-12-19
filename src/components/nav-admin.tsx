import Link from "next/link";
export function NavAdmin() {
  return (
    <nav className="chips" aria-label="Administración">
      <Link href="/admin">Resumen</Link>
      <Link href="/admin/cursos">Cursos</Link>
      <Link href="/admin/categorias">Categorías</Link>
      <Link href="/admin/estudiantes">Estudiantes</Link>
      <Link href="/admin/ventas">Ventas</Link>
    </nav>
  );
}
