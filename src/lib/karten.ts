import { textHtml } from "@/lib/markdown";
import type { Karte } from "@/components/Abfrage";

/** Bereitet Karten auf dem Server auf: Formeln (KaTeX), Fett/Kursiv und Zeilenumbrüche als fertiges HTML. */
export function kartenHtml<T extends Karte>(karten: T[]): T[] {
  return karten.map((k) => ({
    ...k,
    optionen: k.optionen?.map((o) => ({ ...o, html: textHtml(o.text), erklaerungHtml: o.erklaerung ? textHtml(o.erklaerung) : undefined })),
    h: {
      frage: textHtml(k.frage),
      antwort: textHtml(k.antwort),
      schritte: k.schritte?.map((s) => textHtml(s)),
      tipp: k.tipp ? textHtml(k.tipp) : undefined,
    },
  }));
}
