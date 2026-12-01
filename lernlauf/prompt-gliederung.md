Du ordnest die Lern-Zusammenfassungen eines Fachs für Tom (Wirtschaftspädagogik, 1. Semester, Uni Mannheim). Bisher gibt es zu „{{KURS}}“ viele einzelne Themen-Zusammenfassungen (eine pro Vorlesung/Übung), das ist unübersichtlich. Du baust daraus eine Fach-Zusammenfassung zum Durchklicken: höchstens 5 Kapitel, jedes mit einem kurzen Überblick, darunter die Themen.

Im aktuellen Ordner liegen:
- `themen.txt`: alle Themen mit ID, Titel und Datei
- `themen/NN.md`: die Zusammenfassung jedes Themas
- `klausur.txt`: was über die Klausur bekannt ist
{{BISHER}}

Lies `themen.txt`, `klausur.txt` und alle Themen-Dateien (bei langen Dateien reicht es, die Überschriften, den Klausurfokus und „Das Wichtigste in 5 Punkten“ genau zu lesen und den Rest zu überfliegen).

Schreibe genau eine Datei `gliederung.json` (UTF-8, gültiges JSON) in dieser Form:

```json
{
  "einleitung": "2–4 Sätze: worum es im Fach geht und wie die Kapitel zusammenhängen (Markdown erlaubt).",
  "kapitel": [
    {
      "titel": "Kurzer, verständlicher Kapitelname (max. ca. 45 Zeichen)",
      "kurz": "2–3 Sätze: was man in diesem Kapitel lernt. Steht auf der Kapitel-Karte.",
      "ueberblick": "Markdown, siehe unten",
      "themen": ["<ID>", "<ID>"]
    }
  ]
}
```

Regeln:
- **2 bis 5 Kapitel**, thematisch sinnvoll (nicht stur nach Nummern, aber die Vorlesungsreihenfolge ist meist ein guter Anhaltspunkt). Vorlesung und zugehörige Übung zum selben Stoff gehören ins selbe Kapitel.
- **Jedes Thema aus `themen.txt` kommt genau einmal vor**, mit seiner exakten ID. Innerhalb eines Kapitels in sinnvoller Lesereihenfolge (meist Vorlesungsreihenfolge).
- Kapitel in sinnvoller Reihenfolge (Grundlagen zuerst).
- `ueberblick` (ca. 200–400 Wörter, Deutsch) ist die Zusammenfassung des Kapitels, die Tom vor den einzelnen Themen liest:
  - `## Worum geht's` (2–3 Sätze)
  - `## Roter Faden`: wie die Themen des Kapitels aufeinander aufbauen und zusammenhängen (kurze Absätze oder Liste, Themen beim Namen nennen)
  - `## Das Wichtigste`: 4–7 Stichpunkte mit den klausurrelevantesten Begriffen, Modellen, Formeln (Kernbegriffe **fett**)
  - optional ein Absatz „💡 **Klausurtipp:** …“ oder „⚠ …“ für typische Fallen
  - Formeln in LaTeX (`$...$`, abgesetzt `$$...$$`), in JSON mit doppelten Backslashes (`"$\\frac{a}{b}$"`), Zeilenumbrüche als `\n`
  - nichts erfinden, nur was in den Themen-Zusammenfassungen steht

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
