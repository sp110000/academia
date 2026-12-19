import { z } from "zod";
import { esquemaPerfil } from "./perfil";

export const DEPARTAMENTOS = ["Amazonas","Antioquia","Arauca","Atlántico","Bogotá D.C.","Bolívar","Boyacá","Caldas","Caquetá","Casanare","Cauca","Cesar","Chocó","Córdoba","Cundinamarca","Guainía","Guaviare","Huila","La Guajira","Magdalena","Meta","Nariño","Norte de Santander","Putumayo","Quindío","Risaralda","San Andrés y Providencia","Santander","Sucre","Tolima","Valle del Cauca","Vaupés","Vichada"];

const t = (min: number, max: number, msg: string) => z.string().trim().min(min, msg).max(max);
const correo = z.string().trim().toLowerCase().email("Correo no válido").max(200);
const celular = z.string().trim().regex(/^\+?[0-9 ]{7,20}$/, "Celular no válido");

export const esquemaCompra = z.object({
  fNombres: t(2, 80, "Escribe los nombres de facturación"),
  fApellidos: t(2, 80, "Escribe los apellidos de facturación"),
  fPais: t(2, 60, "Escribe el país"),
  fDepartamento: t(2, 60, "Escribe el departamento"),
  fMunicipio: t(2, 80, "Escribe el municipio"),
  fCelular: celular,
  fCorreo: correo,
  mNombres: esquemaPerfil.shape.nombres,
  mApellidos: esquemaPerfil.shape.apellidos,
  mTipoDocumento: esquemaPerfil.shape.tipoDocumento,
  mNumeroDocumento: esquemaPerfil.shape.numeroDocumento,
  mCiudadExpedicion: t(2, 80, "Escribe la ciudad de expedición"),
  mWhatsapp: celular,
  mCorreo: correo,
  terminos: z.literal("on", { message: "Debes aceptar los términos y condiciones" }),
  datos: z.literal("on", { message: "Debes autorizar el tratamiento de datos personales" }),
});
export type DatosCompra = z.infer<typeof esquemaCompra>;
