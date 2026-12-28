// „Was ist neu“: kurze Update-Notizen. Nach jedem Update oben einen Eintrag ergänzen (neueste zuerst).
// Jeder sieht neue Einträge einmal als Fenster beim nächsten Öffnen der Startseite (pro Person in user_settings.neuigkeiten_gesehen gemerkt),
// danach dauerhaft unter /neuigkeiten.
// Regeln: id eindeutig und aufsteigend (Datum + Buchstabe), 2–5 kurze Punkte, verständlich ohne Technik-Wörter (auch für Fynn).

export type Neuigkeit = {
  id: string; // z. B. "2026-12-01a" – nie ändern, sonst sehen alle das Fenster nochmal
  datum: string; // YYYY-MM-DD
  titel: string;
  punkte: string[];
  link?: { href: string; label: string };
};

export const NEUIGKEITEN: Neuigkeit[] = [
  {
    id: "2026-12-28d",
    datum: "2026-12-28",
    titel: "Echte Klausuren auswerten und vergleichen",
    punkte: [
      "„Meine Klausur auswerten“ gibt es jetzt auch für Analysis, mit denselben Nummern und Buchstaben wie in Version B.",
      "Neuer Klausur-Vergleich: Tom und Fynn sehen nebeneinander, wie viele Punkte es in der echten Klausur und beim Üben derselben Klausur gab. Aufgabe für Aufgabe wird es erst nach dem eigenen Versuch angezeigt, damit nichts verraten wird.",
      "Das eigene Ergebnis sieht die andere Person nur, wenn man es nach dem Auswerten freigibt. Die angekreuzten Antworten bleiben privat.",
      "Bei den Analysis-Altklausuren steht die Klausur vom 17.12.2026 jetzt ganz oben und ist als Toms Klausur beschriftet.",
    ],
    link: { href: "/lernen/klausur-vergleich?klausur=ana-2026-12-17", label: "Zum Vergleich" },
  },
  {
    id: "2026-12-28c",
    datum: "2026-12-28",
    titel: "QM und Analysis: Karten, Formeln und Übungsaufgaben geprüft",
    punkte: [
      "Alle Karteikarten, Formelsammlungen, Übungsaufgaben und der QM-Spickzettel sind durchgesehen.",
      "QM: Die Übungsaufgabe zum Schaufenster hat jetzt die richtige Lösung (Gewinn 380), und bei einer Karte zu min und max stimmt das Beispiel wieder.",
      "QM: Formelsammlung und Spickzettel sagen jetzt klar, dass die rechten Seiten beim Standardmaximierungsproblem nicht negativ sein dürfen. Wer den Spickzettel schon abgeschrieben hat: kurz ergänzen.",
      "Analysis: Bei der Nutzenmaximierung steht jetzt dabei, welches λ zu √(xy) gehört.",
    ],
  },
  {
    id: "2026-12-28b",
    datum: "2026-12-28",
    titel: "Fit für die 2. Termine: QM und Analysis",
    punkte: [
      "Die 2. Termine sind eingetragen: QM am 08.02.2027. Fynn sieht dazu Analysis (zwischen 06.02. und 13.02., der genaue Tag steht in Portal2). Countdown, Lernplan und Wiederholen rechnen damit.",
      "Vier neue Probeklausuren mit Rechenweg: QM 6 und 7 mit Aufgabentypen aus den Altklausuren, Analysis 7 im Stil der echten Klausur mit neuen Zahlen und Analysis 8 mit Themen, die im ersten Termin nicht dran waren.",
      "Das ganze Material beider Fächer ist mit den offiziellen Lösungen abgeglichen. Falsche oder unklare Lösungen sind korrigiert, zum Beispiel das Schaufenster-Problem in QM.",
      "Im Analysis-Steckbrief stehen jetzt Punkte, Bestehensgrenze (13 von 25) und die Regeln vom Deckblatt.",
    ],
  },
  {
    id: "2026-12-28a",
    datum: "2026-12-28",
    titel: "Analysis: die echte Klausur vom 17.12. zum Üben",
    punkte: [
      "Die Analysis-Klausur vom 17.12.2026 (Ersttermin, Version B) ist drin: 25 Aufgaben im Original mit den offiziellen Lösungen und einer Erklärung zu jeder Aufgabe.",
      "Du findest sie bei Analysis in Probeklausur und Prüfungs-Simulation als „Echte Klausur 17.12.2026“. Unter Altklausuren stehen Version A und B als „Altklausur 2026“. Deine Antworten zählen wie normale Fragen.",
      "Unter „Vorbereitung vs. Klausur“ siehst du beim Fach Analysis, wie nah unser Material an der echten Klausur war.",
    ],
  },
  {
    id: "2026-12-20a",
    datum: "2026-12-20",
    titel: "WiPäd: echte Übungsklausur als Probeklausur",
    punkte: [
      "Bei WiPäd steht in Probeklausur und Prüfungs-Simulation im Menü „Klausur“ jetzt die echte Übungsklausur HWS 2026 aus der Übung: 7 Aufgaben, 30 Punkte, 30 Minuten, bestanden ab 20 Punkten.",
      "Die Aufgaben sind wörtlich übernommen. Die Musterlösungen kommen aus Vorlesung und Übung, eine offizielle Lösung gibt es nicht.",
      "Die zufällige Probeklausur aus allen Fragen bleibt daneben erhalten. Deine Antworten zählen wie normale Fragen.",
    ],
  },
  {
    id: "2026-12-15b",
    datum: "2026-12-15",
    titel: "Menüs und Filter sehen überall gleich aus",
    punkte: [
      "Alle Auswahl-Knöpfe in der App funktionieren jetzt gleich: Umschalter für „eins von wenigen“, Schalter für An und Aus, aufklappbare Menüs für lange Listen.",
      "Filter erscheinen nur noch, wo sie etwas bringen: AFB nur, wenn es mehrere Stufen gibt, „Nur Multiple Choice“ nur bei gemischten Fragen. Im Boss-Kampf und im Stärken-Duell gibt es keine Filter mehr.",
      "Alles lässt sich auf dem iPad gut antippen und am PC mit Tab, Enter und Esc bedienen.",
    ],
  },
  {
    id: "2026-12-15a",
    datum: "2026-12-15",
    titel: "Kurs üben: du wählst genau, welche Fragen drankommen",
    punkte: [
      "Beim Kurs üben gibt es oben Menüs für Kapitel, Vorlesungen, Material (Vorlesung, Übungen, Altklausuren, CoTutor), AFB, Fragetyp und Lernstand. Zum Beispiel: Kapitel 1 und 2 plus Vorlesung 12, nur AFB I und II, nur Multiple Choice, nur was du nicht wusstest.",
      "In jedem Menü gibt es „Alle“, „Keine“ und je Zeile „nur“. Neben jedem Eintrag steht, wie viele Fragen er bringt, und oben siehst du live, wie viele Fragen gerade dabei sind.",
      "Es gibt keine Grenze von 40 Fragen mehr: Die Runde umfasst alle passenden Fragen des Fachs, fällige zuerst. Mit „Runde beenden“ hörst du jederzeit auf und siehst deine Auswertung.",
      "„Mischen“ ist jetzt ein Schalter und mischt nur innerhalb von fällig, neu und Rest, damit fällige Fragen vorn bleiben.",
    ],
  },
  {
    id: "2026-12-14i",
    datum: "2026-12-14",
    titel: "Bildungspsychologie: fünf CoTutor-Klausuren",
    punkte: [
      "Bei Bildungspsychologie gibt es jetzt zusätzlich fünf CoTutor-Klausuren (Nr. 6 bis 10) im echten Klausurformat: nach Themen sortiert, 1 bis 3 richtige Antworten, jedes richtige Kreuz ein Punkt.",
      "Sie bestehen nur aus Fragen des CoTutors, zusammen kommt jede CoTutor-Frage einmal dran. Die Erklärungen sagen zu jeder falschen Antwort, warum sie falsch ist.",
      "Du findest sie bei der Probeklausur und in der Prüfungs-Simulation, auch zum gemeinsamen Schreiben.",
    ],
  },
  {
    id: "2026-12-14h",
    datum: "2026-12-14",
    titel: "Bildungspsychologie: Themengewichtung nach dem CoTutor-Wiederholmodus",
    punkte: [
      "Welche Vorlesung in Psychologie wie wichtig ist, richtet sich jetzt nur nach den 158 Fragen aus dem Wiederholmodus des CoTutors, jede Frage zählt einmal.",
      "Die Fragen aus den Lerndialogen bleiben zum Üben drin, bestimmen aber nicht mehr, welche Themen öfter drankommen. Sie hatten einzelne Vorlesungen sehr stark nach vorne geschoben.",
    ],
  },
  {
    id: "2026-12-14f",
    datum: "2026-12-14",
    titel: "Bildungspsychologie: der CoTutor ist jetzt in der App",
    punkte: [
      "Alle Fragen aus dem CoTutor (dem digitalen Tutor des Lehrstuhls) sind jetzt in der App: 158 Fragen aus dem Wiederholmodus mit allen Antworten und Erklärungen, dazu die Lerndialoge zu Informationsverarbeitung, Expertise, Intelligenz, Unterrichtsqualität und Kompetenzen von Lehrenden.",
      "Für Psychologie gibt es keine Altklausuren, deshalb zählen die CoTutor-Fragen wie Altklausuren: beim Wiederholen, im Glücksrad, bei der Themengewichtung und in der Prognose.",
      "Du findest sie unter Bildungspsychologie bei den Altklausuren, sortiert nach Vorlesung, und als Text unter Material im Ordner CoTutor.",
    ],
  },
  {
    id: "2026-12-14e",
    datum: "2026-12-14",
    titel: "Datum der VWL-Klausur korrigiert",
    punkte: [
      "Die echte VWL-Klausur heißt jetzt richtig „GVWL-Klausur 12.12.2026“, in der Auswertung, bei den Altklausuren und im Bericht.",
      "Deine eingetragenen Antworten bleiben erhalten.",
    ],
  },
  {
    id: "2026-12-14d",
    datum: "2026-12-14",
    titel: "Jede Klausuraufgabe selbst bewerten",
    punkte: [
      "„Gewusst“ und „Nicht gewusst“ gibt es in der Klausur-Auswertung jetzt bei allen Aufgaben, auch beim Ankreuzen.",
      "Praktisch, wenn du nicht mehr sicher weißt, was du angekreuzt hast: Lösung ansehen, selbst bewerten, zählt sofort in die Punkte.",
    ],
    link: { href: "/lernen/klausur-auswerten", label: "Zur Auswertung" },
  },
  {
    id: "2026-12-14c",
    datum: "2026-12-14",
    titel: "Rechenaufgaben selbst bewerten",
    punkte: [
      "In „Meine Klausur auswerten“ siehst du nach dem Auswerten bei jeder Rechenaufgabe das richtige Ergebnis.",
      "Weißt du noch, was du gerechnet hast, tippst du einfach „Gewusst“ oder „Nicht gewusst“. Das zählt dann so in deine Punkte, auch wenn du vorher keine Zahl eingetragen hast.",
    ],
    link: { href: "/lernen/klausur-auswerten", label: "Zur Auswertung" },
  },
  {
    id: "2026-12-14b",
    datum: "2026-12-14",
    titel: "Vorbereitung vs. Klausur, erledigte Fächer",
    punkte: [
      "Bei VWL gibt es jetzt „Vorbereitung vs. Klausur“: Wie nah waren Altklausuren, Probeklausuren und Fragen an der echten Klausur, welche Themen kamen öfter dran als erwartet, was hat gefehlt und was kam gar nicht.",
      "Die App lernt daraus für alle Fächer, ohne Themen von einem Fach aufs andere zu übertragen: Themen, die in den Altklausuren eines Fachs oft drankamen, kommen beim Üben, in Probeklausuren und Simulationen öfter dran.",
      "Die Prognose auf der Startseite zeigt zusätzlich, was das ungefähr für die echte Klausur heißt.",
      "Fächer, deren Klausur vorbei ist, werden automatisch als erledigt markiert: Sie stehen unter Lernen ausgegraut unten und zählen nicht mehr beim Wiederholen, im Lernplan und in der Prognose. Material und Auswertung bleiben da. Mit „Wieder aktivieren“ holst du ein Fach zurück, zum Beispiel für eine Nachklausur.",
    ],
    link: { href: "/lernen/kalibrierung", label: "Zum Bericht" },
  },
  {
    id: "2026-12-14a",
    datum: "2026-12-14",
    titel: "VWL: Meine Klausur auswerten",
    punkte: [
      "Bei Grundlagen der VWL gibt es jetzt „Meine Klausur auswerten“: alle 30 Aufgaben der Klausur vom 12.12. mit vollem Text.",
      "Du tippst einfach auf den Text deiner Antwort, egal welche Version (A, B, C, D) du hattest. Mit der Suche findest du jede Frage über ein Stichwort. Bei den Rechenaufgaben trägst du die Zahl ein.",
      "Erst wenn du auf „Auswerten“ tippst, siehst du die Lösungen: Punkte, Prozent, jeder Teil einzeln und zu jeder Frage die richtige Antwort mit kurzer Begründung.",
      "Deine Einträge werden nur für dich gespeichert und lassen sich jederzeit ändern.",
      "Die Klausur steht außerdem als Altklausur zum Üben bereit und zählt dort wie normale Fragen.",
    ],
    link: { href: "/lernen/klausur-auswerten", label: "Klausur auswerten" },
  },
  {
    id: "2026-12-12a",
    datum: "2026-12-12",
    titel: "Prüfungs-Simulationen: Verlauf, Notenschnitt und Vergleich",
    punkte: [
      "Unter Lernen gibt es jetzt „Simulationen“: alle bisherigen Prüfungs-Simulationen mit Datum, Fach, Klausur, Punkten und Prognose-Note.",
      "Jeden Versuch kannst du wieder öffnen: jede Frage mit deiner Antwort, der richtigen Lösung und was falsch war. Bei älteren Versuchen fehlen nur die angekreuzten Antworten, ab jetzt wird alles gespeichert.",
      "Dazu der Notenschnitt der Prognose-Noten je Fach und gesamt, ein Diagramm mit dem Fortschritt je Fach und die Themen, bei denen die meisten Punkte verloren gehen.",
      "Vergleich und Simulations-Duell: Schnitt und Fortschritt von euch beiden nebeneinander, gemeinsame Runden, und ihr könnt euch gegenseitig jeden Versuch ansehen.",
    ],
    link: { href: "/lernen/simulation/verlauf", label: "Zu den Simulationen" },
  },
  {
    id: "2026-12-11c",
    datum: "2026-12-11",
    titel: "VWL: 5 weitere Probeklausuren",
    punkte: [
      "Für Grundlagen der VWL gibt es jetzt 10 statt 5 feste Probeklausuren. Probeklausur 6 bis 10 haben dasselbe Format wie die echte Klausur: 15 Mikro, dann 15 Makro, 120 Minuten.",
      "Alle Fragen sind neu, mit anderen Unterthemen und anderen Zahlen als in Probeklausur 1 bis 5, zum Beispiel Barwert, Verdrängungseffekt, Zwillingsdefizit, Klubgüter und versunkene Kosten.",
      "Die neuen Klausuren gibt es auch in der Prüfungs-Simulation, allein oder zu zweit.",
      "Zur Phillips-Kurve kommt nur der klausurrelevante Teil bis Folie 22 vor, nichts zu den Kosten der Disinflation.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-11b",
    datum: "2026-12-11",
    titel: "Probeklausuren zählen mit, Formeln nach Klausur-Häufigkeit, Suche im Fach",
    punkte: [
      "Aufgaben aus den Probeklausuren zählen jetzt wie normale Fragen: fürs Tagesziel und Glücksrad, die Serie, XP, Combo, Sammel-Funde und die Rangliste, auch in der Prüfungs-Simulation. Altklausur-Fragen zählen wie bisher.",
      "Formelsammlung: Suche wie im Glossar und die Sortierung „Am häufigsten in Altklausuren“. Bei jeder Formel steht, wie oft sie im Schnitt pro Altklausur gebraucht wurde (nur echte Altklausuren, ohne Übungsblätter).",
      "Auf jeder Fach-Seite gibt es eine Suche über alles: Skript, Fragen, Altklausuren, Probeklausuren, Formeln, Fachbegriffe, Karteikarten und Original-Dateien.",
    ],
    link: { href: "/lernen/formeln?sort=klausur", label: "Zur Formelsammlung" },
  },
  {
    id: "2026-12-11a",
    datum: "2026-12-11",
    titel: "VWL: Phillips-Kurve nur bis Folie 22",
    punkte: [
      "In der Vorlesung zu Kapitel 36 (Phillips-Kurve) sind wir nur bis Folie 22 gekommen. Der Rest (Disinflation mit adaptiven und rationalen Erwartungen, Kosten der Disinflation) ist nicht klausurrelevant.",
      "Zusammenfassung, Fragen und Karteikarten zu Kapitel 36 werden gerade nur aus den Folien 1–22 neu erstellt. Bis das fertig ist, fehlt das Kapitel kurz.",
      "In Probeklausur 5 ist die Frage zur Disinflation durch eine Frage zum Okunschen Gesetz ersetzt.",
    ],
    link: { href: "/lernen/fakten", label: "Zu den Kurs-Fakten" },
  },
  {
    id: "2026-12-10a",
    datum: "2026-12-10",
    titel: "Probeklausuren: Bestehensgrenzen geprüft",
    punkte: [
      "QM: Laut Deckblatt der Klausuren 2024 bestehst du sicher ab 22,5 von 45 Punkten (50 %), höchstens 30 % fallen durch. Steht jetzt auch in den Kurs-Fakten.",
      "Bildungspsychologie: Bestehen ab der Hälfte der Punkte ist bestätigt. Wie viele Fragen die echte Klausur hat, steht nirgends, die Probeklausuren bleiben bei 30 Fragen.",
      "Analysis: Eine Bestehensgrenze steht in keiner Altklausur, die Probeklausuren rechnen weiter mit 50 %.",
    ],
    link: { href: "/lernen/fakten", label: "Zu den Kurs-Fakten" },
  },
  {
    id: "2026-12-09c",
    datum: "2026-12-09",
    titel: "Quantitative Methoden: Probeklausuren im echten Klausurformat",
    punkte: [
      "Für QM gibt es jetzt 5 feste Probeklausuren wie in den Altklausuren: 5 Aufgaben mit je 9 Punkten, zusammen 45 Punkte in 45 Minuten, alles ohne Taschenrechner lösbar.",
      "Aufbau wie in der Klausur: Matrixrechnung, Lineare Algebra, Optimierung grafisch, Simplex und Anwendung der Optimierung.",
      "Du rechnest auf Papier und trägst das Ergebnis ein, die App korrigiert. Nur die Zeichnung und das Modell bewertest du selbst mit der Musterlösung.",
      "Die Prüfungs-Simulation nutzt dieselben Klausuren, auch gemeinsam.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-09b",
    datum: "2026-12-09",
    titel: "Analysis: Probeklausuren im echten Klausurformat",
    punkte: [
      "Für Analysis gibt es jetzt 5 feste Probeklausuren wie in den Altklausuren: 25 Multiple-Choice-Aufgaben quer durch alle Themen, je 4 Antworten, genau eine ist richtig, 90 Minuten.",
      "Alle Aufgaben sind neu geschrieben und jede Rechnung ist nachgerechnet. Zu jeder Aufgabe gibt es den Rechenweg.",
      "Die Prüfungs-Simulation nutzt dieselben Klausuren, auch gemeinsam.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-09a",
    datum: "2026-12-09",
    titel: "Bildungspsychologie: Probeklausuren im echten Klausurformat",
    punkte: [
      "Für Bildungspsychologie gibt es jetzt 5 feste Probeklausuren wie in der echten Klausur: Fragen nach Themen sortiert, jede mit 5 Antworten, 90 Minuten, bestanden ab 50 %.",
      "Bei jeder Frage steht, wie viele Antworten richtig sind. Jedes richtige Kreuz gibt 1 Punkt, Minuspunkte gibt es nicht. Wer mehr ankreuzt als richtig sind, bekommt für die Frage 0 Punkte.",
      "Die Prüfungs-Simulation nutzt dieselben Klausuren, auch gemeinsam. Die echte Zahl der Fragen ist nicht bekannt, hier sind es 30.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-08b",
    datum: "2026-12-08",
    titel: "VWL: Prüfungs-Simulation im echten Format",
    punkte: [
      "Die Prüfungs-Simulation für Grundlagen der VWL nutzt jetzt die 5 festen Probeklausuren: 30 Aufgaben, 120 Minuten, Multiple Choice mit genau einer richtigen Antwort und Rechenaufgaben mit Lösungsfeld.",
      "Alles wird automatisch korrigiert, am Ende gibt es direkt die Note. Auch gemeinsam schreiben geht mit diesen Klausuren.",
    ],
  },
  {
    id: "2026-12-08a",
    datum: "2026-12-08",
    titel: "VWL: Probeklausuren im echten Klausurformat",
    punkte: [
      "Für Grundlagen der VWL gibt es jetzt 5 feste Probeklausuren genau wie die echte Klausur: 30 Aufgaben, zuerst 15 Mikro, dann 15 Makro, 120 Minuten, bestanden ab 50 %.",
      "Pro Teil 11 Multiple-Choice-Fragen mit genau einer richtigen Antwort und 4 Rechenaufgaben, bei denen du nur das Ergebnis einträgst. Die App prüft die Zahl selbst (gerundet auf 2 Nachkommastellen).",
      "Zu jeder Aufgabe gibt es eine kurze Erklärung mit Rechenweg. Offene Fragen gibt es weiter beim Üben und bei den Karteikarten.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-04f",
    datum: "2026-12-04",
    titel: "Sticker nach dem Duell wieder auswählbar",
    punkte: ["🩹 Die Auswahl bei „Sticker schicken“ nach einem Quizduell klappt jetzt nach oben auf und wird nicht mehr abgeschnitten."],
  },
  {
    id: "2026-12-04e",
    datum: "2026-12-04",
    titel: "QM: Spickzettel zum Abschreiben, Folien und Altklausuren",
    punkte: [
      "✍️ Der QM-Spickzettel muss handschriftlich sein. Die Seite ist jetzt eine Vorlage zum Abschreiben, dazu gibt es ein leeres Blatt mit drei Spalten als PDF fürs iPad.",
      "📦 Die QM-Folien (Handouts) und die QM-Altklausuren lagen in ILIAS als gepackte Archive. Sie werden ab dem nächsten Abgleich ausgepackt und fließen ins Lernmaterial ein.",
      "🆕 Modul 5 und die Übung aus Woche 4 sind eingereiht und erscheinen bald.",
    ],
    link: { href: "/lernen/spickzettel", label: "Zum Spickzettel" },
  },
  {
    id: "2026-12-04d",
    datum: "2026-12-04",
    titel: "Analysis: 12 echte Altklausuren und alle Übungsblätter",
    punkte: [
      "📝 Die 12 alten Analysis-Klausuren (2020 bis 2026, je 25 Ankreuz-Fragen) werden einzeln aufbereitet: jede Frage mit richtiger Antwort, Erklärung zu jeder Auswahl und Rechenweg.",
      "📐 Dazu kommen die 12 Übungsblätter mit den Lösungen vom Lehrstuhl, Aufgabe für Aufgabe.",
      "🎯 Prüfungs-Simulation, Probeklausur, Rechentrainer und „Altklausuren üben“ nehmen die echten Fragen automatisch dazu, sobald sie fertig sind. Sie erscheinen nach und nach unter Lernen bei Analysis.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-04c",
    datum: "2026-12-04",
    titel: "Schneller, Erinnerungen und Kalender-Feinschliff",
    punkte: [
      "⚡ Die App lädt spürbar schneller: Seiten holen ihre Daten jetzt gleichzeitig statt nacheinander.",
      "🔔 Neu auf der Startseite: „Nicht vergessen“ zeigt Klausuren der nächsten 3 Tage und ILIAS-Fristen der nächsten 7 Tage.",
      "📱 Wer den Kalender der App am iPhone oder iPad abonniert hat, bekommt Mitteilungen: bei Klausuren am Vorabend und 2 Stunden vorher, bei ILIAS-Fristen 24 und 2 Stunden vorher.",
      "🗓️ Kalender: Fristen stehen jetzt am Tag, an dem sie ablaufen (vorher am Starttag), und mehrtägige Termine an jedem ihrer Tage.",
      "✨ „Heute“ und „Rest der Woche“ auf der Startseite sehen jetzt aus wie der neue Kalender.",
    ],
    link: { href: "/kalender?ansicht=liste", label: "Zum Kalender" },
  },
  {
    id: "2026-12-04b",
    datum: "2026-12-04",
    titel: "VWL: Übungsblätter zum Üben",
    punkte: [
      "📝 Die 12 VWL-Übungsblätter kommen in die App: jede Aufgabe einzeln, mit Tipp, Rechenweg Schritt für Schritt und Lösung. Sie werden gerade aufbereitet und erscheinen nach und nach.",
      "🔎 Unter „Lernen“ gibt es bei VWL dafür den neuen Knopf „Übungsblätter üben“. Wie bei den Altklausuren zeigt „Wo steht das?“ die passende Stelle in der Vorlesung.",
      "🧮 Die Rechenaufgaben der Blätter landen auch im Rechentrainer.",
      "ℹ️ Zu den Blättern gibt es keine offizielle Musterlösung, die Lösungswege hat Claude erstellt.",
      "🧹 Aufgeräumt: „Altklausur 1970“ war gar keine Klausur, sondern ein Aufsatz aus dem Zusatzmaterial, und ist wieder weg.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-04a",
    datum: "2026-12-04",
    titel: "Spickzettel für QM zum Ausdrucken",
    punkte: [
      "📄 In der QM-Klausur ist ein Spickzettel mit 2 Seiten erlaubt. Die App macht dir einen fertigen Vorschlag: Formeln, Verfahren als Kurzrezepte, typische Fallen und Kopfrechen-Hilfen.",
      "🖨️ Er wird automatisch dreispaltig auf genau 2 A4-Seiten gesetzt, mit der größten Schrift, die passt. Ein Klick speichert ihn als PDF oder druckt ihn.",
      "✂️ Blöcke, die du sicher kannst, kannst du ausblenden. Dann wird der Rest größer.",
      "🧮 Rechenaufgaben in QM kommen ab jetzt mit Zahlen, die ohne Taschenrechner aufgehen, wie in der Klausur.",
    ],
    link: { href: "/lernen/spickzettel", label: "Zum Spickzettel" },
  },
  {
    id: "2026-12-03n",
    datum: "2026-12-03",
    titel: "Team-Expedition: Winterfeldzug Mannheim",
    punkte: [
      "🧭 Ihr lauft zusammen vom Karlsplatz über Neckarau, Hauptbahnhof, Wasserturm und Paradeplatz bis zum Schloss. Jede gewusste Frage ist ein Schritt, egal von wem.",
      "🎁 An jeder der 5 Etappen gibt es eine Belohnung für alle: Münzen, einen Team-Rahmen und am Schloss ein Team-Banner fürs Profil (nicht kaufbar).",
      "⛰️ Steilhang: euer am wenigsten geübtes Fach zählt jeden Tag doppelt.",
      "🗺️ Die Karte lebt: eure Figuren laufen mit, der Nebel lichtet sich, Etappen und Boss-Festungen kann man antippen. Läuft bis 21.12.",
    ],
    link: { href: "/duell", label: "Zur Expedition" },
  },
  {
    id: "2026-12-03m",
    datum: "2026-12-03",
    titel: "Neuer Kalender",
    punkte: [
      "🗓️ Am PC und iPad quer siehst du die Woche jetzt als Raster mit Uhrzeiten: Vorlesungen gefüllt, Lernblöcke gestrichelt, Klausuren kräftig in Kursfarbe.",
      "📋 Am iPad hochkant und am Handy gibt es eine aufgeräumte Liste ab heute für die nächsten 14 Tage.",
      "📆 Neu ist die Monatsansicht: die ganze Klausurenphase auf einen Blick, ein Tipp auf einen Tag zeigt dessen Termine.",
      "⏳ Oben steht immer, in wie vielen Tagen welche Klausur ist. Lernblöcke haben kurze Titel wie „VWL: 7 Altklausuren“.",
    ],
    link: { href: "/kalender", label: "Zum Kalender" },
  },
  {
    id: "2026-12-03l",
    datum: "2026-12-03",
    titel: "Glücksrad, Sammelalbum, Combos und Events",
    punkte: [
      "🎁 Tagesbox: Wer sein Tagesziel schafft, darf einmal am Glücksrad drehen. Es gibt Münzen, Joker oder seltene Skins, die man nicht kaufen kann.",
      "📒 Sammelalbum: Bei richtigen Antworten findest du manchmal eine Karte aus dem Fach, von gewöhnlich bis legendär. Doppelte bringen Münzen.",
      "⚡ Combo: 10 richtige am Stück geben ×1,5 XP, ab 20 sogar ×2.",
      "📼 „Deine Woche“: jeden Sonntag ein kleiner Rückblick zum Durchtippen.",
      "🔥 Events: Im Klausur-Endspurt zählt das Fach der nächsten Klausur doppelt, dazu Weihnachts-Skins im Shop. Außerdem neu: geheime Abzeichen und Geschenke bei Level 5, 10 und 20.",
    ],
    link: { href: "/duell", label: "Zum Duell" },
  },
  {
    id: "2026-12-03k",
    datum: "2026-12-03",
    titel: "Mindmaps, Lernzeit-Heatmap und Fokus-Modus",
    punkte: [
      "🧠 Mindmap für jedes Fach (unter Lernen beim Fach): Kapitel, Themen und Unterpunkte zum Auf- und Zuklappen, ↗ springt direkt in die Zusammenfassung.",
      "📊 Neue Seite „Lernzeit“: wann du lernst, an welchen Tagen und zu welcher Uhrzeit dir die Fragen am besten gelingen.",
      "🎯 Fokus-Modus beim Abfragen und bei Karteikarten: Vollbild ohne Menüs, nur die Frage und dein Lern-Timer. Esc beendet ihn.",
      "🚆 „Offline speichern“ nimmt jetzt auch Karteikarten, Formelsammlungen und Mindmaps mit. Karteikarten, die du offline lernst, werden nachgereicht.",
    ],
    link: { href: "/lernen/statistik", label: "Zur Lernzeit" },
  },
  {
    id: "2026-12-03j",
    datum: "2026-12-03",
    titel: "Formelsammlung und Rechentrainer",
    punkte: [
      "∑ Formelsammlung für VWL, Analysis und QM: jede Formel mit Bedeutung der Zeichen, wann man sie braucht, typischen Fallen und einem Rechenbeispiel. Sie wird gerade aus euren Zusammenfassungen und Altklausuren erstellt, VWL zuerst.",
      "🧮 Rechentrainer: Rechenweg Zeile für Zeile eintippen, die KI prüft jeden Schritt und sagt dir, wo der Fehler steckt. Mit 💡 deckst du die Musterlösung Schritt für Schritt auf.",
      "🎲 „Neue Zahlen“: dieselbe Aufgabe nochmal mit anderen Zahlen, so oft du willst.",
      "📝 Prüfungs-Simulation und Probeklausur nehmen jetzt auch die Fragen aus der Übung dazu (z. B. WiPäd).",
    ],
    link: { href: "/lernen/formeln", label: "Zur Formelsammlung" },
  },
  {
    id: "2026-12-03i",
    datum: "2026-12-03",
    titel: "Serien-Schutz kostet jetzt 100 Münzen",
    punkte: ["🛡️ Der Serien-Schutz kostet jetzt 100 statt 50 Münzen, damit eine Serie mehr wert ist. Kaufen kannst du ihn weiterhin so oft du willst."],
    link: { href: "/shop", label: "Zum Shop" },
  },
  {
    id: "2026-12-03h",
    datum: "2026-12-03",
    titel: "Prüfungs-Simulation, Notenrechner, Lern-Timer und mehr",
    punkte: [
      "📝 Prüfungs-Simulation: so lang wie die echte Klausur, keine Hilfen, die Zeit läuft. Danach korrigiert die KI deine offenen Antworten und du bekommst eine Note.",
      "👥 „Gemeinsam schreiben“: ihr schreibt dieselbe Simulation zur gleichen Zeit und seht danach, wer besser war.",
      "🎯 Notenrechner: Was brauchst du für deine Wunschnote? Mit Bonuspunkten und einer Prognose aus deinen Simulationen.",
      "🧑‍🏫 Unter jeder Frage: „Erklär's mir einfacher“. Die KI erklärt das Thema nochmal, auch mit Alltagsbeispiel.",
      "🍅 Lern-Timer (unter Lernen): 25 Minuten konzentriert, dann Pause. Gibt XP, und der andere sieht, dass du gerade lernst.",
    ],
    link: { href: "/lernen/noten", label: "Zum Notenrechner" },
  },
  {
    id: "2026-12-03g",
    datum: "2026-12-03",
    titel: "Münzen und Shop",
    punkte: [
      "🪙 Für je 10 XP gibt es eine Münze (zum Start 100 geschenkt). Im neuen Shop kaufst du Rahmen, Hintergründe, animierte Avatare, Namensfarben, App-Themes, Titel und Sticker.",
      "🛡️ Serien-Schutz rettet deine Serie, wenn du gestern zu wenig geschafft hast.",
      "✂️ Duell-Joker: 50:50, +15 Sekunden und doppelte Punkte. 🔥 Boss-Items machen Extra-Schaden.",
      "🎲 Quizduelle mit Wette: Münzen setzen und optional einen echten Einsatz, z. B. einen Kaffee.",
    ],
    link: { href: "/shop", label: "Zum Shop" },
  },
  {
    id: "2026-12-03f",
    datum: "2026-12-03",
    titel: "Karteikarten",
    punkte: [
      "🗂️ Neu unter Lernen: Karteikarten. Antippen dreht die Karte um, dann nach rechts wischen = gewusst, nach links = nochmal (am PC Leertaste und Pfeiltasten).",
      "📖 Alle Fachbegriffe sind schon als Karten da. ✨ Dazu schreibt die App zu jedem Thema kurze Lernkarten, VWL zuerst.",
      "✍️ Eigene Karten schreiben: die sieht auch dein Lernpartner, ändern kann sie nur, wer sie geschrieben hat.",
      "📦 Lernkartei: Was sitzt, kommt seltener, was nicht sitzt, kommt gleich nochmal. Jede Karte zählt XP und fürs Tagesziel.",
    ],
    link: { href: "/lernen/karteikarten", label: "Zu den Karteikarten" },
  },
  {
    id: "2026-12-03e",
    datum: "2026-12-03",
    titel: "ECTS-Leiste, eigene Noten und Notenvergleich",
    punkte: [
      "🎓 Im Profil zeigt eine Leiste, wie viele der 180 ECTS du schon hast, was diese Klausurenphase dazukommen kann und wo die Orientierungsprüfung (44 ECTS) liegt.",
      "✍️ Noten selbst eintragen (Fach, Note, ECTS), z. B. Finanzmathematik. Der Schnitt rechnet sich daraus.",
      "🔒 Deine Noten sieht nur du. Wenn du im Profil „darf meine Noten sehen“ einschaltest, gibt es im Duell-Bereich einen Notenvergleich.",
    ],
    link: { href: "/profil", label: "Zum Profil" },
  },
  {
    id: "2026-12-03d",
    datum: "2026-12-03",
    titel: "Level, Bosse, Tages-Quiz und dein Profil",
    punkte: [
      "⭐ Level mit Titeln (vom 🐣 Ersti bis zur 👑 Uni-Legende) und Abzeichen in 5 Stufen, z. B. 🦉 Nachteule I bis V. Neues erscheint klein unten rechts.",
      "🧩 Tages-Quiz: jeden Tag 3 gleiche Fragen für euch beide, ein Versuch, Ergebnis wie bei Wordle. Dazu Wochen-Challenges mit Bonus-XP.",
      "🐉 Klausur-Bosse: jede Klausur ist ein Boss, den ihr zusammen besiegt. Jede Frage, die sitzt, ist ein Treffer.",
      "🏆 Saison-Pokal bis 21.12., Aktivitäts-Feed und 👋 Anstupsen.",
      "🙂 Neue Profilseite mit deinen Zahlen und Noten. Avatar, Farbe, Rahmen und Titel schaltest du mit Leveln und Abzeichen frei.",
    ],
    link: { href: "/duell", label: "Zum Duell" },
  },
  {
    id: "2026-12-03c",
    datum: "2026-12-03",
    titel: "Viele neue Abzeichen",
    punkte: [
      "🏅 Jetzt 21 Abzeichen statt 7, zum Beispiel 🦉 Nachteule, 🐦 Frühaufsteher, 🗓️ Wochenkrieger, 🧭 Allrounder, 🎓 Fach-Profi, 💎 Lupenrein und ⚡ Blitzmerker.",
      "📈 Bei jedem Abzeichen, das noch fehlt, steht dein Fortschritt dabei (z. B. 32/100).",
    ],
    link: { href: "/duell", label: "Zu den Abzeichen" },
  },
  {
    id: "2026-12-03b",
    datum: "2026-12-03",
    titel: "Duell & Rangliste: Tom gegen Fynn",
    punkte: [
      "🏆 Neuer Bereich „Duell“: Wochen-Rangliste mit XP, Serie, Trefferquote, Lernzeit und Abzeichen. Außerdem seht ihr, wer in welchem Fach mehr weiß.",
      "📺 Quizduell: live wie in einer Quizshow (gleiche Frage, Timer, schneller richtig = Bonus) oder als Herausforderung, die der andere später spielt. Alle Fächer, ein Fach oder bestimmte Themen.",
      "🟢 An jeder Frage zeigt ein kleiner Punkt, ob der andere sie zuletzt wusste (grün), teilweise (gelb), nicht (rot) oder noch nie hatte (grau).",
      "🧠 „Stärken tauschen“: übe genau die Fragen, die der andere schon kann, oder fordere ihn mit denen heraus, die nur du weißt.",
    ],
    link: { href: "/duell", label: "Zum Duell" },
  },
  {
    id: "2026-12-03a",
    datum: "2026-12-03",
    titel: "Antworten eintippen und von der KI prüfen lassen",
    punkte: [
      "✍️ Bei offenen Fragen gibt es jetzt ein Antwortfeld. Ganz freiwillig: Wer nicht tippen will, deckt die Lösung einfach wie bisher auf.",
      "✨ Tippst du etwas ein und drückst „Antwort prüfen lassen“, schaut sich eine KI deine Antwort an und sagt dir, was gut war und was gefehlt hat.",
      "✅ Die KI schlägt gewusst, teilweise oder nicht gewusst vor. Mit „Weiter“ (oder Leertaste) wird das übernommen, du kannst aber auch selbst anders wählen.",
    ],
  },
  {
    id: "2026-12-02d",
    datum: "2026-12-02",
    titel: "Taschenrechner für Analysis",
    punkte: [
      "🧮 In den Kurs-Fakten zu Analysis steht jetzt, welche Taschenrechner erlaubt sind und welche nicht.",
      "⚠️ Wichtig: Der TI-30X Plus MathPrint ist in Analysis verboten. Erlaubt sind z. B. Casio FX-82MS-2 oder TI-30 eco RS.",
    ],
    link: { href: "/lernen/fakten", label: "Zu den Kurs-Fakten" },
  },
  {
    id: "2026-12-02c",
    datum: "2026-12-02",
    titel: "VWL hat jetzt Grafiken",
    punkte: [
      "📈 Alle VWL-Themen haben Grafiken bekommen, zum Beispiel Monopol mit Wohlfahrtsverlust, Höchst- und Mindestpreis, AS-AD-Schocks und Cournot. Alle Zahlen und Flächen sind nachgerechnet.",
      "🧭 Die wichtigsten stehen gesammelt im Kapitel-Überblick.",
      "🔢 Achsen zeigen die markierten Werte jetzt ohne doppelte Zahlen.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    id: "2026-12-02b",
    datum: "2026-12-02",
    titel: "Grafiken in den Zusammenfassungen",
    punkte: [
      "📈 Zusammenfassungen bekommen Grafiken: Marktdiagramme mit Verschiebungen, Kreisläufe, Modelle als Schaubild, Funktionsgraphen und passende Abbildungen aus den Folien.",
      "✅ Jede Grafik wird von einer zweiten KI gegengeprüft. Was nicht sicher stimmt, fliegt raus.",
      "✏️ Bei Übungsaufgaben wie „Zeichnen Sie …“ siehst du die Lösungsskizze direkt unter der Lösung.",
      "🧭 Im Kapitel-Überblick stehen die wichtigsten Grafiken, auf Begriffsseiten im Glossar die passenden. Vorlesen liest die Bildbeschreibung mit.",
      "⏳ Die Grafiken entstehen gerade nach und nach, VWL zuerst, dann in Klausur-Reihenfolge.",
    ],
  },
  {
    id: "2026-12-02a",
    datum: "2026-12-02",
    titel: "Vorlesen kann Englisch",
    punkte: [
      "🇬🇧 Englische Sätze und Zitate (z. B. „There is no such thing as a free lunch“) werden jetzt erkannt und englisch vorgelesen.",
      "🎙️ Bei Katja übernimmt dafür kurz Seraphina, bei Conrad Florian. Seraphina und Florian sprechen beide Sprachen selbst.",
    ],
  },
  {
    id: "2026-12-01g",
    datum: "2026-12-01",
    titel: "Fachbegriffe wie bei Wikipedia",
    punkte: [
      "📖 Fachbegriffe in Zusammenfassungen und Antworten sind jetzt gepunktet unterstrichen. Am PC mit der Maus drüberfahren, am iPad einmal antippen: eine kleine Karte zeigt die Definition.",
      "👆 Klick (bzw. nochmal tippen oder auf die Karte tippen) öffnet die ganze Erklärung mit Beispiel, Formel und Klausurtipp.",
      "🔎 Neu unter Lernen → „Glossar“: alle Begriffe mit Suche, nach Fach filterbar. Ein Begriff gilt für alle Fächer, in denen er vorkommt.",
      "⏳ Die Begriffe werden gerade nach und nach gesammelt, VWL zuerst, dann in Klausur-Reihenfolge.",
    ],
    link: { href: "/lernen/glossar", label: "Glossar öffnen" },
  },
  {
    id: "2026-12-01f",
    datum: "2026-12-01",
    titel: "Vorlesen spricht sauberer",
    punkte: [
      "🗣️ „MC-Fragen“ klingt jetzt wie „Multiple Choice“ auf Englisch.",
      "📖 Kürzel wie griech., lat., engl., evtl. oder mind. werden ausgeschrieben, bei „=“ gibt es kurze Pausen („ist gleich“), „−“ wird als „minus“ gelesen und „Gesetz/Regel“ als „Gesetz oder Regel“.",
      "💬 Wenn dir noch etwas komisch vorkommt, sag Bescheid, dann wird es nachgebessert.",
    ],
  },
  {
    id: "2026-12-01e",
    datum: "2026-12-01",
    titel: "Vorlesen mit KI-Stimme",
    punkte: [
      "🎙️ Vorlesen klingt jetzt natürlich: KI-Stimmen Katja, Seraphina, Conrad und Florian, in jedem Browser gleich (auch Firefox).",
      "🗣️ Abkürzungen wie MC, VWL oder BIP werden ausgeschrieben, Absätze laufen flüssig ohne Abhacken.",
      "⏩ Tempo 0,75× bis 2× wie gehabt. Unter „Stimme“ kannst du wechseln, die Gerätestimme gibt es weiter als Reserve.",
    ],
  },
  {
    id: "2026-12-01d",
    datum: "2026-12-01",
    titel: "Steckbrief für jeden Kurs",
    punkte: [
      "📋 Jedes Fach unter „Lernen“ hat jetzt oben einen Steckbrief: ECTS, Arbeitsaufwand, Klausurtermin mit Countdown, Dauer, Punkte, Hilfsmittel, Prüfer und Anzahl der Vorlesungen.",
      "📏 Dazu die Regeln für alle Prüfungen: wie oft man eine Klausur schreiben darf (inkl. Joker) und was für die Orientierungsprüfung zählt.",
      "🗂️ Neu unter Lernen → „Kurs-Fakten“: alle Klausuren auf einen Blick und wie viele ECTS du nach den Klausuren hättest.",
      "🔎 Alles mit Quelle (Modulkatalog, Prüfungsordnung, Portal2, Folien). Was nirgends steht, ist als „unbekannt“ markiert.",
    ],
    link: { href: "/lernen/fakten", label: "Kurs-Fakten ansehen" },
  },
  {
    id: "2026-12-01c",
    datum: "2026-12-01",
    titel: "Zusammenfassungen vorlesen lassen",
    punkte: [
      "🔊 Neuer Knopf „Vorlesen“ bei jeder Zusammenfassung, bei den Kapiteln und beim Fach-Überblick. Der Absatz, der gerade gelesen wird, ist markiert.",
      "⏩ Tempo von 0,75× bis 2× einstellbar, dazu Pause, vor und zurück. Tempo und Stimme merkt sich dein Gerät.",
      "👆 Tipp während des Vorlesens auf einen Absatz, um dort weiterzuhören. Formeln werden ausgesprochen (z. B. „a durch b“).",
    ],
  },
  {
    id: "2026-12-01b",
    datum: "2026-12-01",
    titel: "Nächste Klausur anklickbar",
    punkte: [
      "👆 Auf der Startseite kannst du jetzt den Namen der nächsten Klausur (z. B. VWL) anklicken und kommst direkt zum Üben des Kurses, genau wie bei „Weitere Klausuren“.",
      "✨ Neu ist auch dieses Fenster: Nach jedem Update siehst du hier kurz, was sich geändert hat. Alle Updates findest du unter Hilfe → „Was ist neu“.",
    ],
  },
  {
    id: "2026-12-01a",
    datum: "2026-12-01",
    titel: "Eigene Accounts, Fach-Zusammenfassungen und schnelleres Lernen",
    punkte: [
      "📚 Neu unter „Lernen“: pro Fach eine Zusammenfassung mit höchstens 5 Kapiteln. Erst der Überblick, darunter die einzelnen Themen zum Weiterblättern.",
      "📝 Altklausuren-Trainer (z. B. VWL): alte Klausuraufgaben nach Thema sortiert, mit Lösungen.",
      "🔎 Unter jeder Frage: „Wo steht das?“ springt an die passende Stelle der Zusammenfassung. „Frage melden“, wenn etwas falsch oder unklar ist.",
      "⚡ Schneller üben: am PC mit der Tastatur, am iPad per Wischen. Formeln werden sauber angezeigt, und Lernen geht auch offline.",
      "🔥 Tagesziel, Serie, Ring pro Kurs, gemessene Lernzeit und eine Klausur-Prognose (Beta). Jeder hat jetzt einen eigenen Account mit eigenem Fortschritt.",
    ],
    link: { href: "/lernen", label: "Zu Lernen" },
  },
];

/** Neueste id (für „alles gesehen“) */
export const NEUESTE_ID = NEUIGKEITEN[0]?.id ?? null;

/** Einträge, die nach `gesehen` dazugekommen sind (neueste zuerst). Ohne gesehen-Stand: alle. */
export function ungesehen(gesehen: string | null | undefined, liste: Neuigkeit[] = NEUIGKEITEN): Neuigkeit[] {
  if (!gesehen) return liste;
  return liste.filter((n) => n.id > gesehen);
}

export function fmtDatum(datum: string): string {
  const [j, m, t] = datum.split("-").map(Number);
  return new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(j, m - 1, t)));
}
