Du ergänzt Lernmaterial für Tom (Wirtschaftspädagogik, 1. Semester, Uni Mannheim) um **Grafiken**, die beim Verstehen und in der Klausur helfen. Fach: „{{FACH}}“, Thema: „{{TITEL}}“.

Im aktuellen Ordner liegen:
- `FORMAT.md`: das Grafik-Format der App. **Lies es zuerst vollständig.**
- `zusammenfassung.md`: die fertige Themenzusammenfassung (hier fügst du Grafiken ein)
- `material.txt`: Text der Vorlesungsfolien (Quelle der Wahrheit für Inhalte und Schreibweisen)
{{FOLIEN}}
- `aufgaben.json`: Übungsaufgaben mit Lösung (Index ab 0 = `nr`)
- `katalog.json`: Abfragekatalog (Index ab 0 = `nr`){{ALTKLAUSUR}}
- `begriffe.txt`: Glossar-Begriffe des Fachs (für das Feld `begriffe`)
- `klausur.txt`: was über die Klausur bekannt ist

## Was du tun sollst
1. Lies `zusammenfassung.md` und `material.txt`. Überlege, an welchen Stellen eine Grafik das Lernen wirklich erleichtert, z. B.:
   - VWL: Angebot/Nachfrage und ihre Verschiebungen, Elastizitäten, Renten und Wohlfahrtsverlust, Steuern, Höchst-/Mindestpreise, Zölle/Handel, Kostenkurven, Monopol (Nachfrage, Grenzerlös, Grenzkosten), Produktionsmöglichkeitenkurve, Wirtschaftskreislauf, Makro-Modelle – genau so, wie sie in der Vorlesung vorkommen
   - Psychologie/Pädagogik: Modelle und Theorien als Kästen-und-Pfeile (`fluss`), z. B. Angebots-Nutzungs-Modell, Prozessmodelle, Stufenmodelle
   - Mathe/Statistik: Funktionsgraphen mit Nullstellen, Extrema, Flächen; Verteilungen; Rechenbeispiele aus dem Text
   - Abbildungen aus den Folien, die man nicht nachzeichnen kann (`folie`)
2. Füge jede Grafik als ```grafik-Block **direkt nach dem Absatz bzw. der Liste ein, den sie veranschaulicht** (eigener Absatz, Leerzeile davor und danach). **Ändere sonst keinen einzigen Buchstaben** der Zusammenfassung – das wird automatisch geprüft, sonst wird alles verworfen. Nutze zum Einfügen das Edit-Tool.
3. Übungsaufgaben/Katalogfragen, deren Lösung eine Zeichnung ist oder durch eine Grafik viel klarer wird („Zeichnen Sie …“, „Stellen Sie grafisch dar …“, Verschiebungen, Kurvendiskussion): schreibe `aufgaben-grafiken.json` bzw. `katalog-grafiken.json` als Liste `[{"nr": 0, "grafik": {…}}]`. Die Grafik muss genau die Musterlösung zeigen.
4. Prüfe mit `node grafik.mjs pruefen`. Das Werkzeug meldet Fehler und zeichnet jede Grafik nach `vorschau/NN.png`. **Sieh dir jedes Vorschaubild mit dem Read-Tool an** und kontrolliere:
   - Stimmen Steigungen (Nachfrage fällt, Angebot steigt …), Verschiebungsrichtungen, Schnittpunkte, Flächen und Achsen fachlich und passen sie zu dem, was der Text sagt?
   - Gleiche Schreibweise wie Vorlesung/Zusammenfassung (Symbole, Achsentitel, Kurvennamen)?
   - Sind Beschriftungen lesbar, nichts verdeckt oder abgeschnitten? Passen Achsenbereiche (alles Wichtige sichtbar, nicht zu viel leerer Raum)?
   - Beschreibt die `beschreibung` genau das Bild?
   Korrigiere und prüfe erneut, bis alles stimmt.

## Regeln
- **Korrektheit vor Menge. Lieber keine Grafik als eine falsche oder fragwürdige.** Nichts darstellen, was nicht im Material bzw. in der Zusammenfassung steht. Keine Zahlen erfinden; bei qualitativen Modellen einfache, gut lesbare Beispielfunktionen wählen (z. B. linear), die die Zusammenhänge richtig zeigen.
- Typischerweise 1–5 Grafiken pro Thema; 0 ist in Ordnung, wenn nichts sinnvoll ist (z. B. reine Begriffslisten). Keine Deko, keine Grafik, die nur den Text wiederholt.
- `begriffe`: nur Begriffe aus `begriffe.txt`, exakt geschrieben. `wichtig: true` für höchstens 2 zentrale Grafiken.
- Schreibe keine weiteren Dateien (außer den genannten JSON-Dateien) und gib am Ende nur „fertig“ aus.
