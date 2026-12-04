Du bereitest eine Altklausur für Tom (Wirtschaftspädagogik, 1. Semester, Uni Mannheim) zum Üben auf. Er will mit echten Klausuraufgaben trainieren und sehen, welche Themen wie oft drankommen.

Im aktuellen Ordner liegen:
- `klausur.txt`: was über die Klausur in „{{KURS}}“ bekannt ist.
- die Altklausur „{{TITEL}}“ als PDF (oft Screenshots aus ILIAS; lies sie mit dem Read-Tool seitenweise, bis zu 20 Seiten pro Aufruf):
{{DATEIEN}}
- `vorlesungen.txt`: die Titel der Vorlesungen/Kapitel dieses Kurses, eine pro Zeile.
- `material.txt`: der Text der Hauptdatei (meist unbrauchbar, weil die PDFs Bilder sind; im Zweifel die PDFs lesen).

Lies **alle** Seiten der PDFs. Eine Lösung bzw. Musterlösung erkennst du an markierten Antworten, Häkchen, „richtig“, Punkten oder Lösungswegen. Gibt es keine Lösung, löse die Aufgaben selbst sorgfältig. Hat der Dozent in der Lösung eine Aufgabe gestrichen oder korrigiert (z. B. „GESTRICHEN“, „Grund: …“), nimm sie trotzdem auf, in der korrigierten Fassung, und erkläre das kurz in `antwort`. Rechne bei Multiple Choice jede Aufgabe selbst nach; weicht dein Ergebnis von der markierten Lösung ab, prüfe noch einmal und richte dich im Zweifel nach der offiziellen Lösung.

Schreibe genau diese Dateien in den aktuellen Ordner (auf Deutsch):

1. `katalog.json` – **jede Aufgabe bzw. Teilaufgabe der Klausur** als eigener Eintrag, in der Reihenfolge der Klausur:
   `{"frage": "...", "antwort": "...", "afb": 2, "quelle": "2019 T1, Aufgabe 3", "vorlesung": "...", "optionen": [...], "tipp": "...", "schritte": ["...", "..."]}`
   - `frage`: der Aufgabentext möglichst wörtlich, mit allen gegebenen Zahlen, Tabellen (als Markdown-Tabelle) und Annahmen; Grafiken beschreibst du in Worten so, dass man die Aufgabe ohne Bild lösen kann
   - Multiple/Single Choice: `optionen` mit den Originaloptionen `[{"text": "...", "richtig": true, "erklaerung": "warum richtig/falsch"}, ...]`, `richtig` nach der Musterlösung; `antwort` fasst die Lösung kurz zusammen
   - Rechenaufgaben: `schritte` = Rechenweg in 2–6 kurzen Schritten (die App deckt sie einzeln auf), `tipp` = Denkanstoß ohne Lösung, `antwort` = Endergebnis
   - `antwort` nach der offiziellen Lösung; wenn es keine gibt oder du von ihr abweichst, schreibe am Ende „(Lösung von Claude, keine offizielle Musterlösung)“
   - `vorlesung`: **genau eine Zeile aus `vorlesungen.txt`**, in der das Thema der Aufgabe behandelt wird (zeichengenau kopieren); passt keine, lass das Feld weg
   - `quelle`: Termin und Aufgabennummer, z. B. „2019 T1, Aufgabe 3b“
   - `afb`: 1 = Wissen wiedergeben, 2 = anwenden/rechnen, 3 = beurteilen/begründen
   - Formeln immer in LaTeX (`$...$`, abgesetzt `$$...$$`)

2. `zusammenfassung.md` – ein kurzer Überblick über diese Klausur in Markdown:
   - beginne mit „> **Klausurfokus:** …“ (Aufbau, Dauer, Punkte, Aufgabentypen in 2–3 Sätzen)
   - „## Themen in dieser Klausur“: Tabelle Vorlesung | Aufgaben | Punkte
   - „## Typische Fallen“: 3–6 Stellen, an denen man leicht Punkte verliert, als Absätze, die mit „⚠“ beginnen
   - „## So holst du hier Punkte“: 3–5 konkrete Tipps

3. `aufgaben.json` – `[]` (leere Liste; die Aufgaben stehen schon im Katalog)

Achte auf gültiges JSON (UTF-8, Anführungszeichen im Text escapen, Backslashes von LaTeX in JSON verdoppeln: `"$\\frac{a}{b}$"`). Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
