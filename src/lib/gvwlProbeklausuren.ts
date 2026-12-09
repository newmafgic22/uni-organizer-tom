// Fünf feste GVWL-Probeklausuren im Format der echten Klausur (Steckbrief, GVWL Vorlesung 01):
// je 15 Teilaufgaben Mikro und Makro, davon je 11 Multiple Choice (4 Antworten, genau eine richtig)
// und 4 Rechenaufgaben, bei denen nur die Zahl ins Lösungsfeld kommt. 120 Minuten, 30 Punkte, bestanden ab 50 %.
// Selbst geschrieben im Stil der Altklausuren (Mankiw/Taylor, Vorlesung und Übungen), alle Zahlen nachgerechnet
// (tests/gvwlProbeklausuren.test.ts rechnet die Rechenaufgaben noch einmal nach).

/** Eine Teilaufgabe: MC mit genau einer richtigen Option (o + r als Zahl), Kreuz-Aufgabe mit bekannter Zahl richtiger Antworten
 *  (o + r als Liste), Zahl-Aufgabe (z) oder offene Aufgabe (nur f und e, selbst bewertet). */
export type ProbeAufgabe = {
  /** "Mikro · Elastizität" */
  t: string;
  f: string;
  o?: string[];
  r?: number | number[];
  /** Punkte der Aufgabe (sonst 1, bei Kreuz-Aufgaben 1 je richtiger Antwort) */
  p?: number;
  z?: number;
  /** eigene Toleranz (sonst Rundung auf 2 Nachkommastellen) */
  tol?: number;
  e: string;
};
export type ProbeKlausurFest = { nr: number; titel: string; aufgaben: ProbeAufgabe[] };

export const GVWL_MINUTEN = 120;
export const GVWL_BESTEHEN = 50;

export const GVWL_PROBEKLAUSUREN: ProbeKlausurFest[] = [
  {
    nr: 1,
    titel: "Probeklausur 1",
    aufgaben: [
      // ---------- Mikro ----------
      {
        t: "Mikro · Opportunitätskosten",
        f: "Lena könnte heute Abend 3 Stunden für 15 € pro Stunde kellnern. Stattdessen geht sie ins Kino, das Ticket kostet 10 €. Wie hoch sind die Opportunitätskosten des Kinobesuchs?",
        o: ["10 €", "45 €", "55 €", "35 €"],
        r: 2,
        e: "Opportunitätskosten = alles, worauf man verzichtet: das entgangene Einkommen (3 · 15 € = 45 €) plus das Ticket (10 €) = 55 €.",
      },
      {
        t: "Mikro · Komparativer Vorteil",
        f: "In Land A stellt eine Arbeitsstunde 4 Einheiten Tuch oder 2 Einheiten Wein her, in Land B 3 Einheiten Tuch oder 1 Einheit Wein. Welche Aussage stimmt?",
        o: [
          "B hat bei keinem Gut einen komparativen Vorteil, weil A bei beiden Gütern produktiver ist.",
          "A hat den komparativen Vorteil bei Tuch, B bei Wein.",
          "A hat den komparativen Vorteil bei Wein, B bei Tuch.",
          "Beide Länder haben bei Wein dieselben Opportunitätskosten.",
        ],
        r: 2,
        e: "Opportunitätskosten von 1 Wein: in A 2 Tuch, in B 3 Tuch. A verzichtet für Wein auf weniger, hat also dort den komparativen Vorteil; B hat ihn bei Tuch (1 Tuch kostet in B 1/3 Wein, in A 1/2 Wein). Absoluter Vorteil bei beiden Gütern ändert daran nichts.",
      },
      {
        t: "Mikro · Angebot und Nachfrage",
        f: "Butter und Margarine sind Substitute. Butter wird teurer, gleichzeitig sinken die Produktionskosten für Margarine. Was passiert auf dem Margarinemarkt?",
        o: [
          "Preis steigt, Menge unbestimmt",
          "Menge steigt, Preis unbestimmt",
          "Preis sinkt, Menge sinkt",
          "Preis und Menge steigen eindeutig",
        ],
        r: 1,
        e: "Teurere Butter verschiebt die Margarine-Nachfrage nach rechts, billigere Produktion das Angebot nach rechts. Beides erhöht die Menge; beim Preis wirken die Effekte gegeneinander, er ist unbestimmt.",
      },
      {
        t: "Mikro · Elastizität und Umsatz",
        f: "Die Preiselastizität der Nachfrage nach Zigaretten beträgt betragsmäßig 0,4. Der Preis steigt um 10 %. Was passiert mit dem Gesamterlös der Anbieter?",
        o: ["Er sinkt um etwa 4 %.", "Er bleibt gleich.", "Er sinkt, weil die Menge sinkt.", "Er steigt."],
        r: 3,
        e: "Bei unelastischer Nachfrage (|ε| < 1) sinkt die Menge prozentual weniger (ca. 4 %) als der Preis steigt (10 %), daher steigt der Erlös P · Q.",
      },
      {
        t: "Mikro · Einkommenselastizität",
        f: "Die Einkommenselastizität der Nachfrage nach einem Gut ist negativ. Um was für ein Gut handelt es sich?",
        o: ["Ein inferiores Gut", "Ein Luxusgut", "Ein normales Gut", "Ein Komplementärgut"],
        r: 0,
        e: "Negative Einkommenselastizität: steigt das Einkommen, sinkt die nachgefragte Menge. Das ist die Definition eines inferioren Gutes (z. B. Busfahrten).",
      },
      {
        t: "Mikro · Höchstpreis",
        f: "Der Staat setzt für Mietwohnungen einen bindenden Höchstpreis unterhalb des Gleichgewichtspreises. Welche Folge ist zu erwarten?",
        o: [
          "Ein Angebotsüberschuss an Wohnungen",
          "Ein Nachfrageüberhang, also Wohnungsknappheit",
          "Keine Wirkung, weil der Höchstpreis unter dem Gleichgewicht liegt",
          "Das Angebot an Wohnungen steigt langfristig",
        ],
        r: 1,
        e: "Ein bindender Höchstpreis liegt unter dem Gleichgewichtspreis: nachgefragt wird mehr, angeboten weniger, es entsteht Knappheit (Warteschlangen, Schwarzmarkt). Langfristig wird das Angebot noch elastischer, die Knappheit größer.",
      },
      {
        t: "Mikro · Steuerinzidenz",
        f: "Auf einem Markt ist die Nachfrage sehr unelastisch, das Angebot sehr elastisch. Wer trägt den größten Teil einer Mengensteuer?",
        o: [
          "Die Anbieter, weil sie die Steuer ans Finanzamt abführen",
          "Beide Seiten je zur Hälfte",
          "Die Nachfrager",
          "Die Anbieter, weil ihr Angebot elastisch ist",
        ],
        r: 2,
        e: "Die Steuerlast trägt überwiegend die weniger elastische Marktseite, hier die Nachfrager. Wer die Steuer formal abführt, spielt für die Inzidenz keine Rolle.",
      },
      {
        t: "Mikro · Zusatzlast einer Steuer",
        f: "Angebot und Nachfrage sind linear. Die Mengensteuer auf ein Gut wird verdoppelt. Wie verändert sich der Wohlfahrtsverlust (Zusatzlast)?",
        o: ["Er verdoppelt sich.", "Er vervierfacht sich.", "Er bleibt gleich.", "Er halbiert sich."],
        r: 1,
        e: "Der Wohlfahrtsverlust ist ein Dreieck mit Höhe t und Breite proportional zu t, wächst also mit dem Quadrat des Steuersatzes: doppelte Steuer, vierfache Zusatzlast.",
      },
      {
        t: "Mikro · Internationaler Handel",
        f: "Ein Land öffnet sich dem Freihandel. Der Weltmarktpreis für Stahl liegt unter dem bisherigen inländischen Gleichgewichtspreis. Welche Aussage stimmt?",
        o: [
          "Das Land exportiert Stahl, inländische Produzenten gewinnen.",
          "Konsumenten gewinnen mehr, als Produzenten verlieren; die Gesamtwohlfahrt steigt.",
          "Produzenten und Konsumenten gewinnen beide.",
          "Die Gesamtwohlfahrt sinkt, weil inländische Produzenten verlieren.",
        ],
        r: 1,
        e: "Weltpreis unter Inlandspreis: das Land importiert. Die Konsumentenrente steigt, die Produzentenrente sinkt, der Gewinn der Konsumenten ist aber größer, also steigt die Gesamtrente.",
      },
      {
        t: "Mikro · Externalitäten",
        f: "Bei der Produktion eines Gutes entsteht Luftverschmutzung (negative Externalität). Welche Aussage stimmt ohne staatlichen Eingriff?",
        o: [
          "Der Markt produziert die effiziente Menge, nur der Preis ist zu niedrig.",
          "Der Markt produziert zu wenig; eine Subvention stellt Effizienz her.",
          "Der Markt produziert zu viel; eine Steuer in Höhe der externen Kosten je Einheit stellt Effizienz her.",
          "Der Markt produziert zu viel; ein Höchstpreis stellt Effizienz her.",
        ],
        r: 2,
        e: "Die sozialen Kosten liegen über den privaten, daher ist die Marktmenge größer als die effiziente. Eine Pigou-Steuer in Höhe der externen Grenzkosten internalisiert die Externalität.",
      },
      {
        t: "Mikro · Monopol",
        f: "Welche Aussage über einen gewinnmaximierenden Monopolisten (ohne Preisdiskriminierung) stimmt?",
        o: [
          "Er setzt den Preis gleich den Grenzkosten.",
          "Er wählt die Menge, bei der der Preis maximal ist.",
          "Er produziert, wo Grenzerlös = Grenzkosten, und verlangt einen Preis über den Grenzkosten.",
          "Er erzielt keinen Wohlfahrtsverlust, weil er effizient produziert.",
        ],
        r: 2,
        e: "Der Monopolist wählt die Menge mit GE = GK und liest den Preis an der Nachfragekurve ab. Da der Grenzerlös unter dem Preis liegt, gilt P > GK; es entsteht ein Wohlfahrtsverlust.",
      },
      {
        t: "Mikro · Konsumentenrente",
        f: "Nachfrage: Qd = 120 − 2P, Angebot: Qs = −30 + 3P. Wie hoch ist die Konsumentenrente im Marktgleichgewicht?",
        z: 900,
        e: "Gleichgewicht: 120 − 2P = −30 + 3P → P = 30, Q = 60.\nProhibitivpreis (Qd = 0): P = 60.\nKR = ½ · 60 · (60 − 30) = 900.",
      },
      {
        t: "Mikro · Preiselastizität",
        f: "Steigt der Preis von 10 € auf 12 €, sinkt die nachgefragte Menge von 50 auf 40 Stück. Wie groß ist der Betrag der Preiselastizität der Nachfrage nach der Mittelwertmethode? (2 Nachkommastellen)",
        z: 1.22,
        e: "%ΔQ = (40 − 50) / 45 = −22,22 %\n%ΔP = (12 − 10) / 11 = 18,18 %\n|ε| = 22,22 / 18,18 = 1,22 (elastisch).",
      },
      {
        t: "Mikro · Wohlfahrtsverlust",
        f: "Nachfrage: Qd = 100 − P, Angebot: Qs = P − 20. Auf jede verkaufte Einheit wird eine Mengensteuer von 10 € erhoben. Wie hoch ist der Wohlfahrtsverlust?",
        z: 25,
        e: "Ohne Steuer: 100 − P = P − 20 → P = 60, Q = 40.\nMit Steuer (Anbieter erhalten P − 10): 100 − P = P − 30 → P = 65, Q = 35.\nWohlfahrtsverlust = ½ · 10 · (40 − 35) = 25.",
      },
      {
        t: "Mikro · Gewinnmaximierung im Wettbewerb",
        f: "Ein Unternehmen im vollkommenen Wettbewerb hat die Kosten TC = 100 + 4Q + Q². Der Marktpreis beträgt 30 €. Wie hoch ist der maximale Gewinn?",
        z: 69,
        e: "Gewinnmaximum bei P = GK: 30 = 4 + 2Q → Q = 13.\nErlös = 30 · 13 = 390, Kosten = 100 + 52 + 169 = 321.\nGewinn = 390 − 321 = 69.",
      },
      // ---------- Makro ----------
      {
        t: "Makro · BIP",
        f: "Welche Transaktion geht in das deutsche BIP dieses Jahres ein?",
        o: [
          "Ein Haushalt kauft ein in diesem Jahr neu gebautes Einfamilienhaus.",
          "Eine Studentin kauft einen fünf Jahre alten Gebrauchtwagen.",
          "Ein Anleger kauft Aktien der BASF.",
          "Der Staat zahlt Arbeitslosengeld.",
        ],
        r: 0,
        e: "Der Kauf neuer Wohnbauten durch Haushalte zählt zu den Investitionen. Gebrauchtwaren wurden schon früher gezählt, Aktienkäufe sind reine Finanztransaktionen, Arbeitslosengeld ist ein Transfer ohne Gegenleistung.",
      },
      {
        t: "Makro · VPI und BIP-Deflator",
        f: "Importierte Unterhaltungselektronik wird deutlich teurer. Welche Aussage stimmt?",
        o: [
          "Der BIP-Deflator steigt stärker als der VPI.",
          "Beide Indizes steigen gleich stark.",
          "Der VPI steigt, der BIP-Deflator ist davon nicht direkt betroffen.",
          "Keiner der beiden Indizes reagiert.",
        ],
        r: 2,
        e: "Der VPI enthält alle Güter, die Konsumenten kaufen, auch importierte. Der BIP-Deflator misst nur im Inland produzierte Güter, Importe gehören nicht dazu.",
      },
      {
        t: "Makro · Wachstum",
        f: "Zwei Länder investieren denselben Anteil ihres BIP. Land A ist arm, Land B reich. Was sagt der Aufholeffekt?",
        o: [
          "Land B wächst schneller, weil es mehr Kapital hat.",
          "Land A wächst schneller, weil zusätzliches Kapital bei wenig vorhandenem Kapital besonders produktiv ist.",
          "Beide wachsen gleich schnell, weil die Investitionsquote gleich ist.",
          "Land A wächst nur schneller, wenn es Geld druckt.",
        ],
        r: 1,
        e: "Wegen abnehmender Grenzerträge des Kapitals bringt eine zusätzliche Kapitaleinheit in einem kapitalarmen Land mehr Output. Arme Länder können daher bei gleicher Investitionsquote schneller wachsen.",
      },
      {
        t: "Makro · Kreditmarkt",
        f: "Der Staat erhöht sein Haushaltsdefizit. Was passiert nach dem Modell des Kreditmarktes (Markt für Ersparnisse)?",
        o: [
          "Das Angebot an Krediten steigt, der Zins sinkt, die Investitionen steigen.",
          "Die Nachfrage nach Krediten sinkt, der Zins sinkt.",
          "Nichts, weil sich öffentliches und privates Sparen ausgleichen.",
          "Das Angebot an Krediten sinkt, der Zins steigt, die privaten Investitionen sinken (Crowding-out).",
        ],
        r: 3,
        e: "Ein höheres Defizit senkt das öffentliche und damit das nationale Sparen: das Kreditangebot verschiebt sich nach links. Der Realzins steigt, private Investitionen werden verdrängt.",
      },
      {
        t: "Makro · Arbeitslosigkeit",
        f: "Ein gesetzlicher Mindestlohn liegt über dem Gleichgewichtslohn. Welche Art von Arbeitslosigkeit entsteht dadurch?",
        o: ["Friktionelle Arbeitslosigkeit", "Konjunkturelle Arbeitslosigkeit", "Strukturelle Arbeitslosigkeit", "Saisonale Arbeitslosigkeit"],
        r: 2,
        e: "Ein Lohn über dem Gleichgewicht führt zu einem dauerhaften Überschussangebot an Arbeit: mehr Menschen wollen arbeiten, als Stellen da sind. Das ist strukturelle Arbeitslosigkeit (wie bei Gewerkschaften und Effizienzlöhnen).",
      },
      {
        t: "Makro · Arbeitslosigkeit",
        f: "Die Arbeitslosenversicherung wird großzügiger. Was erwartet man nach Mankiw?",
        o: [
          "Die friktionelle Arbeitslosigkeit steigt, weil Arbeitslose länger suchen.",
          "Die strukturelle Arbeitslosigkeit sinkt, weil die Löhne sinken.",
          "Die Arbeitslosenquote sinkt, weil Arbeitslose mehr Geld ausgeben.",
          "Es gibt keinen Effekt auf die Arbeitslosigkeit.",
        ],
        r: 0,
        e: "Höhere Leistungen senken die Kosten der Arbeitslosigkeit: Arbeitssuchende suchen länger und lehnen eher Angebote ab, die Sucharbeitslosigkeit (friktionell) steigt. Dafür können die Jobs besser passen.",
      },
      {
        t: "Makro · Geldpolitik",
        f: "Die Zentralbank kauft im Rahmen eines Offenmarktgeschäfts Staatsanleihen von Geschäftsbanken. Was passiert?",
        o: [
          "Die Reserven der Banken sinken, die Geldmenge sinkt.",
          "Die Reserven der Banken steigen, die Geldmenge steigt.",
          "Nur der Zins für Staatsanleihen ändert sich, die Geldmenge nicht.",
          "Die Mindestreserve steigt, die Geldmenge sinkt.",
        ],
        r: 1,
        e: "Die Zentralbank bezahlt die Anleihen mit neuem Zentralbankgeld. Die Reserven der Banken steigen, sie können mehr Kredite vergeben, über den Geldschöpfungsmultiplikator steigt die Geldmenge.",
      },
      {
        t: "Makro · Geld und Inflation",
        f: "Was besagt die Neutralität des Geldes (klassische Dichotomie)?",
        o: [
          "Geldmengenänderungen beeinflussen langfristig nur nominale, nicht reale Größen.",
          "Geldmengenänderungen beeinflussen das reale BIP dauerhaft.",
          "Die Inflation hängt nicht von der Geldmenge ab.",
          "Der Nominalzins ist unabhängig von der Inflation.",
        ],
        r: 0,
        e: "Langfristig bestimmen reale Faktoren (Technologie, Kapital, Arbeit) die realen Größen. Mehr Geld erhöht nur Preise und nominale Größen, z. B. Nominallöhne, nicht das reale BIP oder den Reallohn.",
      },
      {
        t: "Makro · Offene Volkswirtschaft",
        f: "Ein Land hat Nettoexporte von +50 Mrd. €. Was folgt daraus nach der Identität NX = NCO?",
        o: [
          "Ausländer kaufen netto für 50 Mrd. € inländische Vermögenswerte.",
          "Das Land hat ein Handelsbilanzdefizit von 50 Mrd. €.",
          "Der Nettokapitalabfluss ins Ausland beträgt 50 Mrd. €, Inländer erwerben netto Auslandsvermögen.",
          "Das inländische Sparen ist kleiner als die inländischen Investitionen.",
        ],
        r: 2,
        e: "NX = NCO: Wer mehr ins Ausland verkauft, als er von dort kauft, erhält dafür ausländische Vermögenswerte. Der Nettokapitalabfluss ist also +50 Mrd. €, und es gilt S = I + NCO, also S > I.",
      },
      {
        t: "Makro · Gesamtwirtschaftliche Nachfrage",
        f: "Warum verläuft die gesamtwirtschaftliche Nachfragekurve (AD) fallend? Welcher Effekt gehört dazu?",
        o: [
          "Sinkt das Preisniveau, steigen die Nominallöhne, und die Haushalte konsumieren mehr.",
          "Sinkt das Preisniveau, sinkt die Geldnachfrage, der Zins fällt und die Investitionen steigen.",
          "Sinkt das Preisniveau, steigen die Staatsausgaben automatisch.",
          "Sinkt das Preisniveau, wertet die Inlandswährung real auf und die Nettoexporte steigen.",
        ],
        r: 1,
        e: "Zinseffekt: niedrigere Preise senken die Geldnachfrage, der Zins sinkt, Investitionen steigen. Daneben wirken der Vermögenseffekt (Konsum) und der Wechselkurseffekt (reale Abwertung, mehr Nettoexporte); eine Aufwertung wäre falsch.",
      },
      {
        t: "Makro · Phillips-Kurve",
        f: "Welche Aussage zur Phillips-Kurve stimmt nach Friedman und Phelps?",
        o: [
          "Es gibt auch langfristig einen stabilen Zielkonflikt zwischen Inflation und Arbeitslosigkeit.",
          "Kurzfristig gibt es keinen Zielkonflikt, langfristig schon.",
          "Die Phillips-Kurve ist immer horizontal.",
          "Kurzfristig gibt es einen Zielkonflikt, langfristig ist die Phillips-Kurve bei der natürlichen Arbeitslosenquote senkrecht.",
        ],
        r: 3,
        e: "Mit gegebenen Inflationserwartungen senkt höhere Inflation kurzfristig die Arbeitslosigkeit. Passen sich die Erwartungen an, kehrt die Arbeitslosigkeit zur natürlichen Quote zurück: die langfristige Phillips-Kurve ist vertikal.",
      },
      {
        t: "Makro · BIP-Berechnung",
        f: "Konsum C = 600, Investitionen I = 200, Staatsausgaben G = 250, Exporte = 150, Importe = 180 (in Mrd. €). Wie hoch ist das BIP in Mrd. €?",
        z: 1020,
        e: "Y = C + I + G + NX = 600 + 200 + 250 + (150 − 180) = 1020.",
      },
      {
        t: "Makro · Inflationsrate",
        f: "Der Warenkorb besteht aus 2 Broten und 1 Packung Kaffee. Im Basisjahr kostet ein Brot 2 € und Kaffee 5 €, im Folgejahr 2,50 € und 6 €. Wie hoch ist die Inflationsrate in Prozent? (2 Nachkommastellen)",
        z: 22.22,
        e: "Kosten des Warenkorbs: Basisjahr 2 · 2 + 5 = 9 €, Folgejahr 2 · 2,50 + 6 = 11 €.\nVPI = 11 / 9 · 100 = 122,22 → Inflation 22,22 %.",
      },
      {
        t: "Makro · Geldschöpfung",
        f: "Der Mindestreservesatz beträgt 10 %, Banken halten keine Überschussreserven und die Öffentlichkeit kein zusätzliches Bargeld. Die Zentralbank kauft von einer Bank Anleihen für 500 Mio. €. Um wie viele Mio. € steigt die Geldmenge höchstens?",
        z: 5000,
        e: "Geldschöpfungsmultiplikator = 1 / Reservesatz = 1 / 0,1 = 10.\nΔM = 10 · 500 = 5000 Mio. €.",
      },
      {
        t: "Makro · Multiplikator",
        f: "Die marginale Konsumneigung beträgt 0,8. Der Staat erhöht seine Ausgaben um 40 Mrd. €. Um wie viele Mrd. € steigt die gesamtwirtschaftliche Nachfrage höchstens (ohne Verdrängungseffekt)?",
        z: 200,
        e: "Ausgabenmultiplikator = 1 / (1 − MPC) = 1 / 0,2 = 5.\nΔAD = 5 · 40 = 200 Mrd. €.",
      },
    ],
  },
  {
    nr: 2,
    titel: "Probeklausur 2",
    aufgaben: [
      // ---------- Mikro ----------
      {
        t: "Mikro · Grenzbetrachtung",
        f: "Ein Flug kostet die Airline im Durchschnitt 300 € pro Sitz. Kurz vor Abflug ist noch ein Platz frei; die zusätzlichen Kosten eines weiteren Passagiers betragen 20 €. Ein Kunde bietet 80 €. Was sollte die Airline tun?",
        o: [
          "Ablehnen, weil 80 € unter den Durchschnittskosten liegen",
          "Annehmen, weil 80 € über den Grenzkosten liegen",
          "Ablehnen, weil sonst andere Kunden auch weniger zahlen wollen müssten",
          "Nur annehmen, wenn mindestens 300 € gezahlt werden",
        ],
        r: 1,
        e: "Rationale Entscheidungen erfolgen an der Grenze: zusätzlicher Erlös (80 €) gegen zusätzliche Kosten (20 €). Der Gewinn steigt um 60 €, die Durchschnittskosten sind hier irrelevant.",
      },
      {
        t: "Mikro · Produktionsmöglichkeitenkurve",
        f: "Welche Aussage über die Produktionsmöglichkeitenkurve stimmt?",
        o: [
          "Punkte außerhalb der Kurve sind mit heutigen Ressourcen erreichbar, aber ineffizient.",
          "Technischer Fortschritt dreht die Kurve nach innen.",
          "Punkte innerhalb der Kurve sind erreichbar, aber ineffizient.",
          "Auf der Kurve ist die Produktion eines Gutes immer ohne Verzicht auf das andere erhöhbar.",
        ],
        r: 2,
        e: "Innerhalb der Kurve werden Ressourcen nicht voll genutzt (ineffizient). Punkte außerhalb sind nicht erreichbar; auf der Kurve kostet mehr von einem Gut immer etwas vom anderen (Opportunitätskosten). Technischer Fortschritt verschiebt sie nach außen.",
      },
      {
        t: "Mikro · Nachfrage",
        f: "Druckerpatronen werden deutlich teurer. Was passiert auf dem Markt für Tintenstrahldrucker?",
        o: [
          "Die Nachfragekurve verschiebt sich nach links.",
          "Die Nachfragekurve verschiebt sich nach rechts.",
          "Es kommt zu einer Bewegung entlang der Nachfragekurve.",
          "Die Angebotskurve verschiebt sich nach rechts.",
        ],
        r: 0,
        e: "Drucker und Patronen sind Komplemente. Steigt der Preis des Komplements, sinkt die Nachfrage nach Druckern bei jedem Preis: Verschiebung nach links.",
      },
      {
        t: "Mikro · Kreuzpreiselastizität",
        f: "Die Kreuzpreiselastizität zwischen Gut X und Gut Y ist positiv. Was folgt daraus?",
        o: [
          "X und Y sind Komplemente.",
          "X ist ein inferiores Gut.",
          "X und Y sind unabhängig voneinander.",
          "X und Y sind Substitute.",
        ],
        r: 3,
        e: "Positive Kreuzpreiselastizität: steigt der Preis von Y, wird mehr X nachgefragt. Das kennzeichnet Substitute (z. B. Kaffee und Tee).",
      },
      {
        t: "Mikro · Angebotselastizität",
        f: "Warum ist das Angebot langfristig in der Regel elastischer als kurzfristig?",
        o: [
          "Weil die Nachfrage langfristig sinkt",
          "Weil Unternehmen langfristig Kapazitäten anpassen und neue Anbieter eintreten können",
          "Weil die Produktionskosten langfristig immer steigen",
          "Weil der Staat langfristig Höchstpreise setzt",
        ],
        r: 1,
        e: "Kurzfristig sind Fabriken und Anlagen fix. Langfristig können Unternehmen Kapazitäten aufbauen oder abbauen und Firmen in den Markt ein- oder austreten, daher reagiert die Angebotsmenge stärker auf den Preis.",
      },
      {
        t: "Mikro · Mindestlohn",
        f: "Ein Mindestlohn wird über dem Gleichgewichtslohn auf dem Markt für Geringqualifizierte eingeführt. Was passiert?",
        o: [
          "Nachfrageüberhang nach Arbeit",
          "Keine Wirkung auf die Beschäftigung",
          "Arbeitsangebotsüberschuss, also Arbeitslosigkeit",
          "Mehr Beschäftigung, weil Arbeit attraktiver wird",
        ],
        r: 2,
        e: "Ein bindender Mindestpreis auf dem Arbeitsmarkt: mehr Menschen wollen zu diesem Lohn arbeiten, Firmen fragen weniger Arbeit nach. Das Überschussangebot ist Arbeitslosigkeit.",
      },
      {
        t: "Mikro · Konsumentenrente",
        f: "Wie ist die Konsumentenrente eines Käufers definiert?",
        o: [
          "Zahlungsbereitschaft minus tatsächlich gezahlter Preis",
          "Preis minus Kosten des Anbieters",
          "Die gesamte Ausgabe für ein Gut",
          "Preis minus Zahlungsbereitschaft",
        ],
        r: 0,
        e: "Die Konsumentenrente ist der Betrag, den ein Käufer bereit gewesen wäre zu zahlen, abzüglich dessen, was er tatsächlich zahlt; grafisch die Fläche unter der Nachfragekurve und über dem Preis.",
      },
      {
        t: "Mikro · Laffer-Kurve",
        f: "Was zeigt die Laffer-Kurve?",
        o: [
          "Steuereinnahmen steigen immer proportional zum Steuersatz.",
          "Bei sehr hohen Steuersätzen kann eine Steuersenkung die Steuereinnahmen erhöhen.",
          "Der Wohlfahrtsverlust sinkt mit steigendem Steuersatz.",
          "Steuern haben keinen Einfluss auf die gehandelte Menge.",
        ],
        r: 1,
        e: "Mit steigendem Steuersatz schrumpft die Bemessungsgrundlage (Menge). Bei sehr hohen Sätzen überwiegt dieser Effekt, die Einnahmen fallen. Dort würde eine Senkung die Einnahmen erhöhen.",
      },
      {
        t: "Mikro · Zoll",
        f: "Ein kleines Importland erhebt einen Zoll auf Autos. Welche Aussage stimmt?",
        o: [
          "Die Importe steigen, weil der Inlandspreis sinkt.",
          "Die Gesamtwohlfahrt steigt, weil der Staat Zolleinnahmen hat.",
          "Die Konsumentenrente steigt.",
          "Die inländische Produktion steigt, die Importe sinken, es entsteht ein Wohlfahrtsverlust.",
        ],
        r: 3,
        e: "Der Inlandspreis steigt um den Zoll: inländische Produzenten bieten mehr an, Konsumenten fragen weniger nach, die Importe sinken. Der Verlust der Konsumenten ist größer als Produzentengewinn plus Zolleinnahmen.",
      },
      {
        t: "Mikro · Coase-Theorem",
        f: "Was besagt das Coase-Theorem?",
        o: [
          "Externalitäten lassen sich nur durch Steuern beseitigen.",
          "Bei geringen Transaktionskosten können private Verhandlungen eine effiziente Lösung erreichen, unabhängig davon, wem die Rechte zugeteilt sind.",
          "Öffentliche Güter werden vom Markt immer effizient bereitgestellt.",
          "Wer die Rechte hat, bestimmt, ob das Ergebnis effizient ist.",
        ],
        r: 1,
        e: "Können die Beteiligten ohne große Kosten verhandeln, einigen sie sich auf die effiziente Lösung. Die Rechteverteilung beeinflusst nur, wer wen bezahlt (Verteilung), nicht die Effizienz.",
      },
      {
        t: "Mikro · Güterarten",
        f: "Fischbestände im offenen Meer sind …",
        o: [
          "ein öffentliches Gut: nicht ausschließbar, nicht rivalisierend.",
          "ein Klubgut: ausschließbar, nicht rivalisierend.",
          "ein Allmendegut: nicht ausschließbar, aber rivalisierend.",
          "ein privates Gut: ausschließbar und rivalisierend.",
        ],
        r: 2,
        e: "Niemand kann vom Fischen ausgeschlossen werden, aber jeder gefangene Fisch fehlt anderen. Das ist ein Allmendegut, es droht Übernutzung (Tragik der Allmende).",
      },
      {
        t: "Mikro · Höchstpreis",
        f: "Nachfrage: Qd = 200 − 4P, Angebot: Qs = 6P − 50. Der Staat setzt einen Höchstpreis von 20 €. Wie groß ist der Nachfrageüberhang (in Stück)?",
        z: 50,
        e: "Gleichgewicht: 200 − 4P = 6P − 50 → P = 25, der Höchstpreis bindet.\nBei P = 20: Qd = 120, Qs = 70.\nNachfrageüberhang = 120 − 70 = 50.",
      },
      {
        t: "Mikro · Einkommenselastizität",
        f: "Steigt das Einkommen eines Haushalts von 2000 € auf 2400 €, steigt seine Nachfrage nach Kinobesuchen von 10 auf 11 pro Jahr. Wie hoch ist die Einkommenselastizität nach der Mittelwertmethode? (2 Nachkommastellen)",
        z: 0.52,
        e: "%ΔQ = 1 / 10,5 = 9,52 %\n%ΔI = 400 / 2200 = 18,18 %\nε = 9,52 / 18,18 = 0,52 (normales Gut, kein Luxusgut).",
      },
      {
        t: "Mikro · Gewinne aus Handel",
        f: "Inland: Qd = 100 − P, Qs = P. Das Land öffnet sich dem Freihandel, der Weltmarktpreis beträgt 30 €. Um wie viel steigt die Gesamtrente im Inland?",
        z: 400,
        e: "Ohne Handel: 100 − P = P → P = 50, Q = 50.\nBei P = 30: Qd = 70, Qs = 30, Importe = 40.\nWohlfahrtsgewinn = Dreieck = ½ · (50 − 30) · (70 − 30) = 400.",
      },
      {
        t: "Mikro · Monopol",
        f: "Ein Monopolist sieht sich der Nachfrage P = 100 − 2Q gegenüber und hat konstante Grenzkosten von 20 € (keine Fixkosten). Welchen Preis setzt er?",
        z: 60,
        e: "Grenzerlös: GE = 100 − 4Q.\nGE = GK: 100 − 4Q = 20 → Q = 20.\nPreis aus der Nachfrage: P = 100 − 2 · 20 = 60.",
      },
      // ---------- Makro ----------
      {
        t: "Makro · Nominales und reales BIP",
        f: "Von einem Jahr zum nächsten steigen alle Preise um 5 %, die produzierten Mengen bleiben gleich. Was gilt?",
        o: [
          "Das reale BIP steigt um 5 %, das nominale bleibt gleich.",
          "Nominales und reales BIP steigen beide um 5 %.",
          "Beide bleiben gleich.",
          "Das nominale BIP steigt um 5 %, das reale bleibt gleich.",
        ],
        r: 3,
        e: "Das nominale BIP bewertet Mengen zu laufenden Preisen und steigt mit den Preisen. Das reale BIP verwendet Preise eines Basisjahres und ändert sich nur mit den Mengen.",
      },
      {
        t: "Makro · VPI",
        f: "Warum überzeichnet der Verbraucherpreisindex die tatsächliche Erhöhung der Lebenshaltungskosten tendenziell?",
        o: [
          "Weil er Importgüter nicht enthält",
          "Weil Konsumenten auf relativ billiger gewordene Güter ausweichen, der Warenkorb aber fest ist",
          "Weil er nur Investitionsgüter erfasst",
          "Weil er jedes Jahr komplett neu gewichtet wird",
        ],
        r: 1,
        e: "Substitutionsverzerrung (fester Warenkorb), dazu neue Güter und nicht erfasste Qualitätsverbesserungen: alle drei führen dazu, dass der VPI die Inflation der Lebenshaltungskosten überschätzt.",
      },
      {
        t: "Makro · Produktivität",
        f: "Was gehört NICHT zu den Bestimmungsgründen der Produktivität nach Mankiw?",
        o: ["Sachkapital pro Arbeitskraft", "Humankapital pro Arbeitskraft", "Die Geldmenge pro Arbeitskraft", "Technisches Wissen"],
        r: 2,
        e: "Produktivität hängt ab von Sachkapital, Humankapital, natürlichen Ressourcen und technischem Wissen, jeweils pro Arbeitskraft. Die Geldmenge ist eine nominale Größe und bestimmt langfristig nur das Preisniveau.",
      },
      {
        t: "Makro · Kreditmarkt",
        f: "Die Regierung führt Steueranreize für privates Sparen ein. Was passiert auf dem Kreditmarkt?",
        o: [
          "Das Kreditangebot steigt, der Realzins sinkt, die Investitionen steigen.",
          "Die Kreditnachfrage steigt, der Realzins steigt.",
          "Das Kreditangebot sinkt, der Realzins steigt.",
          "Die Kreditnachfrage sinkt, der Realzins sinkt, die Investitionen sinken.",
        ],
        r: 0,
        e: "Mehr Sparen bei jedem Zins: das Kreditangebot verschiebt sich nach rechts. Der Realzins sinkt, die nachgefragte Menge an Krediten (Investitionen) steigt entlang der Nachfragekurve.",
      },
      {
        t: "Makro · Arbeitslosenquote",
        f: "Viele Arbeitslose geben die Suche entmutigt auf. Was passiert mit der gemessenen Arbeitslosenquote?",
        o: [
          "Sie steigt, weil diese Personen weiterhin arbeitslos sind.",
          "Sie bleibt gleich.",
          "Sie steigt, weil die Erwerbsquote sinkt.",
          "Sie sinkt, obwohl sich die Lage nicht verbessert hat.",
        ],
        r: 3,
        e: "Wer nicht mehr sucht, gilt nicht mehr als Erwerbsperson. Zähler (Arbeitslose) und Nenner (Erwerbspersonen) sinken gleich stark, die Quote fällt. Deshalb unterschätzt die Quote das Problem.",
      },
      {
        t: "Makro · Gewerkschaften",
        f: "Gewerkschaften setzen Löhne über dem Gleichgewichtslohn durch. Welche Wirkung erwartet man?",
        o: [
          "Insider profitieren, Outsider finden schwerer eine Stelle; die Arbeitslosigkeit steigt.",
          "Mehr Beschäftigung, weil die Kaufkraft steigt",
          "Keine Wirkung auf die Arbeitslosigkeit",
          "Nur friktionelle Arbeitslosigkeit entsteht.",
        ],
        r: 0,
        e: "Ein Lohn über dem Gleichgewicht erzeugt ein Überschussangebot an Arbeit (strukturelle Arbeitslosigkeit). Beschäftigte Mitglieder (Insider) gewinnen, Arbeitssuchende (Outsider) verlieren.",
      },
      {
        t: "Makro · Geldfunktionen",
        f: "Welche ist KEINE der drei Funktionen des Geldes?",
        o: ["Tauschmittel", "Recheneinheit", "Wertaufbewahrungsmittel", "Produktionsfaktor"],
        r: 3,
        e: "Geld dient als Tauschmittel, Recheneinheit und Wertaufbewahrungsmittel. Produktionsfaktoren sind Arbeit, Kapital und natürliche Ressourcen.",
      },
      {
        t: "Makro · Fisher-Effekt",
        f: "Das Geldmengenwachstum steigt dauerhaft. Was passiert langfristig nach dem Fisher-Effekt?",
        o: [
          "Der Realzins steigt eins zu eins mit der Inflation.",
          "Der Nominalzins sinkt, weil mehr Geld verfügbar ist.",
          "Der Nominalzins steigt eins zu eins mit der Inflation, der Realzins bleibt gleich.",
          "Nominal- und Realzins bleiben gleich.",
        ],
        r: 2,
        e: "Mehr Geldmengenwachstum bedeutet mehr Inflation. Der Realzins wird langfristig am Kreditmarkt real bestimmt; also passt sich der Nominalzins (i = r + π) eins zu eins an die Inflation an.",
      },
      {
        t: "Makro · Kaufkraftparität",
        f: "Nach der Kaufkraftparitätentheorie gilt: Das Preisniveau im Inland steigt stärker als im Ausland. Was passiert mit dem nominalen Wechselkurs (Einheiten Auslandswährung pro Einheit Inlandswährung)?",
        o: [
          "Er steigt, die Inlandswährung wertet auf.",
          "Er sinkt, die Inlandswährung wertet ab.",
          "Er bleibt gleich, weil der reale Wechselkurs gleich bleibt.",
          "Er hängt nur von den Zinsen ab.",
        ],
        r: 1,
        e: "Kaufkraftparität: e = P* / P. Steigt P stärker als P*, sinkt e: die Inlandswährung verliert an Wert, weil sie im Inland weniger kaufen kann.",
      },
      {
        t: "Makro · Angebotsschock",
        f: "Der Ölpreis steigt stark. Was passiert kurzfristig im AS-AD-Modell?",
        o: [
          "AD verschiebt sich nach rechts, Output und Preise steigen.",
          "Die langfristige AS-Kurve verschiebt sich nach rechts.",
          "Die kurzfristige AS-Kurve verschiebt sich nach links: Output sinkt, Preisniveau steigt (Stagflation).",
          "Die kurzfristige AS-Kurve verschiebt sich nach rechts: Output steigt, Preise sinken.",
        ],
        r: 2,
        e: "Höhere Produktionskosten verringern bei jedem Preisniveau das Angebot: SRAS nach links. Neues Gleichgewicht mit weniger Output und höherem Preisniveau, also Stagflation.",
      },
      {
        t: "Makro · Geldpolitik im AS-AD-Modell",
        f: "Die Zentralbank erhöht die Geldmenge. Was passiert kurzfristig nach der Liquiditätspräferenztheorie?",
        o: [
          "Der Zins sinkt, die Investitionen steigen, AD verschiebt sich nach rechts.",
          "Der Zins steigt, AD verschiebt sich nach links.",
          "Nur das Preisniveau steigt, der Output bleibt gleich.",
          "Die SRAS-Kurve verschiebt sich nach links.",
        ],
        r: 0,
        e: "Mehr Geldangebot senkt bei gegebener Geldnachfrage den Zins. Niedrigere Zinsen erhöhen die Investitionen, die gesamtwirtschaftliche Nachfrage steigt (AD nach rechts).",
      },
      {
        t: "Makro · BIP-Deflator",
        f: "Das nominale BIP 2025 beträgt 1320 Mrd. €, das reale BIP 2025 (zu Preisen des Basisjahres) 1200 Mrd. €. Wie hoch ist der BIP-Deflator 2025?",
        z: 110,
        e: "Deflator = nominales BIP / reales BIP · 100 = 1320 / 1200 · 100 = 110.",
      },
      {
        t: "Makro · Wachstum",
        f: "Das reale BIP pro Kopf wächst um 2 % pro Jahr. Nach wie vielen Jahren hat es sich ungefähr verdoppelt (70er-Regel)?",
        z: 35,
        tol: 0.5,
        e: "70er-Regel: Verdopplungszeit ≈ 70 / Wachstumsrate in % = 70 / 2 = 35 Jahre.",
      },
      {
        t: "Makro · Arbeitslosenquote",
        f: "Die erwerbsfähige Bevölkerung umfasst 80 Mio. Personen, davon sind 42 Mio. erwerbstätig und 3 Mio. arbeitslos. Wie hoch ist die Arbeitslosenquote in Prozent? (2 Nachkommastellen)",
        z: 6.67,
        e: "Erwerbspersonen = 42 + 3 = 45 Mio.\nArbeitslosenquote = 3 / 45 · 100 = 6,67 %.\n(Erwerbsquote = 45 / 80 = 56,25 %.)",
      },
      {
        t: "Makro · Quantitätsgleichung",
        f: "Die Geldmenge beträgt 800, das reale BIP 2000 und das Preisniveau 1,2. Wie hoch ist die Umlaufgeschwindigkeit des Geldes?",
        z: 3,
        e: "Quantitätsgleichung: M · V = P · Y → V = P · Y / M = 1,2 · 2000 / 800 = 3.",
      },
    ],
  },
  {
    nr: 3,
    titel: "Probeklausur 3",
    aufgaben: [
      // ---------- Mikro ----------
      {
        t: "Mikro · Rolle des Staates",
        f: "Welche Begründung für einen Eingriff des Staates in Märkte ist nach Mankiw eine Effizienz-Begründung?",
        o: [
          "Die Einkommen sind sehr ungleich verteilt.",
          "Ein Unternehmen hat Marktmacht und verknappt die Menge.",
          "Die Preise sind gestiegen.",
          "Die Nachfrage nach einem Gut ist gesunken.",
        ],
        r: 1,
        e: "Staatseingriffe können Effizienz verbessern, wenn Marktversagen vorliegt: Externalitäten oder Marktmacht. Eine ungleiche Verteilung ist ein Gerechtigkeitsargument, Preisänderungen allein sind kein Marktversagen.",
      },
      {
        t: "Mikro · Komparativer Vorteil",
        f: "Wann hat eine Person einen komparativen Vorteil bei der Produktion eines Gutes?",
        o: [
          "Wenn sie das Gut mit weniger Arbeitsstunden herstellen kann als andere",
          "Wenn sie das Gut zu niedrigeren Opportunitätskosten herstellen kann als andere",
          "Wenn sie von dem Gut mehr verbraucht als andere",
          "Wenn sie das Gut zum höchsten Preis verkauft",
        ],
        r: 1,
        e: "Der komparative Vorteil bezieht sich auf die Opportunitätskosten. Weniger Arbeitsstunden (höhere Produktivität) beschreibt dagegen den absoluten Vorteil.",
      },
      {
        t: "Mikro · Angebot",
        f: "Was führt NICHT zu einer Verschiebung der Angebotskurve eines Gutes?",
        o: [
          "Ein Anstieg der Lohnkosten",
          "Eine neue, kostensparende Technologie",
          "Ein Anstieg des Preises des Gutes selbst",
          "Der Markteintritt zusätzlicher Anbieter",
        ],
        r: 2,
        e: "Ändert sich der Preis des Gutes selbst, bewegt man sich entlang der Angebotskurve. Inputpreise, Technologie, Erwartungen und die Zahl der Anbieter verschieben die Kurve.",
      },
      {
        t: "Mikro · Elastizität entlang der Nachfragekurve",
        f: "Die Nachfragekurve ist eine fallende Gerade. Welche Aussage stimmt?",
        o: [
          "Die Elastizität ist überall gleich, weil die Steigung konstant ist.",
          "Im oberen Teil (hoher Preis) ist die Nachfrage unelastisch.",
          "Der Umsatz ist am Mittelpunkt der Geraden maximal.",
          "Im unteren Teil (niedriger Preis) ist die Nachfrage elastisch.",
        ],
        r: 2,
        e: "Bei konstanter Steigung ändert sich die Elastizität: oben elastisch, unten unelastisch, am Mittelpunkt |ε| = 1. Dort ist der Umsatz maximal.",
      },
      {
        t: "Mikro · Bestimmungsgründe der Elastizität",
        f: "Was macht die Nachfrage nach einem Gut tendenziell UNELASTISCHER?",
        o: [
          "Es gibt viele enge Substitute.",
          "Das Gut ist ein Luxusgut.",
          "Der betrachtete Zeitraum ist lang.",
          "Das Gut ist lebensnotwendig.",
        ],
        r: 3,
        e: "Notwendige Güter (z. B. Medikamente) werden auch bei Preissteigerungen gekauft. Enge Substitute, Luxusgüter, eng abgegrenzte Märkte und lange Zeiträume machen die Nachfrage elastischer.",
      },
      {
        t: "Mikro · Steuern auf Käufer oder Verkäufer",
        f: "Eine Mengensteuer von 1 € pro Stück wird statt bei den Verkäufern bei den Käufern erhoben. Was ändert sich am Marktergebnis?",
        o: [
          "Die Käufer tragen nun die ganze Last.",
          "Die Verkäufer tragen nun die ganze Last.",
          "Die gehandelte Menge steigt.",
          "Nichts: Menge, Käufer- und Verkäuferpreis bleiben gleich.",
        ],
        r: 3,
        e: "Ob die Kurve des Angebots nach oben oder die der Nachfrage nach unten verschoben wird: es entsteht derselbe Keil zwischen Käufer- und Verkäuferpreis. Die Aufteilung der Last hängt nur von den Elastizitäten ab.",
      },
      {
        t: "Mikro · Markteffizienz",
        f: "Was gilt im Gleichgewicht eines Wettbewerbsmarktes ohne Externalitäten?",
        o: [
          "Die Summe aus Konsumenten- und Produzentenrente ist maximal.",
          "Die Konsumentenrente ist maximal, die Produzentenrente null.",
          "Alle Konsumenten bekommen so viel, wie sie wollen, unabhängig vom Preis.",
          "Der Preis entspricht der höchsten Zahlungsbereitschaft.",
        ],
        r: 0,
        e: "Das Marktgleichgewicht maximiert die Gesamtrente: es kaufen die Nachfrager mit der höchsten Zahlungsbereitschaft, es produzieren die Anbieter mit den niedrigsten Kosten, und die Menge ist effizient.",
      },
      {
        t: "Mikro · Zusatzlast und Elastizität",
        f: "Wann ist der Wohlfahrtsverlust einer Steuer besonders groß?",
        o: [
          "Wenn Angebot und Nachfrage sehr unelastisch sind",
          "Wenn Angebot und Nachfrage sehr elastisch sind",
          "Wenn die Steuer bei den Käufern erhoben wird",
          "Wenn die Steuereinnahmen hoch sind",
        ],
        r: 1,
        e: "Je elastischer Angebot und Nachfrage, desto stärker reagiert die Menge auf die Steuer, desto größer ist das Wohlfahrtsdreieck.",
      },
      {
        t: "Mikro · Export",
        f: "Der Weltmarktpreis für Weizen liegt über dem inländischen Gleichgewichtspreis. Was passiert nach der Öffnung zum Freihandel?",
        o: [
          "Das Land importiert Weizen, Konsumenten gewinnen.",
          "Das Land exportiert Weizen, Produzenten gewinnen und Konsumenten verlieren.",
          "Das Land exportiert Weizen, Konsumenten gewinnen.",
          "Die Gesamtwohlfahrt sinkt.",
        ],
        r: 1,
        e: "Der Inlandspreis steigt auf den Weltpreis, das Land exportiert. Die Produzentenrente steigt stärker, als die Konsumentenrente sinkt; die Gesamtwohlfahrt steigt.",
      },
      {
        t: "Mikro · Positive Externalität",
        f: "Bildung hat positive externe Effekte. Was gilt ohne staatlichen Eingriff?",
        o: [
          "Es wird mehr Bildung nachgefragt als effizient.",
          "Es wird genau die effiziente Menge an Bildung erworben.",
          "Es wird weniger Bildung erworben als effizient; eine Subvention kann helfen.",
          "Eine Steuer auf Bildung stellt Effizienz her.",
        ],
        r: 2,
        e: "Der soziale Wert liegt über dem privaten. Der Markt berücksichtigt nur den privaten Nutzen, daher ist die Marktmenge zu klein. Eine Subvention in Höhe des externen Nutzens internalisiert ihn.",
      },
      {
        t: "Mikro · Betriebsminimum",
        f: "Wann stellt ein Unternehmen im vollkommenen Wettbewerb seine Produktion kurzfristig ein?",
        o: [
          "Wenn der Preis unter den durchschnittlichen Gesamtkosten liegt",
          "Wenn der Gewinn negativ ist",
          "Wenn der Preis unter den Grenzkosten liegt",
          "Wenn der Preis unter den durchschnittlichen variablen Kosten liegt",
        ],
        r: 3,
        e: "Kurzfristig sind Fixkosten versunken. Das Unternehmen produziert weiter, solange der Preis die durchschnittlichen variablen Kosten deckt. Unter dem Minimum der DVC stellt es ein. Langfristiger Marktaustritt dagegen bei P < DTC.",
      },
      {
        t: "Mikro · Produzentenrente",
        f: "Nachfrage: Qd = 90 − 3P, Angebot: Qs = 2P − 10. Wie hoch ist die Produzentenrente im Gleichgewicht?",
        z: 225,
        e: "Gleichgewicht: 90 − 3P = 2P − 10 → P = 20, Q = 30.\nAngebot beginnt bei P = 5 (Qs = 0).\nPR = ½ · 30 · (20 − 5) = 225.",
      },
      {
        t: "Mikro · Steuereinnahmen",
        f: "Nachfrage: Qd = 120 − 2P, Angebot: Qs = 2P. Auf jede Einheit wird eine Steuer von 6 € bei den Anbietern erhoben. Wie hoch sind die Steuereinnahmen?",
        z: 324,
        e: "Mit Steuer erhalten Anbieter P − 6: 120 − 2P = 2(P − 6) → P = 33 (Käuferpreis), Verkäuferpreis 27.\nMenge: Q = 120 − 66 = 54.\nSteuereinnahmen = 6 · 54 = 324.",
      },
      {
        t: "Mikro · Langfristiges Gleichgewicht",
        f: "Alle Unternehmen eines Wettbewerbsmarktes haben die Kosten TC = 50 + 2Q². Wie hoch ist der Marktpreis im langfristigen Gleichgewicht?",
        z: 20,
        e: "Langfristig gilt P = Minimum der DTC.\nDTC = 50/Q + 2Q; Minimum, wo DTC = GK: 50/Q + 2Q = 4Q → Q = 5.\nDTC(5) = 10 + 10 = 20 → P = 20.",
      },
      {
        t: "Mikro · Kreuzpreiselastizität",
        f: "Steigt der Kaffeepreis von 4 € auf 5 €, steigt die nachgefragte Menge an Tee von 100 auf 120 Packungen. Wie hoch ist die Kreuzpreiselastizität nach der Mittelwertmethode? (2 Nachkommastellen)",
        z: 0.82,
        e: "%ΔQ(Tee) = 20 / 110 = 18,18 %\n%ΔP(Kaffee) = 1 / 4,5 = 22,22 %\nε = 18,18 / 22,22 = 0,82 > 0 → Substitute.",
      },
      // ---------- Makro ----------
      {
        t: "Makro · Grenzen des BIP",
        f: "Was wird im BIP NICHT erfasst?",
        o: [
          "Der Lohn einer angestellten Haushaltshilfe",
          "Unbezahlte Hausarbeit",
          "Die Mietzahlung für eine Wohnung",
          "Ein neu gebautes Bürogebäude",
        ],
        r: 1,
        e: "Das BIP erfasst Marktransaktionen (plus wenige Unterstellungen wie die Eigenmiete). Unbezahlte Haushaltsproduktion, Freizeit und Umweltqualität fehlen.",
      },
      {
        t: "Makro · Unerwartete Inflation",
        f: "Die Inflation fällt unerwartet höher aus, als bei Abschluss eines Kreditvertrags mit festem Nominalzins erwartet. Wer profitiert?",
        o: ["Der Gläubiger", "Der Schuldner", "Keiner von beiden", "Beide gleichermaßen"],
        r: 1,
        e: "Der tatsächliche Realzins (Nominalzins minus Inflation) ist niedriger als erwartet. Der Schuldner zahlt real weniger zurück, der Gläubiger verliert: willkürliche Umverteilung durch unerwartete Inflation.",
      },
      {
        t: "Makro · Sparen und Wachstum",
        f: "Ein Land erhöht dauerhaft seine Sparquote. Was folgt nach Mankiw?",
        o: [
          "Das Wachstum ist dauerhaft höher.",
          "Das Wachstum ist vorübergehend höher, langfristig liegt das Niveau von Produktivität und Einkommen höher.",
          "Das Einkommen sinkt, weil weniger konsumiert wird.",
          "Es gibt keinen Effekt, weil Kapital konstante Erträge hat.",
        ],
        r: 1,
        e: "Wegen abnehmender Grenzerträge des Kapitals führt mehr Sparen nur vorübergehend zu höherem Wachstum. Langfristig ist das Niveau des Einkommens höher, die Wachstumsrate nicht.",
      },
      {
        t: "Makro · Investitionsförderung",
        f: "Der Staat führt eine Steuergutschrift für Investitionen ein. Was passiert auf dem Kreditmarkt?",
        o: [
          "Die Kreditnachfrage steigt, Realzins und Sparen steigen.",
          "Das Kreditangebot steigt, der Realzins sinkt.",
          "Die Kreditnachfrage sinkt, der Realzins sinkt.",
          "Nichts, weil Sparen gleich Investition ist.",
        ],
        r: 0,
        e: "Investitionen werden attraktiver: Firmen fragen bei jedem Zins mehr Kredite nach (Nachfrage nach rechts). Der Realzins steigt, dadurch wird mehr gespart, und die Menge der Kredite steigt.",
      },
      {
        t: "Makro · Natürliche Arbeitslosigkeit",
        f: "Woraus setzt sich die natürliche Arbeitslosenquote zusammen?",
        o: [
          "Konjunkturelle und friktionelle Arbeitslosigkeit",
          "Nur konjunkturelle Arbeitslosigkeit",
          "Friktionelle und strukturelle Arbeitslosigkeit",
          "Strukturelle und konjunkturelle Arbeitslosigkeit",
        ],
        r: 2,
        e: "Die natürliche Arbeitslosigkeit ist die dauerhafte Arbeitslosigkeit aus Sucharbeitslosigkeit (friktionell) und Lohnstarrheiten (strukturell). Die konjunkturelle Arbeitslosigkeit ist die Abweichung davon.",
      },
      {
        t: "Makro · Erwerbspersonen",
        f: "Wer zählt in der Statistik als arbeitslos?",
        o: [
          "Ein Student, der nicht arbeitet und keine Stelle sucht",
          "Eine Rentnerin",
          "Ein Teilzeitbeschäftigter, der lieber Vollzeit arbeiten würde",
          "Eine Person ohne Job, die in den letzten Wochen aktiv eine Stelle gesucht hat",
        ],
        r: 3,
        e: "Arbeitslos ist, wer keine Arbeit hat, aber aktiv sucht und verfügbar ist. Studierende und Rentner ohne Suche sind keine Erwerbspersonen, Teilzeitbeschäftigte sind erwerbstätig.",
      },
      {
        t: "Makro · Mindestreserve",
        f: "Die Zentralbank erhöht den Mindestreservesatz. Was passiert?",
        o: [
          "Der Geldschöpfungsmultiplikator sinkt, die Geldmenge sinkt.",
          "Der Geldschöpfungsmultiplikator steigt, die Geldmenge steigt.",
          "Die Geldmenge steigt, weil Banken sicherer sind.",
          "Nichts, weil die Reserven gleich bleiben.",
        ],
        r: 0,
        e: "Der Multiplikator ist 1 / Reservesatz. Ein höherer Satz bedeutet, dass Banken pro Euro Einlagen weniger verleihen können: Multiplikator und Geldmenge sinken.",
      },
      {
        t: "Makro · Kosten der Inflation",
        f: "Was ist nach Mankiw KEINE Kostenart der Inflation, sondern ein Trugschluss?",
        o: [
          "Schuhsohlenkosten",
          "Menükosten",
          "Inflation senkt automatisch die Kaufkraft aller Einkommen.",
          "Verzerrung relativer Preise",
        ],
        r: 2,
        e: "Inflationstrugschluss: Mit den Preisen steigen langfristig auch die Nominaleinkommen, Inflation senkt die realen Einkommen nicht automatisch. Echte Kosten sind Schuhsohlen- und Menükosten, Preisverzerrungen, Steuerverzerrungen, Verwirrung und Umverteilung.",
      },
      {
        t: "Makro · Kapitalflucht",
        f: "Anleger ziehen wegen politischer Unsicherheit Kapital aus einem Land ab (Kapitalflucht). Was passiert im Modell der offenen Volkswirtschaft?",
        o: [
          "Der Realzins sinkt, die Inlandswährung wertet real auf.",
          "Der Realzins steigt, die Inlandswährung wertet real ab, die Nettoexporte steigen.",
          "Der Realzins steigt, die Inlandswährung wertet real auf, die Nettoexporte sinken.",
          "Es ändert sich nur der nominale Wechselkurs.",
        ],
        r: 1,
        e: "Der Nettokapitalabfluss (NCO) steigt: die Kreditnachfrage steigt, der Realzins steigt. Auf dem Devisenmarkt wird mehr Inlandswährung angeboten, sie wertet real ab, die Nettoexporte steigen.",
      },
      {
        t: "Makro · Langfristiges Angebot",
        f: "Warum ist die langfristige gesamtwirtschaftliche Angebotskurve (LRAS) senkrecht?",
        o: [
          "Weil die Preise langfristig starr sind",
          "Weil der Staat die Produktion festlegt",
          "Weil die Nachfrage langfristig konstant ist",
          "Weil das langfristige Produktionsniveau nur von Arbeit, Kapital, Ressourcen und Technologie abhängt, nicht vom Preisniveau",
        ],
        r: 3,
        e: "Langfristig gilt die klassische Dichotomie: das Preisniveau beeinflusst die realen Bestimmungsgründe der Produktion nicht. Das natürliche Produktionsniveau ist daher unabhängig vom Preisniveau.",
      },
      {
        t: "Makro · Automatische Stabilisatoren",
        f: "Welches Beispiel ist ein automatischer Stabilisator?",
        o: [
          "Ein beschlossenes Konjunkturpaket",
          "Eine Leitzinssenkung der Zentralbank",
          "Die Arbeitslosenversicherung",
          "Eine einmalige Steuersenkung",
        ],
        r: 2,
        e: "Automatische Stabilisatoren wirken ohne neue Beschlüsse: in der Rezession steigen Zahlungen der Arbeitslosenversicherung und sinken Steuereinnahmen, das stützt die Nachfrage. Konjunkturpakete und Zinssenkungen sind diskretionäre Politik.",
      },
      {
        t: "Makro · Realzins",
        f: "Der Nominalzins beträgt 6 %, die Inflationsrate 2,5 %. Wie hoch ist der Realzins in Prozent (Näherung)?",
        z: 3.5,
        e: "Realzins ≈ Nominalzins − Inflationsrate = 6 − 2,5 = 3,5 %.",
      },
      {
        t: "Makro · Nationales Sparen",
        f: "Geschlossene Volkswirtschaft: Y = 5000, C = 3500, G = 900, Steuern T = 1000 (in Mrd. €). Wie hoch ist das nationale Sparen in Mrd. €?",
        z: 600,
        e: "Nationales Sparen S = Y − C − G = 5000 − 3500 − 900 = 600.\n(Privates Sparen Y − T − C = 500, öffentliches Sparen T − G = 100.)",
      },
      {
        t: "Makro · Geldschöpfung",
        f: "Eine Bank hat Einlagen von 1000 und Reserven von 250. Der Mindestreservesatz beträgt 20 %. Sie verleiht ihre Überschussreserven, alle anderen Banken halten nur die Mindestreserve, es gibt keine Bargeldhaltung. Um wie viel kann die Geldmenge dadurch höchstens steigen?",
        z: 250,
        e: "Mindestreserve = 0,2 · 1000 = 200 → Überschussreserve = 50.\nMultiplikator = 1 / 0,2 = 5 → ΔM = 5 · 50 = 250.",
      },
      {
        t: "Makro · Steuermultiplikator",
        f: "Die marginale Konsumneigung beträgt 0,75. Der Staat senkt die Steuern um 20 Mrd. €. Um wie viele Mrd. € steigt die gesamtwirtschaftliche Nachfrage höchstens (ohne Verdrängungseffekt)?",
        z: 60,
        e: "Erste Runde: Konsum steigt um 0,75 · 20 = 15.\nMultiplikator 1 / (1 − 0,75) = 4 → ΔAD = 4 · 15 = 60.",
      },
    ],
  },
  {
    nr: 4,
    titel: "Probeklausur 4",
    aufgaben: [
      // ---------- Mikro ----------
      {
        t: "Mikro · Anreize",
        f: "Nach Einführung der Gurtpflicht fahren manche Autofahrer schneller und riskanter. Welches Prinzip der Volkswirtschaftslehre zeigt sich hier?",
        o: [
          "Menschen reagieren auf Anreize.",
          "Handel kann jeden besser stellen.",
          "Märkte sind gewöhnlich gut für die Organisation des Wirtschaftslebens.",
          "Der Lebensstandard hängt von der Produktivität ab.",
        ],
        r: 0,
        e: "Der Gurt senkt die Kosten eines Unfalls für den Fahrer, also ändert sich sein Verhalten (Peltzman-Effekt): Menschen reagieren auf Anreize.",
      },
      {
        t: "Mikro · Tauschverhältnis",
        f: "In Land A kostet 1 Einheit Wein 2 Einheiten Tuch (Opportunitätskosten), in Land B 3 Einheiten Tuch. Bei welchem Tauschverhältnis (Tuch pro Wein) profitieren beide Länder vom Handel?",
        o: ["1,5 Tuch pro Wein", "2,5 Tuch pro Wein", "3,5 Tuch pro Wein", "4 Tuch pro Wein"],
        r: 1,
        e: "A exportiert Wein und will mehr als 2 Tuch dafür, B importiert Wein und will weniger als 3 Tuch zahlen. Vorteilhaft für beide ist jedes Verhältnis zwischen 2 und 3, also 2,5.",
      },
      {
        t: "Mikro · Doppelte Verschiebung",
        f: "Bei einem normalen Gut sinken die Einkommen der Haushalte, gleichzeitig wird eine kostensparende Produktionstechnik eingeführt. Was passiert?",
        o: [
          "Preis steigt, Menge sinkt",
          "Preis unbestimmt, Menge steigt",
          "Preis sinkt, Menge unbestimmt",
          "Preis und Menge steigen",
        ],
        r: 2,
        e: "Nachfrage nach links (normales Gut, weniger Einkommen), Angebot nach rechts (Technik). Beide senken den Preis; auf die Menge wirken sie gegensätzlich, sie ist unbestimmt.",
      },
      {
        t: "Mikro · Vollkommen unelastische Nachfrage",
        f: "Die Nachfrage nach Insulin ist vollkommen unelastisch. Auf Insulin wird eine Mengensteuer erhoben. Wer trägt die Steuer?",
        o: [
          "Die Anbieter vollständig",
          "Beide je zur Hälfte",
          "Niemand, weil die Menge gleich bleibt",
          "Die Nachfrager vollständig",
        ],
        r: 3,
        e: "Bei senkrechter Nachfragekurve bleibt die Menge gleich, der Käuferpreis steigt um die volle Steuer. Die Nachfrager tragen die ganze Last, ein Wohlfahrtsverlust entsteht nicht.",
      },
      {
        t: "Mikro · Elastizität und Erlös",
        f: "Eine Missernte senkt das Angebot an Weizen. Die Nachfrage nach Weizen ist unelastisch. Was passiert mit dem Gesamterlös der Bauern?",
        o: [
          "Er steigt.",
          "Er sinkt, weil weniger verkauft wird.",
          "Er bleibt gleich.",
          "Er sinkt, weil der Preis sinkt.",
        ],
        r: 0,
        e: "Das Angebot sinkt, der Preis steigt. Bei unelastischer Nachfrage steigt der Preis prozentual stärker als die Menge sinkt, also steigt der Erlös.",
      },
      {
        t: "Mikro · Mindestpreis",
        f: "Der Staat legt für Milch einen bindenden Mindestpreis über dem Gleichgewichtspreis fest. Was ist die Folge?",
        o: [
          "Ein Nachfrageüberhang",
          "Ein Angebotsüberschuss",
          "Keine Wirkung",
          "Die gehandelte Menge steigt.",
        ],
        r: 1,
        e: "Über dem Gleichgewichtspreis bieten die Produzenten mehr an, als nachgefragt wird: Angebotsüberschuss. Die gehandelte Menge sinkt auf die nachgefragte Menge.",
      },
      {
        t: "Mikro · Produzentenrente",
        f: "Wie ist die Produzentenrente eines Verkäufers definiert?",
        o: [
          "Erlös minus Steuern",
          "Kosten minus Preis",
          "Erhaltener Preis minus seine Kosten (Mindestverkaufspreis)",
          "Zahlungsbereitschaft minus Preis",
        ],
        r: 2,
        e: "Produzentenrente = Betrag, den der Verkäufer erhält, minus seine Kosten; grafisch die Fläche über der Angebotskurve und unter dem Preis.",
      },
      {
        t: "Mikro · Wohlfahrtsverlust",
        f: "Wie ist der Wohlfahrtsverlust (Zusatzlast) einer Steuer definiert?",
        o: [
          "Die gesamten Steuereinnahmen",
          "Der Rückgang der Konsumentenrente",
          "Der Anstieg des Marktpreises",
          "Der Rückgang von Konsumenten- und Produzentenrente, der über die Steuereinnahmen hinausgeht",
        ],
        r: 3,
        e: "Käufer und Verkäufer verlieren Rente; ein Teil davon fließt als Steuereinnahmen an den Staat. Der Rest geht verloren, weil Tauschvorgänge unterbleiben: das ist die Zusatzlast.",
      },
      {
        t: "Mikro · Importzoll",
        f: "Ein kleines Land erhebt einen Importzoll auf Stahl. Welche Aussage stimmt?",
        o: [
          "Der Weltmarktpreis sinkt um den Zoll.",
          "Der Inlandspreis steigt um den Zoll, der Staat erhält Zolleinnahmen, und es entsteht ein Wohlfahrtsverlust.",
          "Konsumenten profitieren, weil der Staat die Zolleinnahmen verteilt.",
          "Die Importe steigen.",
        ],
        r: 1,
        e: "Ein kleines Land beeinflusst den Weltpreis nicht. Der Inlandspreis steigt um den Zoll, die Importe sinken, und es entstehen zwei Wohlfahrtsverlust-Dreiecke (Überproduktion und Unterkonsum).",
      },
      {
        t: "Mikro · Tragik der Allmende",
        f: "Warum werden Allmendegüter übernutzt?",
        o: [
          "Weil sie zu teuer sind",
          "Weil sie ausschließbar sind",
          "Weil der Einzelne die Kosten nicht berücksichtigt, die seine Nutzung anderen verursacht",
          "Weil sie nicht rivalisierend sind",
        ],
        r: 2,
        e: "Allmendegüter sind rivalisierend, aber nicht ausschließbar. Jede Nutzung verringert die Menge für andere (negative Externalität), die niemand einpreist.",
      },
      {
        t: "Mikro · Preisdiskriminierung",
        f: "Ein Monopolist kann vollkommene Preisdiskriminierung betreiben. Was gilt?",
        o: [
          "Die Konsumentenrente ist maximal.",
          "Es entsteht ein größerer Wohlfahrtsverlust als ohne Diskriminierung.",
          "Die Menge ist kleiner als im Monopol ohne Diskriminierung.",
          "Es entsteht kein Wohlfahrtsverlust, die Konsumentenrente ist null.",
        ],
        r: 3,
        e: "Jeder Käufer zahlt genau seine Zahlungsbereitschaft. Es wird die effiziente Menge verkauft, also kein Wohlfahrtsverlust, aber die gesamte Rente geht an den Monopolisten.",
      },
      {
        t: "Mikro · Preiselastizität",
        f: "Nachfrage: Qd = 100 − 5P. Der Preis steigt von 6 € auf 8 €. Wie groß ist der Betrag der Preiselastizität nach der Mittelwertmethode? (2 Nachkommastellen)",
        z: 0.54,
        e: "Mengen: bei P = 6 Q = 70, bei P = 8 Q = 60.\n%ΔQ = −10 / 65 = −15,38 %, %ΔP = 2 / 7 = 28,57 %.\n|ε| = 15,38 / 28,57 = 0,54 (unelastisch).",
      },
      {
        t: "Mikro · Gesamtrente",
        f: "Nachfrage: Qd = 60 − P, Angebot: Qs = 2P. Wie hoch ist die Gesamtrente (Konsumenten- plus Produzentenrente) im Gleichgewicht?",
        z: 1200,
        e: "Gleichgewicht: 60 − P = 2P → P = 20, Q = 40.\nKR = ½ · 40 · (60 − 20) = 800, PR = ½ · 40 · 20 = 400.\nGesamtrente = 1200.",
      },
      {
        t: "Mikro · Zolleinnahmen",
        f: "Inland: Qd = 200 − 2P, Qs = 2P − 40. Der Weltmarktpreis beträgt 40 €. Das Land erhebt einen Zoll von 10 € je Einheit. Wie hoch sind die Zolleinnahmen?",
        z: 400,
        e: "Inlandspreis mit Zoll: 50.\nQd = 100, Qs = 60 → Importe = 40.\nZolleinnahmen = 10 · 40 = 400.",
      },
      {
        t: "Mikro · Gewinn im Wettbewerb",
        f: "Ein Wettbewerbsunternehmen hat die Kosten TC = 200 + 10Q + 2Q². Der Marktpreis beträgt 70 €. Wie hoch ist der maximale Gewinn?",
        z: 250,
        e: "P = GK: 70 = 10 + 4Q → Q = 15.\nErlös = 70 · 15 = 1050, Kosten = 200 + 150 + 450 = 800.\nGewinn = 250.",
      },
      // ---------- Makro ----------
      {
        t: "Makro · Staatsausgaben",
        f: "Was gehört NICHT zur Komponente Staatsausgaben (G) des BIP?",
        o: [
          "Gehälter von Lehrkräften an staatlichen Schulen",
          "Der Bau einer Autobahn",
          "Rentenzahlungen der gesetzlichen Rentenversicherung",
          "Die Anschaffung von Polizeiautos",
        ],
        r: 2,
        e: "Renten sind Transferzahlungen: der Staat erhält dafür keine Güter oder Dienstleistungen. Sie erhöhen erst als Konsum der Empfänger das BIP.",
      },
      {
        t: "Makro · BIP und BNE",
        f: "Eine in Deutschland wohnende Pendlerin arbeitet in der Schweiz. Ihr Einkommen geht ein in …",
        o: [
          "das deutsche BIP, aber nicht das deutsche BNE.",
          "das deutsche BNE, aber nicht das deutsche BIP.",
          "das deutsche BIP und das deutsche BNE.",
          "weder das deutsche BIP noch das deutsche BNE.",
        ],
        r: 1,
        e: "Das BIP misst die Produktion im Inland (Inlandskonzept), das BNE das Einkommen der Inländer, egal wo es erwirtschaftet wird (Inländerkonzept). Ihre Arbeit zählt zum Schweizer BIP und zum deutschen BNE.",
      },
      {
        t: "Makro · VPI und Deflator",
        f: "Worin unterscheiden sich VPI und BIP-Deflator?",
        o: [
          "Der VPI verwendet einen festen Warenkorb, der BIP-Deflator die Mengen des laufenden Jahres.",
          "Der BIP-Deflator enthält importierte Güter, der VPI nicht.",
          "Der VPI enthält Investitionsgüter von Unternehmen.",
          "Es gibt keinen Unterschied.",
        ],
        r: 0,
        e: "VPI: fester Warenkorb der Konsumenten, inkl. Importe. Deflator: alle im Inland produzierten Güter mit laufenden Mengen, inkl. Investitions- und Staatsgüter, ohne Importe.",
      },
      {
        t: "Makro · Humankapital",
        f: "Was versteht man unter Humankapital?",
        o: [
          "Den Bestand an Maschinen und Gebäuden",
          "Die Zahl der Erwerbstätigen",
          "Bodenschätze eines Landes",
          "Wissen und Fähigkeiten, die Arbeitskräfte durch Bildung, Ausbildung und Erfahrung erwerben",
        ],
        r: 3,
        e: "Humankapital ist das in Menschen gebundene Wissen und Können. Maschinen und Gebäude sind Sachkapital, Bodenschätze natürliche Ressourcen.",
      },
      {
        t: "Makro · Haushaltsüberschuss",
        f: "Der Staat erzielt einen höheren Haushaltsüberschuss. Was passiert auf dem Kreditmarkt?",
        o: [
          "Das Kreditangebot steigt, der Realzins sinkt, die Investitionen steigen.",
          "Die Kreditnachfrage steigt, der Realzins steigt.",
          "Das Kreditangebot sinkt, die Investitionen sinken.",
          "Nichts, weil der Staat nicht am Kreditmarkt teilnimmt.",
        ],
        r: 0,
        e: "Ein Überschuss ist öffentliches Sparen, das nationale Sparen steigt: Kreditangebot nach rechts. Der Realzins sinkt, die privaten Investitionen steigen (Gegenteil von Crowding-out).",
      },
      {
        t: "Makro · Effizienzlöhne",
        f: "Welcher Grund erklärt NICHT, warum Unternehmen freiwillig Effizienzlöhne über dem Gleichgewichtslohn zahlen?",
        o: [
          "Geringere Fluktuation der Beschäftigten",
          "Ein gesetzlicher Mindestlohn",
          "Höhere Arbeitsanstrengung",
          "Bessere Qualität der Bewerber",
        ],
        r: 1,
        e: "Effizienzlöhne zahlen Firmen aus eigenem Interesse: bessere Gesundheit, geringere Fluktuation, bessere Bewerber, mehr Anstrengung. Ein Mindestlohn ist staatlich vorgeschrieben, also kein Effizienzlohn.",
      },
      {
        t: "Makro · Geldmenge M1",
        f: "Was gehört zur Geldmenge M1?",
        o: [
          "Der Kreditrahmen einer Kreditkarte",
          "Aktien",
          "Sichteinlagen auf Girokonten",
          "Staatsanleihen",
        ],
        r: 2,
        e: "M1 umfasst Bargeld im Umlauf und täglich fällige Sichteinlagen. Kreditkarten sind ein Zahlungsaufschub, Aktien und Anleihen sind keine Zahlungsmittel.",
      },
      {
        t: "Makro · Hyperinflation",
        f: "Was ist die wichtigste Ursache von Hyperinflationen?",
        o: [
          "Steigende Löhne durch starke Gewerkschaften",
          "Ölpreisschocks",
          "Zu hohe Zinsen",
          "Ein Staat finanziert seine Ausgaben durch Gelddrucken",
        ],
        r: 3,
        e: "Hyperinflationen entstehen, wenn Staaten ihre Ausgaben über die Notenpresse finanzieren (Inflationssteuer). Das schnelle Geldmengenwachstum treibt nach der Quantitätstheorie die Preise.",
      },
      {
        t: "Makro · Realer Wechselkurs",
        f: "Ein Big Mac kostet im Euroraum 4 € und in den USA 5 US-Dollar. Der nominale Wechselkurs beträgt 1,10 US-Dollar pro Euro. Wie hoch ist der reale Wechselkurs (US-Big-Macs pro Euro-Big-Mac)?",
        o: ["1,375", "0,88", "1,14", "0,73"],
        r: 1,
        e: "Realer Wechselkurs = e · P / P* = 1,10 · 4 / 5 = 0,88. Ein Big Mac im Euroraum ist also 0,88 US-Big-Macs wert: Euro-Big-Macs sind relativ billig.",
      },
      {
        t: "Makro · Nachfragerückgang",
        f: "Pessimismus senkt die gesamtwirtschaftliche Nachfrage. Was passiert, wenn die Politik nicht eingreift?",
        o: [
          "Kurzfristig sinken Output und Preisniveau; langfristig kehrt der Output zum natürlichen Niveau zurück, bei niedrigerem Preisniveau.",
          "Output und Preisniveau sinken dauerhaft.",
          "Kurzfristig steigt das Preisniveau, der Output sinkt.",
          "Der Output bleibt immer auf dem natürlichen Niveau.",
        ],
        r: 0,
        e: "AD nach links: kurzfristig Rezession und sinkende Preise. Langfristig passen sich Löhne und Preiserwartungen an, die SRAS verschiebt sich nach rechts, der Output kehrt zum natürlichen Niveau zurück.",
      },
      {
        t: "Makro · Phillips-Kurve und Angebotsschock",
        f: "Was bewirkt ein negativer Angebotsschock (z. B. Ölpreisanstieg) in Bezug auf die kurzfristige Phillips-Kurve?",
        o: [
          "Bewegung entlang der Kurve zu niedrigerer Arbeitslosigkeit",
          "Die Kurve verschiebt sich nach links unten.",
          "Die Kurve verschiebt sich nach rechts oben: höhere Inflation bei jeder Arbeitslosenquote.",
          "Keine Wirkung auf die Phillips-Kurve",
        ],
        r: 2,
        e: "Ein negativer Angebotsschock führt zu höherer Inflation und höherer Arbeitslosigkeit gleichzeitig; der Zielkonflikt verschlechtert sich, die kurzfristige Phillips-Kurve verschiebt sich nach rechts oben.",
      },
      {
        t: "Makro · Wachstumsrate",
        f: "Das reale BIP beträgt 2024 2000 Mrd. € und 2025 2070 Mrd. €. Wie hoch ist die reale Wachstumsrate in Prozent?",
        z: 3.5,
        e: "Wachstumsrate = (2070 − 2000) / 2000 · 100 = 3,5 %.",
      },
      {
        t: "Makro · Inflationsrate aus dem VPI",
        f: "Ein Warenkorb kostet im Basisjahr 250 €, im Jahr 2 270 € und im Jahr 3 283,50 €. Wie hoch ist die Inflationsrate von Jahr 2 auf Jahr 3 in Prozent?",
        z: 5,
        e: "VPI Jahr 2 = 270 / 250 · 100 = 108, Jahr 3 = 283,5 / 250 · 100 = 113,4.\nInflation = (113,4 − 108) / 108 · 100 = 5 %.",
      },
      {
        t: "Makro · Geldmenge",
        f: "Die Banken halten Reserven von 300 Mrd. €, der Mindestreservesatz beträgt 4 %. Es gibt keine Überschussreserven und kein Bargeld außerhalb der Banken. Wie hoch sind die Sichteinlagen (Geldmenge) höchstens, in Mrd. €?",
        z: 7500,
        e: "Multiplikator = 1 / 0,04 = 25.\nGeldmenge = 25 · 300 = 7500 Mrd. €.",
      },
      {
        t: "Makro · Multiplikator",
        f: "Die marginale Konsumneigung beträgt 0,6. Die Investitionen sinken um 30 Mrd. €. Um wie viele Mrd. € ändert sich die gesamtwirtschaftliche Nachfrage? (Rückgang mit Minuszeichen)",
        z: -75,
        e: "Multiplikator = 1 / (1 − 0,6) = 2,5.\nΔAD = 2,5 · (−30) = −75 Mrd. €.",
      },
    ],
  },
  {
    nr: 5,
    titel: "Probeklausur 5",
    aufgaben: [
      // ---------- Mikro ----------
      {
        t: "Mikro · Opportunitätskosten",
        f: "Was gehört NICHT zu den Opportunitätskosten eines Studiums?",
        o: [
          "Studiengebühren",
          "Das entgangene Einkommen aus einer Vollzeitstelle",
          "Ausgaben für Lehrbücher",
          "Ausgaben für Essen, die man auch ohne Studium hätte",
        ],
        r: 3,
        e: "Opportunitätskosten sind das, worauf man wegen des Studiums verzichtet. Essen müsste man auch ohne Studium bezahlen, das zählt nicht. Gebühren, Bücher und das entgangene Einkommen schon.",
      },
      {
        t: "Mikro · Produktionsmöglichkeitenkurve",
        f: "Warum ist die Produktionsmöglichkeitenkurve meist nach außen gewölbt?",
        o: [
          "Weil technischer Fortschritt laufend stattfindet",
          "Weil die Opportunitätskosten eines Gutes steigen, je mehr davon produziert wird",
          "Weil die Opportunitätskosten konstant sind",
          "Weil Ressourcen nicht voll genutzt werden",
        ],
        r: 1,
        e: "Ressourcen sind unterschiedlich gut für die Güter geeignet. Je mehr von einem Gut produziert wird, desto weniger geeignete Ressourcen müssen eingesetzt werden: steigende Opportunitätskosten, gewölbte Kurve.",
      },
      {
        t: "Mikro · Erwartungen",
        f: "Haushalte erwarten, dass Benzin nächste Woche teurer wird. Was passiert heute auf dem Benzinmarkt?",
        o: [
          "Die Nachfrage steigt, der Preis steigt heute schon.",
          "Die Nachfrage sinkt.",
          "Das Angebot steigt, der Preis sinkt.",
          "Nichts, weil sich Erwartungen nur in der Zukunft auswirken.",
        ],
        r: 0,
        e: "Wer höhere Preise erwartet, tankt heute: die Nachfrage verschiebt sich nach rechts. (Anbieter würden umgekehrt eher heute weniger verkaufen.)",
      },
      {
        t: "Mikro · Inferiore Güter",
        f: "Die Einkommen steigen. Was passiert mit der Nachfrage nach einem inferioren Gut?",
        o: [
          "Sie steigt.",
          "Sie bleibt gleich.",
          "Sie sinkt, die Nachfragekurve verschiebt sich nach links.",
          "Es kommt zu einer Bewegung entlang der Nachfragekurve.",
        ],
        r: 2,
        e: "Bei inferioren Gütern sinkt die Nachfrage, wenn das Einkommen steigt: Verschiebung der Kurve nach links.",
      },
      {
        t: "Mikro · Angebotselastizität",
        f: "Das Angebot eines Gutes ist vollkommen elastisch. Wie sieht die Angebotskurve aus?",
        o: ["Senkrecht", "Waagerecht", "Fallend", "Steigend mit Steigung 1"],
        r: 1,
        e: "Vollkommen elastisch: schon die kleinste Preissenkung lässt die angebotene Menge auf null fallen; zum Marktpreis wird jede Menge angeboten. Die Kurve ist waagerecht.",
      },
      {
        t: "Mikro · Steuer auf Boden",
        f: "Das Angebot an Boden ist vollkommen unelastisch. Auf Grundstücke wird eine Steuer erhoben. Was gilt?",
        o: [
          "Die Mieter tragen die Steuer vollständig.",
          "Die Last wird je zur Hälfte geteilt.",
          "Die Bodenbesitzer tragen die Steuer vollständig, ein Wohlfahrtsverlust entsteht nicht.",
          "Der Wohlfahrtsverlust ist besonders hoch.",
        ],
        r: 2,
        e: "Bei senkrechtem Angebot bleibt die Menge unverändert, der Käuferpreis steigt nicht. Die Anbieter tragen die ganze Last, und weil kein Tausch unterbleibt, gibt es keine Zusatzlast.",
      },
      {
        t: "Mikro · Konsumentenrente",
        f: "Der Marktpreis eines Gutes sinkt. Was passiert mit der Konsumentenrente?",
        o: [
          "Sie steigt, weil bisherige Käufer weniger zahlen und neue Käufer hinzukommen.",
          "Sie sinkt, weil weniger Umsatz gemacht wird.",
          "Sie bleibt gleich.",
          "Sie steigt nur für neue Käufer.",
        ],
        r: 0,
        e: "Die Fläche unter der Nachfragekurve und über dem Preis wird größer: bisherige Käufer sparen, neue Käufer mit niedrigerer Zahlungsbereitschaft kommen hinzu.",
      },
      {
        t: "Mikro · Kein Wohlfahrtsverlust",
        f: "In welchem Fall verursacht eine Mengensteuer KEINEN Wohlfahrtsverlust?",
        o: [
          "Wenn die Nachfrage vollkommen elastisch ist",
          "Wenn die Steuer bei den Käufern erhoben wird",
          "Wenn die Steuer sehr niedrig ist",
          "Wenn das Angebot vollkommen unelastisch ist",
        ],
        r: 3,
        e: "Ein Wohlfahrtsverlust entsteht nur, wenn die Steuer die gehandelte Menge verringert. Bei vollkommen unelastischem Angebot bleibt die Menge gleich. Auch eine kleine Steuer verursacht sonst einen (kleinen) Verlust.",
      },
      {
        t: "Mikro · Importquote",
        f: "Worin unterscheidet sich eine Importquote von einem Zoll mit derselben Importmenge?",
        o: [
          "Die Quote senkt den Inlandspreis, der Zoll erhöht ihn.",
          "Bei der Quote gibt es keinen Wohlfahrtsverlust.",
          "Bei der Quote geht die Rente, die beim Zoll an den Staat fließt, an die Inhaber der Importlizenzen.",
          "Die Quote erhöht die Importe.",
        ],
        r: 2,
        e: "Quote und Zoll wirken auf Preis und Mengen gleich. Beim Zoll erhält der Staat die Einnahmen, bei der Quote die Lizenzinhaber (sofern der Staat die Lizenzen nicht versteigert).",
      },
      {
        t: "Mikro · Umweltpolitik",
        f: "Welche Aussage über Pigou-Steuern und handelbare Verschmutzungsrechte stimmt?",
        o: [
          "Beide können die Emissionen zu den geringsten Kosten auf das gewünschte Niveau senken.",
          "Nur Auflagen (Verbote) sind effizient.",
          "Verschmutzungsrechte sind immer ineffizient, weil man sie kaufen kann.",
          "Eine Pigou-Steuer erhöht die Emissionen.",
        ],
        r: 0,
        e: "Bei beiden Instrumenten vermeiden die Firmen mit den geringsten Vermeidungskosten am meisten. Die Steuer setzt den Preis, die Zertifikate die Menge; beide sind effizienter als starre Auflagen.",
      },
      {
        t: "Mikro · Natürliches Monopol",
        f: "Wann liegt ein natürliches Monopol vor?",
        o: [
          "Wenn der Staat ein Patent vergibt",
          "Wenn ein Unternehmen eine Schlüsselressource besitzt",
          "Wenn ein Unternehmen den ganzen Markt zu niedrigeren Durchschnittskosten bedienen kann als mehrere Unternehmen",
          "Wenn es nur einen Käufer gibt",
        ],
        r: 2,
        e: "Bei einem natürlichen Monopol fallen die Durchschnittskosten über den relevanten Mengenbereich (z. B. Wasserversorgung, hohe Fixkosten). Patente und Schlüsselressourcen sind andere Ursachen von Monopolen.",
      },
      {
        t: "Mikro · Mindestpreis",
        f: "Nachfrage: Qd = 80 − 2P, Angebot: Qs = 2P − 20. Der Staat setzt einen Mindestpreis von 30 €. Wie groß ist der Angebotsüberschuss (in Stück)?",
        z: 20,
        e: "Gleichgewicht: 80 − 2P = 2P − 20 → P = 25, der Mindestpreis bindet.\nBei P = 30: Qd = 20, Qs = 40.\nAngebotsüberschuss = 40 − 20 = 20.",
      },
      {
        t: "Mikro · Produktionsmöglichkeiten",
        f: "Ein Land hat 100 Arbeitskräfte. Jede kann pro Tag entweder 4 Einheiten Tuch oder 2 Einheiten Wein herstellen. Das Land produziert 120 Einheiten Wein. Wie viele Einheiten Tuch kann es höchstens zusätzlich herstellen?",
        z: 160,
        e: "Für 120 Wein braucht man 120 / 2 = 60 Arbeitskräfte.\nDie übrigen 40 stellen 40 · 4 = 160 Tuch her.",
      },
      {
        t: "Mikro · Wohlfahrtsverlust im Monopol",
        f: "Ein Monopolist hat die Nachfrage P = 120 − Q und konstante Grenzkosten von 20 € (keine Fixkosten). Wie hoch ist der Wohlfahrtsverlust gegenüber vollkommenem Wettbewerb?",
        z: 1250,
        e: "Monopol: GE = 120 − 2Q = 20 → Q = 50, P = 70.\nWettbewerb: P = GK = 20 → Q = 100.\nWohlfahrtsverlust = ½ · (70 − 20) · (100 − 50) = 1250.",
      },
      {
        t: "Mikro · Externalität",
        f: "Nachfrage: P = 100 − Q, private Grenzkosten: P = 20 + Q. Jede Einheit verursacht externe Kosten von 10 €. Wie groß ist die sozial optimale Menge?",
        z: 35,
        e: "Soziale Grenzkosten: 30 + Q.\n100 − Q = 30 + Q → Q = 35.\n(Der Markt allein produziert 40.)",
      },
      // ---------- Makro ----------
      {
        t: "Makro · Bevölkerungswachstum",
        f: "Welche Wirkung hat ein schnelles Bevölkerungswachstum nach Mankiw auf die Produktivität?",
        o: [
          "Es erhöht die Produktivität immer, weil mehr Arbeitskräfte da sind.",
          "Es hat keinen Einfluss auf die Produktivität.",
          "Es verringert den Kapitalbestand pro Arbeitskraft und kann so die Produktivität senken.",
          "Es senkt das BIP, weil mehr konsumiert wird.",
        ],
        r: 2,
        e: "Mehr Arbeitskräfte verteilen den vorhandenen Kapitalbestand (Sach- und Humankapital) auf mehr Köpfe: Kapital pro Arbeitskraft sinkt. Positiv kann dagegen der technische Fortschritt durch mehr Erfinder wirken.",
      },
      {
        t: "Makro · VPI-Verzerrung",
        f: "Smartphones werden bei gleichem Preis deutlich leistungsfähiger. Was bedeutet das für den VPI, wenn die Qualitätsverbesserung nicht erfasst wird?",
        o: [
          "Der VPI unterschätzt die Inflation.",
          "Der VPI misst die Inflation korrekt, weil der Preis gleich bleibt.",
          "Der VPI überschätzt den Anstieg der Lebenshaltungskosten.",
          "Der BIP-Deflator steigt dadurch stärker.",
        ],
        r: 2,
        e: "Für denselben Preis bekommt man mehr Leistung, der Wert des Euro steigt also. Wird das nicht erfasst, überzeichnet der VPI die Inflation (Qualitätsverzerrung).",
      },
      {
        t: "Makro · Direktinvestitionen",
        f: "Ein ausländisches Unternehmen baut eine Fabrik im Inland. Was gilt für das Inland?",
        o: [
          "Das BIP steigt stärker als das BNE, weil die Gewinne an Ausländer fließen.",
          "Das BNE steigt stärker als das BIP.",
          "BIP und BNE bleiben gleich.",
          "Nur das BNE des Auslands steigt, das inländische BIP nicht.",
        ],
        r: 0,
        e: "Die Produktion findet im Inland statt (BIP steigt), die Kapitalerträge gehen aber an ausländische Eigentümer und erhöhen deren BNE. Dennoch profitiert das Inland über Löhne und Wissenstransfer.",
      },
      {
        t: "Makro · Sparen und Investieren",
        f: "Welche Aussage gilt in einer geschlossenen Volkswirtschaft immer?",
        o: [
          "Privates Sparen ist gleich den Investitionen.",
          "Nationales Sparen ist gleich den Investitionen.",
          "Öffentliches Sparen ist immer positiv.",
          "Investitionen sind größer als das Sparen, wenn der Zins sinkt.",
        ],
        r: 1,
        e: "Aus Y = C + I + G folgt Y − C − G = I, also S = I. Das gilt für das nationale Sparen (privat + öffentlich), nicht für das private allein.",
      },
      {
        t: "Makro · Erwerbsquote",
        f: "Wie ist die Erwerbsquote definiert?",
        o: [
          "Erwerbstätige / Erwerbspersonen",
          "Arbeitslose / Erwerbspersonen",
          "Erwerbstätige / Bevölkerung im erwerbsfähigen Alter",
          "Erwerbspersonen / Bevölkerung im erwerbsfähigen Alter",
        ],
        r: 3,
        e: "Erwerbspersonen (Erwerbstätige + Arbeitslose) im Verhältnis zur erwachsenen Bevölkerung (erwerbsfähiges Alter). Arbeitslose / Erwerbspersonen wäre die Arbeitslosenquote.",
      },
      {
        t: "Makro · Friktionelle Arbeitslosigkeit",
        f: "Welche Maßnahme senkt vor allem die friktionelle Arbeitslosigkeit?",
        o: [
          "Ein höherer Mindestlohn",
          "Bessere Arbeitsvermittlung, z. B. Online-Jobbörsen",
          "Höhere Gewerkschaftslöhne",
          "Eine längere Bezugsdauer des Arbeitslosengeldes",
        ],
        r: 1,
        e: "Friktionelle Arbeitslosigkeit entsteht durch die Zeit der Suche. Bessere Informationen über offene Stellen verkürzen sie. Mindest- und Gewerkschaftslöhne wirken auf strukturelle, längeres Arbeitslosengeld verlängert die Suche.",
      },
      {
        t: "Makro · Leitzins",
        f: "Die Zentralbank erhöht ihren Leitzins (Refinanzierungssatz). Was ist die Wirkung?",
        o: [
          "Die Banken leihen sich mehr Reserven, die Geldmenge steigt.",
          "Keine Wirkung auf die Geldmenge",
          "Die Banken leihen sich weniger Reserven, die Geldmenge sinkt.",
          "Die Inflation steigt kurzfristig.",
        ],
        r: 2,
        e: "Reserven werden für Banken teurer, sie leihen sich weniger bei der Zentralbank und vergeben weniger Kredite. Die Geldmenge sinkt (restriktive Geldpolitik).",
      },
      {
        t: "Makro · Reale und nominale Größen",
        f: "Welche Größe ist eine reale Größe?",
        o: ["Der Nominallohn", "Der Reallohn", "Das nominale BIP", "Das Preisniveau"],
        r: 1,
        e: "Reale Größen werden in Gütereinheiten gemessen. Der Reallohn (Nominallohn / Preisniveau) gibt an, wie viele Güter man für eine Stunde Arbeit kaufen kann.",
      },
      {
        t: "Makro · Nettokapitalabfluss",
        f: "Ein deutsches Unternehmen kauft eine Fabrik in den USA. Was passiert mit dem deutschen Nettokapitalabfluss (NCO)?",
        o: [
          "Er steigt.",
          "Er sinkt.",
          "Er bleibt gleich, weil die Fabrik nicht in Deutschland steht.",
          "Nur die Nettoexporte der USA steigen.",
        ],
        r: 0,
        e: "Ein Inländer erwirbt ausländisches Vermögen (Direktinvestition): der deutsche NCO steigt.",
      },
      {
        t: "Makro · Liquiditätspräferenz",
        f: "Das Preisniveau steigt. Was passiert nach der Liquiditätspräferenztheorie bei gegebener Geldmenge?",
        o: [
          "Die Geldnachfrage sinkt, der Zins sinkt.",
          "Das Geldangebot steigt, der Zins sinkt.",
          "Die Geldnachfrage steigt, der Zins steigt, die Investitionen sinken.",
          "Der Zins bleibt gleich.",
        ],
        r: 2,
        e: "Bei höheren Preisen braucht man mehr Geld für Transaktionen: die Geldnachfrage steigt, bei festem Geldangebot steigt der Zins, die Investitionen sinken. Das ist der Zinseffekt hinter der fallenden AD-Kurve.",
      },
      {
        t: "Makro · Disinflation",
        f: "Die Zentralbank senkt das Geldmengenwachstum, um die Inflation zu senken. Was gilt nach der Phillips-Kurven-Analyse?",
        o: [
          "Die Arbeitslosigkeit sinkt sofort.",
          "Die Arbeitslosigkeit steigt kurzfristig; je glaubwürdiger die Zentralbank, desto geringer die Kosten.",
          "Die Arbeitslosigkeit steigt dauerhaft.",
          "Die Inflation steigt kurzfristig.",
        ],
        r: 1,
        e: "Bei gegebenen Erwartungen bewegt sich die Wirtschaft entlang der kurzfristigen Phillips-Kurve: weniger Inflation, mehr Arbeitslosigkeit (Opferverhältnis). Passen sich die Erwartungen schnell an (glaubwürdige Politik, rationale Erwartungen), sinken die Kosten.",
      },
      {
        t: "Makro · Wertschöpfung",
        f: "Ein Bergwerk verkauft Erz für 50 € an ein Stahlwerk. Das Stahlwerk verkauft Stahl für 120 € an einen Autobauer, der damit ein Auto baut und für 300 € an einen Haushalt verkauft. Wie hoch ist die Wertschöpfung des Autobauers in €?",
        z: 180,
        e: "Wertschöpfung = Verkaufswert − Vorleistungen = 300 − 120 = 180 €.\n(Summe aller Wertschöpfungen: 50 + 70 + 180 = 300 = Wert des Endprodukts.)",
      },
      {
        t: "Makro · Inflationsbereinigung",
        f: "Ein Kinoticket kostete 1990 1,20 €. Der VPI lag 1990 bei 70 und liegt 2025 bei 126. Wie viel kostet das Ticket in Preisen von 2025, in €? (2 Nachkommastellen)",
        z: 2.16,
        e: "Preis in heutigen € = 1,20 · 126 / 70 = 2,16 €.",
      },
      {
        t: "Makro · Erwerbstätige",
        f: "Es gibt 50 Mio. Erwerbspersonen, die Arbeitslosenquote beträgt 5 %. Wie viele Mio. Personen sind erwerbstätig?",
        z: 47.5,
        e: "Arbeitslose = 5 % · 50 = 2,5 Mio.\nErwerbstätige = 50 − 2,5 = 47,5 Mio.",
      },
      {
        t: "Makro · Quantitätstheorie",
        f: "Die Geldmenge wächst um 7 % pro Jahr, die Umlaufgeschwindigkeit ist konstant, das reale BIP wächst um 3 %. Wie hoch ist die Inflationsrate in Prozent (Näherung)?",
        z: 4,
        e: "Aus M · V = P · Y folgt näherungsweise: %ΔM + %ΔV = %ΔP + %ΔY.\n7 + 0 = π + 3 → π = 4 %.",
      },
    ],
  },
];

/** Zahl aus einer Eingabe lesen: "1.234,5", "22,22 %", "−75", "5000 Mio" → Zahl (oder null) */
export function leseZahl(eingabe: string): number | null {
  let s = (eingabe ?? "").replace(/[\s €%]/g, "").replace(/[−–]/g, "-").replace(/[a-zA-ZäöüÄÖÜ.]+$/, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // 1.250 = Tausenderpunkt
  if (!/^-?\d*\.?\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Zahl-Aufgabe bewerten: richtig, wenn die Eingabe beim Runden auf 2 Nachkommastellen passt (plus 0,1 % Spielraum) */
export function zahlRichtig(eingabe: string, wert: number, toleranz?: number): boolean {
  const n = leseZahl(eingabe);
  if (n === null) return false;
  const tol = Math.max(toleranz ?? 0, 0.0051 + Math.abs(wert) * 0.001);
  return Math.abs(n - wert) <= tol;
}

/** Zahl hübsch auf Deutsch: 22.22 → "22,22", 5000 → "5.000" */
export function zahlText(n: number) {
  return n.toLocaleString("de-DE", { maximumFractionDigits: 4 });
}

export function gvwlKlausur(nr: number) {
  return GVWL_PROBEKLAUSUREN.find((k) => k.nr === nr) ?? GVWL_PROBEKLAUSUREN[0];
}

/** Ist das GVWL? (Kursname "Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)") */
export const istGvwl = (kursName: string) => /volkswirtschaft/i.test(kursName ?? "");

/** Aufgaben einer festen GVWL-Klausur als Karten (für Probeklausur und Prüfungs-Simulation) */
export function gvwlKarten(nr: number, kursId: string) {
  return gvwlKlausur(nr).aufgaben.map((a, i) => ({
    frage: a.f,
    antwort: a.e,
    afb: 0,
    thema: a.t,
    quelle: `Aufgabe ${i + 1}`,
    kursId,
    nr: i,
    ...(a.o ? { optionen: a.o.map((text, j) => ({ text, richtig: j === a.r })), einzeln: true } : { zahl: { wert: a.z!, toleranz: a.tol } }),
  }));
}
