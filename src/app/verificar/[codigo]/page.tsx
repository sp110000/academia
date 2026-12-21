import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { fechaLarga, vencimiento, estadoConstancia } from "@/lib/fechas";
import { documentoOculto } from "@/lib/privacidad";
import { TIPOS_DOCUMENTO } from "@/lib/perfil";
export const dynamic = "force-dynamic";
export const metadata = { title: "Verificar constancia", robots: { index: false, follow: false } };

export default async function Verificar({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  const k = /^[A-Z0-9-]{6,20}$/.test(codigo) ? await db.query.constancia.findFirst({ where: eq(schema.constancia.codigo, codigo) }) : null;
  if (!k) return (<><h1>Verificar constancia</h1><p className="alerta error">No existe una constancia con el código {codigo}.</p></>);
  const estado = estadoConstancia(k);
  const nueva = k.reemplazadaPorId ? await db.query.constancia.findFirst({ where: eq(schema.constancia.id, k.reemplazadaPorId) }) : null;
  return (<>
    <h1>Constancia de asistencia verificada</h1>
    <p className={estado === "Vigente" ? "alerta ok" : "alerta error"} role="status">Estado: <strong>{estado}</strong> · historiasclinicas.net ACADEMY</p>
    <dl className="tarjeta datos">
      <dt>Titular</dt><dd>{k.nombres} {k.apellidos}</dd>
      <dt>Documento</dt><dd>{TIPOS_DOCUMENTO[k.tipoDocumento as keyof typeof TIPOS_DOCUMENTO] ?? k.tipoDocumento} {documentoOculto(k.numeroDocumento)}</dd>
      <dt>Curso</dt><dd>{k.cursoTitulo}</dd>
      <dt>Intensidad horaria</dt><dd>{k.intensidadHoras} horas</dd>
      <dt>Fecha de realización</dt><dd>{fechaLarga(k.fechaRealizacion)}</dd>
      <dt>Vencimiento</dt><dd>{fechaLarga(vencimiento(k.fechaRealizacion))}</dd>
      <dt>Código</dt><dd>{k.codigo}</dd>
    </dl>
    {nueva && <p className="alerta error">Esta constancia fue reemplazada por corrección de datos. Constancia de reemplazo: <a href={`/verificar/${nueva.codigo}`}>{nueva.codigo}</a>.</p>}
    <p className="ayuda">Educación informal: no conduce a título ni a certificado de aptitud ocupacional.</p>
  </>);
}
