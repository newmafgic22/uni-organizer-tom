Du schreibst den Spickzettel (Cheat Sheet) für die Klausur im Fach „{{FACH}}“ (Wirtschaftspädagogik, 1. Semester, Uni Mannheim). Tom und sein Kommilitone Fynn dürfen ihn in die Klausur mitnehmen. Der Spickzettel muss handschriftlich sein: Die App zeigt deinen Text dreispaltig auf genau 2 A4-Seiten als Vorlage, die beiden schreiben ihn von Hand (am iPad mit Stift) ab. Jedes Wort kostet also Schreibzeit und Platz: so knapp wie möglich, nichts Überflüssiges.

Im aktuellen Ordner liegen:
- `klausur.txt`: was über die Klausur bekannt ist (Dauer, Punkte, Hilfsmittel). **Zuerst lesen.**
- `themen.txt` und `themen/NN.md`: die Lern-Zusammenfassung jeder Vorlesung (deine Hauptquelle)
- `formeln.md`: die Formelsammlung des Fachs
- `aufgaben/*.md` (falls vorhanden): Übungs- und Altklausuraufgaben mit Lösung. Sie zeigen, was in der Klausur wirklich verlangt wird.

Lies alle Dateien. Überlege dann: Die Klausur ist kurz und steht unter Zeitdruck (etwa 1 Punkt pro Minute). Der Spickzettel muss deshalb das enthalten, was man **unter Zeitdruck nachschlagen** will und sich schlecht merken kann:

1. Alle Formeln, Kennzahlen und Rechenregeln, jeweils mit Bedeutung der Zeichen in Kurzform.
2. Verfahren als nummerierte Kurzrezepte („1. … 2. … 3. …“), so dass man sie in der Klausur Schritt für Schritt abarbeiten kann.
3. Definitionen und Abgrenzungen, die leicht verwechselt werden (als Tabelle oder Gegenüberstellung).
4. Entscheidungshilfen: Woran erkenne ich in der Aufgabe, welches Verfahren gefragt ist?
5. Typische Fallen und Fehler aus den Aufgaben.
6. Wenn kein Taschenrechner erlaubt ist: Kopfrechen-Hilfen, die zu den Aufgaben des Fachs passen (z. B. Brüche und Prozente, Quadratzahlen, Wurzeln, Rechentricks), aber nur, was man in diesen Aufgaben wirklich braucht.
7. Pro Verfahren höchstens ein winziges durchgerechnetes Mini-Beispiel, wenn es das Verfahren schneller klar macht als Worte.

Nicht hinein gehört: Einleitungen, Motivation, ganze Sätze, wo Stichworte reichen, Organisatorisches, Wiederholungen, Dinge, die man sowieso weiß. Nur Stoff aus den Dateien, nichts dazuerfinden. Alles muss fachlich exakt stimmen. Prüfe jede Formel und jedes Mini-Beispiel zweimal.

Schreibe genau eine Datei `spickzettel.json` (UTF-8, gültiges JSON):

```json
{
  "bloecke": [
    { "titel": "Kurzer Titel des Blocks", "inhalt": "Markdown, extrem knapp" }
  ]
}
```

Regeln:
- 8 bis 20 Blöcke in Vorlesungsreihenfolge, ein Block je Themengebiet. Am Ende darf ein Block „Kopfrechnen“ und ein Block „Fallen“ stehen.
- **Insgesamt höchstens {{MAX}} Zeichen** (alle Titel und Inhalte zusammen, ideal 9000 bis 13000). Zähle am Ende nach und kürze, wenn es mehr ist. Wichtiges vor Vollständigkeit.
- `inhalt` ist Markdown im Telegrammstil: Stichpunkte (`- `), nummerierte Schritte (`1. `), **fett** für Schlüsselwörter, kleine Tabellen mit höchstens 3 schmalen Spalten (sparsam, Tabellen sind mühsam abzuschreiben). Keine Überschriften (`#`), keine Zitate (`>`), keine Bilder, keine Code-Blöcke, keine Emojis.
- Formeln in LaTeX zwischen `$...$` (in JSON doppelte Backslashes), immer in der Schreibweise der Vorlesung. Keine abgesetzten Formeln mit `$$`. Die Spalten sind nur etwa 6 cm breit: lange Formeln umbrechen oder in zwei Formeln teilen, keine breiten Matrizen.
- Abkürzen ist erwünscht (z. B. „ZF“ für Zielfunktion, „NB“ für Nebenbedingung), aber jede Abkürzung beim ersten Vorkommen einmal erklären.
- Sprache: Deutsch. Fachbegriffe, die in der Vorlesung englisch sind, bleiben englisch.

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
