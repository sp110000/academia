import { readFile } from "node:fs/promises";
import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import type { Plantilla } from "../datos";

export const doradaV1: Plantilla = async (d) => {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(d.titulo + " · " + d.codigo);
  const page = pdf.addPage([841.89, 595.28]);
  const [fondo, fuente] = await Promise.all([
    readFile(join(process.cwd(), "src/constancias/recursos/dorada-v1.jpg")),
    readFile(join(process.cwd(), "node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-italic.woff")),
  ]);
  page.drawImage(await pdf.embedJpg(fondo), { x: 0, y: 0, ...page.getSize() });
  const nombre = await pdf.embedFont(fuente, { subset: true });
  const normal = await pdf.embedFont(StandardFonts.TimesRoman);
  const curso = await pdf.embedFont(StandardFonts.TimesRomanBoldItalic);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const codigo = await pdf.embedFont(StandardFonts.HelveticaBold);
  const color = rgb(0.03, 0.115, 0.227);
  function linea(valor: string, y: number, tam: number, ancho: number, font = normal, centro = page.getWidth()/2) {
    const texto = valor.normalize("NFC").replace(/\s+/gu, " ").trim();
    const size = Math.min(tam, ancho / font.widthOfTextAtSize(texto, 1));
    page.drawText(texto, { font, color, size, y, x: centro - font.widthOfTextAtSize(texto, size)/2 });
  }
  linea(d.nombreCompleto, 350, 66, 735, nombre);
  linea(d.tipoDocumento + " " + d.numeroDocumento, 321, 17, 600);
  linea(d.curso, 252, 28, 740, curso);
  linea("Intensidad horaria de " + d.intensidadHoras + " horas", 226, 16, 475);
  linea("Realización: " + d.fechaRealizacion + "    ·    Vencimiento: " + d.fechaVencimiento, 204, 14, 485);
  if (d.director.firmaPng) {
    const img = await pdf.embedPng(d.director.firmaPng);
    const dim = img.scaleToFit(175, 91);
    page.drawImage(img, { x: (page.getWidth()-dim.width)/2, y: 106, ...dim });
  }
  linea(d.director.nombre, 82, 18, 415, bold);
  const qr = await pdf.embedPng(await QRCode.toBuffer(d.urlVerificacion, { margin: 4, scale: 12 }));
  page.drawImage(qr, { x: 72, y: 94, width: 94, height: 94 });
  linea(d.codigo, 84, 10, 120, codigo, 119);
  return pdf.save();
};
