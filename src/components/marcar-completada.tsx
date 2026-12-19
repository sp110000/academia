"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarcarCompletada({ claseId, completada }: { claseId: string; completada: boolean }) {
  const [hecha, setHecha] = useState(completada);
  const router = useRouter();
  if (hecha) return <p className="alerta ok" role="status">Clase completada ✓</p>;
  return (
    <button className="boton" onClick={async () => {
      const r = await fetch("/api/progreso", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ claseId, completar: true }) });
      if (r.ok) { setHecha(true); router.refresh(); }
    }}>Marcar como completada</button>
  );
}
