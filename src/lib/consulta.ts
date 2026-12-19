import { and, count, desc, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { hashDocumento, hashIp, nombreReservado } from "./privacidad";

export const LIMITE_IP_HORA = 10;
export const LIMITE_DOC_HORA = 5;

export type FilaConsulta = { curso: string; intensidadHoras: number; fechaRealizacion: string; codigo: string };
export type ResultadoConsulta = { titular: string | null; filas: FilaConsulta[] } | { limite: true };

/** Consulta pública: solo documento completo; una fila por curso con la fecha más reciente. */
export async function consultarPorDocumento(numero: string, ip: string): Promise<ResultadoConsulta> {
  const { consultaPublica, constancia, perfil } = schema;
  const docH = hashDocumento(numero), ipH = hashIp(ip);
  const hace1h = new Date(Date.now() - 60 * 60 * 1000);
  const [[porIp], [porDoc]] = await Promise.all([
    db.select({ n: count() }).from(consultaPublica).where(and(eq(consultaPublica.ipHash, ipH), gt(consultaPublica.creadoEn, hace1h))),
    db.select({ n: count() }).from(consultaPublica).where(and(eq(consultaPublica.documentoHash, docH), gt(consultaPublica.creadoEn, hace1h))),
  ]);
  if (porIp.n >= LIMITE_IP_HORA || porDoc.n >= LIMITE_DOC_HORA) {
    await db.insert(consultaPublica).values({ documentoHash: docH, ipHash: ipH, resultados: -1 });
    return { limite: true };
  }
  const ks = await db.select({ cursoId: constancia.cursoId, curso: constancia.cursoTitulo, intensidadHoras: constancia.intensidadHoras, fecha: constancia.fechaRealizacion,
      codigo: constancia.codigo, nombres: constancia.nombres, apellidos: constancia.apellidos, oculto: perfil.ocultarConsulta, emitida: constancia.emitidaEn })
    .from(constancia).leftJoin(perfil, eq(perfil.userId, constancia.userId))
    .where(and(eq(constancia.documentoHash, docH), isNull(constancia.reemplazadaPorId)))
    .orderBy(desc(constancia.fechaRealizacion), desc(constancia.emitidaEn));
  const visibles = ks.filter((k) => !k.oculto);
  const porCurso = new Map<string, (typeof visibles)[number]>();
  for (const k of visibles) if (!porCurso.has(k.cursoId)) porCurso.set(k.cursoId, k); // ya vienen de la más reciente a la más antigua
  const filas = [...porCurso.values()].map((k) => ({ curso: k.curso, intensidadHoras: k.intensidadHoras, fechaRealizacion: k.fecha, codigo: k.codigo }));
  await db.insert(consultaPublica).values({ documentoHash: docH, ipHash: ipH, resultados: filas.length });
  const t = visibles[0];
  return { titular: t ? nombreReservado(t.nombres, t.apellidos) : null, filas };
}

/** Verifica el captcha de Cloudflare Turnstile. Sin llave configurada solo se omite fuera del dominio definitivo. */
export async function verificarCaptcha(token: string, ip: string) {
  const secreto = process.env.TURNSTILE_SECRET_KEY;
  if (!secreto) return !(process.env.BETTER_AUTH_URL ?? "").includes("academia.historiasclinicas.net");
  const cuerpo = new URLSearchParams({ secret: secreto, response: token, remoteip: ip });
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: cuerpo }).catch(() => null);
  const j = (await r?.json().catch(() => null)) as { success?: boolean } | null;
  return !!j?.success;
}
