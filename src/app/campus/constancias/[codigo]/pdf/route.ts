import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { pdfDeConstancia } from "@/lib/constancias";

/** El PDF solo lo descarga su titular (o el administrador). La consulta pública no da acceso al PDF. */
export async function GET(req: Request, { params }: { params: Promise<{ codigo: string }> }) {
  const s = await auth.api.getSession({ headers: await headers() });
  if (!s) return new Response("Inicia sesión", { status: 401 });
  const { codigo } = await params;
  const k = await db.query.constancia.findFirst({ where: eq(schema.constancia.codigo, codigo) });
  const u = s.user as { role?: string; twoFactorEnabled?: boolean };
  const esAdmin = u.role === "admin" && u.twoFactorEnabled;
  if (!k || (k.userId !== s.user.id && !esAdmin)) return new Response("No encontrada", { status: 404 });
  const pdf = await pdfDeConstancia(k);
  const descargar = new URL(req.url).searchParams.has("descargar");
  return new Response(Buffer.from(pdf), { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": `${descargar ? "attachment" : "inline"}; filename="constancia-${k.codigo}.pdf"`,
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  } });
}
