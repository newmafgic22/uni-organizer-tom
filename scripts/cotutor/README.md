# CoTutor importieren (Bildungspsychologie)

Der CoTutor (https://bildungspsychologie.cotutor.de, digitaler Tutor des Lehrstuhls Münzer) zählt in der App wie Altklausuren.
Stand 14.12.2026: 158 Fragen aus dem Wiederholmodus (Kapitel 2–14) und 52 Seiten Lerndialoge (Verständnismodus) ausgelesen.

**Weg:** einmal komplett auslesen, neue Einheiten auf Zuruf nachladen (der CoTutor ändert sich selten, ein laufender Abgleich lohnt nicht).

1. Im eingebauten Browser bei CoTutor einloggen (Tom selbst).
2. Wiederholmodus: je Kapitel eine Sitzung starten (POST `/home/bildungspsychologie/new-session`, Feld `chapter`), dann `GET /home/bildungspsychologie/trainer/pipe` so lange abrufen, bis keine neuen Antwortoptionen mehr kommen. Jede Frage hat einen Pool an Antworten (richtig, falsch mit Erklärung), der CoTutor zeigt bei jedem Abruf eine zufällige Auswahl.
3. Lerndialoge: Seiten `/home/courses/bildungspsychologie/<modul>/material/<id>` (Inhalt als JSON in `#page-data`), die nächste Seite wird erst nach `POST done=true` freigeschaltet.
4. `katalog.mjs` macht daraus Lernthemen (`art = 'altklausur'`, Titel „CoTutor · …“ bzw. „CoTutor-Lerndialog · …“, `stelle_thema` = Vorlesung) und das SQL für den Supabase-SQL-Editor. Materialien haben keine Datei (`storage_path = ''`, Ordner „CoTutor“), `/api/datei` zeigt dann den Text.

Wichtig: Das Aufräumen im Lernlauf (`uebungsblaetterPflegen`) erkennt CoTutor über `istCotutor` und lässt die Themen stehen.
