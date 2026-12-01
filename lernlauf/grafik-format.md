# Grafik-Format der Uni-App

Eine Grafik ist ein JSON-Objekt. In `zusammenfassung.md` steht sie als eigener Block:

````
```grafik
{"typ": "diagramm", "titel": "…", "beschreibung": "…", …}
```
````

Die App zeichnet daraus ein sauberes SVG (hell/dunkel). Du beschreibst nur, **was** zu sehen ist. Lage von Schnittpunkten, Flächen usw. rechnet die App exakt aus den Formeln aus. Beschriftungen können einfache Indizes/Hochzahlen haben: `N_1`, `N_{neu}`, `P^*`, `Q^{max}` (kein LaTeX, kein `$`).

## Pflichtfelder (alle Typen)
- `typ`: `diagramm` | `fluss` | `balken` | `folie`
- `titel`: kurz (max. ca. 60 Zeichen), z. B. „Nachfrageanstieg auf dem Wettbewerbsmarkt“
- `beschreibung`: 1–3 ganze Sätze, was man sieht und was man daraus lernt. Wird **vorgelesen** (Tom hört Zusammenfassungen auch nur an), muss also ohne Bild verständlich sein.
- In `titel` und `beschreibung` keine `_`/`^`-Schreibweise und kein LaTeX: „N1“, „P*“ oder ausgeschrieben („die neue Nachfragekurve“).
- optional `quelle`: z. B. „nach VL 3, Folie 14“
- optional `begriffe`: Liste von Glossar-Begriffen, die die Grafik veranschaulicht – **exakt so geschrieben wie in `begriffe.txt`**. Die Grafik erscheint dann auch auf der Begriffsseite.
- optional `wichtig`: `true` bei den 1–2 zentralen Grafiken des Themas (erscheinen im Kapitel-Überblick).

## `diagramm`: Koordinatensystem (Märkte, Kostenkurven, Funktionsgraphen …)
```json
{
  "typ": "diagramm",
  "titel": "Marktgleichgewicht",
  "beschreibung": "…",
  "x": {"titel": "Menge Q", "min": 0, "max": 10},
  "y": {"titel": "Preis P", "min": 0, "max": 10},
  "kurven": [
    {"id": "N", "f": "9 - x"},
    {"id": "A", "f": "1 + x", "farbe": 2},
    {"id": "N1", "name": "N_1", "f": "11 - x", "gestrichelt": true}
  ],
  "punkte": [
    {"name": "E", "schnitt": ["N", "A"], "hilfslinien": true, "xtext": "Q^*", "ytext": "P^*"}
  ],
  "flaechen": [
    {"name": "KR", "polygon": [[0, 9], "E", [0, "E.y"]], "farbe": 1}
  ],
  "pfeile": [{"von": [6, 3], "nach": [7.5, 3]}],
  "texte": [{"x": 8, "y": 8, "text": "Überschuss"}]
}
```
- Achsen: `titel` Pflicht. `min`/`max` (Standard 0–10). `zahlen: true` zeigt Zahlen an der Achse (für Rechenbeispiele/Analysis), `schritt` deren Abstand, `raster: true` (auf Diagramm-Ebene) Gitterlinien. `marken: [{"wert": 4, "text": "Q_H"}]` setzt eigene Achsenbeschriftungen. Liegt der Ursprung im Bild (negative min-Werte), kreuzen sich die Achsen bei 0 (Mathe-Stil).
- Kurven: `id` (Pflicht, für Verweise), `name` (Beschriftung am Kurvenende, Standard = id, `""` = keine), und genau eins von:
  - `f`: Formel in x, z. B. `"10 - 2x"`, `"0.5x^2 + 2"`, `"sqrt(x)"`, `"1/x"`, `"exp(x)"`, `"ln(x)"`, `"abs(x)"` (Punkt als Dezimaltrenner, `^` für Potenz, implizites Mal erlaubt)
  - `x`: senkrechte Linie bei diesem x-Wert (z. B. starres Angebot, Quote)
  - `punkte`: Streckenzug `[[x, y], …]`
  - optional `von`/`bis` (x-Bereich), `farbe` 1–5 (1 indigo, 2 orange, 3 grün, 4 pink, 5 grau), `gestrichelt`, `dick`, `name_pos: "anfang"`
  - Waagrechte Linie (Preis, Steuer): `"f": "4"`.
- Punkte: `name` und eins von: `schnitt: ["id1", "id2"]` (Schnittpunkt, wird exakt berechnet; `nr` wählt bei mehreren den n-ten von links, ab 0), `auf: "id"` + `x` (Punkt auf Kurve), oder `x` + `y`. Optional `hilfslinien` (gestrichelt zu beiden Achsen), `xtext`/`ytext` (Beschriftung an der Achse), `lage` des Namens (`o`, `u`, `l`, `r`, `ol`, `or`, `ul`, `ur`), `zeigen: false` (nur Hilfslinien, kein Punkt). Spätere Angaben können sich auf frühere Punkte beziehen: `"E.x"`, `"E.y"`.
- Flächen: `polygon` mit Ecken `[x, y]` oder Punktnamen (`"E"`), Zahlen auch als `"E.y"`; oder `zwischen: [oben, unten]` mit Kurven-ids oder Zahlen plus `von`/`bis` (x-Grenzen) – für Flächen unter gekrümmten Kurven und Integrale. `name` wird in die Fläche geschrieben (`text_pos` [x, y] zum Verschieben).
- Pfeile in Datenkoordinaten, z. B. zur Kennzeichnung einer Verschiebung.

## `fluss`: Kästen und Pfeile (Kreisläufe, Modelle, Abläufe, Gliederungen)
```json
{
  "typ": "fluss",
  "titel": "Einfacher Wirtschaftskreislauf",
  "beschreibung": "…",
  "knoten": [
    {"id": "H", "text": "Haushalte", "spalte": 0, "zeile": 0},
    {"id": "U", "text": "Unternehmen", "spalte": 2, "zeile": 0, "farbe": 2}
  ],
  "kanten": [
    {"von": "U", "nach": "H", "text": "Güter", "farbe": 3},
    {"von": "H", "nach": "U", "text": "Konsumausgaben", "farbe": 1}
  ]
}
```
- Raster aus `spalte` (0–4) und `zeile` (0–6), je Zelle ein Knoten. `breit: true` = Knoten über die ganze Breite (z. B. Rahmenbedingungen).
- Kanten: `text`, `gestrichelt`, `beidseitig` (Doppelpfeil), `farbe`, `bogen` (−0.8 … 0.8, Krümmung). Mehrere Kanten zwischen denselben Knoten werden automatisch auseinandergebogen.

## `balken`: Säulendiagramm (Zahlen aus dem Material, z. B. Statistik, Umfragen)
```json
{"typ": "balken", "titel": "…", "beschreibung": "…", "kategorien": ["2019", "2020"], "reihen": [{"name": "BIP", "werte": [3.4, -3.7]}], "y": {"titel": "Wachstum in %"}, "x": {"titel": "Jahr"}}
```
Nur echte Zahlen aus dem Material – nie Zahlen erfinden.

## `folie`: Ausschnitt aus den Vorlesungsfolien
```json
{"typ": "folie", "titel": "…", "beschreibung": "…", "seite": 12, "ausschnitt": [0.05, 0.2, 0.95, 0.9], "quelle": "VL 3, Folie 12"}
```
- `seite`: Seitennummer in `folien.pdf` (ab 1), `ausschnitt`: [x0, y0, x1, y1] als Anteile der Seite (0 = links/oben, 1 = rechts/unten).
- Seite ansehen (mit Raster zum Abmessen): `node grafik.mjs seite 12`, dann `vorschau/seite-12.png` lesen.
- Nur für Abbildungen, die man nicht gut nachzeichnen kann (empirische Grafiken, komplexe Modelle aus der Literatur, Schaubilder mit vielen Details). Ausschnitt so wählen, dass die Abbildung vollständig ist, aber ohne Folientitel, Logos und Fußzeile.
