// Gemeinsame Daten + Icons für alle Entwürfe (keine Emojis, alles SVG)
const DATEN = {
  schritte: 1140, ziel: 3000, tage: 18,
  tom: 620, fynn: 520,
  steilhang: "Analysis",
  etappen: [
    { nr: 1, name: "Wasserturm", bei: 300, lohn: "50 Münzen", art: "muenzen" },
    { nr: 2, name: "Neckarufer", bei: 800, lohn: "100 Münzen", art: "muenzen" },
    { nr: 3, name: "Odenwald", bei: 1400, lohn: "Team-Rahmen", art: "rahmen" },
    { nr: 4, name: "Felsgrat", bei: 2200, lohn: "200 Münzen", art: "muenzen" },
    { nr: 5, name: "Gipfel Klausurfrei", bei: 3000, lohn: "Team-Banner", art: "banner" },
  ],
  bosse: [
    { id: "drache", name: "Der Marktdrache", fach: "VWL", datum: "12.12.", herzen: 3, farbe: "#f97316" },
    { id: "hydra", name: "Die Lerntheorie-Hydra", fach: "Bildungspsychologie", datum: "17.12.", herzen: 4, farbe: "#22c55e" },
    { id: "golem", name: "Der Ableitungs-Golem", fach: "Analysis", datum: "17.12.", herzen: 5, farbe: "#a78bfa" },
    { id: "kraken", name: "Der Statistik-Kraken", fach: "QM", datum: "18.12.", herzen: 4, farbe: "#38bdf8" },
    { id: "titan", name: "Der Didaktik-Titan", fach: "Grundlagen WiPäd", datum: "21.12.", herzen: 2, farbe: "#fbbf24" },
  ],
};
const zahl = (n) => n.toLocaleString("de-DE");

// Icons als <symbol>, 48er-Raster für Bosse, 24er für Kleinkram. Farbe über currentColor.
const ICONS = `
<symbol id="b-drache" viewBox="0 0 48 48"><path fill="currentColor" d="M24 46 13 31l-2-11L3 4l14 9 7-5 7 5 14-9-8 16-2 11Z"/><path fill="var(--auge,#fff)" d="m14.500 22 7.500 3.500-1.800 3Zm19 0L26 25.500l1.800 3Z"/><path fill="var(--auge,#fff)" opacity=".6" d="M21.500 37.500h1.800v2.500h-1.800Zm3.200 0h1.800v2.500h-1.800Z"/></symbol>
<symbol id="b-hydra" viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M24 44V17"/><path d="M19 44c-3-9-11-11-10-21"/><path d="M29 44c3-9 11-11 10-21"/></g><path fill="currentColor" d="m24 4 6 8-6 7-6-7Zm-15.5 8 6 7-5 7-6.5-6Zm31 0 5.5 8-6.5 6-5-7Z"/><g fill="var(--auge,#fff)"><circle cx="22" cy="11.5" r="1.3"/><circle cx="26" cy="11.5" r="1.3"/><circle cx="7.5" cy="19" r="1.2"/><circle cx="11" cy="18.5" r="1.2"/><circle cx="37" cy="18.5" r="1.2"/><circle cx="40.5" cy="19" r="1.2"/></g></symbol>
<symbol id="b-golem" viewBox="0 0 48 48"><path fill="currentColor" d="M16 5h16l3 4v10l-3 3H16l-3-3V9Zm-6 19h28l5 5v12l-3 3H8l-3-3V29Z"/><path fill="var(--auge,#fff)" d="M18 11h4.500v4H18Zm7.5 0H30v4h-4.500Z"/><path fill="none" stroke="var(--auge,#fff)" stroke-width="1.6" opacity=".55" d="m22 26 3 5-3 4 2 6"/></symbol>
<symbol id="b-kraken" viewBox="0 0 48 48"><path fill="currentColor" d="M11 26C9 10 16 4 24 4s15 6 13 22Z"/><g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><path d="M14 27c-1 8-9 6-8 13 .500 3 4 3 4.5.500"/><path d="M20.5 28c0 8-5 9-3 14"/><path d="M27.5 28c0 8 5 9 3 14"/><path d="M34 27c1 8 9 6 8 13-.500 3-4 3-4.5.500"/></g><path fill="var(--auge,#fff)" d="M17 17h5v3.500h-5Zm9 0h5v3.500h-5Z"/></symbol>
<symbol id="b-titan" viewBox="0 0 48 48"><path fill="currentColor" d="M24 4 44 15v4H4v-4ZM6 39h36v5H6Zm3-17h5.500v15H9Zm8.2 0h5.500v15h-5.500Zm8.1 0h5.500v15h-5.500Zm8.2 0H39v15h-5.500Z"/><circle cx="24" cy="13" r="2.6" fill="var(--auge,#fff)"/></symbol>
<symbol id="i-herz" viewBox="0 0 24 24"><path fill="currentColor" d="M12 21s-7.5-4.6-9.5-9.300C1 8 3.2 4.5 6.7 4.500c2 0 3.6 1 5.3 3 1.7-2 3.3-3 5.3-3 3.5 0 5.7 3.5 4.2 7.200C19.5 16.4 12 21 12 21Z"/></symbol>
<symbol id="i-schloss" viewBox="0 0 24 24"><path fill="currentColor" d="M7 10V7.500a5 5 0 0 1 10 0V10h1.500A1.5 1.5 0 0 1 20 11.500v8a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 19.500v-8A1.5 1.5 0 0 1 5.5 10Zm2.2 0h5.600V7.500a2.8 2.8 0 0 0-5.6 0Z"/></symbol>
<symbol id="i-haken" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.500L19 7.5"/></symbol>
<symbol id="i-muenze" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f6b73c"/><circle cx="12" cy="12" r="7.3" fill="#ffd772" stroke="#d9901a" stroke-width="1.2"/><path fill="#b9730c" d="M12 6.5 13.7 10l3.8.500-2.8 2.6.700 3.800L12 15.100l-3.4 1.8.700-3.8-2.8-2.6 3.8-.500Z"/></symbol>
<symbol id="i-flagge" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M6 3v19"/><path fill="currentColor" d="M7 4c4-2 6 2 11 0v9c-5 2-7-2-11 0Z"/></symbol>
<symbol id="i-zelt" viewBox="0 0 24 24"><path fill="currentColor" d="M12 3 23 21H1Z"/><path fill="var(--tuer,#0008)" d="m12 11 4 10H8Z"/></symbol>
<symbol id="i-rahmen" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/></symbol>
<symbol id="i-banner" viewBox="0 0 24 24"><path fill="currentColor" d="M5 2h14v19l-7-4.500L5 21Z"/></symbol>
<symbol id="i-berg" viewBox="0 0 24 24"><path fill="currentColor" d="M9 5 1 21h22L16 9l-3 4Z"/></symbol>
`;
// Zufall mit Startwert, damit jeder Render gleich aussieht
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const lohnIcon = (art) => art === "muenzen" ? "i-muenze" : art === "rahmen" ? "i-rahmen" : "i-banner";
