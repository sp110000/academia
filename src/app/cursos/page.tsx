import { Catalogo } from "@/components/catalogo";
export const metadata = { title: "Cursos" };
export const dynamic = "force-dynamic";

export default async function Cursos({ searchParams }: { searchParams: Promise<{ q?: string; categoria?: string }> }) {
  const { q, categoria } = await searchParams;
  return (<><h1>Cursos</h1><Catalogo base="/cursos" q={q} cat={categoria} /></>);
}
