import { redirect } from "next/navigation";
import { formatoCop } from "@/lib/formato";
import { equipoValido, ordenDelEquipo, precioToken } from "@/lib/token";
import { modoPago } from "@/lib/wompi";
import { FormularioToken } from "./formulario";
export const dynamic = "force-dynamic";
export const metadata = { title: "Token de historiasclinicas.net", robots: { index: false }, referrer: "no-referrer" as const };

export default async function Token({ searchParams }: { searchParams: Promise<{ equipo?: string }> }) {
  const { equipo } = await searchParams;
  if (!equipoValido(equipo)) return (<><h1>Token de acceso</h1>
    <p>Para comprarlo, entra a <a href="https://www.historiasclinicas.net/">historiasclinicas.net</a> y pulsa «Comprar token».</p></>);
  if ((await ordenDelEquipo(equipo))?.estado === "aprobada") redirect(`/token/resultado?equipo=${equipo}`);
  const precio = precioToken();
  if (!precio) return (<><h1>Token de acceso</h1><p role="status">La venta todavía no está disponible. Vuelve pronto.</p></>);
  return (<>
    <h1>Token de historiasclinicas.net</h1>
    {modoPago() !== "production" && <p className="alerta error">Modo de prueba: no se cobra dinero real.</p>}
    <p className="precio">{formatoCop(precio)}</p>
    <p>Un solo pago. Activa el navegador desde el que compras y después funciona sin internet. Al terminar vuelves a la app, ya activada.</p>
    <FormularioToken equipo={equipo} total={formatoCop(precio)} />
  </>);
}
