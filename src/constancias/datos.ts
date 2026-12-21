/** Datos que recibe cualquier plantilla. La plantilla solo dibuja; no consulta la base de datos. */
export type DatosConstancia = {
  titulo: "Constancia de asistencia";
  nombreCompleto: string;
  tipoDocumento: string;
  numeroDocumento: string;
  curso: string;
  intensidadHoras: number;
  fechaVencimiento: string;
  fechaRealizacion: string; // texto largo: «19 de diciembre de 2026»
  director: { nombre: string; registro: string; firmaPng?: Uint8Array };
  codigo: string;
  urlVerificacion: string;
  leyenda: string;
  provisional: boolean;
};
export type Plantilla = (d: DatosConstancia) => Promise<Uint8Array>;
