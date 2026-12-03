"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ablehnen, beitreten } from "@/app/duell/actions";

export function DuellKnoepfe({ id, einladung, meins, spielen }: { id: string; einladung: boolean; meins: boolean; spielen: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <span className="flex gap-2">
      {einladung ? (
        <button className="knopf" disabled={laeuft} onClick={() => starten(async () => (await beitreten(id), router.push(`/duell/${id}`)))}>
          Annehmen
        </button>
      ) : (
        <button className="knopf" onClick={() => router.push(`/duell/${id}`)}>
          {spielen ? "Spielen" : "Ansehen"}
        </button>
      )}
      <button className="knopf-2" disabled={laeuft} onClick={() => starten(async () => (await ablehnen(id), router.refresh()))}>
        {meins ? "Abbrechen" : "Ablehnen"}
      </button>
    </span>
  );
}
