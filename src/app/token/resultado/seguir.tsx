"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Con `destino`, lleva a la app. Sin él, vuelve a preguntar cada 5 s mientras el pago se confirma. */
export function Seguir({ destino }: { destino?: string }) {
  const router = useRouter();
  useEffect(() => {
    if (destino) {
      const t = setTimeout(() => location.replace(destino), 1500);
      return () => clearTimeout(t);
    }
    let veces = 0;
    const t = setInterval(() => (++veces > 60 ? clearInterval(t) : router.refresh()), 5000);
    return () => clearInterval(t);
  }, [destino, router]);
  return null;
}
