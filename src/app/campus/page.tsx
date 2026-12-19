import { exigirSesion } from "@/lib/sesion";
export const metadata = { title: "Página principal" };
export default async function Campus() {
  const s = await exigirSesion();
  return (<>
    <h1>Hola, {s.user.name}</h1>
    <p className="ayuda">Aquí aparecerá toda la oferta de cursos (fase 2): los comprados con «Continuar» y los demás con «Comprar».</p>
  </>);
}
