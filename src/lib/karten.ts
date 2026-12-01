import { textHtml } from "@/lib/markdown";
import { grafikHtml, leseGrafik } from "@/lib/grafik";
import type { Karte } from "@/components/Abfrage";
import type { Verlinker } from "@/lib/glossar";

/**
 * Bereitet Karten auf dem Server auf: Formeln (KaTeX), Fett/Kursiv und Zeilenumbrüche als fertiges HTML.
 * Fachbegriffe werden nur in Antworten, Lösungsschritten und Erklärungen verlinkt (in der Frage würde die Vorschau die Antwort verraten).
 */
export function kartenHtml<T extends Karte>(karten: T[], begriffe?: Verlinker): T[] {
  return karten.map((k) => ({
    ...k,
    optionen: k.optionen?.map((o) => ({ ...o, html: textHtml(o.text), erklaerungHtml: o.erklaerung ? textHtml(o.erklaerung, begriffe) : undefined })),
    h: {
      frage: textHtml(k.frage),
      antwort: textHtml(k.antwort, begriffe),
      schritte: k.schritte?.map((s) => textHtml(s, begriffe)),
      tipp: k.tipp ? textHtml(k.tipp) : undefined,
      grafik: k.grafik ? grafikHtml(leseGrafik(JSON.stringify(k.grafik))) : undefined,
    },
    grafik: undefined, // nur als fertiges HTML zum Browser
  }));
}
