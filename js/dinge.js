// Wagen, Uhr, Bänke, Koffer, Bahnsteigdächer und Bäume draußen. Im Rohbau noch einfache Formen.
import * as THREE from 'three';
import { M, zufall } from './masse.js';
import { schuttBauen } from './schutt.js';
import { lokBauen } from './lok.js';
import { wartehalleBauen, kofferZu } from './wartehalle.js';
import { feinheitenBauen } from './feinheiten.js';

function wagen(bau) {
  const w = M.wagen, x = M.gleis.mitten[w.gleis], hb = w.breite / 2, z0 = w.vorn, L = w.laenge, zm = z0 - L / 2;
  const seite = new THREE.Shape([[0, w.boden - 0.18], [L, w.boden - 0.18], [L, w.wand], [0, w.wand]].map(p => new THREE.Vector2(...p)));
  const loch = (a, b, u, o) => { const r = 0.07, p = new THREE.Path(); p.moveTo(a + r, u); p.lineTo(b - r, u); p.quadraticCurveTo(b, u, b, u + r); p.lineTo(b, o - r); p.quadraticCurveTo(b, o, b - r, o); p.lineTo(a + r, o); p.quadraticCurveTo(a, o, a, o - r); p.lineTo(a, u + r); p.quadraticCurveTo(a, u, a + r, u); p.closePath(); return p; };
  const fenster = [], unten = w.boden + 0.85, oben = w.boden + 1.85;
  for (let i = 0; i < 9; i++) { const a = 2.35 + i * 1.72; fenster.push([a, a + 1.15]); }
  const tueren = [[0.62, 1.32], [L - 1.32, L - 0.62]];
  for (const f of fenster) seite.holes.push(loch(f[0], f[1], unten, oben));
  for (const t of tueren) seite.holes.push(loch(t[0] + 0.12, t[1] - 0.12, unten, oben));
  for (const s of [-1, 1]) {
    const px = s < 0 ? x - hb : x + hb - 0.05;
    bau.extrudiert('wagen', seite, 0.05, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(px, 0, z0));
    const a = x + s * (hb + 0.012);
    for (const y of [unten - 0.1, w.boden - 0.05, oben + 0.12]) bau.box('wagen', a, y, zm, 0.03, 0.045, L);
    for (const f of fenster) { const z = z0 - (f[0] + f[1]) / 2; bau.box('wagen', a, (unten + oben) / 2 + 0.2, z, 0.04, 0.035, 1.15); if ((f[0] * 7 | 0) % 3) bau.box('glas', a - s * 0.03, (unten + oben) / 2, z, 0.008, 1, 1.15); }
    for (const t of tueren) { for (const q of t) bau.box('gummi', a, w.boden + 1.02, z0 - q, 0.012, 2.05, 0.018); for (const q of [t[0] - 0.12, t[1] + 0.12]) bau.rohr('eisen', [a + s * 0.05, w.boden + 0.15, z0 - q], [a + s * 0.05, w.boden + 1.25, z0 - q], 0.016);
      for (let k = 0; k < 3; k++) bau.box('eisen', x + s * (hb - 0.02), w.boden - 0.32 - k * 0.3, z0 - (t[0] + t[1]) / 2, 0.3, 0.035, 0.75); }
  }
  bau.box('schwelle', x, w.boden - 0.06, zm, w.breite - 0.1, 0.1, L - 0.05); bau.box('eisen', x, w.boden - 0.26, zm, w.breite - 0.5, 0.3, L - 0.3);
  // Dach als gewölbte Schale
  const h = w.dach - w.wand, dach = new THREE.Shape(), innen = [];
  for (let k = 0; k <= 24; k++) { const t = Math.PI * k / 24, c = Math.cos(t), s = Math.sin(t) ** 0.8, p = [(hb + 0.06) * c, h * s]; k ? dach.lineTo(...p) : dach.moveTo(...p); innen.push([(hb - 0.02) * c, (h - 0.06) * s]); }
  for (const p of innen.reverse()) dach.lineTo(...p);
  bau.extrudiert('wagendach', dach, L + 0.2, new THREE.Matrix4().makeTranslation(x, w.wand, z0 - L - 0.1));
  for (let i = 0; i < 6; i++) bau.rohr('wagendach', [x, w.dach - 0.03, z0 - 2.4 - i * 3], [x, w.dach + 0.16, z0 - 2.4 - i * 3], 0.16, 0.12);
  // Stirnseiten mit Übergang
  for (const [z, s] of [[z0, 1], [z0 - L, -1]]) {
    const f = new THREE.Shape(); f.moveTo(-hb, w.boden - 0.18); f.lineTo(hb, w.boden - 0.18); f.lineTo(hb, w.wand);
    for (let k = 1; k <= 24; k++) { const t = Math.PI * k / 24; f.lineTo(hb * Math.cos(t), w.wand + (h - 0.03) * Math.sin(t) ** 0.8); } f.closePath(); f.holes.push(loch(-0.42, 0.42, w.boden, w.boden + 2));
    bau.extrudiert('wagen', f, 0.05, new THREE.Matrix4().makeTranslation(x, 0, z - (s > 0 ? 0.05 : 0)));
    for (const q of [-0.58, 0.58]) bau.box('gummi', x + q, w.boden + 1.05, z + s * 0.16, 0.2, 2.2, 0.3);
    bau.rohr('gummi', [x - 0.68, w.boden + 2.2, z + s * 0.16], [x + 0.68, w.boden + 2.2, z + s * 0.16], 0.15); bau.box('eisen', x, w.boden - 0.02, z + s * 0.2, 1, 0.04, 0.4);
    for (const q of [-0.875, 0.875]) { bau.rohr('eisen', [x + q, 0.67, z], [x + q, 0.67, z + s * 0.5], 0.09); bau.rohr('eisen', [x + q, 0.67, z + s * 0.5], [x + q, 0.67, z + s * 0.56], 0.23, 0.23, 24); }
    bau.box('eisen', x, 0.6, z + s * 0.02, 2.7, 0.34, 0.12); bau.box('eisen', x, 0.52, z + s * 0.22, 0.12, 0.2, 0.4);
  }
  // Drehgestelle
  for (const z of [z0 - 3.2, z0 - L + 3.2]) {
    for (const d of [-1.25, 1.25]) {
      bau.rohr('schiene', [x - 0.95, 0.09, z + d], [x + 0.95, 0.09, z + d], 0.07);
      for (const s of [-1, 1]) { bau.rohr('schiene', [x + s * 0.7, 0.09, z + d], [x + s * 0.83, 0.09, z + d], 0.47, 0.47, 28); bau.rohr('eisen', [x + s * 0.68, 0.09, z + d], [x + s * 0.7, 0.09, z + d], 0.51, 0.51, 28); bau.box('eisen', x + s * 1.02, 0.09, z + d, 0.2, 0.26, 0.3); for (const f of [-0.3, 0.3]) bau.rohr('eisen', [x + s * 1.02, 0.0, z + d + f], [x + s * 1.02, 0.36, z + d + f], 0.075); }
    }
    for (const s of [-1, 1]) bau.box('eisen', x + s * 1.02, 0.38, z, 0.12, 0.2, 3.4); bau.box('eisen', x, 0.4, z, 2, 0.22, 0.5);
  }
  for (const s of [-1, 1]) bau.box('eisen', x + s * 0.85, 0.25, zm + s * 1.4, 0.7, 0.55, 2.2);
}

// Wagen von innen: Bänke, Wände mit Fensterlöchern, Decke, Gepäcknetze; dazu Halter für die Trittstufen und Griffe
function wagenInnen(bau) {
  const w = M.wagen, x = M.gleis.mitten[w.gleis], hb = w.breite / 2, z0 = w.vorn, L = w.laenge, b = w.boden, zm = z0 - L / 2, rz = zufall(31), h = w.dach - w.wand;
  const wand = new THREE.Shape([[0.1, b], [L - 0.1, b], [L - 0.1, w.wand - 0.02], [0.1, w.wand - 0.02]].map(p => new THREE.Vector2(...p))), loch = (a, c) => { const p = new THREE.Path(); p.moveTo(a, b + 0.85); p.lineTo(c, b + 0.85); p.lineTo(c, b + 1.85); p.lineTo(a, b + 1.85); p.closePath(); wand.holes.push(p); };
  for (let i = 0; i < 9; i++) loch(2.35 + i * 1.72, 3.5 + i * 1.72); loch(0.74, 1.2); loch(L - 1.2, L - 0.74);
  for (const s of [-1, 1]) { bau.extrudiert('innen', wand, 0.02, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(x + s * (hb - 0.075) - 0.01, 0, z0)); bau.box('eisen', x + s * (hb - 0.32), b + 1.98, zm, 0.025, 0.025, L - 3.6); bau.box('eisen', x + s * (hb - 0.12), b + 1.94, zm, 0.02, 0.02, L - 3.6); for (let k = 0; k < 34; k++) bau.stab('eisen', [x + s * (hb - 0.1), b + 1.94, z0 - 2 - k * 0.48], [x + s * (hb - 0.33), b + 1.98, z0 - 2 - k * 0.48], 0.012, 0.012); }
  bau.box('innen', x, b + 0.006, zm, w.breite - 0.16, 0.012, L - 0.2);
  for (let k = 0; k < 10; k++) { const a = Math.PI * k / 10, c = Math.PI * (k + 1) / 10, P = t => [x + (hb - 0.09) * Math.cos(t), w.wand - 0.03 + (h - 0.12) * Math.sin(t) ** 0.8]; const A = P(a), B = P(c); bau.stab('innen', [A[0], A[1], zm], [B[0], B[1], zm], L - 0.2, 0.012, new THREE.Vector3(-(A[1] - w.wand + 0.8) * 0 + (A[0] + B[0]) / 2 - x, 1, 0)); }
  for (let i = 0; i <= 9; i++) for (const s of [-1, 1]) {   // Doppelbänke zwischen den Fenstern
    const z = z0 - 2.35 - i * 1.72 + 0.285, m = x + s * 0.86, br = 1.0, schief = (rz() - 0.5) * 0.05; bau.box('innen', m, b + 0.62, z, br, 1.2, 0.05, schief, 0, 0); for (const q of [-1, 1]) { if (rz() < 0.12) continue; bau.box('polster', m, b + 0.42, z + q * 0.27, br - 0.04, 0.12, 0.46, (rz() - 0.5) * 0.1, 0, (rz() - 0.5) * 0.05); bau.box('polster', m, b + 0.82, z + q * 0.065, br - 0.08, 0.62, 0.07, q * -0.08, 0, 0); bau.box('innen', m + s * -0.47, b + 0.2, z + q * 0.27, 0.04, 0.4, 0.42); }
  }
  for (const z of [z0 - 1.72, z0 - L + 1.72]) for (const s of [-1, 1]) bau.box('innen', x + s * 0.9, b + 1.05, z, 0.96, 2.1, 0.035);
  for (const s of [-1, 1]) for (const t of [0.97, L - 0.97]) { for (const q of [-0.34, 0.34]) bau.stab('eisen', [x + s * (hb - 0.1), b - 0.1, z0 - t + q], [x + s * (hb + 0.02), b - 0.96, z0 - t + q], 0.02, 0.05); bau.box('eisen', x + s * (hb + 0.03), b + 0.98, z0 - t + 0.27, 0.04, 0.025, 0.13); }
}

function uhr(bau) {
  const u = M.uhr; bau.stab('eisen', [M.saeuleL, u.y + 0.95, u.z], [u.x + 0.2, u.y + 0.95, u.z], 0.05, 0.07); bau.stab('eisen', [M.saeuleL, u.y + 0.35, u.z], [u.x - 0.1, u.y + 0.93, u.z], 0.035, 0.05);
  bau.rohr('eisen', [u.x, u.y + 0.5, u.z], [u.x, u.y + 0.95, u.z], 0.03); bau.rohr('eisen', [u.x, u.y, u.z - 0.1], [u.x, u.y, u.z + 0.1], u.r + 0.06, u.r + 0.06, 40);
  for (const s of [-1, 1]) {
    bau.rohr('zifferblatt', [u.x, u.y, u.z + s * 0.1], [u.x, u.y, u.z + s * 0.106], u.r, u.r, 40); const z = u.z + s * 0.112;
    for (let k = 0; k < 60; k++) { const a = Math.PI * k / 30, gross = k % 5 === 0, r0 = gross ? 0.36 : 0.43, si = Math.sin(a), co = Math.cos(a); bau.stab('gummi', [u.x + si * r0, u.y + co * r0, z], [u.x + si * 0.465, u.y + co * 0.465, z], gross ? 0.028 : 0.008, 0.004, new THREE.Vector3(0, 0, 1)); }
    for (const [a, l, b] of [[s * -0.96, 0.25, 0.035], [s * 1.0, 0.38, 0.024]]) bau.stab('gummi', [u.x - Math.sin(a) * 0.07, u.y - Math.cos(a) * 0.07, z + s * 0.006], [u.x + Math.sin(a) * l, u.y + Math.cos(a) * l, z + s * 0.006], b, 0.005, new THREE.Vector3(0, 0, 1));
  }
}

function bank(bau, b) {
  const s = b.x < 5 ? 1 : -1;   // Blick zum Gleis
  const X = d => b.x + s * d;
  for (const z of [b.z - 0.7, b.z, b.z + 0.7]) { bau.stab('eisen', [X(0.27), 0.02, z], [X(0.2), 0.42, z], 0.05, 0.05); bau.stab('eisen', [X(-0.3), 0.02, z], [X(-0.16), 0.42, z], 0.05, 0.05); bau.stab('eisen', [X(-0.2), 0.4, z], [X(0.26), 0.43, z], 0.05, 0.05); bau.stab('eisen', [X(-0.2), 0.4, z], [X(-0.33), 0.88, z], 0.05, 0.04); }
  for (let k = 0; k < 7; k++) bau.box('holz', X(-0.15 + k * 0.066), 0.455 - 0.018 * Math.sin(k), b.z, 0.052, 0.028, 1.84);
  for (let k = 0; k < 6; k++) bau.box('holz', X(-0.215 - k * 0.022), 0.52 + k * 0.068, b.z, 0.028, 0.052, 1.84);
}

function koffer(bau) {
  const k = M.koffer, m = new THREE.Matrix4().makeRotationY(k.dreh).setPosition(k.x, 0, k.z), B = 0.72, T = 0.44, H = 0.17;
  const teil = (mat, x, y, z, a, b, c, rx = 0) => bau.dazu(mat, new THREE.BoxGeometry(a, b, c), new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, z)));
  teil('leder', 0, 0.012, 0, B, 0.02, T); for (const s of [-1, 1]) { teil('leder', 0, H / 2, s * T / 2, B, H, 0.012); teil('leder', s * B / 2, H / 2, 0, 0.012, H, T); }
  const w = -0.2, dz = -T / 2, o = (y, z) => [H + y * Math.cos(w) - z * Math.sin(w), dz + y * Math.sin(w) + z * Math.cos(w)];   // offener Deckel
  let p = o(T / 2, -0.12); teil('leder', 0, p[0], p[1], B, T, 0.02, w); for (const y of [0, T]) { p = o(y, -0.06); teil('leder', 0, p[0], p[1], B, 0.012, 0.12, w); } for (const s of [-1, 1]) { p = o(T / 2, -0.06); teil('leder', s * B / 2, p[0], p[1], 0.012, T, 0.12, w); }
  p = o(T / 2, -0.022); teil('polster', 0, p[0], p[1], B - 0.03, T - 0.03, 0.006, w); teil('polster', 0, 0.026, 0, B - 0.03, 0.006, T - 0.03);   // Futter
  for (const s of [-1, 1]) { teil('holz', s * 0.2, H / 2, T / 2 + 0.009, 0.035, H + 0.004, 0.008); teil('eisen', s * 0.2, H - 0.02, T / 2 + 0.016, 0.045, 0.05, 0.008); for (const q of [-1, 1]) teil('eisen', s * (B / 2 - 0.012), H / 2, q * (T / 2 - 0.012), 0.045, H + 0.008, 0.045); }
  teil('eisen', 0, 0.1, T / 2 + 0.03, 0.17, 0.022, 0.02);
  // Deckel außen: Holzleisten, Lederkanten, Messingecken
  for (const s of [-1, 1]) { p = o(T / 2, -0.135); teil('holz', s * 0.2, p[0], p[1], 0.036, T + 0.01, 0.011, w); for (const y of [0.035, T - 0.035]) { p = o(y, -0.143); teil('messing', s * 0.2, p[0], p[1], 0.012, 0.012, 0.006, w); } p = o(T / 2, -0.133); teil('leder', s * (B / 2 - 0.02), p[0], p[1], 0.045, T + 0.006, 0.006, w); for (const y of [0.018, T - 0.018]) { p = o(y, -0.112); teil('messing', s * (B / 2 - 0.018), p[0], p[1], 0.046, 0.046, 0.05, w); } }
  for (const y of [0.02, T - 0.02]) { p = o(y, -0.133); teil('leder', 0, p[0], p[1], B, 0.045, 0.006, w); }
}

function draussen(bau) {
  const rz = zufall(77);
  for (const x of [-5, 12.8]) for (const z of [-68, -74, -80]) { bau.rohr('eisen', [x, 0, z], [x, 3.4, z], 0.1); if (z === -74) { bau.box('blech', x, 3.55, z, 5.2, 0.12, 17, 0, 0, x < 0 ? 0.05 : -0.05); bau.box('schwelle', x, 3.36, z, 0.2, 0.2, 16); } }
  const baum = (x, z, h) => {
    const y = -0.7; bau.rohr('stamm', [x, y, z], [x + rz() * 0.4, y + h * 0.6, z], 0.05 + h * 0.012, 0.05, 7);
    for (let k = 0; k < 7; k++) { const gr = h * (0.13 + rz() * 0.1), g = new THREE.IcosahedronGeometry(gr, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.8 + 0.4 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 11 + p.getZ(i) * 5 + k)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.8, p.getZ(i) * f); } g.computeVertexNormals(); const kx = x + (rz() - 0.5) * h * 0.5, ky = y + h * (0.45 + rz() * 0.5), kz = z + (rz() - 0.5) * h * 0.5; bau.kronen.push([kx, ky, kz, gr]); bau.dazu('laub', g, new THREE.Matrix4().makeTranslation(kx, ky, kz)); }
  };
  for (let i = 0; i < 26; i++) baum(-15 - rz() * 9, 6 - i * 3.4 - rz() * 2, 2.6 + rz() * 2.4);        // niedrig vor den Fenstern, sonst kommt keine Sonne herein
  for (let i = 0; i < 14; i++) baum(-34 - rz() * 24, 4 - i * 8 - rz() * 5, 7 + rz() * 4);
  for (let i = 0; i < 22; i++) baum(23 + rz() * 16, 4 - i * 4.4, 6 + rz() * 6);
  for (let i = 0; i < 60; i++) { const s = rz() < 0.5 ? -1 : 1; baum(3.9 + s * (10 + rz() * 30), -92 - rz() * 120, 5 + rz() * 8); }
  for (const z of [-78, -112]) { bau.rohr('eisen', [9.9 - (z < -100 ? 6 : 0), -0.6, z], [9.9 - (z < -100 ? 6 : 0), 5.6, z], 0.07); bau.box('gummi', 9.9 - (z < -100 ? 6 : 0), 5.2, z, 0.5, 1.1, 0.3); }
}

function karren(bau) {   // Gepäckkarren mit drei Koffern
  const k = M.kofferkarren, m = new THREE.Matrix4().makeRotationY(k.dreh).setPosition(k.x, 0, k.z), P = (...p) => new THREE.Vector3(...p).applyMatrix4(m).toArray(), c = Math.cos(k.dreh), s = Math.sin(k.dreh);
  for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(1.45, 0.035, 0.105); bau.kasten('holz', g, [1.45, 0.035, 0.105], new THREE.Matrix4().makeTranslation(0, 0.32, (i - 2.5) * 0.115).premultiply(m)); }
  for (const z of [-0.3, 0.3]) { bau.stab('eisen', P(-0.74, 0.28, z), P(0.74, 0.28, z), 0.045, 0.05); bau.rohr('eisen', P(-0.72, 0.28, z), P(-0.86, 1.02, z), 0.018, 0.018, 8); bau.rohr('eisen', P(-0.86, 1.02, z), P(-0.93, 1.08, z * 0.85), 0.018, 0.018, 8); }
  bau.rohr('eisen', P(-0.93, 1.08, -0.255), P(-0.93, 1.08, 0.255), 0.018, 0.018, 8); bau.rohr('eisen', P(-0.79, 0.65, -0.3), P(-0.79, 0.65, 0.3), 0.014, 0.014, 8);
  for (const x of [-0.5, 0.5]) { bau.rohr('eisen', P(x, 0.12, -0.33), P(x, 0.12, 0.33), 0.014, 0.014, 8); for (const z of [-0.27, 0.27]) { bau.rohr('gummi', P(x, 0.12, z - 0.02), P(x, 0.12, z + 0.02), 0.12, 0.12, 24); bau.rohr('eisen', P(x, 0.12, z - 0.028), P(x, 0.12, z + 0.028), 0.075, 0.075, 18); bau.stab('eisen', P(x, 0.12, z), P(x, 0.27, z), 0.03, 0.05, new THREE.Vector3(0, 0, 1)); } }
  const o = (x, y, z, d, ...r) => { const [a, , b] = P(x, 0, z); kofferZu(bau, [a, y, b, k.dreh + d, ...r]); }; o(0.22, 0.34, 0, 0.06, 0.82, 0.21, 0.5, 0); o(0.24, 0.56, 0.02, -0.12, 0.7, 0.18, 0.44, 0); o(-0.42, 0.34, 0, 1.5, 0.6, 0.46, 0.2, 1);
}
export function dingeBauen(bau) { bau.kronen = []; wagen(bau); wagenInnen(bau); schuttBauen(bau); uhr(bau); for (const b of M.baenke) bank(bau, b); koffer(bau); draussen(bau); karren(bau); lokBauen(bau); wartehalleBauen(bau); feinheitenBauen(bau); }
