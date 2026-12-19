import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import Link from "next/link";
import { Cabecera } from "@/components/cabecera";
import { BotonWhatsapp } from "@/components/whatsapp";

export const metadata: Metadata = {
  title: { default: "Academia Historias Clínicas", template: "%s · Academia Historias Clínicas" },
  description: "Cursos virtuales de educación informal en temas básicos de salud.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#FF6A13" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <body>
        <a className="saltar" href="#contenido">Saltar al contenido</a>
        <Cabecera />
        <main id="contenido" className="contenedor">{children}</main>
        <footer className="pie">
          <div className="contenedor">
            <p>Educación informal: los cursos no conducen a título ni a certificado de aptitud ocupacional.</p>
            <nav className="fila" aria-label="Legal">
              <Link href="/contacto">Contacto</Link>
              <Link href="/politicas">Términos y políticas</Link>
              <Link href="/consultar-certificados">Consultar certificados</Link>
            </nav>
          </div>
        </footer>
        <BotonWhatsapp />
      </body>
    </html>
  );
}
