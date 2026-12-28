// Sieben feste Probeklausuren Quantitative Methoden im Format der echten Klausur (Altklausuren 2017 bis 2024):
// 5 Aufgaben mit je 9 Punkten = 45 Punkte in 45 Minuten, ohne Taschenrechner.
// Aufgabe 1 Matrixrechnung, 2 Fortgeschrittene Lineare Algebra, 3 Lineare Optimierung grafisch, 4 Simplex, 5 Anwendung der Optimierung.
// Nr. 6 und 7 (für den Zweittermin) üben Altklausur-Typen, die in 1 bis 5 fehlen (Matrixgleichung, freie Variable, Transport, Fixkosten, Solver-Fehler …).
// Die Teilaufgaben werden von scripts/qm-probeklausuren/erzeugen.py erzeugt und dort nachgerechnet.
// Damit die App selbst korrigieren kann, wird meist das Ergebnis abgefragt (Zahl oder Auswahl). Zeichnen und Modell aufstellen bleiben offen (selbst bewerten).
import type { ProbeKlausurFest } from "./gvwlProbeklausuren.ts";
import { QM_ROH } from "./qm/klausuren.ts";

export const QM_PROBEKLAUSUREN: ProbeKlausurFest[] = QM_ROH.map((aufgaben, i) => ({ nr: i + 1, titel: `Probeklausur ${i + 1}`, aufgaben }));
