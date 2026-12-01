"use client";
import { useEffect, useRef } from "react";
import { lernzeitPlus } from "@/app/lernen/actions";

/** Zählt Lesezeit (z. B. Zusammenfassung): nur solange die Seite sichtbar ist und in den letzten 2 Minuten gescrollt, getippt oder geklickt wurde. */
export function LernzeitMesser({ kursId }: { kursId: string }) {
  const aktiv = useRef(Date.now());
  const sek = useRef(0);
  useEffect(() => {
    const merken = () => (aktiv.current = Date.now());
    const ev = ["scroll", "pointerdown", "keydown", "wheel", "touchstart", "vorlesen"] as const; // "vorlesen": Zuhören zählt auch
    ev.forEach((e) => window.addEventListener(e, merken, { passive: true }));
    const senden = () => {
      if (sek.current >= 5) lernzeitPlus(kursId, Math.min(sek.current, 600)).catch(() => {});
      sek.current = 0;
    };
    const tick = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - aktiv.current < 120_000) sek.current += 5;
      if (sek.current >= 60) senden();
    }, 5000);
    const weg = () => document.visibilityState === "hidden" && senden();
    document.addEventListener("visibilitychange", weg);
    return () => {
      ev.forEach((e) => window.removeEventListener(e, merken));
      clearInterval(tick);
      document.removeEventListener("visibilitychange", weg);
      senden();
    };
  }, [kursId]);
  return null;
}
