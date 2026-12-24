"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const TRAMO = 5;
type YTPlayer = { getCurrentTime(): number; getDuration(): number; getPlayerState?(): number; destroy(): void };
declare global {
  interface Window { YT?: { Player: new (el: HTMLElement, o: unknown) => YTPlayer; PlayerState: { PLAYING: number; ENDED: number } }; onYouTubeIframeAPIReady?: () => void }
}

function cargarApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((ok) => {
    const previo = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { previo?.(); ok(); };
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s);
    }
  });
}

/**
 * Reproductor de YouTube que registra los tramos de 5 s realmente reproducidos (saltar hacia adelante no cuenta)
 * y la posición para retomar. Envía el avance cada 10 s, al pausar y al salir.
 */
export function ReproductorYoutube({ claseId, videoId, inicio, completada }: { claseId: string; videoId: string; inicio: number; completada: boolean }) {
  const div = useRef<HTMLDivElement>(null);
  const [visto, setVisto] = useState<number | null>(null);
  const [hecha, setHecha] = useState(completada);
  const router = useRouter();

  useEffect(() => {
    let player: YTPlayer | null = null, ultimo = -1, vivo = true;
    const pendientes = new Set<number>();
    const enviar = (beacon = false) => {
      if (!player || typeof player.getCurrentTime !== "function") return;
      const cuerpo = JSON.stringify({ claseId, tramos: [...pendientes], posicion: player.getCurrentTime() || 0, duracion: player.getDuration() || 0 });
      pendientes.clear();
      if (beacon) { navigator.sendBeacon("/api/progreso", new Blob([cuerpo], { type: "application/json" })); return; }
      fetch("/api/progreso", { method: "POST", headers: { "Content-Type": "application/json" }, body: cuerpo })
        .then((r) => r.json()).then((j) => { if (!vivo) return; setVisto(j.porcentajeVisto); if (j.completa && !hecha) { setHecha(true); router.refresh(); } })
        .catch(() => {});
    };
    const tic = setInterval(() => {
      if (!player || !window.YT) return;
      // Hasta que YouTube responde, el reproductor aún no tiene sus métodos.
      if (player.getPlayerState?.() !== window.YT.PlayerState.PLAYING) return;
      const t = player.getCurrentTime();
      // Solo cuenta si avanzó de forma continua (no por un salto).
      if (ultimo >= 0 && t - ultimo > 0 && t - ultimo < 2.5) pendientes.add(Math.floor(t / TRAMO));
      ultimo = t;
    }, 1000);
    const envio = setInterval(() => enviar(), 10000);
    const salir = () => enviar(true);
    window.addEventListener("pagehide", salir);

    cargarApi().then(() => {
      if (!vivo || !div.current || !window.YT) return;
      // YouTube reemplaza el elemento por un iframe: le damos uno que React no administra.
      const destino = document.createElement("div");
      div.current.replaceChildren(destino);
      player = new window.YT.Player(destino, {
        videoId, host: "https://www.youtube-nocookie.com",
        playerVars: { start: Math.floor(inicio), rel: 0, modestbranding: 1, playsinline: 1 },
        events: { onStateChange: (e: { data: number }) => { if (e.data !== window.YT!.PlayerState.PLAYING) { ultimo = -1; enviar(); } } },
      });
    });
    return () => { vivo = false; clearInterval(tic); clearInterval(envio); window.removeEventListener("pagehide", salir); enviar(true); try { player?.destroy(); } catch {} };
  }, [claseId, videoId, inicio]); // eslint-disable-line react-hooks/exhaustive-deps

  return (<>
    <div className="video"><div ref={div} /></div>
    <p className="ayuda" role="status">
      {hecha ? "Clase completada ✓" : `Para completar la clase debes ver al menos el 90 % del video${visto !== null ? ` (llevas ${visto} %)` : ""}.`}
      {inicio > 0 && !hecha && " Retomamos donde quedaste."}
    </p>
  </>);
}
