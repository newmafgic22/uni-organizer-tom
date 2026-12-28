// Die echte GVWL-Klausur vom 12.12.2026 (Mikro + Makro), Fragen und Lösungen von Ace aufgeschrieben und nachgerechnet
// (tests/gvwlKlausur2026.test.ts rechnet die Rechenaufgaben noch einmal nach).
// Es gab mehrere Versionen (Tom D, Fynn A) mit gleichen Fragen in anderer Reihenfolge. Deshalb wählt man in
// „Meine Klausur auswerten“ (/lernen/klausur-auswerten) die Antwort über ihren Text, nicht über a/b/c/d.
// Die Nummern (1.1 … 4.4) sind nur interne Schlüssel zum Speichern, sie sind nicht in jeder Version gleich.
// Zusätzlich steht die Klausur als Altklausur im Lernmaterial (Altklausuren üben, Probeklausur Nr. 11, Simulation).
import { zahlRichtig, type ProbeAufgabe, type ProbeKlausurFest } from "./gvwlProbeklausuren.ts";

export type Teil = "mikro-mc" | "mikro-rechnen" | "makro-mc" | "makro-rechnen";
export const TEIL_NAME: Record<Teil, string> = {
  "mikro-mc": "Mikro · Multiple Choice",
  "mikro-rechnen": "Mikro · Rechnen",
  "makro-mc": "Makro · Multiple Choice",
  "makro-rechnen": "Makro · Rechnen",
};
export const TEILE = Object.keys(TEIL_NAME) as Teil[];

export type EchteAufgabe = ProbeAufgabe & { id: string };

/** Speicher-Schlüssel der Antworten (bleibt trotz Datumskorrektur auf 12.12. gleich, sonst wären gespeicherte Antworten weg) */
export const KLAUSUR_2026_ID = "gvwl-2026-12-14";
export const KLAUSUR_2026_TITEL = "GVWL-Klausur 12.12.2026";
/** Platz in der Liste der festen GVWL-Klausuren (nach den Probeklausuren 1–10) */
export const KLAUSUR_2026_NR = 11;
/** Punkte: 30 Aufgaben je 1 Punkt, bestanden sicher ab 50 % (Steckbrief, Altklausur 2024 Musterlösung) */
export const KLAUSUR_2026_BESTEHEN = 50;

export const GVWL_KLAUSUR_2026: EchteAufgabe[] = [
  // ---------- Aufgabe 1: Mikro, Multiple Choice ----------
  {
    id: "1.1",
    t: "Mikro · Elastizität",
    f: "Gegeben ist eine fallende lineare Nachfragefunktion mit der Steigung −1/2 im Preis-Mengen-Diagramm. Welche Aussage zur Punktelastizität ist richtig?",
    o: [
      "Da die Steigung konstant ist, ist die Preiselastizität der Nachfrage konstant.",
      "Je mehr wir uns auf der Kurve in Richtung des Schnittpunkts mit der x-Achse (Menge) bewegen, desto mehr nähert sich die Preiselastizität dem Wert 0 an.",
      "Je mehr wir uns auf der Kurve in Richtung des Schnittpunkts mit der y-Achse (Preis) bewegen, desto mehr nähert sich die Preiselastizität dem Wert 0 an.",
      "Auf dem Schnittpunkt von Nachfragekurve und y-Achse ist der Betrag der Preiselastizität gleich 1.",
    ],
    r: 1,
    e: "Punktelastizität |ε| = (1 / |Steigung|) · P/Q. Die Steigung ist überall gleich, P/Q aber nicht. Am Schnittpunkt mit der Mengenachse ist P = 0, also ε = 0. Zur Preisachse hin geht Q gegen 0 und |ε| gegen unendlich. Den Wert 1 hat |ε| genau in der Mitte der Geraden.",
  },
  {
    id: "1.2",
    t: "Mikro · Komparativer Vorteil",
    f: "Justus braucht für einen Kuchen 90 Minuten und für eine Pizza 15 Minuten. Charlotte braucht für einen Kuchen 60 Minuten und für eine Pizza 20 Minuten. Beide haben je 9 Stunden Zeit. Welche Aussage ist richtig?",
    o: [
      "Wenn sich Justus nur auf Pizza spezialisiert, kann er insgesamt 27 Pizzen produzieren.",
      "Charlotte hat höhere Opportunitätskosten bei der Produktion von Kuchen und sollte sich deshalb eher auf Pizza spezialisieren.",
      "Justus hat höhere Opportunitätskosten bei der Produktion von Kuchen und sollte sich deshalb eher auf die Produktion von Pizzen spezialisieren.",
      "Da sowohl Justus als auch Charlotte Pizzen mit geringerem Zeitaufwand herstellen können, sollten sie unabhängig von ihren Präferenzen nur Pizzen herstellen.",
    ],
    r: 2,
    e: "Opportunitätskosten eines Kuchens: Justus 90 / 15 = 6 Pizzen, Charlotte 60 / 20 = 3 Pizzen. Justus verzichtet für Kuchen auf mehr, hat also den komparativen Vorteil bei Pizza. Nur Pizza schafft Justus in 540 Minuten 540 / 15 = 36 Pizzen, nicht 27 (27 wären es bei Charlotte).",
  },
  {
    id: "1.3",
    t: "Mikro · Mindestpreis",
    f: "Auf dem Markt für Rindfleisch wird ein Mindestpreis oberhalb des Gleichgewichtspreises eingeführt (lineare Angebots- und Nachfragekurven). Welche Aussage ist FALSCH?",
    o: [
      "Der Mindestpreis ist in diesem Fall bindend.",
      "Der Mindestpreis reduziert die Konsumentenrente im Vergleich zum ursprünglichen Gleichgewicht.",
      "Der Mindestpreis kann die Produzentenrente im Vergleich zum ursprünglichen Gleichgewicht erhöhen.",
      "Es entsteht kein Wohlfahrtsverlust, aber eine Verteilungswirkung, da die Produzentenrente steigt und die Konsumentenrente in gleichem Umfang zurückgeht.",
    ],
    r: 3,
    e: "Gesucht ist die falsche Aussage. Ein Mindestpreis über dem Gleichgewicht bindet, die gehandelte Menge sinkt auf die Nachfragemenge. Die Konsumentenrente sinkt, die Produzentenrente kann steigen. Weil weniger gehandelt wird, entsteht aber ein Wohlfahrtsverlust, also ist „kein Wohlfahrtsverlust“ falsch.",
  },
  {
    id: "1.4",
    t: "Mikro · Asymmetrische Information",
    f: "Eine Autofahrerin schließt eine Versicherung ab und fährt deswegen bewusst risikoreicher. Das ist ein Beispiel für …",
    o: ["Nudging.", "adverse Selektion.", "moralisches Risiko.", "verborgene Information."],
    r: 2,
    e: "Moralisches Risiko (Moral Hazard): Nach Vertragsabschluss ändert sich das Verhalten, weil man den Schaden nicht mehr selbst trägt (verborgene Handlung). Adverse Selektion und verborgene Information betreffen Eigenschaften, die schon vor dem Vertrag bestehen.",
  },
  {
    id: "1.5",
    t: "Mikro · Kosten und Gewinnmaximierung",
    f: "Ein Unternehmen im Polypol maximiert seinen Gewinn. Die Durchschnittskostenkurve ist U-förmig. Welche Aussage ist richtig?",
    o: [
      "Die Kurve der DVK schneidet die Durchschnittskostenkurve immer im Minimum der Durchschnittskosten.",
      "Die Grenzkostenkurve liegt überall unterhalb der Durchschnittskostenkurve.",
      "Das Unternehmen produziert immer im Minimum der Durchschnittskosten.",
      "Sofern das Unternehmen eine positive Menge produziert, gilt im Gewinnmaximum: Grenzkosten = Grenzerlös.",
    ],
    r: 3,
    e: "Bei positiver Menge gilt im Gewinnmaximum Grenzkosten = Grenzerlös (im Polypol = Preis). Die Grenzkostenkurve (nicht die DVK) schneidet die Durchschnittskosten in deren Minimum, rechts davon liegt sie darüber. Im Minimum der Durchschnittskosten produziert ein Unternehmen nur im langfristigen Gleichgewicht, nicht immer.",
  },
  {
    id: "1.6",
    t: "Mikro · Monopolistische Konkurrenz",
    f: "Welche Aussage zur monopolistischen Konkurrenz ist richtig?",
    o: [
      "Viele Unternehmen produzieren homogene Güter mit einheitlicher Qualität.",
      "Im Unterschied zum vollständigen Wettbewerb gibt es keine Marktzu- und -austritte, da es sich um Monopolunternehmen handelt.",
      "Viele Unternehmen produzieren Güter, die zwar Substitute sind, sich aber voneinander unterscheiden (z. B. Qualität oder Design).",
      "Im langfristigen Gleichgewicht erzielen die Unternehmen im Unterschied zum vollständigen Wettbewerb immer einen ökonomischen Gewinn > 0.",
    ],
    r: 2,
    e: "Monopolistische Konkurrenz: viele Anbieter mit differenzierten Produkten (enge, aber unvollkommene Substitute) und freiem Marktzutritt. Wegen des freien Zutritts ist der ökonomische Gewinn langfristig null.",
  },
  {
    id: "1.7",
    t: "Mikro · Oligopol (Cournot)",
    f: "Im Cournot-Duopol hat Firma A Grenzkosten von 10, Firma B Grenzkosten von 20. Die inverse Nachfrage ist P(Q) = 120 − Q. Welche Aussage ist richtig?",
    o: [
      "Im Cournot-Nash-Gleichgewicht produzieren beide Firmen die gleiche Menge.",
      "Im Cournot-Nash-Gleichgewicht entspricht die Summe der Gewinne von A und B dem Gewinn, den A als alleiniger Anbieter erzielen würde.",
      "Ist die Bildung eines bindenden Kartells möglich, kann der Gewinn im Vergleich zum Cournot-Nash-Gleichgewicht ohne Absprachen erhöht werden.",
      "Das Cournot-Nash-Gleichgewicht ist in diesem Fall symmetrisch.",
    ],
    r: 2,
    e: "Reaktionsfunktionen: qA = (110 − qB) / 2, qB = (100 − qA) / 2. Gleichgewicht qA = 40, qB = 30, P = 50, Gewinne 1600 + 900 = 2500. Die Mengen sind verschieden, das Gleichgewicht ist nicht symmetrisch. A allein: Q = 55, P = 65, Gewinn 3025 > 2500. Ein bindendes Kartell kann den gemeinsamen Gewinn also erhöhen.",
  },
  {
    id: "1.8",
    t: "Mikro · Öffentliche Güter",
    f: "Welche Aussage zu den Gütereigenschaften ist FALSCH?",
    o: [
      "Gesellschaftliche Ressourcen sind gekennzeichnet durch rivalisierenden Konsum und keine Ausschlussmöglichkeit.",
      "Reine Kollektivgüter werden typischerweise in zu hoher Menge bereitgestellt, sodass es oft zu einer gesellschaftlich nicht optimalen Übernutzung kommt.",
      "Bei gesellschaftlichen Ressourcen kann es zu Übernutzung kommen, wenn Eigentumsrechte nicht hinreichend definiert sind.",
      "Aufgrund des Trittbrettfahrerproblems werden reine Kollektivgüter ohne staatliches Handeln typischerweise in einer gesellschaftlich zu geringen Menge bereitgestellt.",
    ],
    r: 1,
    e: "Gesucht ist die falsche Aussage. Reine Kollektivgüter (nicht rivalisierend, nicht ausschließbar) werden wegen des Trittbrettfahrerproblems zu wenig bereitgestellt, nicht zu viel. Übernutzung ist das Problem gesellschaftlicher Ressourcen (Allmende: rivalisierend, nicht ausschließbar).",
  },
  {
    id: "1.9",
    t: "Mikro · Steuerinzidenz",
    f: "Es wird eine Mengensteuer eingeführt. Welche Aussage zur Steuerlast ist FALSCH?",
    o: [
      "Ist das Angebot preiselastischer als die Nachfrage, tragen die Verkäufer einen größeren Teil der Steuerlast.",
      "Wer formal die Steuer abführen muss, ist für die Ermittlung der ökonomischen Steuerlast unerheblich.",
      "Ist die Nachfrage preiselastischer als das Angebot, tragen die Verkäufer einen größeren Teil der Steuerlast.",
      "Die Steuerlast hängt davon ab, welche Marktseite stärker auf die mit der Steuer verbundene Preisänderung reagiert.",
    ],
    r: 0,
    e: "Gesucht ist die falsche Aussage. Die Steuerlast trägt vor allem die weniger elastische Marktseite. Ist das Angebot elastischer als die Nachfrage, tragen die Käufer den größeren Teil, nicht die Verkäufer.",
  },
  {
    id: "1.10",
    t: "Mikro · Ökonomischer Gewinn",
    f: "Welche Aussage ist richtig? „Der ökonomische Gewinn …",
    o: [
      "berücksichtigt nur die buchhalterischen Kosten.“",
      "berücksichtigt nur die Opportunitätskosten, nicht aber die buchhalterischen Kosten.“",
      "ist in der VWL immer höchstens gleich null.“",
      "berücksichtigt auch die Opportunitätskosten.“",
    ],
    r: 3,
    e: "Ökonomischer Gewinn = Erlös − explizite (buchhalterische) Kosten − implizite Kosten (Opportunitätskosten). Er berücksichtigt also beides und kann positiv, null oder negativ sein.",
  },
  {
    id: "1.11",
    t: "Mikro · Rolle des Staates",
    f: "Welche Aussage zur Rolle des Staates und ihrem ideengeschichtlichen Hintergrund ist richtig?",
    o: [
      "Nach Hayek sind Staatseingriffe grundsätzlich sinnvoll, um die private Nachfrage in Rezessionen zu stimulieren und Wirtschaftskrisen so schneller zu überwinden.",
      "Der klassische Liberalismus befürwortet protektionistische Staatseingriffe zum Schutz der eigenen Wirtschaft vor ausländischer Konkurrenz.",
      "Die neue Institutionenökonomik besagt, dass staatliche Eingriffe immer notwendig sind, um negative externe Effekte zu internalisieren.",
      "Die Vertreter der Österreichischen Schule lehnen staatliche Eingriffe in die Funktionsweise von Märkten mehrheitlich ab und befürworten einen Laissez-Faire-Kapitalismus.",
    ],
    r: 3,
    e: "Die Österreichische Schule (Mises, Hayek) lehnt Markteingriffe überwiegend ab. Nachfrage in Rezessionen stimulieren ist keynesianisch, nicht Hayek. Der klassische Liberalismus (Smith, Ricardo) steht für Freihandel. Die Neue Institutionenökonomik hält Eingriffe nicht für immer nötig (z. B. Coase: Verhandlungslösungen).",
  },
  // ---------- Aufgabe 2: Mikro, Rechenaufgaben ----------
  {
    id: "2.1",
    t: "Mikro · Kostenfunktion",
    f: "Die Kostenfunktion eines Unternehmens ist K(Q) = 400 + 4Q². Wie hoch sind die Gesamtkosten im Minimum der Durchschnittskosten?",
    z: 800,
    e: "DK(Q) = 400/Q + 4Q. Minimum: −400/Q² + 4 = 0, also Q = 10 (oder GK = DK: 8Q = 400/Q + 4Q). Gesamtkosten K(10) = 400 + 4 · 100 = 800.",
  },
  {
    id: "2.2",
    t: "Mikro · Außenhandel",
    f: "Eine kleine offene Volkswirtschaft hat die Nachfrage QD(P) = 500 − 5P (für P ≤ 100) und das Angebot QS(P) = 4P − 40 (für P ≥ 10). Der Weltmarktpreis ist 50. Wie hoch ist die Importmenge?",
    z: 90,
    e: "Beim Weltmarktpreis 50: QD = 500 − 250 = 250, QS = 200 − 40 = 160. Importe = 250 − 160 = 90.",
  },
  {
    id: "2.3",
    t: "Mikro · Monopol",
    f: "Ein Monopolist hat die Kostenfunktion K(Q) = 2Q, die Nachfrage ist QD(P) = 30 − 3P (für P ≤ 10). Welchen Preis setzt er?",
    z: 6,
    e: "Inverse Nachfrage P = 10 − Q/3, Grenzerlös GE = 10 − 2Q/3. GE = GK: 10 − 2Q/3 = 2, also Q = 12. Preis aus der Nachfrage: P = 10 − 12/3 = 6.",
  },
  {
    id: "2.4",
    t: "Mikro · Höchstpreis",
    f: "Auf dem Dönermarkt gilt QD(P) = 120 − 2P (für P ≤ 60) und QS(P) = 4P. Es wird ein Höchstpreis von 15 eingeführt. Wie hoch ist der Wohlfahrtsverlust gegenüber dem Gleichgewicht ohne Höchstpreis?",
    z: 150,
    e: "Gleichgewicht: 120 − 2P = 4P, also P = 20, Q = 80. Beim Höchstpreis 15 wird nur QS = 60 angeboten. Bei Q = 60 ist die Zahlungsbereitschaft (120 − 60) / 2 = 30. Wohlfahrtsverlust = ½ · (80 − 60) · (30 − 15) = 150.",
  },
  // ---------- Aufgabe 3: Makro, Multiple Choice ----------
  {
    id: "3.1",
    t: "Makro · BIP",
    f: "Welche Produktion zählt zum deutschen BIP?",
    o: [
      "Ein deutsches Unternehmen baut in Frankreich ein Auto.",
      "Ein italienisches Unternehmen baut in Deutschland ein neues Fahrrad.",
      "Ein Haushalt verkauft sein gebrauchtes Fahrrad an einen Nachbarn.",
      "Eine Anlegerin kauft transaktionskostenfrei Aktien eines deutschen Unternehmens.",
    ],
    r: 1,
    e: "Das BIP zählt alles, was im Inland neu produziert wird, egal wem das Unternehmen gehört (Inlandskonzept). Das Auto in Frankreich zählt zum französischen BIP. Gebrauchtwaren und Aktienkäufe sind keine neue Produktion.",
  },
  {
    id: "3.2",
    t: "Makro · Aggregierte Nachfrage",
    f: "Welche Veränderung erhöht die aggregierte Nachfrage unmittelbar, wenn alles andere gleich bleibt?",
    o: [
      "Private Haushalte senken ihre Konsumausgaben.",
      "Der Staat erhöht seine Ausgaben (G).",
      "Unternehmen kaufen weniger Maschinen.",
      "Das Ausland kauft weniger inländische Güter.",
    ],
    r: 1,
    e: "Aggregierte Nachfrage Y = C + I + G + NX. Höhere Staatsausgaben erhöhen sie direkt. Die anderen drei senken C, I oder NX.",
  },
  {
    id: "3.3",
    t: "Makro · Preisindex",
    f: "Ein Gut kostet im Basisjahr 50 € und im laufenden Jahr 60 €. Der Verbraucherpreisindex steigt im gleichen Zeitraum von 100 auf 125. Was gilt für den realen Preis des Gutes?",
    o: ["Er ist um 4 % gefallen.", "Er ist um 5 % gestiegen.", "Er ist unverändert geblieben.", "Er ist um 20 % gestiegen."],
    r: 0,
    e: "Nominal steigt der Preis um 20 % (60 / 50 = 1,20), das Preisniveau um 25 %. Realer Preis: 1,20 / 1,25 = 0,96, also 4 % gefallen.",
  },
  {
    id: "3.4",
    t: "Makro · Anleihen",
    f: "Welche Aussage zu bereits ausgegebenen festverzinslichen Anleihen ist richtig?",
    o: [
      "Steigt der Marktzins, steigt ihr Marktpreis.",
      "Steigt der Marktzins, sinkt ihr Marktpreis.",
      "Ihr Marktpreis ist unabhängig vom Marktzins, solange der Nennwert unverändert bleibt.",
      "Liegt der Zins auf den Nennwert unter dem Marktzins, werden sie stets über Nennwert gehandelt.",
    ],
    r: 1,
    e: "Der feste Kupon wird unattraktiver, wenn neue Anleihen mehr Zins bringen. Steigt der Marktzins, sinkt deshalb der Kurs alter Anleihen. Liegt der Kupon unter dem Marktzins, werden sie unter Nennwert gehandelt.",
  },
  {
    id: "3.5",
    t: "Makro · Sparen und Investieren",
    f: "In einer geschlossenen Volkswirtschaft gilt Y = 2000, C = 1300, G = 400 und T = 350. Welche Aussage ist richtig?",
    o: [
      "Private Ersparnis 350, öffentliche Ersparnis −50, Investitionen 300.",
      "Private Ersparnis 300, öffentliche Ersparnis 50, Investitionen 350.",
      "Private Ersparnis 350, öffentliche Ersparnis 50, Investitionen 400.",
      "Private Ersparnis 300, öffentliche Ersparnis −50, Investitionen 250.",
    ],
    r: 0,
    e: "Private Ersparnis = Y − T − C = 2000 − 350 − 1300 = 350. Öffentliche Ersparnis = T − G = 350 − 400 = −50. In der geschlossenen Volkswirtschaft gilt I = S = 350 − 50 = 300.",
  },
  {
    id: "3.6",
    t: "Makro · Arbeitslosigkeit",
    f: "Welche Entwicklung kann die Arbeitslosenquote (nach ILO) senken, obwohl die Zahl der Erwerbstätigen unverändert bleibt?",
    o: [
      "Einige Erwerbstätige machen Überstunden.",
      "Arbeitslose geben die aktive Arbeitssuche auf.",
      "Nichterwerbspersonen beginnen die aktive Arbeitssuche, ohne eine Stelle zu finden.",
      "Erwerbstätige wechseln unmittelbar von einer Beschäftigung in eine andere.",
    ],
    r: 1,
    e: "Wer die aktive Suche aufgibt, zählt nicht mehr als erwerbslos, sondern als Nichterwerbsperson (entmutigte Arbeitnehmer). Arbeitslose und Erwerbspersonen sinken, die Quote sinkt, ohne dass jemand Arbeit gefunden hat. Neue Suchende ohne Stelle würden die Quote erhöhen, Überstunden und direkte Jobwechsel ändern nichts.",
  },
  {
    id: "3.7",
    t: "Makro · Quantitätstheorie",
    f: "Das reale Wachstum beträgt 2 %, die Inflation 6 % und die Umlaufgeschwindigkeit des Geldes steigt um 1 %. Wie hoch ist laut Quantitätsgleichung die Wachstumsrate der Geldmenge?",
    o: ["5 %", "7 %", "8 %", "9 %"],
    r: 1,
    e: "Quantitätsgleichung M · V = P · Y in Wachstumsraten: Geldmenge + Umlaufgeschwindigkeit = Inflation + reales Wachstum, also m + 1 % = 6 % + 2 %, m = 7 %.",
  },
  {
    id: "3.8",
    t: "Makro · Fisher-Effekt",
    f: "Die erwartete Inflation steigt dauerhaft von 2 % auf 7 %, der langfristige Realzins bleibt unverändert. Was folgt aus dem Fisher-Effekt?",
    o: [
      "Der Realzins steigt langfristig um 5 Prozentpunkte.",
      "Der Nominalzins bleibt unverändert.",
      "Der Nominalzins sinkt langfristig um 5 Prozentpunkte.",
      "Der Nominalzins steigt langfristig um 5 Prozentpunkte.",
    ],
    r: 3,
    e: "Fisher-Gleichung: Nominalzins = Realzins + erwartete Inflation. Bleibt der Realzins gleich und steigt die erwartete Inflation um 5 Prozentpunkte, steigt der Nominalzins langfristig um 5 Prozentpunkte.",
  },
  {
    id: "3.9",
    t: "Makro · Wachstum (Solow)",
    f: "Die Volkswirtschaften A und B haben die gleiche Produktionsfunktion sowie gleiche Spar- und Abschreibungsraten. Der Kapitalbestand pro Kopf ist in A niedriger. Was folgt aus dem Wachstumsmodell?",
    o: [
      "A wächst langsamer, da dort weniger Kapital zur Finanzierung neuer Investitionen vorhanden ist.",
      "A weist aufgrund der abnehmenden Grenzerträge des Kapitals eine höhere Wachstumsrate auf.",
      "Beide müssen unabhängig von ihren Kapitalbeständen mit derselben Rate wachsen.",
      "B weist aufgrund ihres höheren Kapitalbestands zwingend eine höhere Wachstumsrate auf.",
    ],
    r: 1,
    e: "Wegen abnehmender Grenzerträge bringt zusätzliches Kapital dort mehr, wo wenig davon da ist. Bei gleichen Parametern wächst A deshalb schneller und holt auf (Konvergenz, Aufholeffekt).",
  },
  {
    id: "3.10",
    t: "Makro · AS-AD-Modell",
    f: "In der kurzen Frist sinkt das reale BIP und gleichzeitig steigt das Preisniveau. Welcher einzelne Schock erklärt das im AS-AD-Modell?",
    o: ["positiver Nachfrageschock", "negativer Nachfrageschock", "negativer Angebotsschock", "positiver Angebotsschock"],
    r: 2,
    e: "Ein negativer Angebotsschock verschiebt die kurzfristige Angebotskurve nach links: weniger Output, höheres Preisniveau (Stagflation). Ein negativer Nachfrageschock würde beides senken.",
  },
  {
    id: "3.11",
    t: "Makro · Geldschöpfung",
    f: "In einer Bankenkrise erhöht die Zentralbank die Geldbasis deutlich. Gleichzeitig halten Banken mehr Überschussreserven und Haushalte mehr Bargeld. Welche Aussage stimmt?",
    o: [
      "Die Geldmenge muss im gleichen prozentualen Umfang wie die Geldbasis steigen.",
      "Der Geldschöpfungsmultiplikator kann sinken, sodass die Geldmenge deutlich weniger stark steigt als die Geldbasis.",
      "Eine Zunahme der Überschussreserven erhöht den Geldschöpfungsmultiplikator, da die Geschäftsbanken über mehr liquide Mittel verfügen.",
      "Eine zunehmende Bargeldhaltung der Haushalte hat keinen Einfluss auf den Geldschöpfungsmultiplikator.",
    ],
    r: 1,
    e: "Der Geldschöpfungsmultiplikator hängt von Reservequote und Bargeldquote ab. Halten Banken mehr Reserven und Haushalte mehr Bargeld, sinkt er. Dann steigt die Geldmenge deutlich weniger als die Geldbasis.",
  },
  // ---------- Aufgabe 4: Makro, Rechenaufgaben ----------
  {
    id: "4.1",
    t: "Makro · Reales BIP",
    f: "Das nominale BIP beträgt 2025 (Basisjahr) 800 Mrd. € und 2026 1.012 Mrd. €. Die Inflation (gemessen am BIP-Deflator) beträgt 10 %. Um wie viel Prozent ist das reale BIP gewachsen?",
    z: 15,
    e: "Nominales Wachstum: 1012 / 800 = 1,265. Real: 1,265 / 1,10 = 1,15, also 15 %.",
  },
  {
    id: "4.2",
    t: "Makro · Steady State",
    f: "Die Produktionsfunktion ist Y = √K, die Sparquote beträgt 40 % und die Abschreibungsrate 2 %. Wie hoch ist der positive Steady-State-Kapitalbestand K*?",
    z: 400,
    e: "Im Steady State gilt Ersparnis = Abschreibung: 0,4 · √K = 0,02 · K, also √K = 20 und K* = 400.",
  },
  {
    id: "4.3",
    t: "Makro · BIP und Lager",
    f: "2026 werden Snickers im Marktwert von 600 € produziert. Davon werden 2026 Snickers für 500 € verkauft, für 100 € gehen sie als Lagerinvestition ins Lager. 2027 werden die eingelagerten Snickers für 100 € verkauft, 2027 wird nichts weiter produziert. Wie hoch ist der Beitrag zum BIP 2026 (in €)?",
    z: 600,
    e: "Das BIP misst die Produktion des Jahres: 500 € Verkauf + 100 € Lagerinvestition = 600 €. Der Verkauf aus dem Lager 2027 ist keine neue Produktion (Lagerabbau gleicht ihn aus).",
  },
  {
    id: "4.4",
    t: "Makro · Erwerbslosenquote",
    f: "Ein Land hat 50 Mio. Einwohner. 30 Mio. sind erwerbstätig, 10 Mio. sind ohne Beschäftigung, suchen aktiv und sind verfügbar, der Rest sind Nichterwerbspersonen. Wie hoch ist die Erwerbslosenquote nach ILO (in %)?",
    z: 25,
    e: "Erwerbspersonen = Erwerbstätige + Erwerbslose = 30 + 10 = 40 Mio. Erwerbslosenquote = 10 / 40 = 25 %. Nichterwerbspersonen zählen nicht mit.",
  },
];

/** Teil einer Aufgabe aus ihrer Nummer (1 = Mikro-MC, 2 = Mikro-Rechnen, 3 = Makro-MC, 4 = Makro-Rechnen) */
export const teilVon = (id: string): Teil => TEILE[Number(id.split(".")[0]) - 1];

/** Als feste Klausur (für Probeklausur, Prüfungs-Simulation, Altklausuren üben und die Fach-Suche) */
export const GVWL_KLAUSUR_2026_FEST: ProbeKlausurFest = {
  nr: KLAUSUR_2026_NR,
  titel: "Echte Klausur 12.12.2026",
  aufgaben: GVWL_KLAUSUR_2026.map((x) => {
    const a: ProbeAufgabe & { id?: string } = { ...x };
    delete a.id;
    return a;
  }),
};

/** Eine eingetragene Antwort: Index der gewählten Option (in unserer Reihenfolge), Text im Zahlenfeld oder "leer" */
export type EigeneAntwort = number | string;
/** Selbst bewertet (nach dem Auswerten, jede Aufgabe): wer nicht mehr weiß, was er hatte, sieht die Lösung und klickt „gewusst“ */
export type Selbst = "richtig" | "falsch";
export type Eintrag = { a: Record<string, EigeneAntwort>; s?: Record<string, Selbst>; ausgewertet?: boolean; /** im Klausur-Vergleich für die Gruppe sichtbar */ geteilt?: boolean; zeit?: string };

export type AufgabenErgebnis = { id: string; teil: Teil; status: "richtig" | "falsch" | "leer"; punkte: number; max: number; selbst?: boolean };
export type Auswertung = {
  punkte: number;
  max: number;
  prozent: number;
  bestanden: boolean;
  eingetragen: number;
  teile: { teil: Teil; punkte: number; max: number }[];
  aufgaben: AufgabenErgebnis[];
};

/** Ist zu dieser Aufgabe etwas eingetragen (auch „weiß ich nicht mehr“)? */
export function istEingetragen(x: EigeneAntwort | undefined) {
  if (x === undefined || x === null) return false;
  if (typeof x === "number") return true;
  return x.trim() !== "";
}

/** Punkte für eine Aufgabe: 1 Punkt, wenn richtig, keine Minuspunkte. Eine eigene Bewertung („gewusst“) zählt vor dem Eintrag. */
export function bewerteAufgabe(a: EchteAufgabe, x: EigeneAntwort | undefined, selbst?: Selbst): AufgabenErgebnis {
  const max = a.p ?? 1;
  const basis = { id: a.id, teil: teilVon(a.id), max };
  if (selbst) return { ...basis, status: selbst, punkte: selbst === "richtig" ? max : 0, selbst: true };
  if (!istEingetragen(x) || x === "leer") return { ...basis, status: "leer", punkte: 0 };
  let richtig = false;
  if (a.z !== undefined) richtig = typeof x === "string" && zahlRichtig(x, a.z, a.tol);
  else richtig = typeof x === "number" && x === a.r;
  return { ...basis, status: richtig ? "richtig" : "falsch", punkte: richtig ? max : 0 };
}

export function auswerten(antworten: Record<string, EigeneAntwort>, aufgaben: EchteAufgabe[] = GVWL_KLAUSUR_2026, selbst: Record<string, Selbst> = {}): Auswertung {
  const ergebnisse = aufgaben.map((a) => bewerteAufgabe(a, antworten[a.id], selbst[a.id]));
  const punkte = ergebnisse.reduce((s, x) => s + x.punkte, 0);
  const max = ergebnisse.reduce((s, x) => s + x.max, 0);
  const prozent = max ? Math.round((punkte / max) * 1000) / 10 : 0;
  return {
    punkte,
    max,
    prozent,
    bestanden: prozent >= KLAUSUR_2026_BESTEHEN,
    eingetragen: aufgaben.filter((a) => istEingetragen(antworten[a.id]) || !!selbst[a.id]).length,
    teile: TEILE.map((teil) => {
      const l = ergebnisse.filter((x) => x.teil === teil);
      return { teil, punkte: l.reduce((s, x) => s + x.punkte, 0), max: l.reduce((s, x) => s + x.max, 0) };
    }),
    aufgaben: ergebnisse,
  };
}

/** Gespeicherte Antworten prüfen (nur bekannte Aufgaben, Optionen 0–3, Zahlenfeld max. 40 Zeichen) */
export function eintragSaeubern(x: unknown, aufgaben: EchteAufgabe[] = GVWL_KLAUSUR_2026): Eintrag {
  const roh = (x && typeof x === "object" ? (x as Eintrag) : {}) as Partial<Eintrag>;
  const a: Record<string, EigeneAntwort> = {};
  const quelle = roh.a && typeof roh.a === "object" ? roh.a : {};
  for (const auf of aufgaben) {
    const v = (quelle as Record<string, unknown>)[auf.id];
    if (v === "leer") a[auf.id] = "leer";
    else if (auf.o && typeof v === "number" && Number.isInteger(v) && v >= 0 && v < auf.o.length) a[auf.id] = v;
    else if (auf.z !== undefined && typeof v === "string" && v.trim()) a[auf.id] = v.slice(0, 40);
  }
  const s: Record<string, Selbst> = {};
  const sq = roh.s && typeof roh.s === "object" ? (roh.s as Record<string, unknown>) : {};
  for (const auf of aufgaben) if ((sq[auf.id] === "richtig" || sq[auf.id] === "falsch")) s[auf.id] = sq[auf.id] as Selbst;
  return { a, s, ausgewertet: roh.ausgewertet === true, ...(roh.geteilt === true ? { geteilt: true } : {}), zeit: typeof roh.zeit === "string" ? roh.zeit.slice(0, 40) : undefined };
}

/** Suche: Kleinschreibung, ohne Umlaut-Unterschiede, alle Wörter müssen in Frage oder Antworten vorkommen */
export const normal = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[−–]/g, "-");

export function passtSuche(a: EchteAufgabe, suche: string) {
  const woerter = normal(suche).split(/\s+/).filter(Boolean);
  if (!woerter.length) return true;
  const text = normal(`${a.t} ${a.f} ${(a.o ?? []).join(" ")}`);
  return woerter.every((w) => text.includes(w));
}
