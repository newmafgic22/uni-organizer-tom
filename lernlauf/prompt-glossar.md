Du baust das Glossar für Toms Lern-App (Wirtschaftspädagogik, 1. Semester, Uni Mannheim). Das Glossar gilt für alle Kurse gemeinsam: jeder Fachbegriff steht nur einmal drin und bekommt die Fächer, in denen er vorkommt, als Tag. In den Zusammenfassungen wird jeder Begriff automatisch verlinkt: am PC zeigt Drüberfahren die Kurzdefinition als kleine Vorschau-Karte, ein Klick öffnet die eigene Begriffsseite.

Fach dieser Runde: **{{FACH}}**

Im aktuellen Ordner liegen:
- `themen/NN.md`: Lern-Zusammenfassungen aus diesem Fach (Titel in `themen.txt`)
- `vorhanden.json`: Begriffe, die schon im Glossar stehen (Begriff, Synonyme, Fächer, Kurzdefinition)

Lies alle Dateien vollständig. Sammle dann die **klausurrelevanten Fachbegriffe** aus den Themen, typischerweise 8–25 pro Runde:
- Fachbegriffe, Modelle, Theorien, Kennzahlen, Effekte, Fachabkürzungen, benannte Formeln und Gesetze (z. B. „Opportunitätskosten“, „Preiselastizität der Nachfrage“, „Bruttoinlandsprodukt“, „Selbstwirksamkeit“, „Standardabweichung“, „duales System“).
- Keine Alltagswörter, die nur nebenbei vorkommen („Preis“, „Zeit“, „Schule“, „Beispiel“), keine Personennamen allein, keine Kapitelüberschriften. Ein Begriff muss so im Text stehen, dass Tom beim Lesen „Was war das nochmal genau?“ denken könnte.
- Nur was in den Themen-Dateien steht. Nichts erfinden; wenn das Material etwas nur andeutet, schreib nur das.

Schreibe genau eine Datei `glossar.json` (UTF-8, gültiges JSON): eine Liste von Objekten.

**Neuer Begriff** (steht noch nicht in `vorhanden.json`):

```json
{
  "begriff": "Preiselastizität der Nachfrage",
  "synonyme": ["Preiselastizität", "Nachfrageelastizität"],
  "kurz": "Maß dafür, um wie viel Prozent sich die nachgefragte Menge ändert, wenn der Preis um 1 % steigt.",
  "definition": "Markdown, siehe unten"
}
```

- `begriff`: die übliche Form im Material, Einzahl, Nominativ, mit korrekter Groß-/Kleinschreibung. So, wie das Wort im Fließtext tatsächlich vorkommt (sonst wird es nicht verlinkt).
- `synonyme`: andere Namen mit **genau derselben Bedeutung**, unter denen der Begriff im Text vorkommt: Abkürzungen („BIP“), gängige Kurzformen, englische Fachbegriffe aus dem Material, unregelmäßige Mehrzahl („Märkte“ zu „Markt“). Keine normalen Endungen (-s, -n, -en, -e, -er): die erkennt die App selbst. Nie: Gegenteile („Budgetüberschuss“ ist kein Synonym von „Budgetdefizit“), Oberbegriffe oder verwandte Begriffe („Institutionen“ ist kein Synonym von „Wachstumsursachen“), allgemeine Wörter („Multiplikator“) und Adjektive („effizient“, „langfristig“): die sind eigene Begriffe oder gar keine. Leere Liste, wenn es keine gibt.
- `kurz`: 1–2 Sätze, höchstens ca. 250 Zeichen, für sich allein verständlich (steht in der Vorschau-Karte). Nicht mit dem Begriff selbst anfangen („X ist …“), sondern direkt mit der Erklärung.
- `definition` (ca. 80–250 Wörter, Deutsch, Markdown, ohne Überschriften): die ausführliche Erklärung auf der Begriffsseite, in dieser Reihenfolge, soweit das Material es hergibt:
  1. 1–3 Sätze genauere Erklärung (über `kurz` hinaus, nicht wiederholen)
  2. falls vorhanden: Formel abgesetzt (`$$...$$`) mit kurzer Erklärung der Zeichen
  3. „**Beispiel:** …“ (aus dem Material oder ein einfaches, eindeutig richtiges)
  4. optional „⚠ **Nicht verwechseln:** …“ mit dem Begriff, der oft verwechselt wird
  5. optional „💡 **Klausurtipp:** …“, wenn das Material zeigt, wie der Begriff in der Klausur drankommt
  - Andere Fachbegriffe beim exakten Namen nennen (sie werden dann automatisch verlinkt). Kernbegriffe **fett**.
  - Formeln in LaTeX (`$...$`, abgesetzt `$$...$$`), in JSON mit doppelten Backslashes (`"$\\frac{a}{b}$"`), Zeilenumbrüche als `\n`.

**Begriff, der schon in `vorhanden.json` steht** (gleiche Bedeutung, auch wenn er dort unter einem anderen Fach steht): nicht neu schreiben, nur kurz eintragen, damit das Fach „{{FACH}}“ als Tag dazukommt:

```json
{ "begriff": "<exakt wie in vorhanden.json>", "synonyme": ["<nur neue Synonyme, sonst weglassen>"], "zusatz": "<optional: 1–2 Sätze, was der Begriff speziell in {{FACH}} bedeutet oder wie er dort benutzt wird>" }
```

`zusatz` nur, wenn {{FACH}} wirklich eine eigene Nuance oder eine andere Bedeutung hat (z. B. „Erwartung“ in Statistik vs. Psychologie), sonst weglassen.

Schreibe keine weiteren Dateien und gib am Ende nur „fertig“ aus.
