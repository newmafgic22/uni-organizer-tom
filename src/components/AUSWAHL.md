# Auswahl-Bausteine (src/components/Auswahl.tsx)

Alle Menüs, Filter und Schalter der App nutzen diese Bausteine statt eigenem Markup.
Sie haben dasselbe Aussehen (hell/dunkel), Tippflächen ab 44 px (Klasse `tippflaeche`),
sind per Tastatur bedienbar (Tab, Enter/Leertaste, Esc schließt ein Menü) und bleiben auf iPad und Handy im Bildschirm.

## Welcher Baustein wann?

| Situation | Baustein |
| --- | --- |
<<<<<<< HEAD
| 2 bis 4 Möglichkeiten, genau eine gilt (z. B. „Alle / AFB I / II / III“, „Ganze / Halbe Klausur“); bei kurzen Zahlen auch 5 („20 / 30 / 45 / 60 / 90 s“) | `Segment` |
=======
| 2 bis 4 Möglichkeiten, genau eine gilt (z. B. Ansicht „Woche / Liste / Monat“, „Alle / AFB I / II / III“) | `Segment` |
>>>>>>> origin/main
| An oder Aus (z. B. „Mischen“) | `Schalter` |
| Viele Einträge oder Mehrfachauswahl (Kapitel, Vorlesungen, Material …) | `MehrfachDropdown` |
| Viele Einträge, genau einer gilt (z. B. „Klausur auswählen“) | `EinfachDropdown` |
| Wenige, oft gewechselte Filter (Ein-Klick, z. B. „Nur Multiple Choice“) | `Chips` |
<<<<<<< HEAD
| Wechsel zwischen Ansichten einer Seite (Tabs) | `Segment` mit `href` (Links), über die ganze Breite mit `voll` |
=======
| Wechsel zwischen Ansichten einer Seite | `Segment` mit `href` (Links), sieht aus wie Tabs |
>>>>>>> origin/main

## Regeln

- **Nur zeigen, was etwas unterscheidet.** Kein Dropdown, kein Segment mit nur einem Eintrag. AFB-Filter nur, wenn mehrere AFB-Stufen vorkommen; „Nur Multiple Choice“ nur bei gemischten Fragetypen.
- **Keine Filter** in Boss-Kampf, Stärken-Duell, laufenden Probeklausuren und Simulationen.
- **Filter immer über dem Inhalt.** Dinge, die keine Filter sind (Mischen, Fokus), stehen optisch getrennt rechts daneben.
- **Gleiche Begriffe:** „Alle“, „Keine“, „nur“, „Zurücksetzen“, „AFB I/II/III“, „Multiple Choice“, „Offene Frage“, „Rechenaufgabe“, „Noch nie geübt“, „Nicht gewusst“, „Teilweise gewusst“, „Gewusst“.
- **Zahlen:** Einträge dürfen eine Anzahl zeigen (`anzahl`); 0 wird ausgegraut.
- **Aktiv:** Ein Dropdown, in dem nicht alles gewählt ist (bzw. bei `EinfachDropdown` nicht `standard`), ist farbig hervorgehoben und zeigt kurz, was gewählt ist.
- Für Server-Seiten können `Segment`, `Chips` und `EinfachDropdown` statt `onChange` Links (`href`) bekommen.
<<<<<<< HEAD
- In Formularen ohne eigenen Zustand: `feldName` bei `Segment` / `EinfachDropdown` schickt den Wert als verstecktes Feld mit.
- Nicht wählbare Einträge: `aus: true` (z. B. Wette höher als die eigenen Münzen).
- Tastatur-Kürzel einer Seite (Leertaste, 1/2/3 …) ignorieren Ereignisse aus `[role="dialog"], [aria-haspopup], [role="switch"], [role="radiogroup"]`, damit die Bausteine sich selbst bedienen.
- Keine Emojis als Bild-Ersatz in Auswahl-Elementen.

## Wo was steht (Stand 15.12.2026)

- Kurs üben: Mehrfach-Dropdowns (Kapitel, Vorlesungen, Material, AFB, Fragetyp, Lernstand), Schalter Mischen und Fokus.
- Abfrage (Themen-Fragen, Übungsaufgaben, Altklausuren, Heute wiederholen): Segment AFB, Schalter „Nur Multiple Choice“, Mischen, Fokus. Boss-Kampf und Stärken-Duell ohne Filter (`filter={false}`), Probeklausuren ohne Leiste.
- Altklausuren / Übungsblätter: Einfach-Dropdowns Vorlesung und Klausur bzw. Blatt.
- Probeklausur, Simulation: Einfach-Dropdown Klausur, Segment Ganze/Halbe Klausur, Segment Selbstbewertung.
- Karteikarten: Chips Fach und Quelle, Segment Modus und Karten pro Runde, Schalter Rückseite zuerst.
- Duell starten: Chips Gegner und Fach, Segment Fragen aus / Anzahl / Zeit / Welche Fragen / Wette, Mehrfach-Dropdown Themen, Schalter Nur Multiple Choice.
- Lern-Timer: Einfach-Dropdown Fach, Segment Lernzeit und Pause.
- Formeln, Mindmap, Spickzettel, Glossar, Simulations-Verlauf: Chips Fach; Formeln Segment Sortieren; Spickzettel Schalter Leeres Raster, Chips Blöcke.
- Klausur auswerten: Segment Filter, Chips Selbstbewertung, Schalter „leer gelassen“.
- Themen-Seite: Segment `voll` als Tabs. Einstellungen: Segment Quelle. Notenrechner, Shop, eigene Karten, Vorlesen: Einfach-Dropdown.
- Bewusst eigene Gestaltung: Kalender-Umschalter (Woche/Liste/Monat wechselt automatisch je Bildschirmbreite), Antwort-Optionen der MC-Fragen, Modus-Karten beim Duell (mit Beschreibung).
=======
>>>>>>> origin/main

## Beispiele

```tsx
<Segment name="AFB" wert={afb} onChange={setAfb} optionen={[{ wert: "0", text: "Alle" }, { wert: "1", text: "AFB I" }]} />
<Schalter an={mischen} onChange={setMischen} text="Mischen" />
<MehrfachDropdown name="Material" eintraege={[{ id: "altklausur", text: "Altklausuren", anzahl: 120 }]} gewaehlt={set} onChange={setSet} />
<EinfachDropdown name="Klausur" wert={id} standard="" optionen={[{ wert: "", text: "Alle gemischt", href: "?kurs=…" }]} />
```

Vollständiges Beispiel mit Kapitel-Gruppen und Zählung: `src/components/KursUeben.tsx` (Logik in `src/lib/kursUeben.ts`).
