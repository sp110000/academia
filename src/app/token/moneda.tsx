"use client";
/** Cambia la moneda en que se ve la equivalencia. */
export function ElegirMoneda({ equipo, moneda, monedas }: { equipo?: string; moneda: string; monedas: string[] }) {
  return (
    <form method="get" action="/token" className="campo">
      {equipo && <input type="hidden" name="equipo" value={equipo} />}
      <label htmlFor="moneda">Ver el precio en</label>
      <select id="moneda" name="moneda" defaultValue={moneda} onChange={(e) => {
        // Conserva lo que va tras «#» (el celular).
        const u = new URL(location.href);
        u.searchParams.set("moneda", e.target.value);
        location.assign(u);
      }}>{monedas.map((m) => <option key={m}>{m}</option>)}</select>
    </form>
  );
}
