export function Mensajes({ ok, error }: { ok?: string; error?: string }) {
  return (<>
    {ok && <p role="status" className="alerta ok">{ok}</p>}
    {error && <p role="alert" className="alerta error">{error}</p>}
  </>);
}
