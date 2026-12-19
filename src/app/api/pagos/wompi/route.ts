import { NextResponse } from "next/server";
import { verificarEvento } from "@/lib/wompi";
import { procesarTransaccion } from "@/lib/pagos";

// URL de eventos que se configura en el panel de Wompi: https://<sitio>/api/pagos/wompi
export async function POST(req: Request) {
  let cuerpo: unknown;
  try { cuerpo = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const tx = verificarEvento(cuerpo);
  if (!tx) return NextResponse.json({ ok: false, error: "firma" }, { status: 401 });
  const resultado = await procesarTransaccion(tx, "webhook", cuerpo);
  // 200 incluso para duplicados o ignorados: así Wompi no reintenta indefinidamente.
  return NextResponse.json({ ok: true, resultado });
}
