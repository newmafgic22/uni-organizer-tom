# Auswahl-Bausteine (src/components/Auswahl.tsx)

Alle Menüs, Filter und Schalter der App nutzen diese Bausteine statt eigenem Markup.
Sie haben dasselbe Aussehen (hell/dunkel), Tippflächen ab 44 px (Klasse `tippflaeche`),
sind per Tastatur bedienbar (Tab, Enter/Leertaste, Esc schließt ein Menü) und bleiben auf iPad und Handy im Bildschirm.

## Welcher Baustein wann?

| Situation | Baustein |
| --- | --- |
| 2 bis 4 Möglichkeiten, genau eine gilt (z. B. Ansicht „Woche / Liste / Monat“, „Alle / AFB I / II / III“) | `Segment` |
| An oder Aus (z. B. „Mischen“) | `Schalter` |
| Viele Einträge oder Mehrfachauswahl (Kapitel, Vorlesungen, Material …) | `MehrfachDropdown` |
| Viele Einträge, genau einer gilt (z. B. „Klausur auswählen“) | `EinfachDropdown` |
| Wenige, oft gewechselte Filter (Ein-Klick, z. B. „Nur Multiple Choice“) | `Chips` |
| Wechsel zwischen Ansichten einer Seite | `Segment` mit `href` (Links), sieht aus wie Tabs |

## Regeln

- **Nur zeigen, was etwas unterscheidet.** Kein Dropdown, kein Segment mit nur einem Eintrag. AFB-Filter nur, wenn mehrere AFB-Stufen vorkommen; „Nur Multiple Choice“ nur bei gemischten Fragetypen.
- **Keine Filter** in Boss-Kampf, Stärken-Duell, laufenden Probeklausuren und Simulationen.
- **Filter immer über dem Inhalt.** Dinge, die keine Filter sind (Mischen, Fokus), stehen optisch getrennt rechts daneben.
- **Gleiche Begriffe:** „Alle“, „Keine“, „nur“, „Zurücksetzen“, „AFB I/II/III“, „Multiple Choice“, „Offene Frage“, „Rechenaufgabe“, „Noch nie geübt“, „Nicht gewusst“, „Teilweise gewusst“, „Gewusst“.
- **Zahlen:** Einträge dürfen eine Anzahl zeigen (`anzahl`); 0 wird ausgegraut.
- **Aktiv:** Ein Dropdown, in dem nicht alles gewählt ist (bzw. bei `EinfachDropdown` nicht `standard`), ist farbig hervorgehoben und zeigt kurz, was gewählt ist.
- Für Server-Seiten können `Segment`, `Chips` und `EinfachDropdown` statt `onChange` Links (`href`) bekommen.

## Beispiele

```tsx
<Segment name="AFB" wert={afb} onChange={setAfb} optionen={[{ wert: "0", text: "Alle" }, { wert: "1", text: "AFB I" }]} />
<Schalter an={mischen} onChange={setMischen} text="Mischen" />
<MehrfachDropdown name="Material" eintraege={[{ id: "altklausur", text: "Altklausuren", anzahl: 120 }]} gewaehlt={set} onChange={setSet} />
<EinfachDropdown name="Klausur" wert={id} standard="" optionen={[{ wert: "", text: "Alle gemischt", href: "?kurs=…" }]} />
```

Vollständiges Beispiel mit Kapitel-Gruppen und Zählung: `src/components/KursUeben.tsx` (Logik in `src/lib/kursUeben.ts`).
