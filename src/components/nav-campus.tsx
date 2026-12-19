"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { authCliente } from "@/lib/auth-cliente";

const enlaces = [
  { href: "/campus", texto: "Página principal" },
  { href: "/campus/mis-cursos", texto: "Mis cursos" },
  { href: "/campus/mis-constancias", texto: "Mis constancias" },
  { href: "/campus/perfil", texto: "Perfil" },
  { href: "/carrito", texto: "Carrito" },
];

export function NavCampus({ esAdmin }: { esAdmin: boolean }) {
  const ruta = usePathname();
  return (
    <nav className="nav" aria-label="Campus">
      {enlaces.map((e) => (
        <Link key={e.href} href={e.href} aria-current={ruta === e.href ? "page" : undefined}>{e.texto}</Link>
      ))}
      {esAdmin && <Link href="/admin" aria-current={ruta.startsWith("/admin") ? "page" : undefined}>Administración</Link>}
      <button className="boton secundario" style={{ minHeight: 36, padding: "4px 12px" }}
        onClick={async () => { await authCliente.signOut(); window.location.href = "/"; }}>Salir</button>
    </nav>
  );
}
