// Grundlagen der Wirtschaftspädagogik (GWP): echte Klausuren 1:1 als feste Probeklausuren.
// Bisher gibt es nur eine echte Klausur: die Übungsklausur HWS 2026 aus der Übung (Termin 02./03.12.2026,
// ILIAS-Datei „Probeklausur_GWP_HWS_2026.pdf“): 7 Aufgaben, 30 Punkte, 30 Minuten, keine Hilfsmittel, bestanden ab 20 Punkten.
// Aufgabentexte wörtlich aus der PDF. Die PDF enthält keine Lösung: Die Musterlösungen sind aus Vorlesung und Übung abgeleitet
// (Zusammenfassungen der App) und als „abgeleitet“ gekennzeichnet.
// Altklausuren auf Studocu (2021) sind bewusst nicht drin (Tom, 20.12.2026). „Altklausur 2026“ in ILIAS sind die Folien der VL 12, keine Klausur.
// Die echte Klausur dauert 90 Minuten: Die zufällige Probeklausur/Simulation aus allen Fragen bleibt deshalb erhalten (festesFach.zusaetzlich).
import type { ProbeKlausurFest } from "./gvwlProbeklausuren.ts";

const ABGELEITET = "(Musterlösung abgeleitet aus Vorlesung und Übung, keine offizielle Lösung.)";

const RF = ["richtig", "falsch"];
const BERLINER = [
  "Anthropogene (anthropologisch-psychologische) Voraussetzungen",
  "Soziokulturelle (sozial-kulturelle) Voraussetzungen",
  "Intentionen",
  "Inhalte",
  "Methoden",
  "Medien",
];
const BERLINER_F =
  "Nennen Sie zu der fiktiven Aussage einer Lehrkraft das betreffende Bedingungs- oder Entscheidungsfeld gemäß des Berliner Didaktikmodells. Geben Sie nur ein Entscheidungs- oder Bedingungsfeld an! (Eine Begründung wird nicht verlangt.)";

export const WIP_PROBEKLAUSUREN: ProbeKlausurFest[] = [
  {
    nr: 1,
    titel: "Übungsklausur HWS 2026 (echt)",
    aufgaben: [
      {
        t: "Aufgabe 1 · Grundfragen · Theorieanwendung",
        f: "Grundformen der Theorieanwendung: Sie haben in der Vorlesung vier Formen der Theorieanwendung (Beschreibung, Technologie, Erklärung, Prognose) kennen gelernt. Bitte geben Sie jeweils für zwei dieser vier Formen der Theorieanwendung ein Beispiel aus der beruflichen Bildung.",
        p: 2,
        e: `Je 1 Punkt für eine Form mit passendem Beispiel aus der beruflichen Bildung (Beck & Krapp 2006), zwei davon reichen:
- Beschreibung (differenziertes Wahrnehmen, „Worauf muss ich achten?“): Eine Lehrkraft beobachtet, woran man Motivationsprobleme in ihrer Berufsschulklasse erkennt.
- Erklärung (rückschauendes Begreifen, „Warum ist das passiert?“): Warum sind so viele Auszubildende einer Klasse durch die Zwischenprüfung gefallen?
- Prognose (vorsorgliche Folgenabschätzung, „Was folgt aus A?“): Was passiert mit den Leistungen, wenn ich im Rechnungswesen den Frontalunterricht durch Lernfeldarbeit ersetze?
- Technologie (zielerreichendes Handeln, „Was muss ich tun, um Ziel X zu erreichen?“): Welche Methode setze ich ein, damit Industriekaufleute Buchungssätze sicher beherrschen?
Merkhilfe: Gegenwart = Beschreibung, Vergangenheit = Erklärung, Zukunft = Prognose, Ziel = Technologie. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 2 · Normativer Rahmen · Qualifikation und Kompetenz",
        f: "Kreuzen Sie an, ob die Aussage richtig oder falsch ist: „Qualifikationen sind anwendungs- bzw. beschäftigungsbezogen.“",
        o: RF,
        r: 0,
        e: `Richtig. Qualifikationen gehen von der Arbeit aus: Arbeitsinhalte und -aufgaben werden zu standardisierten Mustern gebündelt (Beck, Brater & Daheim 1980), also verwertungs- bzw. beschäftigungsbezogen. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 2 · Normativer Rahmen · Qualifikation und Kompetenz",
        f: "Kreuzen Sie an, ob die Aussage richtig oder falsch ist: „Der Erwerb von Qualifikationen folgt immer der Geschäftsprozessorientierung.“",
        o: RF,
        r: 1,
        e: `Falsch. Das „immer“ macht die Aussage falsch: Geschäftsprozessorientierung ist ein mögliches Gestaltungsprinzip, aber keine zwingende Regel für jeden Qualifikationserwerb. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 2 · Normativer Rahmen · Qualifikation und Kompetenz",
        f: "Kreuzen Sie an, ob die Aussage richtig oder falsch ist: „Kompetenzen werden typischerweise in Fach-/Methodenkompetenzen, Sozialkompetenzen und Selbst-/Personale Kompetenzen unterteilt.“",
        o: RF,
        r: 0,
        e: `Richtig. Das ist die übliche Einteilung der beruflichen Handlungskompetenz (vgl. KMK: Fach-, Selbst- und Sozialkompetenz, Methodenkompetenz als Querschnitt). ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 2 · Normativer Rahmen · Qualifikation und Kompetenz",
        f: "Kreuzen Sie an, ob die Aussage richtig oder falsch ist: „Kompetenzen sind erlernbare Muster objektiver Arbeitsanforderungen.“",
        o: RF,
        r: 1,
        e: `Falsch. Das beschreibt Qualifikationen (Bezugspunkt Arbeit, objektive Anforderungen). Kompetenzen gehen von der Person aus: verfügbare oder erlernbare kognitive Fähigkeiten plus motivationale, volitionale und soziale Bereitschaften (Weinert 2001), also subjektive Dispositionen. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 3 · Curriculare Bedingungen · Curriculum",
        f: "Unterscheiden Sie zwischen einem Curriculum im engeren und im weiteren Sinne.",
        p: 4,
        e: `Curriculum allgemein: ein System für die Planung und Gestaltung von Lehr-Lernprozessen in Bezug auf definierte und operationalisierte Lernziele.
- Im engeren Sinne (2 Punkte): Lernziele und Lerninhalte (ausgewählte Bildungsinhalte, vgl. Robinsohn bei Tramm & Reetz 2010).
- Im weiteren Sinne (2 Punkte): zusätzlich Lernsequenzen (Anordnung/Reihenfolge) und Lernerfolgskontrolle, also das ganze Planungssystem aus Zielen, Inhalten, Sequenzen und Erfolgskontrolle.
Falle: Ein Curriculum ist nicht bloß eine Stoffliste. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 4 · Kognition, Motivation, Emotion · Heckhausen",
        f: "a) Motiviertes Handeln nach Heckhausen und Heckhausen (2018) kann auf zwei grundlegende Determinanten zurückgeführt werden. Nennen Sie die Determinanten motivierten Handelns.",
        p: 2,
        e: `1. Person (Personfaktoren: Motive, d. h. zeitlich stabile Bereitschaften/Dispositionen, Bedürfnisse).
2. Situation (Situationsfaktoren: Anreize und Gelegenheiten, die anregen, fördern oder hemmen).
Motivation entsteht aus der Wechselwirkung von Person und Situation. Je 1 Punkt. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 4 · Kognition, Motivation, Emotion · Heckhausen",
        f: "b) Beschreiben Sie zwei Situationen aus dem BWL-Unterricht, wie Sie diese Determinanten (Person und Situation) unterstützen können.",
        p: 4,
        e: `Je Situation 2 Punkte: konkrete Unterrichtssituation plus klarer Bezug zur Determinante. Beispiele:
- Person: Beim Thema Unternehmensgründung entwickeln die Lernenden eine eigene Geschäftsidee aus ihren Interessen und wählen die Schwierigkeit selbst (mittlere Schwierigkeit, Rückmeldung zum Fortschritt). So werden ihre Motive (z. B. Leistungs- und Autonomiebedürfnis) angesprochen.
- Situation: Die Kostenrechnung wird an einem echten Fall aus dem Ausbildungsbetrieb geübt, die Ergebnisse werden der Ausbilderin präsentiert. Das schafft Anreize (Relevanz, Anerkennung, sichtbarer Nutzen).
Falle: Genau zwei Situationen mit konkretem BWL-Bezug, nicht nur Begriffe nennen. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 5 · Lernort Schule · Berliner Modell",
        f: "Erklären Sie kurz das Berliner Didaktikmodell, indem Sie auf die Kernaussage sowie den Nutzen des Modells eingehen.",
        p: 4,
        e: `Kernaussage (2 Punkte): Das lerntheoretische Berliner Modell (Heimann 1965) beschreibt Unterricht als Gefüge aus zwei Bedingungsfeldern, die gegeben sind (anthropogene und soziokulturelle Voraussetzungen), und vier Entscheidungsfeldern, über die die Lehrkraft entscheidet (Intentionen, Inhalte, Methoden, Medien). Alle Felder hängen wechselseitig voneinander ab (Interdependenz).
Nutzen (2 Punkte): Es ist ein Raster zur Planung und Analyse von Unterricht. Es macht bewusst, dass eine Entscheidung (z. B. Methode) zu den Voraussetzungen der Klasse und zu den anderen Entscheidungen passen muss, und hilft, Unterricht in zwei Reflexionsstufen (Struktur- und Faktorenanalyse) zu prüfen. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 5 · Lernort Schule · Berliner Modell",
        f: `${BERLINER_F}\n\n1. „In der Klasse 11a kannst Du machen, was Du willst. Die sind einfach zu nichts zu motivieren!“`,
        o: BERLINER,
        r: 0,
        e: `Anthropogene (anthropologisch-psychologische) Voraussetzungen: Es geht um Merkmale der Lernenden selbst (Motivation). ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 5 · Lernort Schule · Berliner Modell",
        f: `${BERLINER_F}\n\n2. „So ein Ärger! Im Computerraum fährt wieder nur jeder zweite Computer hoch. Dabei hätte ich die morgen eigentlich gebraucht.“`,
        o: BERLINER,
        r: 5,
        e: `Medien: Die Lehrkraft wollte die Computer als Medium einsetzen. (Wer auf die Ausstattung der Schule abstellt, könnte soziokulturell argumentieren; die Aussage zielt aber auf das geplante Medium.) ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 5 · Lernort Schule · Berliner Modell",
        f: `${BERLINER_F}\n\n3. „Für mich geht es im Politikunterricht darum, Sachverhalte wirklich kritisch zu hinterfragen. Auswendiglernen ist nicht genug.“`,
        o: BERLINER,
        r: 2,
        e: `Intentionen: Es geht um das Ziel des Unterrichts (kritisches Hinterfragen statt Auswendiglernen). ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 5 · Lernort Schule · Berliner Modell",
        f: `${BERLINER_F}\n\n4. „Ich bin einfach kein Fan von Gruppenpuzzles, da kommt viel zu viel Unruhe in die Klasse.“`,
        o: BERLINER,
        r: 4,
        e: `Methoden: Das Gruppenpuzzle ist eine Unterrichtsmethode. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 6 · Lernort Betrieb · 3P-Modell",
        f: `Ordnen Sie die folgenden fiktiven Aussagen dem entsprechenden Bereich des 3P-Modells von Tynjälä zu.

1. „Ich sehe es als einen großen Vorteil an, viele erfahrene Kolleg:innen zu haben. Wenn ich etwas noch nicht weiß, kann ich immer jemanden um Rat fragen.“

2. „Bei uns bekommen Sie von Tag eins an anspruchsvolle Aufgaben, an denen Sie wachsen können. Außerdem nehmen Sie an Netzwerktreffen und individuell ausgewählten Weiterbildungsmaßnahmen teil.“`,
        p: 2,
        e: `3P-Modell (adaptiert von Tynjälä 2013): Presage (Input: Lernende und Kontext), Process (Wahrnehmung und Lernaktivitäten), Product (Lernergebnisse). Je 1 Punkt:
1. Presage, Kontext: Die erfahrenen Kolleg:innen sind vorhandene Expertise im Umfeld, also eine Bedingung des Lernkontexts.
2. Presage, Kontext: Anspruchsvolle Aufgaben, Netzwerktreffen und Weiterbildung beschreiben Arbeitsorganisation und Bildungsmanagement des Betriebs, also das Lernangebot. Wer auf das tatsächliche Netzwerken und Problemlösen abstellt, landet bei Process; dann sauber begründen.
Falle: Rahmenbedingungen (Presage) nicht mit den Lernaktivitäten selbst (Process) verwechseln. ${ABGELEITET}`,
      },
      {
        t: "Aufgabe 7 · Finanzbildung · Prinzipien",
        f: "Zeitgemäße Finanz- und Wirtschaftsbildung sollte sich an verschiedenen Prinzipien orientieren. Benennen Sie zwei dieser Prinzipien und erläutern Sie, jeweils wie Sie dieses Prinzip in einer Lernsituation zum Thema „Geldanlage einfach erklärt“ für Auszubildende im ersten Lehrjahr umsetzen würden.",
        p: 4,
        e: `Je Prinzip 2 Punkte (Prinzip nennen plus konkrete Umsetzung), zwei der fünf Prinzipien nach Aprea (2026):
- Lebensweltorientierung: an der Ausbildungsvergütung anknüpfen, z. B. „Was mache ich mit 50 € im Monat?“ (Tagesgeld, ETF-Sparplan, Finfluencer-Tipps aus Social Media).
- Entscheidungs- und Handlungsorientierung: Die Azubis vergleichen echte Optionen (Sparbuch, Tagesgeld, ETF) nach Rendite, Risiko und Verfügbarkeit und treffen eine begründete Entscheidung, statt eine „richtige Lösung“ einzuüben.
- Multiperspektivität und Kontroversität: Positionen von Verbraucherzentrale, Bank und Finfluencer gegenüberstellen und diskutieren (Beutelsbacher Konsens).
- Interessen- und Produktneutralität: keine bestimmten Produkte oder Anbieter bewerben, kein Bankmaterial mit Werbung, ergebnisoffen bleiben.
- Wissenschafts- und Evidenzorientierung: mit gesicherten Befunden arbeiten, z. B. langfristige Renditen und Zinseszins an echten Daten zeigen und Quellen offenlegen. ${ABGELEITET}`,
      },
    ],
  },
];
