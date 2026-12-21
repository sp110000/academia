import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import QRCode from "qrcode";
import type { Plantilla } from "../datos";

/**
 * Plantilla PROVISIONAL y sobria. Se reemplaza por el diseño aprobado del director creando
 * otra plantilla (p. ej. aprobada-v1.ts) y registrándola en ../index.ts. No tocar la lógica.
 */
const naranja = rgb(1, 0.416, 0.075), texto = rgb(0.11, 0.098, 0.09), suave = rgb(0.34, 0.33, 0.31);

export const provisionalV1: Plantilla = async (d) => {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${d.titulo} ${d.codigo}`);
  const page = pdf.addPage([842, 595]); // A4 horizontal
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const { width, height } = page.getSize();
  const centro = (t: string, y: number, size: number, f = normal, color = texto) => {
    page.drawText(t, { x: (width - f.widthOfTextAtSize(t, size)) / 2, y, size, font: f, color });
  };
  const ajustar = (t: string, size: number, f = negrita, max = width - 160) => {
    let s = size; while (f.widthOfTextAtSize(t, s) > max && s > 10) s -= 1; return s;
  };

  page.drawRectangle({ x: 24, y: 24, width: width - 48, height: height - 48, borderColor: naranja, borderWidth: 2 });
  page.drawRectangle({ x: 24, y: height - 36, width: width - 48, height: 12, color: naranja });
  centro("Academia Historias Clínicas", height - 80, 14, negrita, suave);
  centro(d.titulo.toUpperCase(), height - 130, 30, negrita);
  centro("Se deja constancia de que", height - 175, 13, normal, suave);
  centro(d.nombreCompleto, height - 215, ajustar(d.nombreCompleto, 26), negrita);
  centro(`${d.tipoDocumento} ${d.numeroDocumento}`, height - 240, 12, normal, suave);
  centro("asistió y aprobó el curso", height - 275, 13, normal, suave);
  centro(d.curso, height - 310, ajustar(d.curso, 20), negrita);
  centro(`Intensidad horaria: ${d.intensidadHoras} horas · Fecha de realización: ${d.fechaRealizacion}`, height - 340, 12);
  centro("Vencimiento: " + d.fechaVencimiento, height - 361, 12);

  // Firma
  const yFirma = 120;
  if (d.director.firmaPng) {
    const img = await pdf.embedPng(d.director.firmaPng);
    const esc = Math.min(160 / img.width, 50 / img.height);
    page.drawImage(img, { x: 120, y: yFirma + 6, width: img.width * esc, height: img.height * esc });
  }
  page.drawLine({ start: { x: 100, y: yFirma }, end: { x: 320, y: yFirma }, thickness: 1, color: suave });
  page.drawText(d.director.nombre, { x: 100, y: yFirma - 16, size: 11, font: negrita, color: texto });
  page.drawText(d.director.registro, { x: 100, y: yFirma - 30, size: 9, font: normal, color: suave });
  page.drawText("Director académico", { x: 100, y: yFirma - 43, size: 9, font: normal, color: suave });

  // QR y código
  const qr = await pdf.embedPng(await QRCode.toBuffer(d.urlVerificacion, { margin: 1, width: 240 }));
  page.drawImage(qr, { x: width - 200, y: 70, width: 100, height: 100 });
  page.drawText(`Código: ${d.codigo}`, { x: width - 230, y: 55, size: 10, font: negrita, color: texto });
  page.drawText("Verifique en el código QR", { x: width - 230, y: 43, size: 8, font: normal, color: suave });

  const ley = d.leyenda;
  page.drawText(ley, { x: (width - normal.widthOfTextAtSize(ley, 8)) / 2, y: 32, size: 8, font: normal, color: suave });

  if (d.provisional) {
    page.drawText("PLANTILLA PROVISIONAL – SIN VALIDEZ", { x: 150, y: 250, size: 36, font: negrita, color: rgb(0.85, 0.2, 0.2), opacity: 0.18, rotate: degrees(20) });
  }
  return pdf.save();
};
