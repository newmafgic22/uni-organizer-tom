"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { verteile } from "@/lib/spickzettel";

type Block = { titel: string; html: string };

const SPALTEN = 3;
/** Schriftgrößen in pt, die durchprobiert werden (größte passende gewinnt) */
const MAX_PT = 10;
const MIN_PT = 5;

/**
 * Setzt den Spickzettel dreispaltig auf A4-Seiten und wählt die größte Schrift, mit der alles auf `seiten` Seiten passt.
 * Blöcke lassen sich ausblenden (pro Gerät gemerkt): was man sicher kann, fliegt raus und der Rest wird größer.
 */
export function SpickzettelBlatt({ bloecke, seiten, kursId, fach }: { bloecke: Block[]; seiten: number; kursId: string; fach: string }) {
  const quelle = useRef<HTMLDivElement>(null);
  const ziel = useRef<HTMLDivElement>(null);
  const [aus, setAus] = useState<number[]>([]);
  const [geladen, setGeladen] = useState(false);
  // leeres Spaltenraster zum Beschreiben am iPad (der Spickzettel muss handschriftlich sein)
  const [leer, setLeer] = useState(false);
  const [stand, setStand] = useState<{ pt: number; seiten: number; passt: boolean } | null>(null);
  const schluessel = `spickzettel-aus-${kursId}`;

  useEffect(() => {
    try {
      const x = JSON.parse(localStorage.getItem(schluessel) ?? "[]");
      if (Array.isArray(x)) setAus(x.filter((n) => Number.isInteger(n)));
    } catch {}
    setGeladen(true);
  }, [schluessel]);

  const umschalten = (i: number) => {
    const neu = aus.includes(i) ? aus.filter((x) => x !== i) : [...aus, i];
    setAus(neu);
    try {
      localStorage.setItem(schluessel, JSON.stringify(neu));
    } catch {}
  };

  useLayoutEffect(() => {
    const q = quelle.current;
    const z = ziel.current;
    if (!q || !z || !geladen) return;
    let abgebrochen = false;

    if (leer) {
      // nur das Raster: gleiche Seiten und Spalten, aber ohne Inhalt
      z.replaceChildren();
      for (let s = 0; s < seiten; s++) {
        const seite = document.createElement("section");
        seite.className = "spick-seite spick-leer";
        const kopf = document.createElement("div");
        kopf.className = "spick-kopf";
        seite.appendChild(kopf);
        const reihe = document.createElement("div");
        reihe.className = "spick-spalten";
        for (let c = 0; c < SPALTEN; c++) {
          const sp = document.createElement("div");
          sp.className = "spick-spalte";
          reihe.appendChild(sp);
        }
        seite.appendChild(reihe);
        z.appendChild(seite);
      }
      return;
    }

    // Stücke in die Messfläche legen; das stößt auch das Laden der Formel-Schriften an
    const stuecke: { el: HTMLElement; kopf: boolean }[] = [];
    const vorbereiten = () => {
      // Stücke bauen: Titel + jedes Element des Blocks einzeln, Listen punktweise (damit Spalten sauber umbrechen)
      q.replaceChildren();
      const dazu = (el: HTMLElement, kopf = false) => {
        q.appendChild(el);
        stuecke.push({ el, kopf });
      };
      bloecke.forEach((b, i) => {
        if (aus.includes(i)) return;
        const h = document.createElement("h3");
        h.textContent = b.titel;
        dazu(h, true);
        const tmp = document.createElement("div");
        tmp.innerHTML = b.html;
        for (const kind of Array.from(tmp.children) as HTMLElement[]) {
          if ((kind.tagName === "UL" || kind.tagName === "OL") && kind.children.length > 1) {
            Array.from(kind.children).forEach((li, n) => {
              const liste = document.createElement(kind.tagName.toLowerCase()) as HTMLElement;
              if (kind.tagName === "OL") liste.setAttribute("start", String(n + 1));
              liste.appendChild(li);
              dazu(liste);
            });
          } else dazu(kind);
        }
      });

      void q.offsetHeight;
    };

    const setzen = () => {
      if (abgebrochen) return;
      // Spaltenhöhe in Pixeln (2 px Sicherheit gegen Rundung)
      const probe = document.createElement("div");
      probe.style.cssText = "position:absolute;visibility:hidden;height:var(--spick-spalte-h)";
      q.appendChild(probe);
      const spaltenHoehe = probe.getBoundingClientRect().height - 2;
      probe.remove();

      const messen = (pt: number) => {
        q.style.fontSize = `${pt}pt`;
        const unten = q.getBoundingClientRect().bottom;
        const tops = stuecke.map((s) => s.el.getBoundingClientRect().top);
        return stuecke.map((s, i) => ({ hoehe: (i + 1 < tops.length ? tops[i + 1] : unten) - tops[i], kopf: s.kopf }));
      };

      let pt = MAX_PT;
      let plan: number[] | null = null;
      let anzahlSeiten = seiten;
      for (; pt >= MIN_PT; pt -= 0.25) {
        plan = verteile(messen(pt), spaltenHoehe, seiten * SPALTEN);
        if (plan) break;
      }
      const passt = !!plan;
      if (!plan) {
        // passt auch in kleinster Schrift nicht: auf mehr Seiten verteilen und deutlich warnen
        pt = MIN_PT;
        plan = verteile(messen(pt), spaltenHoehe, 99) ?? stuecke.map((_, i) => i);
        anzahlSeiten = Math.max(seiten, Math.ceil((Math.max(...plan) + 1) / SPALTEN));
      }

      z.replaceChildren();
      const spalten: HTMLElement[] = [];
      for (let s = 0; s < anzahlSeiten; s++) {
        const seite = document.createElement("section");
        seite.className = "spick-seite";
        seite.style.fontSize = `${pt}pt`;
        const kopf = document.createElement("div");
        kopf.className = "spick-kopf";
        kopf.textContent = `${fach} · Seite ${s + 1} von ${anzahlSeiten}`;
        seite.appendChild(kopf);
        const reihe = document.createElement("div");
        reihe.className = "spick-spalten";
        for (let c = 0; c < SPALTEN; c++) {
          const sp = document.createElement("div");
          sp.className = "spick-spalte spick";
          reihe.appendChild(sp);
          spalten.push(sp);
        }
        seite.appendChild(reihe);
        z.appendChild(seite);
      }
      stuecke.forEach((s, i) => spalten[plan![i]]?.appendChild(s.el.cloneNode(true)));
      q.replaceChildren();
      setStand({ pt, seiten: anzahlSeiten, passt });
    };

    vorbereiten();
    // erst messen, wenn die Schriften (auch die Formel-Schriften) geladen sind, sonst stimmen die Höhen nicht
    if (document.fonts?.ready) document.fonts.ready.then(setzen);
    else setzen();
    return () => {
      abgebrochen = true;
    };
  }, [bloecke, aus, geladen, seiten, fach, leer]);

  return (
    <div className="flex flex-col gap-4">
      <div className="karte flex flex-col gap-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-300">
            {leer ? (
              "Leeres Blatt mit drei Spalten: als PDF speichern, am iPad in deiner Notizen-App öffnen und von Hand beschreiben."
            ) : stand ? (
              stand.passt ? (
                <>
                  Passt auf {stand.seiten} Seiten in Schriftgröße <b>{stand.pt.toLocaleString("de-DE")} pt</b>.
                  {stand.pt < 6.5 && " Das ist sehr klein: blende unten Blöcke aus, die du sicher kannst, dann wird die Schrift größer."}
                </>
              ) : (
                <b className="text-red-600">Zu viel für {seiten} Seiten. Blende unten Blöcke aus, bis es passt.</b>
              )
            ) : (
              "Wird gesetzt …"
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setLeer(!leer)} className="knopf-2" aria-pressed={leer}>
              {leer ? "Vorlage mit Inhalt zeigen" : "Leeres Raster zeigen"}
            </button>
            <button onClick={() => window.print()} className="knopf">
              {leer ? "Raster als PDF speichern" : "Vorlage als PDF speichern"}
            </button>
          </div>
        </div>
        <div className={`flex flex-wrap gap-2 ${leer ? "hidden" : ""}`}>
          {bloecke.map((b, i) => {
            const an = !aus.includes(i);
            return (
              <button
                key={i}
                onClick={() => umschalten(i)}
                aria-pressed={an}
                title={an ? "Antippen zum Ausblenden" : "Antippen zum Einblenden"}
                className={`chip !px-3 !py-1.5 !text-sm ${an ? "!bg-accent-600 !text-white" : "line-through opacity-60"}`}
              >
                {b.titel}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-zinc-500">
          Beim Drucken: Papier A4, Skalierung 100 % (nicht „an Seite anpassen“), Ränder „keine“ und Kopf- und Fußzeilen aus. Für ein Blatt beidseitig drucken.
        </p>
      </div>
      {/* unsichtbare Messfläche in Spaltenbreite */}
      <div ref={quelle} className="spick spick-mess" aria-hidden />
      <div className="spick-buehne">
        <div ref={ziel} className="spick-seiten" />
      </div>
    </div>
  );
}
