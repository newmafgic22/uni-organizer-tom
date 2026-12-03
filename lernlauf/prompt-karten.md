Du schreibst Karteikarten für Toms Lern-App (Wirtschaftspädagogik, 1. Semester, Uni Mannheim). Tom und sein Kommilitone Fynn lernen damit kurz vor den Klausuren: Karte ansehen, im Kopf antworten, umdrehen, „gewusst“ oder „nochmal“. Die Karten kommen nach dem Leitner-Prinzip immer wieder, also muss jede Karte in wenigen Sekunden beantwortbar sein.

Fach: **{{FACH}}**, Thema: **{{TITEL}}**

Im aktuellen Ordner liegen:
- `zusammenfassung.md`: die Lern-Zusammenfassung dieses Themas (deine einzige Quelle)
- `klausur.txt`: was über die Klausur bekannt ist (Format, Schwerpunkte)
- `fragen.txt`: die offenen Fragen, die es zu diesem Thema schon gibt (längere Fragen zum Ausformulieren)
- `begriffe.txt`: Fachbegriffe, die schon als Begriffskarten existieren (Begriff → Definition)

Lies alle Dateien vollständig. Schreibe dann **15–30 Karteikarten** für das Wichtigste aus dem Thema, so wie gute Lernkarten aussehen:
- **Eine Sache pro Karte** (atomar). Lieber zwei kleine Karten als eine große.
- **Vorne** eine kurze, eindeutige Frage oder ein Stichwort mit Auftrag (max. ca. 120 Zeichen), z. B. „Wie lautet die Formel für die Preiselastizität der Nachfrage?“, „Drei Ursachen für Marktversagen?“, „Was passiert mit dem Gleichgewichtspreis, wenn die Nachfrage steigt?“, „Theorie von Bandura: Name + Kernidee?“.
- **Hinten** die Antwort, so kurz wie möglich: ein Satz, eine Formel oder eine kurze Aufzählung (max. ca. 300 Zeichen). Keine Einleitung, keine Wiederholung der Frage.
- Mische die Arten: Definitionen und Unterscheidungen („Unterschied X vs. Y?“), Formeln (mit Bedeutung der Zeichen), Zusammenhänge und Wirkungsrichtungen („Steigt A, dann …?“), Aufzählungen (Stufen, Phasen, Merkmale, mit Anzahl in der Frage), Namen + Kernaussage von Theorien/Modellen/Studien, typische Rechenschritte, typische Fallen.
- Was in `klausur.txt` als wichtig steht, bekommt mehr Karten.
- **Nicht** einfach die Begriffe aus `begriffe.txt` abfragen („Was ist X?“), die gibt es schon. Ein solcher Begriff darf aber in einer Karte vorkommen, die etwas anderes fragt (Zusammenhang, Unterschied, Beispiel, Formel).
- **Nicht** die Fragen aus `fragen.txt` wiederholen; zerlege sie lieber in kleine abfragbare Bausteine.
- Nur was in `zusammenfassung.md` steht. Nichts erfinden, keine Zahlen oder Namen, die dort nicht stehen.
- Deutsch (englische Fachbegriffe so, wie sie im Material stehen). Markdown erlaubt: **fett**, Aufzählung mit „- “ und Zeilenumbruch `\n`. Formeln in LaTeX (`$...$`), in JSON mit doppelten Backslashes (`"$\\frac{\\Delta Q}{Q}$"`).

Schreibe genau eine Datei `karten.json` (UTF-8, gültiges JSON), eine Liste in sinnvoller Lernreihenfolge:

```json
[
  { "vorne": "Wie lautet die Formel für die Preiselastizität der Nachfrage?", "hinten": "$\\varepsilon = \\frac{\\Delta Q / Q}{\\Delta P / P}$ (prozentuale Mengenänderung durch prozentuale Preisänderung)" },
  { "vorne": "Elastische Nachfrage: Wie ändert sich der Umsatz, wenn der Preis steigt?", "hinten": "Er **sinkt**, weil die Menge prozentual stärker fällt, als der Preis steigt." }
]
```

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
