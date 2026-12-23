// Alle Maße des Bahnhofs in Metern. Bild, Berührung und Prüfskript rechnen mit denselben Zahlen.
// x: quer (0 = Bahnsteigkante links), y: hoch (0 = Bahnsteig), z: längs (0 = Kopfwand, negativ = ins Freie)
export const M = {
  joch: 6, joche: 10, laenge: 60,
  wandL: -9, wandR: 16.8, wandDicke: 0.7, wandHoehe: 7.4,
  saeuleL: -4.5, saeuleR: 12.3, saeuleRadius: 0.21, saeuleSockel: 0.34,
  gewoelbe: { mitte: 3.9, halb: 8.4, fuss: 7.2, stich: 6 },
  oberlicht: { halb: 2.6, hoch: 0.4 },
  kante: { links: 0, rechts: 7.8 },
  querbahnsteig: -3,          // von der Kopfwand bis hier ist alles auf Bahnsteighöhe
  bahnsteigEnde: -84,
  gleis: { mitten: [1.65, 6.15], spur: 1.435, oberkante: -0.38, schwelle: -0.53, schotter: -0.6, anfang: -4, ende: -260 },
  fensterL: { breite: 3.0, bruestung: 1.05, kaempfer: 5.0 },
  fensterR: { breite: 2.4, bruestung: 2.2, kaempfer: 4.6 },
  tuer: { x: -6.75, breite: 2.4, hoehe: 2.6 },
  wagen: { gleis: 1, vorn: -13.5, laenge: 20, breite: 2.9, boden: 0.82, wand: 3.0, dach: 3.68 },
  uhr: { x: -3.55, y: 4.35, z: -18, r: 0.5 },
  baenke: [{ x: -3.75, z: -15.2 }, { x: -3.75, z: -33 }, { x: -3.75, z: -45 }, { x: 11.5, z: -21 }],
  kofferkarren: { x: -2.6, z: -47.6, dreh: 0.5 },
  koffer: { x: -3.9, z: -12.3, dreh: 0.35 },
  birken: [{ x: 3.72, z: -17.4, h: 3.7 }, { x: 3.95, z: -39.5, h: 2.6 }], kisten: { x: -8.25, z: -22.2 }, karren: { x: -7.3, z: -27.4 }, platte: { x: -8.62, z: -16.9 },
  prellbock: -4.6,
  lok: { gleis: 1, front: -51.56, laenge: 17.5 },   // steht hinter dem Wagen, Schornstein nach draußen
  // Wartehalle hinter der Kopfwand; Fenster links zur Sonne
  warte: { x0: -9, x1: 1.2, z0: 0.8, z1: 17.8, wand: 5.2, stich: 2.1, fenster: { breite: 2.2, bruestung: 1.15, kaempfer: 3.7, mitten: [3.2, 7.2, 11.2, 15.2] }, schalter: [{ z: 4, felder: 5 }, { z: 13.4, felder: 2 }], bankTiefe: 0.5,
    baenke: [{ x: -3.7, z: 6.2 }, { x: -3.9, z: 10.6 }, { x: -6.9, z: 16.9, quer: true }], leuchter: { x: -2.3, z: 13.2 }, schirm: { x: -5.7, z: 12.9 }, koffer: [[-8.2, 0, 13.1, 0.3, 0.8, 0.52, 0.24, 1], [-7.75, 0, 13.75, 0.9, 0.78, 0.2, 0.5, 0], [-0.5, 0, 12.3, -0.5, 0.76, 0.2, 0.5, 0], [-0.35, 0, 11.7, 0.2, 0.62, 0.46, 0.2, 1], [-8.35, 0, 5.3, 1.4, 0.7, 0.2, 0.46, 0], [-8.35, 0.2, 5.32, 1.7, 0.6, 0.18, 0.4, 0]] },
  sonne: { x: -0.80, y: 0.42, z: -0.43 },   // Richtung ZUR Sonne: links, tief, etwas voraus
  start: { x: -1.7, z: -7.2, gier: -0.05, nick: -0.02 },
  auge: 1.7, augeGeduckt: 1.0, radius: 0.3, stufe: 0.65,
};

export function bodenhoehe(x, z) {
  if (z > M.querbahnsteig || x <= M.kante.links || x >= M.kante.rechts) return z < M.bahnsteigEnde ? M.gleis.schotter : 0;
  return M.gleis.schotter;
}

// Punkt auf der Gewölbelinie; t = 0 links, PI rechts; ab = Abstand nach innen
export function gewoelbePunkt(t, ab = 0) {
  const g = M.gewoelbe;
  return [g.mitte - (g.halb - ab) * Math.cos(t), g.fuss + (g.stich - ab) * Math.sin(t)];
}
export const gewoelbeHoehe = (x, ab = 0) => {
  const g = M.gewoelbe, u = (x - g.mitte) / (g.halb - ab);
  return Math.abs(u) >= 1 ? g.fuss : g.fuss + (g.stich - ab) * Math.sqrt(1 - u * u);
};

export function hindernisse() {
  const l = [];
  const kreis = (name, x, z, r, y0, y1) => l.push({ name, typ: 'kreis', x, z, r, y0, y1 });
  const kasten = (name, x0, x1, z0, z1, y0, y1) => l.push({ name, typ: 'kasten', x0, x1, z0, z1, y0, y1 });
  for (let i = 1; i <= M.joche; i++) for (const x of [M.saeuleL, M.saeuleR]) kreis('Säule', x, -i * M.joch, M.saeuleSockel, -1, 7);
  for (const b of M.baenke) kasten('Bank', b.x - 0.35, b.x + 0.35, b.z - 0.95, b.z + 0.95, 0, 0.9);
  kreis('Gepäckkarren', M.kofferkarren.x, M.kofferkarren.z, 0.85, 0, 1.1); kreis('Koffer', M.koffer.x, M.koffer.z, 0.42, 0, 0.6);
  for (const b of M.birken) kreis('Birke', b.x, b.z, 0.07, -1, 3);
  kasten('Kisten', M.kisten.x - 0.5, M.kisten.x + 0.5, M.kisten.z - 0.75, M.kisten.z + 0.75, 0, 0.9); kasten('Gepäckkarren', M.karren.x - 0.5, M.karren.x + 0.5, M.karren.z - 1, M.karren.z + 1, 0, 1); kasten('Steinplatte', -9, M.platte.x + 0.25, M.platte.z - 0.6, M.platte.z + 0.6, 0, 1.5);
  const l2 = M.lok, lx = M.gleis.mitten[l2.gleis]; kasten('Dampflok', lx - 1.5, lx + 1.5, l2.front - 0.05, l2.front + l2.laenge + 0.3, -0.6, 3.9);
  const a = M.warte, t = M.tuer, tl = t.x - t.breite / 2, tr = t.x + t.breite / 2;   // Kopfwand mit offener Tür, dahinter die Wartehalle
  kasten('Wand', -12, tl, -0.05, a.z0 + 0.06, -1, 9); kasten('Wand', tr, 20, -0.05, a.z0 + 0.06, -1, 9); kasten('Tür', tl - 0.1, tl + 0.06, a.z0, a.z0 + 1.15, 0, 3); kasten('Tür', tr - 0.06, tr + 0.1, a.z0, a.z0 + 1.15, 0, 3);
  kasten('Wand', a.x1 - 0.06, 20, a.z0, 25, -1, 9); kasten('Wand', -12, 20, a.z1 - 0.06, 25, -1, 9);
  for (const s of a.schalter) kasten('Schalter', a.x1 - 1.35, 20, s.z - 0.1, s.z + s.felder * 1.3 + 0.1, 0, 3);
  for (const b of a.baenke) b.quer ? kasten('Bank', b.x - 1.3, b.x + 1.3, b.z - 0.52, b.z + 0.52, 0, 1.2) : kasten('Bank', b.x - 0.52, b.x + 0.52, b.z - 1.3, b.z + 1.3, 0, 1.2);
  kreis('Kronleuchter', a.leuchter.x, a.leuchter.z, 0.55, 0, 0.8); kreis('Schirm', a.schirm.x, a.schirm.z, 0.4, 0, 0.7); for (const k of a.koffer) if (!k[1]) kreis('Koffer', k[0], k[2], 0.36, 0, 0.6);
  for (const z of a.fenster.mitten) kasten('Heizkörper', -10, a.x0 + 0.3, z - 0.75, z + 0.75, 0, 1);
  const w = M.wagen, wx = M.gleis.mitten[w.gleis];
  kasten('Wagen', wx - w.breite / 2, wx + w.breite / 2, w.vorn - w.laenge - 0.6, w.vorn + 0.6, -0.6, w.dach);
  for (const g of M.gleis.mitten) kasten('Prellbock', g - 1.2, g + 1.2, M.prellbock - 0.35, M.prellbock + 0.35, -0.6, 0.7);
  return l;
}

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rauschen(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
// Dachfelder, die fehlen (Seite 0 links / 1 rechts, Feld quer, Feld längs)
export const dachLoch = (seite, quer, laengs) => rauschen(quer * 0.55 + seite * 40, laengs * 0.42 + 7) > 0.79;
export const TEICH = { x: 3.9, z: -58.5, bx: 2.5, bz: 7.5 };   // flache Senke im Gleisbett vor der Lok, dort steht Wasser
const senke = (x, z) => { const d = 1 - Math.hypot((x - TEICH.x) / TEICH.bx, (z - TEICH.z) / TEICH.bz) + (rauschen(x * 1.1 + 5, z * 0.7) - 0.5) * 0.5; return Math.max(0, Math.min(1, d * 2.4)) * 0.085; };
export const schotterHoehe = (x, z) => M.gleis.schotter - senke(x, z) + (rauschen(x * 0.9 + 9, z * 0.45) - 0.5) * 0.16 + (rauschen(x * 6, z * 6) - 0.5) * 0.035;
