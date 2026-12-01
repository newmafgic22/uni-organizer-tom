// Vorlesen: Formeln (TeX) und Text so umformen, dass eine deutsche Browser-Stimme sie gut ausspricht.

const GRIECHISCH: Record<string, string> = {
  alpha: "Alpha", beta: "Beta", gamma: "Gamma", delta: "Delta", epsilon: "Epsilon", varepsilon: "Epsilon", zeta: "Zeta",
  eta: "Eta", theta: "Theta", vartheta: "Theta", kappa: "Kappa", lambda: "Lambda", mu: "My", nu: "Ny", xi: "Xi", pi: "Pi",
  rho: "Rho", sigma: "Sigma", tau: "Tau", phi: "Phi", varphi: "Phi", chi: "Chi", psi: "Psi", omega: "Omega",
};

const BEFEHLE: Record<string, string> = {
  cdot: " mal ", times: " mal ", ast: " mal ", div: " geteilt durch ", pm: " plus minus ", mp: " minus plus ",
  leq: " kleiner gleich ", le: " kleiner gleich ", geq: " größer gleich ", ge: " größer gleich ", neq: " ungleich ", ne: " ungleich ",
  approx: " ungefähr ", sim: " ungefähr ", equiv: " äquivalent ", propto: " proportional zu ", ll: " viel kleiner als ", gg: " viel größer als ",
  to: " gegen ", rightarrow: " führt zu ", uparrow: " steigt ", downarrow: " sinkt ", leftarrow: " folgt aus ",
  Rightarrow: " daraus folgt ", implies: " daraus folgt ", Leftrightarrow: " genau dann, wenn ", iff: " genau dann, wenn ", Leftarrow: " folgt aus ",
  infty: " unendlich ", sum: " Summe ", prod: " Produkt ", int: " Integral ", lim: " Limes ", partial: " partiell ", nabla: " Nabla ",
  ln: " l n ", log: " Logarithmus ", exp: " e hoch ", sin: " Sinus ", cos: " Kosinus ", tan: " Tangens ", max: " Maximum ", min: " Minimum ",
  in: " Element von ", notin: " nicht Element von ", subset: " Teilmenge von ", subseteq: " Teilmenge von ", cup: " vereinigt ", cap: " geschnitten ",
  forall: " für alle ", exists: " es gibt ", emptyset: " leere Menge ", neg: " nicht ", land: " und ", lor: " oder ", wedge: " und ", vee: " oder ",
  ldots: " und so weiter ", dots: " und so weiter ", cdots: " und so weiter ", mid: " für die gilt ", circ: " verknüpft mit ", prime: " Strich ",
  "%": " Prozent ", "€": " Euro ", "$": " Dollar ", "&": " ", "#": " ", "{": " ", "}": " ", "_": " ",
};

/** Zeichen, die einfach weg können oder nur Abstand sind */
const STILL = new Set(["left", "right", "big", "Big", "bigg", "Bigg", "bigl", "bigr", "Bigl", "Bigr", "quad", "qquad", "displaystyle", "textstyle", "limits", "nolimits", "middle", "underbrace", "overbrace", "boxed", "color", "textcolor", "phantom"]);
const NUR_INHALT = new Set(["text", "mathrm", "textbf", "mathbf", "textit", "mathit", "operatorname", "mathcal", "mathbb", "boldsymbol", "textrm", "mbox", "emph", "mathsf"]);
const AKZENT: Record<string, string> = { bar: "quer", overline: "quer", hat: "Dach", widehat: "Dach", tilde: "Schlange", widetilde: "Schlange", dot: "Punkt", ddot: "zwei Punkt", vec: "Vektor", underline: "" };
const ZEICHEN: Record<string, string> = {
  "=": " gleich ", "+": " plus ", "-": " minus ", "<": " kleiner als ", ">": " größer als ", "/": " durch ", "'": " Strich ", "!": " Fakultät ",
  "*": " Stern ", "|": " ", "(": " ", ")": " ", "[": " ", "]": " ", "{": " ", "}": " ", "&": " ", ",": ",", ";": ", ", ":": " ",
  "~": " ", "≤": " kleiner gleich ", "≥": " größer gleich ", "≠": " ungleich ", "≈": " ungefähr ", "→": " führt zu ", "⇒": " daraus folgt ", "·": " mal ", "×": " mal ",
};

/** TeX-Formel → gesprochener deutscher Text, z. B. "\frac{a}{b}" → "a durch b" */
export function texZuSprache(tex: string): string {
  let i = 0;
  const s = (tex ?? "").replace(/\{,\}/g, ",").replace(/\\[,;:! ]/g, " ");

  // ein Argument lesen: {…} oder ein einzelnes Zeichen / ein Befehl
  function argument(): string {
    while (s[i] === " ") i++;
    if (s[i] === "{") {
      let tiefe = 1;
      const start = ++i;
      while (i < s.length && tiefe) {
        if (s[i] === "\\") i++;
        else if (s[i] === "{") tiefe++;
        else if (s[i] === "}") tiefe--;
        i++;
      }
      return texZuSprache(s.slice(start, i - 1));
    }
    if (s[i] === "\\") {
      const m = s.slice(i).match(/^\\([a-zA-Z]+|.)/)!;
      i += m[0].length;
      return befehl(m[1]);
    }
    return i < s.length ? zeichen(s[i++]) : "";
  }

  function zeichen(c: string) {
    return ZEICHEN[c] ?? c;
  }

  function befehl(name: string): string {
    if (name in GRIECHISCH) return ` ${GRIECHISCH[name]} `;
    if (/^[A-Z]/.test(name) && name.toLowerCase() in GRIECHISCH) return ` ${GRIECHISCH[name.toLowerCase()]} `;
    if (name === "frac" || name === "dfrac" || name === "tfrac" || name === "cfrac") {
      const z = argument();
      const n = argument();
      // verschachtelte Brüche: außen "geteilt durch", damit man hört, was zusammengehört
      return / durch /.test(z + n) ? ` ${z}, geteilt durch ${n} ` : ` ${z} durch ${n} `;
    }
    if (name === "sqrt") {
      let wurzel = "";
      if (s[i] === "[") {
        const ende = s.indexOf("]", i);
        wurzel = texZuSprache(s.slice(i + 1, ende));
        i = ende + 1;
      }
      const x = argument();
      return wurzel ? ` ${wurzel}-te Wurzel aus ${x} ` : ` Wurzel aus ${x} `;
    }
    if (name in AKZENT) {
      const x = argument();
      return ` ${x} ${AKZENT[name]} `;
    }
    if (NUR_INHALT.has(name)) return ` ${argument()} `;
    if (name === "color" || name === "textcolor") {
      argument();
      return "";
    }
    if (STILL.has(name)) return " ";
    if (name === "\\") return ", ";
    if (name === "begin" || name === "end") {
      argument();
      return " ";
    }
    if (name in BEFEHLE) return BEFEHLE[name];
    return ` ${name} `;
  }

  let out = "";
  while (i < s.length) {
    const c = s[i];
    if (c === "\\") {
      const m = s.slice(i).match(/^\\([a-zA-Z]+|.)/);
      if (!m) break;
      i += m[0].length;
      out += befehl(m[1]);
    } else if (c === "^") {
      i++;
      while (s[i] === " ") i++;
      const roh = s[i];
      const x = argument().trim();
      if (x === "2" && roh !== "{") out += " Quadrat ";
      else if (x === "Stern" || x === "*") out += " Stern ";
      else out += ` hoch ${x} `;
    } else if (c === "_") {
      i++;
      out += ` ${argument()} `;
    } else if (c === "{" ) {
      out += ` ${argument()} `;
    } else {
      out += zeichen(c);
      i++;
    }
  }
  return out.replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
}

const ABKUERZUNGEN: [RegExp, string][] = [
  [/\bz\.\s?B\./g, "zum Beispiel"],
  [/\bd\.\s?h\./g, "das heißt"],
  [/\bu\.\s?a\./g, "unter anderem"],
  [/\bi\.\s?d\.\s?R\./g, "in der Regel"],
  [/\bi\.\s?S\.\s?v\./g, "im Sinne von"],
  [/\bo\.\s?Ä\./g, "oder Ähnliches"],
  [/\bu\.\s?U\./g, "unter Umständen"],
  [/\bbzw\./g, "beziehungsweise"],
  [/\bggf\./g, "gegebenenfalls"],
  [/\busw\./g, "und so weiter"],
  [/\bvs\./g, "versus"],
  [/\bca\./g, "circa"],
  [/\bsog\./g, "sogenannte"],
  [/\bvgl\./gi, "vergleiche"],
  [/\binkl\./g, "inklusive"],
  [/\bbspw\./g, "beispielsweise"],
  [/\bS\.\s(?=\d)/g, "Seite "],
  [/\bVL\b/g, "Vorlesung"],
  [/\bgriech\.\s*/g, "griechisch, "],
  [/\blat\.\s*/g, "lateinisch, "],
  [/\bengl\.\s*/g, "englisch, "],
  [/\bfranz\.\s*/g, "französisch, "],
  [/\bdt\./g, "deutsch"],
  [/\bgem\./g, "gemäß"],
  [/\bmind\./g, "mindestens"],
  [/\bmax\./g, "maximal"],
  [/\bmin\./g, "minimal"],
  [/\bevtl\./g, "eventuell"],
  [/\bv\.\s?a\./g, "vor allem"],
  [/\bs\.\s?o\./g, "siehe oben"],
  [/\bs\.\s?u\./g, "siehe unten"],
];

/** Kurzformen aus dem Studium, ausgeschrieben (Stimmen sprechen sie sonst falsch aus) */
const KURZFORMEN: Record<string, string> = {
  MC: "Multiple-Choice", VWL: "Volkswirtschaftslehre", BWL: "Betriebswirtschaftslehre", GVWL: "Grundlagen der Volkswirtschaftslehre",
  BIP: "Bruttoinlandsprodukt", BNE: "Bruttonationaleinkommen", VGR: "volkswirtschaftliche Gesamtrechnung", EZB: "Europäische Zentralbank",
  LGS: "lineares Gleichungssystem", QM: "Q M", AFB: "Anforderungsbereich", WiPäd: "Wirtschaftspädagogik", WiPaed: "Wirtschaftspädagogik",
  GE: "Geldeinheiten", ME: "Mengeneinheiten", KR: "Konsumentenrente", PR: "Produzentenrente", GK: "Grenzkosten", GU: "Grenzumsatz", GN: "Grenznutzen",
  MRS: "Grenzrate der Substitution", GRS: "Grenzrate der Substitution", DWL: "Wohlfahrtsverlust",
  KMK: "Kultusministerkonferenz", BBiG: "Berufsbildungsgesetz", IHK: "I H K", HGB: "H G B", EU: "E U", USA: "U S A", UK: "U K", ca: "circa",
  "e.V.": "eingetragener Verein", AG: "A G", GmbH: "G m b H", ZPD: "Zone der nächsten Entwicklung", SRL: "selbstreguliertes Lernen",
  KZG: "Kurzzeitgedächtnis", LZG: "Langzeitgedächtnis", IQ: "I Q", "Nr.": "Nummer", "Abb.": "Abbildung", "Tab.": "Tabelle", "Kap.": "Kapitel",
};

/** Bekannte Kurzformen ersetzen, andere Großbuchstaben-Kürzel (z. B. "EZB") Buchstabe für Buchstabe sprechen */
function akronyme(t: string) {
  return t.replace(/(?<![\p{L}\d])([\p{L}][\p{L}.]{0,5}?)(\.?)(?![\p{L}\d])/gu, (ganz, wort: string, punkt: string) => {
    if (punkt && KURZFORMEN[wort + punkt]) return KURZFORMEN[wort + punkt];
    if (KURZFORMEN[wort]) return KURZFORMEN[wort] + punkt;
    if (/^[A-ZÄÖÜ]{2,5}$/.test(wort) && !/^(?:ICH|UND|ODER|NICHT|ALLE|DAS|DER|DIE|IST)$/.test(wort)) return wort.split("").join(" ") + punkt;
    return ganz;
  });
}

/** Fließtext fürs Vorlesen säubern: Emojis/Pfeile/Abkürzungen */
export function textZuSprache(text: string): string {
  let t = (text ?? "")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, " ")
    .replace(/[⇒⟹]/g, " daraus folgt ")
    .replace(/[⇔⟺]/g, " genau dann, wenn ")
    .replace(/(\S)\s*[→⟶➔]\s*/g, "$1 führt zu ")
    .replace(/[→⟶➔]/g, " ")
    .replace(/↑/g, " steigt ")
    .replace(/↓/g, " sinkt ")
    .replace(/≈/g, " ungefähr ")
    .replace(/≠/g, " ungleich ")
    .replace(/≤/g, " kleiner gleich ")
    .replace(/≥/g, " größer gleich ")
    .replace(/[×·]/g, " mal ")
    .replace(/Ø/g, " Durchschnitt ")
    .replace(/\s&\s/g, " und ")
    .replace(/\s?−\s?/g, " minus ")
    .replace(/;\s+/g, ". ")
    .replace(/(\p{L}{2,}[\p{L})]*)\s=\s(?=\p{L}{2,})/gu, "$1, ist gleich, ")
    .replace(/\s=\s/g, " gleich ")
    .replace(/(\p{L}{2,})\s?\/\s?(?=\p{L}{2,})/gu, "$1 oder ")
    .replace(/(^|[\s(])>\s?(?=[\d\p{L}])/gu, "$1größer als ")
    .replace(/(^|[\s(])<\s?(?=[\d\p{L}])/gu, "$1kleiner als ")
    .replace(/[•▪◦]/g, " ")
    .replace(/[*_`#]+/g, " ");
  for (const [re, ersatz] of ABKUERZUNGEN) t = t.replace(re, ersatz);
  t = akronyme(t);
  return t
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/^[,\s]+/, "")
    .trim();
}

/** Überschrift ohne Nummerierung ("2.1 Angebot" → "Angebot") */
export function ueberschriftZuSprache(text: string) {
  return textZuSprache(text.replace(/^\s*(?:\d+(?:\.\d+)*\.?|[A-Z]\.|[IVX]+\.)\s+/, ""));
}

/** Langen Text in Stücke (Sätze) teilen – manche Browser brechen sehr lange Sätze sonst einfach ab */
export function inStuecke(text: string, max = 300): string[] {
  const saetze = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)|[^\s].*$/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
  const out: string[] = [];
  for (const satz of saetze.length ? saetze : [text]) {
    if (satz.length <= max) {
      const letzte = out[out.length - 1];
      if (letzte && letzte.length + satz.length < max * 0.8) out[out.length - 1] = `${letzte} ${satz}`;
      else out.push(satz);
      continue;
    }
    // sehr lange Sätze an Kommas teilen
    let rest = satz;
    while (rest.length > max) {
      let schnitt = rest.lastIndexOf(", ", max);
      if (schnitt < max / 3) schnitt = rest.lastIndexOf(" ", max);
      if (schnitt <= 0) schnitt = max;
      out.push(rest.slice(0, schnitt + 1).trim());
      rest = rest.slice(schnitt + 1).trim();
    }
    if (rest) out.push(rest);
  }
  return out.filter((x) => /[\p{L}\p{N}]/u.test(x));
}

export const TEMPI = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
