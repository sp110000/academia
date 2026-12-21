import { fechaLarga, vencimiento, estadoConstancia } from "@/lib/fechas";

type K = { versionPlantilla: string; reemplazadaPorId: string | null; codigo: string; cursoTitulo: string; intensidadHoras: number; fechaRealizacion: string };
/** Constancia en pantalla con botones de descargar e imprimir. */
export function PanelConstancia({ k, titulo = "Tu constancia de asistencia" }: { k: K; titulo?: string }) {
  const url = `/campus/constancias/${k.codigo}/pdf`;
  return (
    <section className="tarjeta constancia" aria-labelledby={`k-${k.codigo}`}>
      <h2 id={`k-${k.codigo}`} style={{ marginTop: 0 }}>{titulo}</h2>
      <p style={{ margin: 0 }}><strong>{k.cursoTitulo}</strong></p>
      <p className="ayuda" style={{ margin: 0 }}>{k.intensidadHoras} horas · Realizado el {fechaLarga(k.fechaRealizacion)} · Código {k.codigo}</p>
      <p className="ayuda">{estadoConstancia(k)} · Vencimiento: {fechaLarga(vencimiento(k.fechaRealizacion))}</p>
      <div className="acciones" style={{ marginTop: 12 }}>
        <a className="boton secundario" href={`/verificar/${k.codigo}`}>Verificar</a>
        <a className="boton" href={`${url}?descargar=1`} download>Descargar PDF</a>
        <a className="boton secundario" href={url} target="_blank" rel="noopener">Ver e imprimir</a>
      </div>
    </section>
  );
}
