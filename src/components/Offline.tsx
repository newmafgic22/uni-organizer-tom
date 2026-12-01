"use client";
import { useEffect, useState } from "react";

/** Registriert den Service Worker und zeigt einen Hinweis, wenn kein Internet da ist. */
export function OfflineHinweis() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const an = () => setOffline(!navigator.onLine);
    an();
    window.addEventListener("online", an);
    window.addEventListener("offline", an);
    return () => (window.removeEventListener("online", an), window.removeEventListener("offline", an));
  }, []);
  if (!offline) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex justify-center p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
      <span className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
        Offline · gespeicherte Seiten und Fragen gehen weiter, Antworten werden nachgereicht
      </span>
    </div>
  );
}

/** Lädt alle Lernseiten in den Offline-Speicher (z. B. vor einer Bahnfahrt) */
export function OfflineSpeichern({ urls }: { urls: string[] }) {
  const [stand, setStand] = useState<{ n: number; gesamt: number } | null>(null);
  useEffect(() => {
    const nachricht = (e: MessageEvent) => e.data?.typ === "fortschritt" && setStand({ n: e.data.n, gesamt: e.data.gesamt });
    navigator.serviceWorker?.addEventListener("message", nachricht);
    return () => navigator.serviceWorker?.removeEventListener("message", nachricht);
  }, []);
  async function los() {
    const reg = await navigator.serviceWorker?.ready;
    if (!reg?.active) return;
    setStand({ n: 0, gesamt: urls.length });
    reg.active.postMessage({ typ: "vorladen", urls });
  }
  const fertig = stand && stand.n >= stand.gesamt;
  return (
    <button type="button" onClick={los} disabled={!!stand && !fertig} className="knopf-2" title="Alle Zusammenfassungen und Fragen auf diesem Gerät speichern">
      {fertig ? "✓ Offline gespeichert" : stand ? `Speichere … ${stand.n}/${stand.gesamt}` : "⤓ Offline speichern"}
    </button>
  );
}
