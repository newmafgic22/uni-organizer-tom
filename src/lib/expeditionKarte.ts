/* eslint-disable */
// @ts-nocheck
// ERZEUGT von scripts/expedition-karte.py aus dem Design-Entwurf „Winterfeldzug Mannheim“. Nicht von Hand ändern.
// Zeichnet die Sechseck-Karte als SVG-Text (nur eigene Formen, keine Emojis) und liefert die Punkte für Figuren und Klickflächen.
export const ICONS = `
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
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function expeditionKarte(D) {


const MW = 884, MH = 664, R = 41, SQ = 0.62, w = Math.sqrt(3) * R, rh = 1.5 * R * SQ, X0 = 52, Y0 = 142, BASIS = 18;
const mitte = (c, r) => [X0 + c * w + (r & 1 ? w / 2 : 0), Y0 + r * rh];
const ROUTE = [[8,12],[7,11],[7,10],[6,10],[6,9],[6,8],[6,7],[7,6],[6,5],[5,5],[5,4],[4,4],[3,5],[3,6],[3,7]];
const ETAPPE_IDX = [2, 5, 7, 11, 14];
const NECKAR = [[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[6,3],[7,3],[8,3],[9,4],[10,4],[10,5],[11,5]];
const FLUSS = [...NECKAR,[0,2],[1,3],[1,4],[1,5],[1,6],[1,7],[1,8],[1,9],[1,10],[1,11],[2,12],[0,3],[0,4],[0,5],[0,6],[0,7],[0,8],[0,9],[0,10],[0,11],[1,12]];
const BOSS = { "9,10": 0, "4,9": 1, "9,8": 2, "8,5": 3, "2,5": 4 };
const NAMEN = ["Neckarau", "Hauptbahnhof", "Wasserturm", "Paradeplatz", "Schloss"];
const key = (c, r) => c + "," + r, rIdx = new Map(ROUTE.map((p, i) => [key(...p), i])), fl = new Set(FLUSS.map(p => key(...p)));
const z = rng(42);
const gr = [0, ...D.etappen.map(e => e.bei)], aktRoh = D.etappen.findIndex(e => D.schritte < e.bei), akt = aktRoh < 0 ? D.etappen.length : aktRoh;
const rIdxAkt = aktRoh < 0 ? ROUTE.length - 1 : (akt ? ETAPPE_IDX[akt-1] : 0) + ((D.schritte - gr[akt]) / (gr[akt+1] - gr[akt])) * (ETAPPE_IDX[akt] - (akt ? ETAPPE_IDX[akt-1] : 0));
const mix = (a, b, t) => { const h = (s) => [1,3,5].map(i => parseInt(s.slice(i, i+2), 16)); const A = h(a), B = h(b); return "#" + A.map((v, i) => Math.round(v + (B[i]-v)*t).toString(16).padStart(2, "0")).join(""); };

// Kacheln bestimmen
const gipfel = mitte(3, 7), tiles = [];
const nah = (x, y, c, r) => Math.hypot((x-mitte(c,r)[0])/w, (y-mitte(c,r)[1])/rh*0.87);
const WALD = new Set(["2,9","3,9","2,10","3,10","2,11","3,11","4,11","3,12","9,6","10,6","10,7","9,7","2,8"]);
for (let r = 0; r < 13; r++) for (let c = 0; c < 12; c++) {
  const [x, y] = mitte(c, r), k = key(c, r);
  let dmin = 1e9, naechst = 0;
  ROUTE.forEach((p, i) => { const d = nah(x, y, ...p); if (d < dmin) { dmin = d; naechst = i; } });
  const zufall = z();
  const extra = k in BOSS || k === "8,6" || k === "9,5" || WALD.has(k);
  if (!(dmin < 1.9 + zufall * 0.6 || fl.has(k) || extra)) continue;
  // nichts nördlich des Neckars
  if (!fl.has(k) && NECKAR.some(([nc, nr]) => nr > r && Math.abs(mitte(nc, nr)[0] - x) < w * .8)) continue;
  if (!fl.has(k) && r < 3) continue;
  const dg = nah(x, y, 3, 7);
  let typ = zufall > .5 ? "wald" : "wiese", h = 8 + Math.round(zufall*3);
  if (fl.has(k)) { typ = "wasser"; h = 2; }
  else if (WALD.has(k)) typ = "wald";
  else if (nah(x, y, 4, 5) < 2.1 || nah(x, y, 7, 11) < 1.5 || nah(x, y, 6, 8) < 1.2 || nah(x, y, 4, 8) < .8) { typ = "stadt"; h = 8; }
  if (k === "8,6") typ = "markt"; if (k === "9,5") typ = "turm";
  if (rIdx.has(k) && typ !== "wasser") { typ = "stadt"; h = 8; }
  if (k === "3,7") typ = "ziel";
  tiles.push({ c, r, x, y, k, typ, h, naechst, dmin, zufall, nebel: naechst > ETAPPE_IDX[akt] + 0.5 && dg > 0.5 });
}
const F = { wiese: ["#f3f7ff","#c9d6f2","#b1c0e4"], wald: ["#e6eefc","#c9d6f2","#b1c0e4"], stadt: ["#f6ecdd","#c9d6f2","#b1c0e4"], ziel: ["#fff3cf","#c9d6f2","#b1c0e4"], markt: ["#f6ecdd","#c9d6f2","#b1c0e4"], turm: ["#f3f7ff","#c9d6f2","#b1c0e4"], wasser: ["#7fd0f2","#4fa3d9","#3f8cc6"], bruecke: ["#7fd0f2","#4fa3d9","#3f8cc6"], fels: ["#b3abc9","#857ba3","#6c628c"], schnee: ["#f6f8ff","#c7cdef","#a9b1dd"], gipfel: ["#f6f8ff","#c7cdef","#a9b1dd"] };
const NEBEL = "#232d5c";
const hex = (x, y, h) => [0,1,2,3,4,5].map(i => { const a = (60*i - 90) * Math.PI/180; return [x + R*Math.cos(a), y + R*Math.sin(a)*SQ - h]; });
const P = (pts) => pts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");

function baum(x, y, s, t) { const g1 = mix("#2f8f58", NEBEL, t), g2 = mix("#1f6f48", NEBEL, t);
  return `<path fill="${mix("#6b4a2f", NEBEL, t)}" d="M${x-1.2*s} ${y}h${2.4*s}v${-4*s}h${-2.4*s}Z"/><path fill="${g1}" d="M${x} ${y-22*s}l${7*s} ${11*s}h${-3*s}l${5*s} ${8*s}h${-18*s}l${5*s} ${-8*s}h${-3*s}Z"/><path fill="${g2}" d="M${x} ${y-22*s}l${7*s} ${11*s}h${-3*s}l${5*s} ${8*s}h${-9*s}Z"/><path fill="${mix("#ffffff", NEBEL, t*.6)}" d="M${x} ${y-22*s}l${4.500*s} ${7*s}l${-2.500*s} ${-1.500*s}l${-2*s} ${2*s}l${-2*s} ${-2*s}l${-2.500*s} ${1.500*s}Z"/><path fill="${mix("#ffffff", NEBEL, t*.6)}" opacity=".9" d="M${x-7*s} ${y-9.500*s}l${3*s} ${-1.500*s}l${2*s} ${1.500*s}l${2*s} ${-1.500*s}l${2*s} ${1.500*s}l${3*s} ${-1*s}l${2*s} ${1*s}l${-1*s} ${-1.500*s}h${-12*s}Z"/>`; }
function haus(x, y, s, dach, t) { const w1 = mix("#fff3dc", NEBEL, t), w2 = mix("#d9c2a0", NEBEL, t), d1 = mix(dach, NEBEL, t), d2 = mix(mix(dach, "#000000", .22), NEBEL, t);
  return `<path fill="${w1}" d="M${x-8*s} ${y}v${-9*s}l${8*s} ${3*s}v${9*s}Z"/><path fill="${w2}" d="M${x} ${y+3*s}v${-9*s}l${8*s} ${-3*s}v${9*s}Z"/><path fill="${d1}" d="M${x-9*s} ${y-8.500*s}l${5*s} ${-8*s}l${8*s} ${3*s}l${-4*s} ${8.300*s}Z"/><path fill="${d2}" d="M${x} ${y-5.200*s}l${4*s} ${-8.300*s}l${5*s} ${5*s}Z"/><path fill="${mix("#ffffff", NEBEL, t*.6)}" d="M${x-7.500*s} ${y-10.500*s}l${3.500*s} ${-6*s}l${8*s} ${3*s}l${-2*s} ${4*s}Z"/><path fill="${mix("#ffd772", NEBEL, t*.7)}" d="M${x-5.500*s} ${y-5*s}l${3*s} ${1.100*s}v${3.500*s}l${-3*s} ${-1.100*s}Z"/>`; }
function fels(x, y, s, t) { return `<path fill="${mix("#8c82aa", NEBEL, t)}" d="M${x-9*s} ${y}l${3*s} ${-9*s}l${6*s} ${-4*s}l${7*s} ${8*s}l${2*s} ${5*s}Z"/><path fill="${mix("#cfc8e3", NEBEL, t)}" d="M${x-6*s} ${y-9*s}l${6*s} ${-4*s}l${1*s} ${7*s}l${-5*s} ${3*s}Z"/>`; }
function wasserturm(x, y) { return `<ellipse cx="${x}" cy="${y+1}" rx="15" ry="5.500" fill="#000" opacity=".2"/>
  <path fill="#f1c29a" d="M${x-7} ${y}l1.500-24h11l1.500 24Z"/><path fill="#c98f70" d="M${x} ${y-24}h5.500l1.500 24h-7Z"/>
  <path fill="#fbd9b4" d="M${x-9.500} ${y-29}h19v5.500h-19Z"/><path fill="#d9a482" d="M${x} ${y-29}h9.500v5.500H${x}Z"/><path fill="#f1c29a" d="M${x-7.500} ${y-36}h15v7h-15Z"/><path fill="#c98f70" d="M${x} ${y-36}h7.500v7H${x}Z"/>
  <path fill="#63b8a6" d="M${x-9} ${y-36}q9-19 18 0Z"/><path fill="#3f8f84" d="M${x} ${y-45.500}q7 3 9 9.500h-9Z"/><path fill="#fff" d="M${x-6} ${y-40.500}q6-9 12 0q-3-2-6-.500q-3-1.500-6 .500Z"/>
  <path d="M${x} ${y-45}v-6" stroke="#fbd9b4" stroke-width="1.400"/><circle cx="${x}" cy="${y-52}" r="1.600" fill="#ffd772"/>
  <path fill="#5a3f7a" d="M${x-2} ${y}v-7a2 2 0 0 1 4 0v7ZM${x-4} ${y-17}h2.500v4h-2.500Zm5.500 0h2.500v4h-2.500Z"/>`; }
function fernmeldeturm(x, y, t) { const b1 = mix("#dfe6f7", NEBEL, t), b2 = mix("#aab4d6", NEBEL, t);
  return `<ellipse cx="${x}" cy="${y+1}" rx="11" ry="4" fill="#000" opacity=".2"/><path fill="${b1}" d="M${x-3} ${y}l1.800-62h2.400l1.800 62Z"/><path fill="${b2}" d="M${x} ${y-62}h1.200l1.800 62h-3Z"/>
  <path fill="${b1}" d="M${x-9} ${y-50}h18l-2.500 7h-13Z"/><path fill="${b2}" d="M${x} ${y-50}h9l-2.500 7H${x}Z"/><path fill="${mix("#ffd772", NEBEL, t)}" d="M${x-8} ${y-48.500}h16v1.600h-16Z"/><path fill="${mix("#ffffff", NEBEL, t*.5)}" d="M${x-9.500} ${y-52}h19v2.200h-19Z"/>
  <path d="M${x} ${y-62}v-20" stroke="${mix("#e2574c", NEBEL, t)}" stroke-width="1.800"/><path d="M${x} ${y-70}v-5" stroke="#fff" stroke-width="1.800"/><circle cx="${x}" cy="${y-83}" r="1.800" fill="#ff5a4e"/>`; }
function bude(x, y, f) { return `<path fill="#fff3dc" d="M${x-8} ${y}v-8l8 3v8Z"/><path fill="#d9c2a0" d="M${x} ${y+3}v-8l8-3v8Z"/><path fill="#ffd772" d="M${x-6} ${y-4.500}l4.500 1.700v3l-4.500-1.700Z"/>
  <path fill="${f}" d="M${x-10} ${y-7.500}l6-7 8 3-4 7.500Z"/><path fill="#fff" d="M${x-7} ${y-11}l3-3.500 8 3-2 3.800Z"/><path fill="${mix(f,"#000000",.25)}" d="M${x} ${y-4}l4-7.500 6 4.500Z"/>`; }
function weihnachtsmarkt(x, y) { return `<ellipse cx="${x}" cy="${y+4}" rx="26" ry="9" fill="#ffb347" opacity=".22"/>${bude(x-17, y-2, "#e2574c")}${bude(x+16, y, "#3f8f84")}
  <path fill="#6b4a2f" d="M${x-1.500} ${y+12}h3v-5h-3Z"/><path fill="#1f6f48" d="M${x} ${y-26}l8 13h-3.500l6.500 10h-4l6 10h-26l6-10h-4l6.500-10h-3.500Z"/><path fill="#2f8f58" d="M${x} ${y-26}l-8 13h3.500l-6.500 10h4l-6 10h13Z"/>
  <path fill="#ffd772" d="M${x} ${y-33}l1.800 3.800 4.200.500-3.100 2.800.800 4.100-3.700-2-3.700 2 .800-4.100-3.100-2.800 4.200-.500Z"/>
  <g fill="#ff5a4e"><circle cx="${x-3}" cy="${y-10}" r="1.500"/><circle cx="${x+5}" cy="${y-2}" r="1.500"/><circle cx="${x-7}" cy="${y+3}" r="1.500"/></g><g fill="#ffe9a6"><circle cx="${x+2}" cy="${y-14}" r="1.400"/><circle cx="${x-5}" cy="${y-4}" r="1.400"/><circle cx="${x+7}" cy="${y+4}" r="1.400"/><circle cx="${x}" cy="${y+2}" r="1.400"/></g>`; }
function kirche(x, y) { return `<ellipse cx="${x+4}" cy="${y+1}" rx="20" ry="6" fill="#000" opacity=".2"/>
  <path fill="#fff3dc" d="M${x-4} ${y}v-14l14 5v14Z"/><path fill="#d9c2a0" d="M${x+10} ${y+5}v-14l8-3v14Z"/><path fill="#e2725b" d="M${x-5} ${y-13}l6-9 14 5-5 9.500Z"/><path fill="#fff" d="M${x-3} ${y-15.500}l4-6 14 5-2.500 5Z"/>
  <path fill="#fff3dc" d="M${x-12} ${y-2}v-30h9v33Z"/><path fill="#d9c2a0" d="M${x-7.500} ${y-32}h4.500v33l-4.500-1.500Z"/><path fill="#5a3f7a" d="M${x-13} ${y-32}l5.500-18 5.500 18Z"/><path fill="#fff" d="M${x-10.500} ${y-40}l3-10 3 10-3-2Z"/><circle cx="${x-7.500}" cy="${y-24}" r="2.200" fill="#ffd772"/>`; }
function bahnhof(x, y) { return `<ellipse cx="${x}" cy="${y+3}" rx="34" ry="8" fill="#000" opacity=".2"/>
  <path fill="#f1c29a" d="M${x-30} ${y}v-13h60v13Z"/><path fill="#5a3f7a" d="M${x-32} ${y-13}h64l-4-6h-56Z"/><path fill="#fff" d="M${x-29} ${y-18.500}h58l1.500 2.500h-61Z"/>
  <path fill="#fbd9b4" d="M${x-11} ${y}v-22h22v22Z"/><path fill="#5a3f7a" d="M${x-13} ${y-22}Q${x} ${y-38} ${x+13} ${y-22}Z"/><path fill="#fff" d="M${x-9} ${y-25.500}Q${x} ${y-36} ${x+9} ${y-25.500}Q${x} ${y-30} ${x-9} ${y-25.500}Z"/>
  <circle cx="${x}" cy="${y-15.500}" r="3.600" fill="#fff" stroke="#5a3f7a" stroke-width="1.200"/><path d="M${x} ${y-15.500}v-2.200M${x} ${y-15.500}h1.800" stroke="#5a3f7a" stroke-width="1"/>
  <path fill="#5a3f7a" d="M${x-3.500} ${y}v-7a3.500 3.500 0 0 1 7 0v7Z"/><g fill="#ffd772"><path d="M${x-26} ${y-9}h3v5h-3Zm6 0h3v5h-3Zm6 0h3v5h-3Zm28 0h3v5h-3Zm6 0h3v5h-3Zm6 0h3v5h-3Z"/></g>`; }
function denkmal(x, y, t) { return `<ellipse cx="${x}" cy="${y+1}" rx="14" ry="5" fill="#000" opacity=".2"/><ellipse cx="${x}" cy="${y}" rx="12" ry="4.500" fill="${mix("#9fd8f2", NEBEL, t)}" stroke="${mix("#ffffff", NEBEL, t)}" stroke-width="1.500"/>
  <path fill="${mix("#cfc8e3", NEBEL, t)}" d="M${x-5} ${y}l5-26 5 26Z"/><path fill="${mix("#9a90bd", NEBEL, t)}" d="M${x} ${y-26}l5 26h-5Z"/><path fill="${mix("#ffffff", NEBEL, t*.5)}" d="M${x-1.800} ${y-17}l1.800-9 1.800 9-1.800-1.500Z"/><circle cx="${x}" cy="${y-27.500}" r="2" fill="${mix("#ffd772", NEBEL, t)}"/>`; }
function zelt(x, y, st, nr, nurFahne) { const an = st === "da", f = an ? ["#ff8a3d","#d9621c"] : st === "jetzt" ? ["#ffffff","#cfd6f0"] : ["#8089b5","#646c98"], fl = an ? "#ffd772" : st === "jetzt" ? "#ffffff" : "#8f9cc8";
  return (nurFahne ? "" : `<ellipse cx="${x}" cy="${y+1}" rx="17" ry="6" fill="#000" opacity=".22"/>
  <path fill="${f[0]}" d="M${x-14} ${y}L${x-1} ${y-20}L${x+3} ${y+3}Z"/><path fill="${f[1]}" d="M${x-1} ${y-20}L${x+14} ${y-1}L${x+3} ${y+3}Z"/><path fill="#00000055" d="M${x-7} ${y+1}L${x-2} ${y-9}L${x+1} ${y+2.500}Z"/><path fill="#fff" d="M${x-1} ${y-20}l-4.500 7 3-1.200 2 2.200 1.800-2.500 3 1.500Z"/>`) + `
  <path d="M${x+15} ${y+1}V${y-36}" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path fill="${fl}" d="M${x+16} ${y-36}h20l-5 7 5 7h-20Z"/><text x="${x+24}" y="${y-24.500}" text-anchor="middle" font-size="10.500" font-weight="800" fill="${an ? "#3d2a00" : "#16244d"}" font-family="Inter">${nr}</text>
  ${an && !nurFahne ? `<circle cx="${x-17}" cy="${y+3}" r="3" fill="#ffd772"/><circle cx="${x-17}" cy="${y+3}" r="7" fill="#ffb347" opacity=".35"/>` : ""}`; }
function schlossBau(x, y) { return `<g transform="translate(${x-40} ${y-38})">
  <ellipse cx="40" cy="38" rx="46" ry="9" fill="#000" opacity=".2"/>
  <path fill="#e7a58f" d="M6 14h68v24H6Z"/><path fill="#5a3f7a" d="M4 14h72l-5-8H9Z"/>
  <path fill="#f2b9a0" d="M0 10h14v28H0Zm66 0h14v28H66Z"/><path fill="#5a3f7a" d="M-1 10h16l-3-9H2Zm66 0h16l-3-9H68Z"/>
  <path fill="#f7c9b0" d="M31 4h18v34H31Z"/><path fill="#5a3f7a" d="M29 5 40-6 51 5Z"/><path fill="#fff" d="M10 6h60l1.500 3h-63ZM2.500 1h9l1 3h-11Zm66 0h9l1 3h-11ZM40-6l6 6-6-2-6 2Z"/>
  <path d="M40-6v-12" stroke="#fff" stroke-width="1.600"/><path fill="#ffd772" d="M40.800-18h10l-3 3.500 3 3.500h-10Z"/>
  <g fill="#7a4a6a"><path d="M18 19h3v5h-3Zm6 0h3v5h-3Zm28 0h3v5h-3Zm6 0h3v5h-3ZM18 28h3v5h-3Zm6 0h3v5h-3Zm28 0h3v5h-3Zm6 0h3v5h-3ZM4 16h3v5H4Zm0 9h3v5H4Zm69-9h3v5h-3Zm0 9h3v5h-3ZM35 11h3v6h-3Zm7 0h3v6h-3Z"/><path d="M37 38v-8a3 3 0 0 1 6 0v8Z"/></g></g>`; }
function festung(x, y, b, t) { const s1 = mix("#3b4268", NEBEL, t*.5), s2 = mix("#262c4d", NEBEL, t*.5);
  return `<ellipse cx="${x}" cy="${y+2}" rx="18" ry="6" fill="#000" opacity=".3"/>
  <path fill="${s1}" d="M${x-12} ${y}v-26h4v4h4v-4h4v30Z"/><path fill="${s2}" d="M${x} ${y+4}v-30h4v4h4v-4h4v26Z"/>
  <path fill="#0b0f24" d="M${x-3} ${y+3}v-9a3 3 0 0 1 6 0v8Z"/>
  <path d="M${x} ${y-26}v-22" stroke="#cfd6f0" stroke-width="1.800" stroke-linecap="round"/><path fill="${b.farbe}" d="M${x+1} ${y-48}h17v18l-8.500-5-8.500 5Z"/>
  <use href="#b-${b.id}" x="${x+3.500}" y="${y-46.500}" width="12" height="12" color="#141a33" style="--auge:${b.farbe}"/>`; }
function berg(x, y) { return `<path fill="#d9def7" d="M${x-34} ${y+6}L${x-6} ${y-70}L${x+8} ${y+12}Z"/><path fill="#9aa2d6" d="M${x-6} ${y-70}L${x+34} ${y+4}L${x+8} ${y+12}Z"/>
  <path fill="#ffffff" d="M${x-6} ${y-70}l-13 35 7-4 5 9 4-12 2 0Z"/><path fill="#e6eaff" d="M${x-6} ${y-70}l14 26-6 5-5-9-2 0Z"/>
  <path d="M${x-6} ${y-69}v-26" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/><path fill="#ffd772" d="M${x-5} ${y-95}c8-4 12 4 22 0v15c-10 4-14-4-22 0Z"/><path fill="#f0a52a" d="M${x+7} ${y-94.500}c4 .500 6 .500 10-.500v15c-4 1-6 1-10 .500Z"/>
  <circle cx="${x-6}" cy="${y-50}" r="60" fill="#ffe9a6" opacity=".12"/>`; }

tiles.sort((a, b) => a.r - b.r || a.c - b.c);
let s = "", schatten = "";
for (const t of tiles) {
  const nb = t.nebel && t.typ !== "wasser" ? 0.24 : 0, [o, l, re] = F[t.typ].map(f => mix(f, NEBEL, nb));
  const ob = hex(t.x, t.y, t.h), un = hex(t.x, t.y, -BASIS);
  const hoch = t.h > 26, wl = hoch ? mix("#857ba3", NEBEL, nb) : l, wr = hoch ? mix("#6c628c", NEBEL, nb) : re;
  schatten += `<polygon points="${P(hex(t.x, t.y + 16, -BASIS))}"/>`;
  s += `<polygon points="${P([ob[4], ob[3], un[3], un[4]])}" fill="${wl}"/><polygon points="${P([ob[3], ob[2], un[2], un[3]])}" fill="${wr}"/>`;
  if (!hoch && t.typ !== "wasser" && t.typ !== "bruecke") { const e1 = hex(t.x, t.y, t.h - 8); s += `<polygon points="${P([e1[4], e1[3], un[3], un[4]])}" fill="${mix("#8a6a4a", NEBEL, nb)}"/><polygon points="${P([e1[3], e1[2], un[2], un[3]])}" fill="${mix("#6f5238", NEBEL, nb)}"/>`; }
  s += `<polygon points="${P(ob)}" fill="${o}" stroke="${mix(o, "#ffffff", .28)}" stroke-width="1.200"/>`;
  const ty = t.y - t.h, i = rIdx.get(t.k);
  if (t.typ === "wasser" || t.typ === "bruecke") s += `<g stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity="${t.nebel ? .25 : .6}"><path d="M${t.x-16} ${ty-3}h10M${t.x+2} ${ty+6}h14M${t.x-6} ${ty-11}h8"/></g>` + (t.typ === "wasser" ? `<g fill="${mix("#ffffff", NEBEL, nb*.7)}" opacity=".92"><path d="M${t.x-24} ${ty+5}l8-4 9 3-3 5-10 1Z"/><path d="M${t.x+8} ${ty-9}l9-2 6 4-7 4-8-2Z"/></g>` : "");
  if (t.typ === "stadt" || t.typ === "markt" || t.typ === "ziel") s += `<g stroke="${mix("#dcc9a8", NEBEL, nb)}" stroke-width="2.400" opacity=".8"><path d="M${ob[5][0]+4} ${(ob[5][1]+ob[4][1])/2}H${ob[1][0]-4}M${(ob[0][0]+ob[5][0])/2} ${(ob[0][1]+ob[5][1])/2}L${(ob[3][0]+ob[2][0])/2} ${(ob[3][1]+ob[2][1])/2}M${(ob[0][0]+ob[1][0])/2} ${(ob[0][1]+ob[1][1])/2}L${(ob[3][0]+ob[4][0])/2} ${(ob[3][1]+ob[4][1])/2}"/></g>`;
  // Weg
  if (i != null) {
    const st = i > ETAPPE_IDX[2] - .5 && i < ETAPPE_IDX[3] + .5;
    for (const j of [i-1, i+1]) { if (j < 0 || j >= ROUTE.length) continue; const [nx, ny] = mitte(...ROUTE[j]); const mx = (t.x+nx)/2, my = (t.y+ny)/2 - t.h;
      const geg = Math.min(i, j) + .5 <= rIdxAkt || (i <= rIdxAkt && j < i);
      const steil = false;
      s += `<path d="M${t.x} ${ty}L${mx} ${my}" stroke="${mix("#5b6aa8", NEBEL, nb)}" stroke-width="${t.typ==="bruecke"?13:9.500}" stroke-linecap="round" opacity=".5"/><path d="M${t.x} ${ty}L${mx} ${my}" stroke="${steil ? "#ff5a4e" : geg ? "#f6a93b" : mix("#8f9cc8", NEBEL, nb*.4)}" stroke-width="${t.typ==="bruecke"?9:5.500}" stroke-linecap="round" ${geg || steil ? "" : 'stroke-dasharray="2 8"'}/>${steil ? `<path d="M${t.x} ${ty}L${mx} ${my}" stroke="#ffd166" stroke-width="5.500" stroke-dasharray="5 7"/>` : ""}`; }
  }
  // Deko
  const zz = rng(t.c * 97 + t.r * 13 + 5);
  if (t.k in BOSS) s += festung(t.x, ty + 4, D.bosse[BOSS[t.k]], nb);
  else if (i === 0) s += kirche(t.x - 12, ty + 4) + zelt(t.x - 8, ty + 6, "da", "S", true);
  else if (t.typ === "ziel") s += `<circle cx="${t.x}" cy="${ty-20}" r="70" fill="#ffd772" opacity=".16"/><g transform="translate(${t.x} ${ty+10}) scale(1.5)">${schlossBau(0, 0)}</g>`;
  else if (ETAPPE_IDX.includes(i)) { const e = ETAPPE_IDX.indexOf(i), st = e < akt ? "da" : e === akt ? "jetzt" : "zu";
    s += e === 1 ? bahnhof(t.x - 6, ty + 4) + zelt(t.x + 6, ty + 8, st, 2, true)
       : e === 2 ? `<g transform="translate(${t.x-10} ${ty+6}) scale(1.45)">${wasserturm(0, 0)}</g>` + zelt(t.x - 2, ty + 6, st, 3, true)
       : e === 3 ? denkmal(t.x - 8, ty + 4, nb) + zelt(t.x - 4, ty + 5, st, 4, true)
       : haus(t.x + 22, ty - 6, .85, "#6d8fd9", nb) + zelt(t.x - 4, ty + 3, st, e + 1); }
  else if (t.typ === "markt") s += weihnachtsmarkt(t.x, ty);
  else if (t.typ === "turm") s += fernmeldeturm(t.x - 12, ty + 4, nb) + baum(t.x + 14, ty + 8, .9, nb);
  else if (i != null) { if (t.typ === "stadt") s += haus(t.x + 20, ty + 10, .8, "#e2725b", nb); }
  else if (t.typ === "wald") { [[-17,-3,.85],[13,-7,.95],[-2,9,1.1],[18,9,.8]].forEach(([dx,dy,g]) => { if (zz() > .15) s += baum(t.x+dx+zz()*4, ty+dy+3, g, nb); }); }
  else if (t.typ === "stadt") { s += haus(t.x-14, ty-2, 1, "#e2725b", nb) + haus(t.x+13, ty+1, .95, zz() > .5 ? "#6d8fd9" : "#e2725b", nb) + haus(t.x-2, ty+13, 1.05, "#d9a441", nb); }
  else if (t.typ === "fels") { s += fels(t.x-8, ty+4, 1.3, nb) + (zz() > .4 ? fels(t.x+14, ty+10, .9, nb) : "") + (zz() > .6 ? baum(t.x+16, ty-4, .7, nb) : ""); }
  else if (t.typ === "schnee") { s += fels(t.x-6, ty+6, 1.5, nb*.6) + `<path fill="${mix("#ffffff", NEBEL, nb*.5)}" d="M${t.x-15} ${ty-4}l6-6 6 3 3 6-7-3-4 3Z"/>`; }
  else if (t.typ === "wiese") { if (zz() > .55) s += baum(t.x-10+zz()*20, ty+6, .85, nb); if (false) s += `<g fill="${mix("#fff7c2", NEBEL, nb)}"><circle cx="${t.x-14}" cy="${ty-4}" r="1.600"/><circle cx="${t.x+12}" cy="${ty+8}" r="1.600"/><circle cx="${t.x+4}" cy="${ty-9}" r="1.600"/></g>`; }
}
// Spielfiguren
const figur = (x, y, f, b, tf) => `<g transform="translate(${x} ${y})" filter="url(#sch)"><path d="M0 0c-7-9-15-14-15-25a15 15 0 0 1 30 0c0 11-8 16-15 25Z" fill="#fff"/><circle cy="-25" r="11.500" fill="${f}"/><text y="-20" text-anchor="middle" font-size="13" font-weight="800" fill="${tf}" font-family="Inter">${b}</text></g>`;
const lab = (c, r, txt, dx=0, dy=0, rot=0) => { const [x, y] = mitte(c, r); const bw = txt.length * 9.400 + 14; return `<rect x="${x+dx-bw/2}" y="${y+dy-13}" width="${bw}" height="19" rx="9.500" fill="#0a1028" fill-opacity=".72" stroke="none"/><text x="${x+dx+1.500}" y="${y+dy+.500}" text-anchor="middle">${txt}</text>`; };
const LABELS = lab(0, 7, "RHEIN", 22, 4) + lab(4, 2, "NECKAR", 0, 5) + lab(8, 12, "KARLSPLATZ", 30, 38) + lab(7, 10, "NECKARAU", 76, 6) + lab(3, 10, "WALDPARK", -18, 34) + lab(6, 8, "HAUPTBAHNHOF", 92, 6) + lab(7, 6, "WASSERTURM", 4, -86) + lab(4, 5, "QUADRATE", 0, 6) + lab(10, 6, "LUISENPARK", -6, 36) + lab(3, 7, "SCHLOSS", -4, 44);
// Wolken über dem Nebelgebiet
const wolke = (x, y, g, o) => `<g opacity="${o}" fill="#dfe6ff"><ellipse cx="${x}" cy="${y}" rx="${46*g}" ry="${13*g}"/><ellipse cx="${x-20*g}" cy="${y-9*g}" rx="${22*g}" ry="${12*g}"/><ellipse cx="${x+14*g}" cy="${y-13*g}" rx="${26*g}" ry="${15*g}"/></g>`;
const svg = (`<svg viewBox="0 0 ${MW} ${MH}" class="exp-karte" role="img" aria-label="Karte der Team-Expedition"><defs>${ICONS}
  <filter id="sch" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#050a20" flood-opacity=".55"/></filter>
  <filter id="w1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="w2" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
  <pattern id="netz" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M46 0H0V46" fill="none" stroke="#fff" stroke-opacity=".035"/></pattern></defs>
  <rect width="${MW}" height="${MH}" fill="url(#netz)"/>
  <g fill="#030716" opacity=".55" filter="url(#w1)">${schatten}</g>
  ${s}
  <g filter="url(#w2)">${wolke(250, 330, .8, .28)}${wolke(430, 262, .7, .26)}</g>
  ${(() => { const q = rng(9); let f = ""; for (let i = 0; i < 150; i++) { const fx0 = q()*MW, fy0 = q()*MH; if (fx0 < 450 && fy0 < 170) continue; f += `<circle cx="${fx0.toFixed(0)}" cy="${fy0.toFixed(0)}" r="${(0.8+q()*1.700).toFixed(1)}" opacity="${(0.25+q()*.55).toFixed(2)}"/>`; } return `<g fill="#fff" class="exp-schnee">${f}</g>`; })()}
  <g font-family="Inter" font-size="10.500" font-weight="700" letter-spacing="3" fill="#fff" opacity=".95">${LABELS}</g>
  <g transform="translate(${MW-64} ${MH-62})" opacity=".55"><circle r="26" fill="none" stroke="#fff" stroke-opacity=".5"/><path d="M0-22 6 0 0 22-6 0Z" fill="#fff" opacity=".5"/><path d="M0-22 6 0H-6Z" fill="#ffd772"/><text y="-30" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="Inter">N</text></g>
</svg>`);
  const oben = (p) => { const t = tiles.find((x) => x.k === key(...p)); return [t.x, t.y - t.h]; };
  return {
    svg,
    breite: MW,
    hoehe: MH,
    weg: ROUTE.map(oben),
    etappen: ETAPPE_IDX.map((i) => oben(ROUTE[i])),
    bosse: Object.entries(BOSS).sort((a, b) => a[1] - b[1]).map(([k]) => oben(k.split(",").map(Number))),
    position: rIdxAkt,
  };
}
