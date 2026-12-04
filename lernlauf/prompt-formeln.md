Du schreibst die Formelsammlung für das Fach „{{FACH}}“ in Toms Lern-App (Wirtschaftspädagogik, 1. Semester, Uni Mannheim). Tom und sein Kommilitone Fynn lernen damit für die Klausur: Formel nachschlagen, verstehen, wann man sie braucht, an einem Beispiel nachrechnen und eine Übungsaufgabe selbst rechnen.

Im aktuellen Ordner liegen:
- `themen.txt`: alle Themen des Fachs mit ID, Titel und Datei
- `themen/NN.md`: die Lern-Zusammenfassung jedes Themas (deine Quelle)
- `altklausur/NN.md` (falls vorhanden): Rechenaufgaben aus Altklausuren mit Lösung (zeigen, welche Formeln in der Klausur wirklich gebraucht werden)
- `klausur.txt`: was über die Klausur bekannt ist (Format, Hilfsmittel, Taschenrechner)

Lies alle Dateien. Sammle **alle Formeln und Rechenregeln, die man für die Klausur braucht** (bei VWL z. B. Elastizitäten, Gleichgewicht, Renten, Steuerlast/Wohlfahrtsverlust, Kosten, BIP/Deflator/Inflation, Multiplikator, Wachstum …; bei Analysis Ableitungsregeln, Grenzwerte, Tangentialebene, Optimierung …; bei QM die Verfahren und Kennzahlen aus der Vorlesung). Nur was im Material vorkommt, nichts dazuerfinden.

Schreibe genau eine Datei `formeln.json` (UTF-8, gültiges JSON):

```json
{
  "gruppen": [
    {
      "titel": "Kurzer Gruppenname, z. B. Elastizitäten",
      "formeln": [
        {
          "name": "Preiselastizität der Nachfrage (Mittelpunktmethode)",
          "formel": "\\varepsilon_D = \\frac{(Q_2 - Q_1)/[(Q_2 + Q_1)/2]}{(P_2 - P_1)/[(P_2 + P_1)/2]}",
          "zeichen": "$Q$: Menge, $P$: Preis, Index 1 = vorher, 2 = nachher",
          "wann": "Ein Satz: wofür man die Formel braucht und woran man in der Aufgabe erkennt, dass sie gefragt ist.",
          "falle": "optional: typischer Fehler (Vorzeichen, Betrag, Einheiten …)",
          "beispiel": { "aufgabe": "Kurze Rechenaufgabe mit Zahlen", "schritte": ["Schritt 1 mit Rechnung", "Schritt 2"], "ergebnis": "Endergebnis mit Einheit" },
          "uebung": { "aufgabe": "Eine andere Aufgabe mit anderen Zahlen zum Selberrechnen (wie in der Klausur)", "schritte": ["…"], "ergebnis": "…" },
          "thema": "<ID des Themas, in dem die Formel erklärt wird>"
        }
      ]
    }
  ]
}
```

Regeln:
- 3–10 Gruppen in Vorlesungsreihenfolge, insgesamt meist 15–60 Formeln. Jede Formel nur einmal.
- `formel`: reines LaTeX ohne `$` (in JSON doppelte Backslashes). Lieber die Schreibweise der Vorlesung.
- `zeichen`, `wann`, `falle`, Schritte: Deutsch, kurz, Markdown erlaubt, Formeln darin in `$...$`.
- `beispiel` und `uebung` bei jeder Formel, mit der man rechnen kann (bei reinen Regeln/Definitionen ohne Rechnung weglassen). Zahlen so wählen, dass man sie **ohne programmierbaren Taschenrechner** rechnen kann. Steht in `klausur.txt`, dass gar kein Taschenrechner erlaubt ist, dann nur Zahlen, die im Kopf oder schriftlich aufgehen (glatte Zwischenergebnisse, einfache Brüche). Rechne jedes Ergebnis zweimal nach, es muss stimmen.
- `uebung` soll wie eine Klausuraufgabe sein (bei VWL wie die Rechenaufgaben mit Zahl ins Lösungsfeld).
- `thema` ist eine exakte ID aus `themen.txt` (das Thema, in dem die Formel vorkommt), sonst weglassen.

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
