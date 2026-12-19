import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { listarVentas, ventasCsv } from "@/lib/ventas";

export async function GET(req: Request) {
  const s = await auth.api.getSession({ headers: await headers() });
  const u = s?.user as { role?: string; twoFactorEnabled?: boolean } | undefined;
  if (!u || u.role !== "admin" || !u.twoFactorEnabled) return new Response("No autorizado", { status: 403 });
  const estado = new URL(req.url).searchParams.get("estado") ?? undefined;
  const csv = ventasCsv(await listarVentas(estado && /^[a-z]+$/.test(estado) ? estado : undefined));
  const fecha = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Bogota" });
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="ventas-${fecha}.csv"`,
    "Cache-Control": "no-store",
  } });
}
