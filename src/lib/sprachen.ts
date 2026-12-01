// Englische Stellen im Vorlesetext erkennen (z. B. „There is no such thing as a free lunch“ oder Business-English-Absätze),
// damit sie englisch gesprochen werden statt mit deutscher Aussprache.

// Typisch englische Wörter, die es im Deutschen so nicht gibt (keine Doppeldeutigen wie "in", "an", "will", "was", "so", "die")
const EN = new Set(
  ("the is are was were be been there their they them this that these those of and to for with on at by from as " +
    "it its no not nor such thing things free lunch what which who whom whose when where why how if then than but or " +
    "all any some more most very can could would should must may might shall has have had do does did done you your we our " +
    "he she his her him i my me us an a one about into over under after before because while also only just like make makes " +
    "made get gets got good better best new time people world way work works business market price prices cost costs").split(" "),
);
// Typisch deutsche Wörter, damit Mischsätze deutsch bleiben
const DE = new Set(
  ("der das den dem des ein eine einer eines einem und oder ist sind war wird werden wurde nicht kein keine mit von zu zum zur " +
    "auf für bei aus nach über unter auch nur noch schon sich sie er es wir ihr ich du man wenn dann weil dass als wie was wer " +
    "gleich minus mal durch heißt also sowie bzw beziehungsweise zum beispiel").split(" "),
);

/** Ist dieser Text (überwiegend) englisch? */
export function istEnglisch(text: string): boolean {
  const woerter = text.toLowerCase().match(/[a-zäöüß']+/g) ?? [];
  if (woerter.length < 3) return false;
  if (/[äöüß]/i.test(text)) return false;
  let en = 0, de = 0;
  for (const w of woerter) {
    if (EN.has(w)) en++;
    if (DE.has(w)) de++;
  }
  return en >= 2 && en / woerter.length >= 0.3 && de <= en / 4;
}

export type Teil = { text: string; en: boolean };

/** Text in deutsche und englische Teile zerlegen: Zitate in Anführungszeichen einzeln prüfen, sonst Satz für Satz */
export function nachSprache(text: string): Teil[] {
  const teile: Teil[] = [];
  const dazu = (t: string, en: boolean) => {
    if (!t) return;
    const letzter = teile[teile.length - 1];
    if (letzter && letzter.en === en) letzter.text += t;
    else teile.push({ text: t, en });
  };
  // Zitate „…“, "…", “…”, »…«
  const zitat = /(„[^“”"]+[“”"]|"[^"]+"|“[^”]+”|»[^«]+«)/g;
  for (const stueck of text.split(zitat)) {
    if (zitat.test(stueck)) {
      zitat.lastIndex = 0;
      dazu(stueck, istEnglisch(stueck));
      continue;
    }
    zitat.lastIndex = 0;
    for (const satz of stueck.match(/[^.!?]+[.!?]*\s*/g) ?? [stueck]) dazu(satz, istEnglisch(satz));
  }
  return teile;
}
