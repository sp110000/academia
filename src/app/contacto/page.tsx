export const metadata = { title: "Contacto" };
export default function Contacto() {
  const correo = process.env.NEXT_PUBLIC_CORREO_CONTACTO;
  const wa = process.env.NEXT_PUBLIC_WHATSAPP?.replace(/\D/g, "");
  return (<>
    <h1>Contacto</h1>
    {/* PENDIENTE (Ley 1480 de 2011): identificación completa del vendedor — nombre, documento/NIT, dirección. */}
    <p>Academia Historias Clínicas — historiasclinicas.net</p>
    {correo && <p>Correo: <a href={`mailto:${correo}`}>{correo}</a></p>}
    {wa && <p>WhatsApp: <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">+{wa}</a></p>}
    <p>Consultas y reclamos sobre datos personales: por los mismos canales. Respondemos en los plazos de la Ley 1581 de 2012.</p>
  </>);
}
