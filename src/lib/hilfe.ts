// Inhalt für das Willkommens-Fenster (erstes Öffnen) und die Hilfe-Seite (/hilfe).

export type HilfeSchritt = { emoji: string; titel: string; text: string; link?: { href: string; label: string } };

/** Kurze Tour: ein Schritt pro Bereich der App */
export const TOUR: HilfeSchritt[] = [
  {
    emoji: "👋",
    titel: "Willkommen im Uni-Organizer",
    text: "Hier findest du alle Kurse, Vorlesungsfolien und fertiges Lernmaterial für unsere WiPäd-Klausuren an einem Ort. Neue Dateien aus ILIAS kommen automatisch dazu. Dein Lernfortschritt gehört nur dir.",
  },
  {
    emoji: "🏠",
    titel: "Start",
    text: "Die Startseite zeigt die nächsten Klausuren mit Countdown, dein Tagesziel, deine 🔥 Serie und eine Klausur-Prognose (Beta). Darunter steht dein Lernplan für die nächsten Tage.",
    link: { href: "/", label: "Zur Startseite" },
  },
  {
    emoji: "🧠",
    titel: "Lernen",
    text: "Unter „Lernen“ hat jede Vorlesung eine Zusammenfassung, einen Abfragekatalog und Übungsaufgaben. Pro Kurs gibt es außerdem Probeklausur, Altklausuren-Trainer (falls vorhanden) und einen Lernzettel als PDF.",
    link: { href: "/lernen", label: "Zu Lernen" },
  },
  {
    emoji: "🔁",
    titel: "Heute wiederholen",
    text: "Die App merkt sich, welche Fragen du kannst und welche nicht, und legt sie dir zum richtigen Zeitpunkt wieder vor. „Schwächen üben“ nimmt nur die Fragen, die zuletzt nicht saßen.",
    link: { href: "/lernen/wiederholen", label: "Jetzt wiederholen" },
  },
  {
    emoji: "🗂️",
    titel: "Karteikarten",
    text: "Fachbegriffe, kurze KI-Karten zu jedem Thema und eure eigenen Karten. Antippen (oder Leertaste) dreht um, dann rechts wischen = gewusst, links = nochmal. Die Lernkartei legt dir jede Karte im richtigen Abstand wieder vor, und jede Karte bringt XP.",
    link: { href: "/lernen/karteikarten", label: "Zu den Karteikarten" },
  },
  {
    emoji: "⌨️",
    titel: "Schnell abfragen",
    text: "Am PC: Leertaste deckt auf, dann 1 = nicht gewusst, 2 = teilweise, 3 = gewusst (oder Pfeiltasten). Am iPad/Handy nach dem Aufdecken nach rechts wischen = gewusst, nach links = nicht gewusst. „Wo steht das?“ springt zur passenden Stelle in der Zusammenfassung, mit „Frage melden“ wird eine falsche Frage korrigiert.",
  },
  {
    emoji: "⚔️",
    titel: "Duell & Rangliste",
    text: "Unter „Duell“ seht ihr die Wochen-Rangliste (XP, Serie, Trefferquote), wer in welchem Fach mehr weiß und eure Abzeichen. Startet ein Quizduell live wie in einer Quizshow oder als Herausforderung für später. Der kleine Punkt mit Buchstaben an jeder Frage zeigt, ob der andere sie zuletzt wusste (grün), teilweise (gelb), nicht (rot) oder noch nie hatte (grau).",
    link: { href: "/duell", label: "Zum Duell" },
  },
  {
    emoji: "📁",
    titel: "Material",
    text: "Alle Dateien aus ILIAS, sortiert nach Kurs und Ordner, mit Volltextsuche. Unter jedem Kurs stehen auch Lerntools und wichtige Links (z. B. CoTutor).",
    link: { href: "/material", label: "Zum Material" },
  },
  {
    emoji: "📅",
    titel: "Kalender",
    text: "Der Kalender zeigt Klausuren, ILIAS-Fristen und deinen Lernplan. Trag in den Einstellungen deinen eigenen Portal2-Kalenderlink ein, dann siehst du auch deinen Stundenplan. Den Lernplan kannst du als Abo in deinen iPhone-Kalender holen.",
    link: { href: "/kalender", label: "Zum Kalender" },
  },
  {
    emoji: "⚙️",
    titel: "Einstellungen",
    text: "Dort stellst du dein Tagesziel ein, trägst deine Kalender-Links ein, holst den Abo-Link für dein Handy und kannst dein Passwort ändern. Diese Hilfe findest du jederzeit wieder unter „Hilfe“.",
    link: { href: "/einstellungen", label: "Zu den Einstellungen" },
  },
];

/** Häufige Fragen für die Hilfe-Seite */
export const FAQ: { frage: string; antwort: string }[] = [
  { frage: "Wie logge ich mich ein?", antwort: "Auf der Login-Seite „Mit Passwort einloggen“ wählen, dann E-Mail und Passwort eingeben. Auf iPhone/iPad über Teilen → „Zum Home-Bildschirm“ wie eine App ablegen." },
  { frage: "Wo finde ich das Lernmaterial zu einer Vorlesung?", antwort: "Unter „Lernen“ beim Kurs, oder unter „Material“ beim Kurs auf „🧠 Lernen“ neben der Datei. Steht dort „⏳ in Arbeit“, wird es gerade erstellt." },
  { frage: "Was zeigen die Ringe?", antwort: "Der Ring pro Kurs zeigt in Prozent, wie viele Fragen des Kurses gerade sitzen, also zuletzt gewusst wurden." },
  { frage: "Wie funktioniert die Serie?", antwort: "Erreichst du dein Tagesziel (Fragen pro Tag) mehrere Tage hintereinander, wächst die 🔥 Serie. Es zählt jede beantwortete Frage: Abfrage, Karteikarten, Altklausuren und Probeklausuren. Das Tagesziel stellst du in den Einstellungen ein." },
  { frage: "Eine Frage ist falsch oder unklar.", antwort: "Unter der Frage auf „Frage melden“ tippen und kurz schreiben, was nicht stimmt. Claude prüft die Frage beim nächsten Lernlauf und korrigiert sie." },
  { frage: "Kann ich offline lernen?", antwort: "Ja: Seiten, die du schon geöffnet hattest, gehen auch ohne Internet. Deine Antworten werden nachgereicht, sobald du wieder online bist." },
  { frage: "Wie bekomme ich den Lernplan in meinen Kalender?", antwort: "Einstellungen → „Abo-Kalender für iCloud“: Link kopieren und auf dem iPhone als Kalenderabo hinzufügen (Anleitung steht dort)." },
];
