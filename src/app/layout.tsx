import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans";
import "./globals.css";
import { Cabecera } from "@/components/cabecera";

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
            Educación informal: los cursos no conducen a título ni a certificado de aptitud ocupacional.
          </div>
        </footer>
      </body>
    </html>
  );
}
