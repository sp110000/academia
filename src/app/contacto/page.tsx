import Link from "next/link";
import { DatosVendedor } from "@/components/datos-vendedor";
export const dynamic = "force-dynamic";
export const metadata = { title: "Contacto" };
export default function Contacto() {
  return (<>
    <h1>Contacto</h1>
    <p>Academia Historias Clínicas — historiasclinicas.net</p>
    <DatosVendedor />
    <p>Por estos canales recibimos consultas, quejas, reclamos y solicitudes sobre tus datos personales. Consulta los <Link href="/politicas">términos y políticas</Link>.</p>
  </>);
}
