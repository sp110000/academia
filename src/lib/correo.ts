import nodemailer from "nodemailer";
import fs from "node:fs";
import path from "node:path";

export type Correo = { para: string; asunto: string; texto: string; html?: string };

/**
 * Envía con Gmail SMTP si hay credenciales (SMTP_USER + SMTP_PASS, contraseña de aplicación).
 * Sin credenciales (desarrollo/pruebas) escribe el correo en .correos/ para inspeccionarlo.
 */
export async function enviarCorreo(c: Correo) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    if (process.env.NODE_ENV === "production") throw new Error("Falta configurar SMTP");
    const dir = path.join(process.cwd(), ".correos");
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, "buzon.jsonl"), JSON.stringify({ ...c, fecha: new Date().toISOString() }) + "\n");
    return;
  }
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
  await t.sendMail({
    from: `"${process.env.CORREO_NOMBRE ?? "Academia Historias Clínicas"}" <${user}>`,
    to: c.para,
    subject: c.asunto,
    text: c.texto,
    html: c.html,
  });
}
