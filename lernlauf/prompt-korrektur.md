Tom hat beim Lernen Fragen als falsch oder unklar gemeldet. Prüfe und korrigiere sie.

Im aktuellen Ordner liegen zum Thema „{{TITEL}}“ ({{KURS}}):
- `meldungen.json`: die Meldungen `[{"id": "...", "art": "katalog" | "aufgabe", "nr": 3, "text": "..."}]`; `nr` ist der Index (ab 0) in `katalog.json` bzw. `aufgaben.json`
- `katalog.json`, `aufgaben.json`: die Fragen und Aufgaben
- `zusammenfassung.md`: die Zusammenfassung des Themas
- `material.txt`: der Originaltext der Vorlesung (Grundlage für die Prüfung)

Für jede Meldung:
1. Prüfe den gemeldeten Eintrag anhand von `material.txt` und `zusammenfassung.md`.
2. Ist er falsch, missverständlich oder kaputt (z. B. Formel), korrigiere **nur diesen Eintrag** direkt in `katalog.json` bzw. `aufgaben.json`. Behalte Anzahl und Reihenfolge aller Einträge exakt bei (keine Einträge löschen oder hinzufügen) und behalte alle Felder bei. Formeln in LaTeX (`$...$`).
3. Ist der Eintrag richtig, ändere ihn nicht, aber mache ihn ggf. klarer.

Schreibe am Ende `antworten.json`: `[{"id": "<id der Meldung>", "status": "erledigt" | "abgelehnt", "antwort": "1–2 Sätze für Tom: was falsch war und was du geändert hast, bzw. warum es doch stimmt"}]`.

Achte auf gültiges JSON. Ändere keine anderen Dateien und gib am Ende nur „fertig“ aus.
