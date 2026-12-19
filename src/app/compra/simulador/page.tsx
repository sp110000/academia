import { notFound, redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { modoPago, checksumEvento, verificarEvento, type Transaccion } from "@/lib/wompi";
import { procesarTransaccion } from "@/lib/pagos";
import { formatoCop } from "@/lib/formato";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pasarela simulada", robots: { index: false } };

/** Pasarela local solo para desarrollo y pruebas: produce avisos firmados igual que Wompi. */
async function pagar(form: FormData) {
  "use server";
  if (modoPago() !== "simulado") notFound();
  const referencia = String(form.get("referencia")), monto = Number(form.get("monto")), retorno = String(form.get("retorno"));
  const status = String(form.get("estado")) as Transaccion["status"];
  const tx: Transaccion = { id: `SIM-${randomUUID().slice(0, 8)}`, status, reference: referencia, amount_in_cents: monto, currency: "COP", payment_method_type: "SIMULADO" };
  const evento = { event: "transaction.updated", data: { transaction: tx }, timestamp: Math.floor(Date.now() / 1000),
    signature: { properties: ["transaction.id", "transaction.status", "transaction.amount_in_cents"], checksum: "" } };
  evento.signature.checksum = checksumEvento(evento);
  const verificada = verificarEvento(evento);
  if (verificada) await procesarTransaccion(verificada, "simulado", evento);
  const u = new URL(retorno);
  redirect(`${u.pathname}${u.search}`);
}

export default async function Simulador({ searchParams }: { searchParams: Promise<{ referencia?: string; monto?: string; retorno?: string }> }) {
  if (modoPago() !== "simulado") notFound();
  const p = await searchParams;
  return (<>
    <h1>Pasarela simulada</h1>
    <p className="alerta error">Solo para pruebas. No se cobra dinero.</p>
    <p>Referencia {p.referencia} · {formatoCop(Number(p.monto) / 100)}</p>
    <div className="acciones">
      {(["APPROVED", "DECLINED", "PENDING", "ERROR"] as const).map((e) => (
        <form key={e} action={pagar}>
          <input type="hidden" name="referencia" value={p.referencia} /><input type="hidden" name="monto" value={p.monto} />
          <input type="hidden" name="retorno" value={p.retorno} /><input type="hidden" name="estado" value={e} />
          <button className="boton secundario">{{ APPROVED: "Aprobar", DECLINED: "Rechazar", PENDING: "Dejar pendiente", ERROR: "Error" }[e]}</button>
        </form>
      ))}
    </div>
  </>);
}
