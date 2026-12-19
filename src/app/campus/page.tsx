import { exigirSesion } from "@/lib/sesion";
import { cursosMatriculados } from "@/lib/catalogo";
import { Catalogo } from "@/components/catalogo";
export const metadata = { title: "Página principal" };

export default async function Campus({ searchParams }: { searchParams: Promise<{ q?: string; categoria?: string }> }) {
  const s = await exigirSesion();
  const { q, categoria } = await searchParams;
  return (<>
    <h1>Hola, {s.user.name.split(" ")[0]}</h1>
    <h2>Oferta de cursos</h2>
    <Catalogo base="/campus" q={q} cat={categoria} comprados={await cursosMatriculados(s.user.id)} />
  </>);
}
