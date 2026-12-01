// Antworten, die ohne Internet gegeben wurden, auf dem Gerät merken und später nachreichen.
type Ausstehend = { themaId: string; art: "katalog" | "aufgabe"; nr: number; afb: number; bewertung: string; zeit?: number };
const SCHLUESSEL = "uni-ausstehende-antworten";

function lesen(): Ausstehend[] {
  try {
    return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "[]");
  } catch {
    return [];
  }
}
function schreiben(l: Ausstehend[]) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(l.slice(-2000)));
  } catch {}
}

export function merkeAusstehend(a: Ausstehend) {
  schreiben([...lesen(), { ...a, zeit: Date.now() }]);
}

/** Schickt gemerkte Antworten ab; gibt zurück, wie viele noch offen sind */
export async function ausstehendSenden(senden: (themaId: string, art: "katalog" | "aufgabe", nr: number, afb: number, b: string) => Promise<{ ok: boolean } | undefined>) {
  const l = lesen();
  if (!l.length || (typeof navigator !== "undefined" && !navigator.onLine)) return l.length;
  const rest: Ausstehend[] = [];
  for (const a of l) {
    const r = await senden(a.themaId, a.art, a.nr, a.afb, a.bewertung).catch(() => undefined);
    if (!r?.ok) rest.push(a);
  }
  schreiben(rest);
  return rest.length;
}
