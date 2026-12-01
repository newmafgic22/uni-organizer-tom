"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { inStuecke, TEMPI, texZuSprache, textZuSprache, ueberschriftZuSprache } from "@/lib/sprechtext";
import { istKiStimme, KI_STANDARD, KI_STIMMEN } from "@/lib/kiStimmen";

// Vorlesen: KI-Stimme (Azure, über /api/vorlesen) oder als Reserve die Stimme des Browsers.
// Gelesen wird alles in Bereichen mit data-vorlesen, Absatz für Absatz; der aktuelle Absatz wird markiert.

const BLOCK = "h1,h2,h3,h4,h5,p,li,tr,.formel,[data-vorlesen-block]";
const TEMPO_KEY = "vorlesen-tempo";
const STIMME_KEY = "vorlesen-stimme";

type Block = { el: HTMLElement; stuecke: string[] };

function lesen(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function merken(key: string, wert: string) {
  try {
    localStorage.setItem(key, wert);
  } catch {}
}

/** Sprechtext eines Absatzes: Formeln aus data-tex, verschachtelte Absätze/Listen/Tabellen ausgelassen (die kommen einzeln) */
function sprechtext(el: HTMLElement): string {
  if (el.matches(".formel")) {
    const tex = el.getAttribute("data-tex");
    return tex ? `Formel: ${texZuSprache(tex)}.` : "";
  }
  if (el.tagName === "TR") {
    return Array.from(el.children)
      .map((z) => sprechtext(z as HTMLElement))
      .filter(Boolean)
      .join("; ");
  }
  const kopie = el.cloneNode(true) as HTMLElement;
  kopie.querySelectorAll(`${BLOCK},ul,ol,table,svg,[aria-hidden="true"],[data-vorlesen-aus]`).forEach((x) => {
    if (x.matches(".formel") || !x.closest("[data-tex]")) x.remove();
  });
  kopie.querySelectorAll("[data-tex]").forEach((f) => f.replaceWith(` ${texZuSprache(f.getAttribute("data-tex") ?? "")} `));
  kopie.querySelectorAll("br").forEach((b) => b.replaceWith(". "));
  const roh = kopie.textContent ?? "";
  if (/^H\d$/.test(el.tagName)) {
    const t = ueberschriftZuSprache(roh);
    return t ? `${t}.` : "";
  }
  return textZuSprache(roh);
}

function sammeln(): Block[] {
  const out: Block[] = [];
  document.querySelectorAll<HTMLElement>("[data-vorlesen]").forEach((bereich) => {
    const kandidaten = [bereich, ...Array.from(bereich.querySelectorAll<HTMLElement>(BLOCK))].filter((el) => el.matches(BLOCK));
    for (const el of kandidaten) {
      if (el.closest("[data-vorlesen-aus]") || el.parentElement?.closest("tr,.formel")) continue;
      if (el.matches("td,th")) continue;
      const text = sprechtext(el);
      const stuecke = inStuecke(text);
      if (stuecke.length) out.push({ el, stuecke });
    }
  });
  return out;
}

/** Beste deutsche Stimme: gespeicherte Wahl, sonst natürlich klingende (Edge „Natural“, Google, Apple „Premium/Erweitert“) */
function besteStimme(stimmen: SpeechSynthesisVoice[], gewaehlt: string | null) {
  return (
    stimmen.find((v) => v.voiceURI === gewaehlt) ??
    stimmen.find((v) => /natural|online|neural/i.test(v.name)) ??
    stimmen.find((v) => /premium|erweitert|enhanced/i.test(v.name)) ??
    stimmen.find((v) => /google/i.test(v.name)) ??
    stimmen.find((v) => v.lang === "de-DE" && v.localService) ??
    stimmen[0] ??
    null
  );
}

const tempoText = (t: number) => `${String(t).replace(".", ",")}×`;

/** Stille (kurzes WAV), um die Wiedergabe auf iPhone/iPad beim ersten Tippen freizuschalten */
function stille() {
  const n = 800;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const s = (o: number, t: string) => [...t].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  s(0, "RIFF"); v.setUint32(4, 36 + n, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, "data"); v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = "";
  b.forEach((x) => (bin += String.fromCharCode(x)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}

type Stimme = { id: string; name: string; ki: boolean; voice?: SpeechSynthesisVoice };

export function Vorlesen({ label = "Vorlesen" }: { label?: string }) {
  const [geht, setGeht] = useState(false);
  const [offen, setOffen] = useState(false);
  const [spielt, setSpielt] = useState(false);
  const [laedt, setLaedt] = useState(false);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [pos, setPos] = useState({ block: 0, anzahl: 0 });
  const [tempo, setTempo] = useState(1);
  const [stimmen, setStimmen] = useState<Stimme[]>([]);
  const [stimmeId, setStimmeId] = useState<string | null>(null);

  const bloecke = useRef<Block[]>([]);
  const stelle = useRef({ block: 0, stueck: 0 });
  const lauf = useRef(0); // erhöht sich bei jedem Neustart, alte "fertig"-Meldungen werden ignoriert
  const tempoRef = useRef(1);
  const stimmeRef = useRef<Stimme | null>(null);
  const markiert = useRef<HTMLElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const audioBlock = useRef(-1); // welcher Absatz gerade im Audio-Element steckt
  const cache = useRef(new Map<string, Promise<string>>());

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = Number(lesen(TEMPO_KEY));
    if (TEMPI.includes(t as (typeof TEMPI)[number])) {
      setTempo(t);
      tempoRef.current = t;
    }
    let ki = false;
    let geraet: Stimme[] = [];
    const hatSprache = "speechSynthesis" in window;
    const aktualisieren = () => {
      const liste: Stimme[] = [...(ki ? KI_STIMMEN.map((s) => ({ id: s.id, name: `${s.name} (KI)`, ki: true })) : []), ...geraet];
      setStimmen(liste);
      setGeht(liste.length > 0 || hatSprache);
      const gemerkt = lesen(STIMME_KEY);
      const gewaehlt =
        liste.find((s) => s.id === gemerkt) ??
        (ki ? liste.find((s) => s.id === KI_STANDARD) : null) ??
        geraet.find((s) => s.voice === besteStimme(geraet.map((g) => g.voice!), null)) ??
        liste[0] ??
        null;
      stimmeRef.current = gewaehlt;
      setStimmeId(gewaehlt?.id ?? null);
    };
    const laden = () => {
      if (!hatSprache) return;
      geraet = speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("de"))
        .map((v) => ({ id: v.voiceURI, name: v.name.replace(/^(Microsoft|Google)\s+/, "").replace(/\s*\(.*\)$/, "").replace(/\s+Online/, "").replace(/\s+-\s+German.*$/, ""), ki: false, voice: v }));
      aktualisieren();
    };
    laden();
    if (hatSprache) speechSynthesis.addEventListener("voiceschanged", laden);
    fetch("/api/vorlesen")
      .then((r) => (r.ok ? r.json() : { ki: false }))
      .then((d: { ki?: boolean }) => {
        ki = Boolean(d.ki);
        aktualisieren();
      })
      .catch(() => {});
    const urls = cache.current;
    return () => {
      if (hatSprache) speechSynthesis.removeEventListener("voiceschanged", laden);
      lauf.current++;
      if (hatSprache) speechSynthesis.cancel();
      audio.current?.pause();
      markiert.current?.classList.remove("vorlesen-aktiv");
      urls.forEach((p) => p.then((u) => URL.revokeObjectURL(u)).catch(() => {}));
    };
  }, []);

  const markieren = useCallback((el: HTMLElement | null) => {
    if (markiert.current === el) return;
    markiert.current?.classList.remove("vorlesen-aktiv");
    markiert.current = el;
    if (!el) return;
    el.classList.add("vorlesen-aktiv");
    const r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 140) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  /** MP3 eines Absatzes vom Server (wird zwischengespeichert) */
  const holen = useCallback((i: number, stimme: string) => {
    const b = bloecke.current[i];
    if (!b) return null;
    const text = b.stuecke.join(" ");
    const key = `${stimme}|${text}`;
    let p = cache.current.get(key);
    if (!p) {
      p = (async () => {
        for (let versuch = 0; ; versuch++) {
          const r = await fetch("/api/vorlesen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, stimme }) });
          if (r.ok) return URL.createObjectURL(await r.blob());
          if (r.status === 429 && versuch < 2) await new Promise((ok) => setTimeout(ok, 4000)); // kurz warten (Minuten-Limit)
          else throw new Error(String(r.status));
        }
      })();
      p.catch(() => cache.current.delete(key));
      cache.current.set(key, p);
    }
    return p;
  }, []);

  const fertig = useCallback(() => {
    setSpielt(false);
    setLaedt(false);
    markieren(null);
    stelle.current = { block: 0, stueck: 0 };
    audioBlock.current = -1;
    setPos((p) => ({ ...p, block: 0 }));
  }, [markieren]);

  const sprechen = useCallback(() => {
    const nr = ++lauf.current;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const st = stimmeRef.current;

    // --- KI-Stimme: ganze Absätze als MP3, Tempo über playbackRate ---
    if (st?.ki) {
      const a = audio.current ?? (audio.current = new Audio());
      const weiterKi = async () => {
        if (nr !== lauf.current) return;
        const { block } = stelle.current;
        const b = bloecke.current[block];
        if (!b) return fertig();
        markieren(b.el);
        setPos({ block, anzahl: bloecke.current.length });
        window.dispatchEvent(new Event("vorlesen")); // zählt als Lernzeit
        if (audioBlock.current === block && a.src && !a.ended) {
          a.playbackRate = tempoRef.current;
          await a.play().catch(() => {});
          return;
        }
        a.pause();
        setLaedt(true);
        let url: string;
        try {
          url = (await holen(block, st.id))!;
        } catch {
          if (nr !== lauf.current) return;
          // KI gerade nicht erreichbar (z. B. Gratis-Limit) → Gerätestimme
          setLaedt(false);
          const ersatz = stimmen.find((s) => !s.ki);
          setHinweis(ersatz ? "KI-Stimme gerade nicht erreichbar, ich lese mit der Gerätestimme weiter." : "KI-Stimme gerade nicht erreichbar.");
          if (!ersatz) return setSpielt(false);
          stimmeRef.current = ersatz;
          setStimmeId(ersatz.id);
          return sprechen();
        }
        if (nr !== lauf.current) return;
        setLaedt(false);
        // die nächsten zwei Absätze schon vorbereiten, damit es ohne Pause weitergeht
        holen(block + 1, st.id)?.catch(() => {});
        setTimeout(() => holen(block + 2, st.id)?.catch(() => {}), 1500);
        audioBlock.current = block;
        a.src = url;
        a.playbackRate = tempoRef.current;
        a.onended = () => {
          if (nr !== lauf.current) return;
          stelle.current = { block: block + 1, stueck: 0 };
          audioBlock.current = -1;
          weiterKi();
        };
        await a.play().catch(() => setSpielt(false));
      };
      setSpielt(true);
      weiterKi();
      return;
    }

    // --- Gerätestimme (Browser) ---
    if (!("speechSynthesis" in window)) return;
    const weiter = () => {
      if (nr !== lauf.current) return;
      const { block, stueck } = stelle.current;
      const b = bloecke.current[block];
      if (!b) return fertig();
      markieren(b.el);
      setPos({ block, anzahl: bloecke.current.length });
      window.dispatchEvent(new Event("vorlesen")); // zählt als Lernzeit
      const u = new SpeechSynthesisUtterance(b.stuecke[stueck]);
      u.lang = st?.voice?.lang ?? "de-DE";
      if (st?.voice) u.voice = st.voice;
      u.rate = tempoRef.current;
      u.onend = () => {
        if (nr !== lauf.current) return;
        stelle.current = stueck + 1 < b.stuecke.length ? { block, stueck: stueck + 1 } : { block: block + 1, stueck: 0 };
        weiter();
      };
      u.onerror = (e) => {
        if (nr !== lauf.current || e.error === "interrupted" || e.error === "canceled") return;
        stelle.current = { block: block + 1, stueck: 0 };
        weiter();
      };
      speechSynthesis.speak(u);
      speechSynthesis.resume(); // Chrome hängt manchmal im Pausen-Zustand
    };
    setSpielt(true);
    weiter();
  }, [markieren, holen, fertig, stimmen]);

  const anhalten = useCallback(() => {
    lauf.current++;
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    audio.current?.pause();
    setSpielt(false);
    setLaedt(false);
  }, []);

  const springen = useCallback(
    (block: number) => {
      const n = bloecke.current.length;
      stelle.current = { block: Math.max(0, Math.min(n - 1, block)), stueck: 0 };
      audioBlock.current = -1;
      sprechen();
    },
    [sprechen],
  );

  const starten = () => {
    bloecke.current = sammeln();
    if (!bloecke.current.length) return;
    // iPhone/iPad: Audio im Moment des Tippens freischalten, sonst darf es später nicht abspielen
    if (stimmeRef.current?.ki) {
      const a = audio.current ?? (audio.current = new Audio());
      a.src = stille();
      a.play().catch(() => {});
    }
    // ab dem ersten Absatz, der gerade auf dem Bildschirm zu sehen ist
    const sichtbar = bloecke.current.findIndex((b) => b.el.getBoundingClientRect().bottom > 90);
    stelle.current = { block: Math.max(0, sichtbar), stueck: 0 };
    audioBlock.current = -1;
    setPos({ block: stelle.current.block, anzahl: bloecke.current.length });
    setHinweis(null);
    setOffen(true);
    sprechen();
  };

  const schliessen = () => {
    anhalten();
    markieren(null);
    setOffen(false);
    setHinweis(null);
  };

  // Antippen eines Absatzes springt dorthin, solange die Leiste offen ist
  useEffect(() => {
    if (!offen) return;
    const klick = (e: MouseEvent) => {
      const ziel = e.target as HTMLElement | null;
      if (!ziel || ziel.closest("a,button,summary,input,select,textarea,label,[data-vorlesen-leiste]")) return;
      if (window.getSelection()?.toString()) return;
      let tiefster = -1; // verschachtelt: der innerste Absatz kommt später in der Liste
      bloecke.current.forEach((b, j) => b.el.contains(ziel) && (tiefster = j));
      if (tiefster >= 0) springen(tiefster);
    };
    document.addEventListener("click", klick);
    return () => document.removeEventListener("click", klick);
  }, [offen, springen]);

  const tempoSetzen = (t: number) => {
    setTempo(t);
    tempoRef.current = t;
    merken(TEMPO_KEY, String(t));
    if (stimmeRef.current?.ki) {
      if (audio.current) audio.current.playbackRate = t; // läuft einfach schneller weiter
    } else if (spielt) sprechen(); // Gerätestimme: aktuellen Satz im neuen Tempo neu starten
  };

  const stimmeSetzen = (id: string) => {
    const v = stimmen.find((s) => s.id === id) ?? null;
    stimmeRef.current = v;
    setStimmeId(id);
    merken(STIMME_KEY, id);
    setHinweis(null);
    audio.current?.pause();
    audioBlock.current = -1;
    if (spielt) sprechen();
  };

  if (!geht) return null;
  const ki = Boolean(stimmeId && istKiStimme(stimmeId));

  return (
    <>
      <button type="button" onClick={offen ? (spielt ? anhalten : sprechen) : starten} className="knopf-2 !py-1.5" aria-pressed={spielt}>
        <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
          <path d="M3 8v4h3l4 3.5v-11L6 8H3z" fill="currentColor" />
          <path d="M13 7.5a3.5 3.5 0 010 5M15 5a7 7 0 010 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        {offen ? (spielt ? "Pause" : "Weiter vorlesen") : label}
      </button>
      {offen && (
        <div
          data-vorlesen-leiste
          role="region"
          aria-label="Vorlesen"
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-xl flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-white/95 p-2 shadow-lg backdrop-blur-xl sm:bottom-4 lg:left-[calc(15rem+0.75rem)] dark:border-zinc-700 dark:bg-zinc-900/95 print:hidden"
        >
          {hinweis && <p className="w-full px-1 text-xs text-amber-700 dark:text-amber-400">{hinweis}</p>}
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => springen(stelle.current.block - 1)} className="grid h-9 w-9 place-items-center rounded-xl text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="Vorheriger Absatz" title="Vorheriger Absatz">
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M5 4v12M16 4l-8 6 8 6V4z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" onClick={spielt ? anhalten : sprechen} className="grid h-10 w-10 place-items-center rounded-full bg-accent-600 text-white shadow-sm hover:bg-accent-700 dark:bg-accent-500 dark:hover:bg-accent-400" aria-label={spielt ? "Pause" : "Abspielen"}>
              {laedt ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
              ) : spielt ? (
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M6 4h3v12H6zM11 4h3v12h-3z" fill="currentColor" /></svg>
              ) : (
                <svg viewBox="0 0 20 20" className="ml-0.5 h-4 w-4" aria-hidden><path d="M6 4l10 6-10 6V4z" fill="currentColor" /></svg>
              )}
            </button>
            <button type="button" onClick={() => springen(stelle.current.block + 1)} className="grid h-9 w-9 place-items-center rounded-xl text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="Nächster Absatz" title="Nächster Absatz">
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M15 4v12M4 4l8 6-8 6V4z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <span className="hidden text-xs tabular-nums text-zinc-500 sm:inline">
            {pos.block + 1}/{pos.anzahl}
          </span>
          <label className="ml-auto flex items-center gap-1 text-xs text-zinc-500">
            <span className="sr-only sm:not-sr-only">Tempo</span>
            <select value={tempo} onChange={(e) => tempoSetzen(Number(e.target.value))} className="rounded-lg border border-zinc-200 bg-white px-1.5 py-1 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
              {TEMPI.map((t) => (
                <option key={t} value={t}>{tempoText(t)}</option>
              ))}
            </select>
          </label>
          {stimmen.length > 1 && (
            <label className="flex items-center gap-1 text-xs text-zinc-500">
              <span className="sr-only">Stimme</span>
              <select value={stimmeId ?? ""} onChange={(e) => stimmeSetzen(e.target.value)} title={ki ? "KI-Stimme" : "Stimme des Geräts"} className="max-w-[9.5rem] truncate rounded-lg border border-zinc-200 bg-white px-1.5 py-1 text-sm text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
                {stimmen.some((s) => s.ki) ? (
                  <>
                    <optgroup label="KI-Stimmen">
                      {stimmen.filter((s) => s.ki).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </optgroup>
                    {stimmen.some((s) => !s.ki) && (
                      <optgroup label="Gerätestimmen">
                        {stimmen.filter((s) => !s.ki).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </optgroup>
                    )}
                  </>
                ) : (
                  stimmen.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)
                )}
              </select>
            </label>
          )}
          <button type="button" onClick={schliessen} className="grid h-9 w-9 place-items-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Vorlesen beenden" title="Beenden">
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}
    </>
  );
}
