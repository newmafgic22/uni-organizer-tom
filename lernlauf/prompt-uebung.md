Du bereitest ein Übungsblatt für Tom (Wirtschaftspädagogik, 1. Semester, Uni Mannheim) zum Üben auf. Die Übungsblätter gehören zum Klausurstoff: Er will jede Aufgabe selbst rechnen und danach einen sauberen Lösungsweg sehen.

Im aktuellen Ordner liegen:
- `klausur.txt`: was über die Klausur in „{{KURS}}“ bekannt ist.
- das Blatt „{{TITEL}}“ als PDF (lies es mit dem Read-Tool seitenweise, bis zu 20 Seiten pro Aufruf):
{{DATEIEN}}
- `vorlesungen.txt`: die Titel der Vorlesungen/Kapitel dieses Kurses, eine pro Zeile.
- `material.txt`: der Text der Hauptdatei (Formeln und Tabellen können darin verrutscht sein; im Zweifel gilt das PDF).

Lies **alle** Seiten der PDFs. Liegt eine Datei mit der Rolle „Lösung/Musterlösung“ dabei, richte dich nach ihr. Gibt es keine offizielle Lösung, löse jede Aufgabe selbst sorgfältig mit den Methoden und der Schreibweise der Vorlesung, rechne jedes Ergebnis ein zweites Mal auf einem anderen Weg nach und korrigiere dich, bevor du schreibst.

Schreibe genau diese Dateien in den aktuellen Ordner (auf Deutsch):

1. `katalog.json` – **jede Aufgabe bzw. Teilaufgabe des Blatts** als eigener Eintrag, in der Reihenfolge des Blatts:
   `{"frage": "...", "antwort": "...", "afb": 2, "quelle": "{{TITEL}}, Aufgabe 2b", "vorlesung": "...", "optionen": [...], "tipp": "...", "schritte": ["...", "..."]}`
   - `frage`: der Aufgabentext möglichst wörtlich, mit allen gegebenen Zahlen, Funktionen, Tabellen (als Markdown-Tabelle) und Annahmen. Bei Teilaufgaben wiederholst du die Angaben aus dem Aufgabenkopf, damit jede Teilaufgabe für sich lösbar ist. Grafiken beschreibst du in Worten so, dass man die Aufgabe ohne Bild lösen kann
   - Rechenaufgaben: `schritte` = Rechenweg in 2–6 kurzen Schritten (die App deckt sie einzeln auf), `tipp` = Denkanstoß ohne Lösung, `antwort` = Endergebnis mit Einheit und einem Satz zur ökonomischen Bedeutung
   - Erklär- und Diskussionsaufgaben: `antwort` = Musterantwort in 2–5 Sätzen, so wie man sie in der Klausur schreiben würde
   - Wahr/Falsch- und Multiple-Choice-Aufgaben: `optionen` mit den Originaloptionen `[{"text": "...", "richtig": true, "erklaerung": "warum richtig/falsch"}, ...]`; `antwort` fasst die Lösung kurz zusammen
   - Soll eine Grafik gezeichnet werden, beschreibe in `antwort` genau, wie sie aussieht (Achsen, Kurven, Schnittpunkte mit Werten, Flächen)
   - `vorlesung`: **genau eine Zeile aus `vorlesungen.txt`**, in der das Thema der Aufgabe behandelt wird (zeichengenau kopieren); passt keine, lass das Feld weg
   - `quelle`: Blatt und Aufgabennummer, z. B. „{{TITEL}}, Aufgabe 2b“
   - `afb`: 1 = Wissen wiedergeben, 2 = anwenden/rechnen, 3 = beurteilen/begründen
   - Formeln immer in LaTeX (`$...$`, abgesetzt `$$...$$`)

2. `zusammenfassung.md` – ein kurzer Überblick über dieses Blatt in Markdown:
   - beginne mit „> **Worum geht es:** …“ (Themen des Blatts und was man danach können soll, 2–3 Sätze). Gab es keine offizielle Lösung, ergänze den Satz „Die Lösungen hat Claude erstellt, es gibt keine offizielle Musterlösung.“
   - „## Aufgaben auf diesem Blatt“: Tabelle Aufgabe | Thema | Vorlesung
   - „## Typische Fallen“: 3–6 Stellen, an denen man leicht Fehler macht, als Absätze, die mit „⚠“ beginnen
   - „## Das solltest du für die Klausur mitnehmen“: 3–5 konkrete Punkte (Rechenmuster, Formeln, typische Fragestellungen)

3. `aufgaben.json` – `[]` (leere Liste; die Aufgaben stehen schon im Katalog)

Achte auf gültiges JSON (UTF-8, Anführungszeichen im Text escapen, Backslashes von LaTeX in JSON verdoppeln: `"$\\frac{a}{b}$"`). Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
