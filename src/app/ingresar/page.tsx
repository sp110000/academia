import { FormularioIngreso } from "./formulario";
export const metadata = { title: "Ingresar" };

function destinoSeguro(s?: string) {
  return s && s.startsWith("/") && !s.startsWith("//") ? s : "/campus";
}
export default async function Ingresar({ searchParams }: { searchParams: Promise<{ siguiente?: string }> }) {
  const { siguiente } = await searchParams;
  return (<><h1>Ingresar</h1><FormularioIngreso siguiente={destinoSeguro(siguiente)} /></>);
}
