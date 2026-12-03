# Team-Expedition: Design-Entwürfe

Gewählt (Tom, 03.12.): **`winterfeldzug-mannheim.html`**. Die anderen drei Dateien sind verworfene Vergleichsentwürfe.

Die Datei ist ein eigenständiger Entwurf (im Browser öffnen, `shared.js` liegt daneben). Alles ist SVG, per Skript erzeugt, keine Emojis, keine fremden Grafiken.

Zum Einbau als React-Komponente:

- `ROUTE`: Sechseck-Koordinaten des Wegs (Spalte, Zeile; ungerade Zeilen nach rechts versetzt). `ETAPPE_IDX`: Position der 5 Etappen auf dem Weg. Start Karlsplatz, dann Neckarau, Hauptbahnhof, Wasserturm (Weihnachtsmarkt auf dem Nachbarfeld), über die Planken zum Paradeplatz, Ziel Schloss. Die Lage folgt dem echten Stadtplan (Norden oben): Rhein im Westen, Neckar im Norden mit Mündung oben links, Neckarau im Süden.
- `FLUSS`: Rhein (links) und Neckar (oben). `BOSS`: Felder der fünf Boss-Festungen, Reihenfolge wie `DATEN.bosse`.
- `DATEN` in `shared.js` sind Platzhalter (Schritte, Etappen-Schwellen, Belohnungen, Boss-Herzen) und werden durch die echten Werte ersetzt.
- Der Abschnitt Etappe 3 bis 4 ist als Steilhang rot-gelb markiert. Felder hinter der nächsten Etappe liegen im Nebel (`nebel`), das Schloss bleibt sichtbar.
- Die Spielfiguren stehen bei `rIdxAkt` (Fortschritt auf dem Weg, linear zwischen den Etappen).
- Boss-Wappen und kleine Icons sind `<symbol>`-Definitionen in `shared.js` (`b-drache`, `b-hydra`, `b-golem`, `b-kraken`, `b-titan`, `i-herz`, `i-muenze` …) und können die Emojis der Boss-Karten ersetzen.
- Die Karte ist 884 × 664 groß gezeichnet (`viewBox`), skaliert also frei. Auf dem Handy die Seitenleiste unter die Karte setzen.
