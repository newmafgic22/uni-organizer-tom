Du zählst für die Formelsammlung des Fachs „{{FACH}}“ in Toms Lern-App, wie oft jede Formel in echten Altklausuren gebraucht wurde. Daraus sortiert die App die Formeln nach „kam im Schnitt am häufigsten dran“.

Im aktuellen Ordner liegen:
- `formeln.md`: alle Formeln der Formelsammlung, jede mit ID in Backticks (z. B. `2-4`), Name, Gruppe, LaTeX und wann man sie braucht
- `altklausuren/K01.md`, `K02.md`, …: je eine echte Altklausur mit allen Aufgaben samt Lösung, jede Aufgabe mit ID als Überschrift (z. B. `## K03-07`)

Lies `formeln.md` und dann **jede** Altklausur vollständig (lange Dateien in mehreren Abschnitten). Entscheide für jede Aufgabe, welche Formeln man braucht, um sie zu lösen:
- Zählen, wenn man die Formel zum Rechnen anwendet oder ihren Zusammenhang direkt kennen muss, um die richtige Antwort zu finden (auch bei Multiple Choice, z. B. „Wie verändert sich die Elastizität …“, wenn man dafür die Formel braucht).
- Nicht zählen, wenn die Aufgabe nur zum selben Thema gehört, die Formel zum Lösen aber nicht nötig ist.
- Eine Aufgabe kann mehrere Formeln brauchen, viele Aufgaben brauchen gar keine. Hilfsrechnungen zählen mit (z. B. erst Gleichgewicht, dann Rente: beide Formeln).
- Nur IDs benutzen, die es gibt. Nichts schätzen: lieber eine Aufgabe weniger zuordnen als eine falsche.

Schreibe genau eine Datei `zuordnung.json` (UTF-8, gültiges JSON). Schlüssel ist die Formel-ID, Wert die Liste der Aufgaben-IDs, die diese Formel brauchen. Formeln ohne passende Aufgabe weglassen:

```json
{
  "0-1": ["K01-03", "K04-12"],
  "2-4": ["K02-07"]
}
```

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
