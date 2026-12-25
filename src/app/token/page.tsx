import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { formatoCop } from "@/lib/formato";
import { conversor, monedaDeVisita, MONEDAS, precioClinica, PRECIO_TOKEN_NORMAL } from "@/lib/precio";
import { equipoValido, montoToken, ordenDelEquipo, ventaAbierta } from "@/lib/token";
import { modoPago } from "@/lib/wompi";
import { FormularioToken } from "./formulario";
import { ElegirMoneda } from "./moneda";
export const dynamic = "force-dynamic";
export const metadata = { title: "Token de historiasclinicas.net", robots: { index: false }, referrer: "no-referrer" as const,
  description: "Precio del token de historiasclinicas.net: un solo pago." };

export default async function Token({ searchParams }: { searchParams: Promise<{ equipo?: string; moneda?: string }> }) {
  const p = await searchParams;
  const equipo = equipoValido(p.equipo) ? p.equipo : undefined;
  if (equipo && (await ordenDelEquipo(equipo))?.estado === "aprobada") redirect(`/token/resultado?equipo=${equipo}`);
  const moneda = monedaDeVisita(await headers(), p.moneda);
  const cambio = await conversor(moneda);
  const precio = montoToken(), clinica = precioClinica();
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP?.replace(/\D/g, "");
  return (<>
    <h1>Token de historiasclinicas.net</h1>
    {modoPago() !== "production" && <p className="alerta error">Modo de prueba: no se cobra dinero real.</p>}
    <section className="tarjeta" aria-labelledby="t-token">
      <h2 id="t-token" style={{ marginTop: 0 }}>Un navegador</h2>
      <p className="precio">{formatoCop(precio)} COP</p>
      {cambio && <p data-testid="equivalencia">Equivale hoy a <strong>{cambio.texto(precio)}</strong></p>}
      {precio < PRECIO_TOKEN_NORMAL && <p>Precio de lanzamiento. Después costará {formatoCop(PRECIO_TOKEN_NORMAL)}{cambio && ` (${cambio.texto(PRECIO_TOKEN_NORMAL)})`}.</p>}
      <p>Un solo pago. <strong>Activa el navegador desde el que compras.</strong> Para abrir tu consultorio en otros equipos tuyos (hasta 5) no pagas otro token: los conectas con tu misma frase de acceso. Ya activado, funciona sin internet.</p>
      <ElegirMoneda equipo={equipo} moneda={moneda} monedas={MONEDAS} />
      <p className="ayuda">Se cobra en pesos colombianos.{cambio && ` La equivalencia usa la tasa del ${cambio.fecha}; tu banco aplica la suya y puede sumar comisiones.`}</p>
    </section>
    <section className="tarjeta" aria-labelledby="t-clinica" style={{ margin: "18px 0" }}>
      <h2 id="t-clinica" style={{ marginTop: 0 }}>Toda la clínica</h2>
      <p>Varias personas trabajando a la vez en varios computadores, conectados por la red de la clínica, sin internet.</p>
      <p className="precio">{formatoCop(clinica)} COP</p>
      {cambio && <p>Equivale hoy a <strong>{cambio.texto(clinica)}</strong></p>}
      <p>Son 2 salarios mínimos legales mensuales vigentes en Colombia. <strong>Está en desarrollo:</strong> todavía no se cobra ni se entrega.</p>
      {whatsapp && <a className="boton secundario" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hola, me interesa la integración de historiasclinicas.net para varios computadores.")}`} target="_blank" rel="noopener noreferrer">Avísenme por WhatsApp</a>}
    </section>
    {!ventaAbierta() ? <p role="status" className="alerta">La venta todavía no está disponible. Vuelve pronto.</p>
      : equipo ? <FormularioToken equipo={equipo} total={formatoCop(precio)} />
      : <p>Para comprarlo, entra a <a href="https://www.historiasclinicas.net/">historiasclinicas.net</a> y pulsa «Comprar token».</p>}
  </>);
}
