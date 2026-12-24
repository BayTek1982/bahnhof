// Die alte Wartehalle hinter der Kopfwand: Tonnengewölbe mit Loch, Fahrkartenschalter, Wandbild, Uhr, Bänke, Kronleuchter, roter Schirm.
import * as THREE from 'three';
import { M, zufall, rauschen } from './masse.js';
import { bogenOeffnung, sprossen, fachwerkbogen } from './halle.js';
import { bruchstuecke } from './schutt.js';

const V = (...a) => new THREE.Vector3(...a), W = M.warte, xm = (W.x0 + W.x1) / 2, H = (W.x1 - W.x0) / 2, NA = 18, NZ = 17;
export const wartePunkt = (t, ab = 0) => [xm - (H - ab) * Math.cos(t), W.wand + (W.stich - ab) * Math.sin(t)];   // Gewölbelinie, t = 0 links
export const warteLoch = (i, j) => { const a = (i + 0.5 - 7.2) / 4.3, b = (j + 0.5 - 8.4) / 3.0, c = (i + 0.5 - 4) / 2, d = (j + 0.5 - 14.6) / 1.5; return Math.min(Math.hypot(a, b), Math.hypot(c, d)) + (rauschen(i * 0.9 + 3, j * 0.9 + 11) - 0.5) * 0.9 < 0.9; };

function mauern(bau, rz) {
  const f = W.fenster, r = f.breite / 2, L = W.z1 - W.z0, form = new THREE.Shape([[0, -0.7], [L + 0.5, -0.7], [L + 0.5, 5.6], [0, 5.6]].map(p => new THREE.Vector2(...p)));
  for (const z of f.mitten) form.holes.push(bogenOeffnung(z - W.z0, f.breite, f.bruestung, f.kaempfer));
  bau.extrudiert('putz', form, 0.6, new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(W.x0, 0, W.z0));
  bau.extrudiert('putz', new THREE.Shape([[0, -0.7], [L, -0.7], [L, 5.6], [0, 5.6]].map(p => new THREE.Vector2(...p))), 0.5, new THREE.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0)).setPosition(W.x1, 0, W.z1));
  const stirn = new THREE.Shape(); stirn.moveTo(W.x0 - 0.6, -0.7); stirn.lineTo(W.x1 + 0.5, -0.7); stirn.lineTo(W.x1 + 0.5, 5.3); for (let k = 0; k <= 30; k++) stirn.lineTo(...wartePunkt(Math.PI * (1 - k / 30), -0.12)); stirn.lineTo(W.x0 - 0.6, 5.3); stirn.closePath(); stirn.holes.push(bogenOeffnung(xm, 3, 3.05, 3.9));
  bau.extrudiert('putz', stirn, 0.5, new THREE.Matrix4().makeTranslation(0, 0, W.z1));
  sprossen(bau, (u, v) => [xm + u, v, W.z1 + 0.2], -1.5, 1.5, 3.05, u => 3.9 + Math.sqrt(Math.max(0, 2.25 - u * u)), 0.5, 0.5, V(0, 0, 1), rz, 0.25);
  bau.box('pflaster', (W.x0 + W.x1) / 2, -0.35, (0.2 + W.z1) / 2 + 0.1, W.x1 - W.x0 + 0.4, 0.7, W.z1);
  for (const z of f.mitten) {   // Fenster zur Sonne, innen Steinrahmen und Fensterbank
    const xf = W.x0 - 0.34, oben = u => f.kaempfer + Math.sqrt(Math.max(0, r * r - u * u)); sprossen(bau, (u, v) => [xf, v, z - u], -r, r, f.bruestung, oben, f.breite / 4, 0.62, V(1, 0, 0), rz, 0.3);
    bau.box('stein', W.x0 + 0.04, f.bruestung - 0.06, z, 0.5, 0.12, f.breite + 0.35);
    for (let k = 0; k < 16; k++) { const a = Math.PI * k / 16, b = Math.PI * (k + 1) / 16, R = r + 0.1, m = (a + b) / 2; bau.stab('stein', [W.x0 + 0.03, f.kaempfer + R * Math.sin(a), z - R * Math.cos(a)], [W.x0 + 0.03, f.kaempfer + R * Math.sin(b), z - R * Math.cos(b)], 0.09, 0.18, V(0, Math.sin(m), -Math.cos(m))); bau.stab('eisen', [xf, f.kaempfer + (r - 0.03) * Math.sin(a), z - (r - 0.03) * Math.cos(a)], [xf, f.kaempfer + (r - 0.03) * Math.sin(b), z - (r - 0.03) * Math.cos(b)], 0.09, 0.08, V(0, Math.sin(m), -Math.cos(m))); }
    for (const s of [-1, 1]) bau.box('stein', W.x0 + 0.03, (f.bruestung + f.kaempfer) / 2, z + s * (r + 0.1), 0.09, f.kaempfer - f.bruestung, 0.18);
    for (let k = 0; k < 12; k++) { const zz = z - 0.6 + k * 0.11; bau.box('heizung', W.x0 + 0.17, 0.52, zz, 0.11, 0.64, 0.022); for (const d of [-0.056, 0, 0.056]) bau.rohr('heizung', [W.x0 + 0.17 + d, 0.2, zz], [W.x0 + 0.17 + d, 0.84, zz], 0.021, 0.021, 10); for (const y of [0.19, 0.85]) { bau.rohr('heizung', [W.x0 + 0.105, y, zz], [W.x0 + 0.235, y, zz], 0.04, 0.04, 14); for (const e of [0.105, 0.235]) bau.dazu('heizung', new THREE.SphereGeometry(0.04, 12, 8), new THREE.Matrix4().makeTranslation(W.x0 + e, y, zz)); bau.rohr('heizung', [W.x0 + 0.17, y, zz - 0.055], [W.x0 + 0.17, y, zz + 0.055], 0.026, 0.026, 12); } } for (const s of [-0.55, 0.55]) bau.box('heizung', W.x0 + 0.17, 0.08, z + s, 0.12, 0.16, 0.05); bau.rohr('heizung', [W.x0 + 0.17, 0.2, z + 0.62], [W.x0 + 0.17, 0.0, z + 0.78], 0.02, 0.02, 8);
  }
  // Gesimse und Pfeilerköpfe
  for (const [x, s] of [[W.x0, 1], [W.x1, -1]]) { bau.box('stein', x + s * 0.09, 5.12, (W.z0 + W.z1) / 2, 0.18, 0.16, L); bau.box('stein', x + s * 0.05, 4.98, (W.z0 + W.z1) / 2, 0.1, 0.12, L); }
  for (const [z, s] of [[W.z0, 1], [W.z1, -1]]) { bau.box('stein', xm, 5.12, z + s * 0.07, 2 * H, 0.16, 0.14); }
}

function gewoelbe(bau, rz) {
  const dz = (W.z1 - W.z0) / NZ;
  for (let i = 0; i < NA; i++) for (let j = 0; j < NZ; j++) {
    const a = Math.PI * i / NA, b = Math.PI * (i + 1) / NA, A = wartePunkt(a, -0.09), B = wartePunkt(b, -0.09), z = W.z0 + (j + 0.5) * dz, len = Math.hypot(B[0] - A[0], B[1] - A[1]), w = Math.atan2(B[1] - A[1], B[0] - A[0]);
    if (!warteLoch(i, j)) { const g = bau.box('decke', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z, len + 0.04, 0.18, dz, 0, 0, w), p = g.attributes.position, t = g.attributes.uv; for (let k = 0; k < p.count; k++) t.setXY(k, Math.acos(Math.max(-1, Math.min(1, -(p.getX(k) - xm) / (H + 0.2)))) * 3.9, p.getZ(k)); continue; }
    // Im Loch: Latten und Sparren, viele abgebrochen, dazwischen Himmel
    for (let k = 0; k < 6; k++) { if (rz() < 0.62) continue; const t = a + (b - a) * (k + 0.5) / 6, P = wartePunkt(t, -0.1 - rz() * 0.05), kurz = rz() < 0.5 ? rz() * 0.7 : 0; bau.stab('holz', [P[0], P[1], z - dz / 2 + (rz() < 0.5 ? kurz : 0)], [P[0], P[1] - kurz * 0.12, z + dz / 2 - (kurz ? kurz * 0.5 : 0)], 0.05, 0.022, V(-Math.cos(t), Math.sin(t), 0)); }
    if (rz() < 0.7) bau.stab('schwelle', [...wartePunkt(a, -0.18), z - dz * 0.3], [...wartePunkt(b, -0.18), z - dz * 0.3], 0.09, 0.12);
  }
  for (const z of [W.z0 + 0.16, 5.05, 9.3, 13.55, W.z1 - 0.16]) { fachwerkbogen(bau, (k, g) => [...wartePunkt(Math.PI * k / 26, g ? 0.4 : 0.05), z], 26, 0.05, V(0, 0, 1)); for (const [x, s] of [[W.x0, 1], [W.x1, -1]]) { bau.box('stein', x + s * 0.2, 4.72, z, 0.4, 0.42, 0.34); bau.box('stein', x + s * 0.12, 4.38, z, 0.24, 0.3, 0.26); bau.box('stein', x + s * 0.24, 4.97, z, 0.48, 0.1, 0.42); } }
  bau.drehkoerper('stein', [[0, -0.16], [0.1, -0.15], [0.14, -0.08], [0.3, -0.07], [0.34, -0.03], [0.55, -0.03], [0.6, 0.02], [0.6, 0.06]].reverse(), xm, W.wand + W.stich - 0.03, 3.6, 32);
}

// Holzarbeiten in einer Wandebene: o = Ecke unten, d = Richtung entlang der Wand, n = in den Raum
const ebene = (bau, o, d, n) => (mat, u, y, t, b, h, tiefe) => { const x = o[0] + d[0] * u + n[0] * t, z = o[2] + d[2] * u + n[2] * t; return d[0] ? bau.box(mat, x, o[1] + y, z, b, h, tiefe) : bau.box(mat, x, o[1] + y, z, tiefe, h, b); };
function taefelung(bau, o, d, n, laenge) {
  const k = ebene(bau, o, d, n), felder = Math.max(1, Math.round(laenge / 0.72)), b = laenge / felder;
  k('moebel', laenge / 2, 0.53, 0.015, laenge, 1.06, 0.03); k('moebel', laenge / 2, 0.09, 0.03, laenge, 0.18, 0.06); k('moebel', laenge / 2, 1.08, 0.045, laenge, 0.06, 0.09); k('moebel', laenge / 2, 1.0, 0.03, laenge, 0.07, 0.055);
  for (let i = 0; i <= felder; i++) k('moebel', Math.min(laenge - 0.04, Math.max(0.04, i * b)), 0.57, 0.035, 0.08, 0.8, 0.03); for (let i = 0; i < felder; i++) k('moebel', (i + 0.5) * b, 0.57, 0.034, b - 0.24, 0.6, 0.022);
}
function tuerblatt(bau, b, h, m) { const t = (x, y, z, a, c, e, mat = 'moebel') => { const g = new THREE.BoxGeometry(a, c, e); bau.kasten(mat, g, [a, c, e], new THREE.Matrix4().makeTranslation(x, y, z).premultiply(m)); }; t(b / 2, h / 2, 0, b, h, 0.045); for (const s of [-1, 1]) { for (const x of [0.07, b - 0.07]) t(x, h / 2, s * 0.03, 0.13, h, 0.02); for (const y of [0.12, 0.95, h - 0.09]) t(b / 2, y, s * 0.03, b, y < 0.5 ? 0.24 : 0.16, 0.02); t(b / 2, 0.55, s * 0.028, b - 0.4, 0.48, 0.018); t(b - 0.08, 1.05, s * 0.055, 0.035, 0.16, 0.03, 'messing'); } }

function ausbau(bau, rz) {
  const f = W.fenster, t = M.tuer, tl = t.x - t.breite / 2, tr = t.x + t.breite / 2;
  let z = W.z0; for (const m of [...f.mitten, null]) { const e = m === null ? W.z1 : m - 0.72; if (e - z > 0.3) taefelung(bau, [W.x0, 0, z], [0, 0, 1], [1, 0, 0], e - z); z = m === null ? z : m + 0.72; }
  taefelung(bau, [W.x0, 0, W.z0], [1, 0, 0], [0, 0, 1], tl - 0.22 - W.x0); taefelung(bau, [tr + 0.22, 0, W.z0], [1, 0, 0], [0, 0, 1], -2.1 - tr - 0.22); taefelung(bau, [-0.1, 0, W.z0], [1, 0, 0], [0, 0, 1], W.x1 + 0.1);
  taefelung(bau, [W.x0, 0, W.z1], [1, 0, 0], [0, 0, -1], xm - 1.3 - W.x0); taefelung(bau, [xm + 1.3, 0, W.z1], [1, 0, 0], [0, 0, -1], W.x1 - xm - 1.3);
  let a = W.z0; for (const s of [...W.schalter, null]) { const e = s ? s.z : W.z1; if (e - a > 0.3) taefelung(bau, [W.x1, 0, a], [0, 0, 1], [-1, 0, 0], e - a); if (s) a = s.z + s.felder * 1.3; }
  // Durchgang zum Bahnsteig: Steinrahmen, zwei offene Flügel
  for (const x of [tl - 0.11, tr + 0.11]) { bau.box('stein', x, t.hoehe / 2, W.z0 + 0.05, 0.22, t.hoehe, 0.1); bau.box('stein', x, 0.2, W.z0 + 0.07, 0.27, 0.4, 0.14); bau.box('stein', x, t.hoehe, W.z0 + 0.07, 0.3, 0.12, 0.14); }
  for (let k = 0; k < 16; k++) { const A = Math.PI * k / 16, B = Math.PI * (k + 1) / 16, R = t.breite / 2 + 0.11, m = (A + B) / 2; bau.stab('stein', [t.x - R * Math.cos(A), t.hoehe + R * Math.sin(A), W.z0 + 0.05], [t.x - R * Math.cos(B), t.hoehe + R * Math.sin(B), W.z0 + 0.05], 0.1, 0.22, V(-Math.cos(m), Math.sin(m), 0)); } bau.box('stein', t.x, t.hoehe + t.breite / 2 + 0.14, W.z0 + 0.08, 0.26, 0.42, 0.18);
  tuerblatt(bau, t.breite / 2 - 0.05, t.hoehe - 0.03, new THREE.Matrix4().makeRotationY(-Math.PI / 2 - 0.05).setPosition(tl + 0.03, 0.015, W.z0 + 0.02)); tuerblatt(bau, t.breite / 2 - 0.05, t.hoehe - 0.03, new THREE.Matrix4().makeRotationY(-Math.PI / 2 + 0.06).setPosition(tr - 0.03, 0.015, W.z0 + 0.02));
  // geschlossene Türen: rechts neben der Uhr und der vernagelte Haupteingang
  const rahmen = (x, zz, s, b, h) => { for (const q of [-1, 1]) bau.box('stein', x + q * (b / 2 + 0.09), h / 2, zz + s * 0.05, 0.18, h, 0.1); bau.box('stein', x, h + 0.1, zz + s * 0.06, b + 0.42, 0.2, 0.12); bau.box('stein', x, h + 0.24, zz + s * 0.1, b + 0.56, 0.08, 0.2); };
  rahmen(-1.1, W.z0, 1, 1.1, 2.25); tuerblatt(bau, 1.1, 2.25, new THREE.Matrix4().makeTranslation(-1.65, 0, W.z0 + 0.03));
  rahmen(xm, W.z1, -1, 2.2, 2.6); for (const q of [-1.1, 0]) tuerblatt(bau, 1.09, 2.6, new THREE.Matrix4().makeTranslation(xm + q, 0, W.z1 - 0.03)); for (const [y, w, l] of [[0.7, 0.12, 2.7], [1.35, -0.16, 2.8], [1.95, 0.07, 2.6]]) bau.box('holz', xm, y, W.z1 - 0.12, l, 0.17, 0.03, 0, 0, w);
}

function schalter(bau, z0, felder, rz) {   // Fahrkartenschalter: Tresen, Glas, Messinggitter, Gesims
  const b = 1.3, L = felder * b, T = 1.2, x = W.x1, k = ebene(bau, [x, 0, z0], [0, 0, 1], [-1, 0, 0]), vorn = T;
  k('moebel', L / 2, 0.5, T - 0.03, L, 1.0, 0.05); k('moebel', L / 2, 0.08, T, L + 0.06, 0.16, 0.08); k('moebel', L / 2, 1.04, T - 0.28, L + 0.12, 0.06, 0.8); k('moebel', L / 2, 0.97, T + 0.02, L + 0.06, 0.07, 0.08);
  k('moebel', L / 2, 2.62, T - 0.05, L, 0.18, 0.12); k('moebel', L / 2, 2.78, T / 2 + 0.02, L + 0.14, 0.12, T + 0.14); k('moebel', L / 2, 2.88, T / 2 + 0.05, L + 0.24, 0.07, T + 0.24); k('moebel', L / 2, 2.7, T / 2, L, 0.03, T); k('moebel', L / 2, 1.8, 0.03, L, 1.6, 0.03);
  for (const y of [1.5, 1.9, 2.3]) k('moebel', L / 2, y, 0.14, L - 0.1, 0.025, 0.22);   // Regale dahinter
  for (let i = 0; i <= felder; i++) { const u = i * b; k('moebel', u, 1.85, T - 0.05, 0.13, 1.6, 0.13); k('moebel', u, 1.12, T - 0.03, 0.17, 0.16, 0.18); k('moebel', u, 2.5, T - 0.03, 0.17, 0.1, 0.18); k('moebel', u, 0.5, T + 0.015, 0.12, 0.84, 0.05); for (const d of [-0.03, 0, 0.03]) k('moebel', u + d, 1.8, T + 0.02, 0.012, 1.15, 0.014); }
  for (let i = 0; i < felder; i++) { const u = (i + 0.5) * b; for (const q of [-0.29, 0.29]) k('moebel', u + q, 0.52, T + 0.012, 0.46, 0.62, 0.028);
    const P = (a, y) => [x - vorn + 0.05, y, z0 + u + a]; if (rz() < 0.8) { const y0 = 1.09, br = 0.5; for (let j = 0; j <= 10; j++) { const a = -br + j * br / 5, h = 1.95 + Math.sqrt(Math.max(0, 0.2 * (1 - (a / br) ** 2))) * 0.9; if (Math.abs(a) < 0.16) bau.rohr('messing', P(a, 1.42), P(a, h), 0.008, 0.008, 6); else if (rz() < 0.93) bau.rohr('messing', P(a, y0), P(a, h), 0.008, 0.008, 6); } for (const y of [1.44, 1.95]) bau.stab('messing', P(-br, y), P(br, y), 0.016, 0.024); for (let j = 0; j < 14; j++) { const g = q => { const a = -br + 2 * br * q / 14; return P(a, 1.95 + Math.sqrt(Math.max(0, 0.2 * (1 - (a / br) ** 2))) * 0.9); }; bau.stab('messing', g(j), g(j + 1), 0.016, 0.024); } for (let j = 0; j < 10; j++) { const g = q => { const w = Math.PI * q / 10; return P(-Math.cos(w) * 0.17, 1.09 + Math.sin(w) * 0.34); }; bau.stab('messing', g(j), g(j + 1), 0.016, 0.02); } }
    bau.viereck('glas', [[x - T + 0.09, 1.08, z0 + u - 0.58], [x - T + 0.09, 1.08, z0 + u + 0.58], [x - T + 0.09, 2.52, z0 + u + 0.58], [x - T + 0.09, 2.52, z0 + u - 0.58]]); }
  for (const u of [0, L]) { k('moebel', u, 0.52, T / 2, 0.05, 1.04, T); k('moebel', u, 1.2, T / 2, 0.05, 0.3, T); k('moebel', u, 2.5, T / 2, 0.05, 0.3, T); const zz = z0 + u; bau.viereck('glas', [[x - T + 0.1, 1.35, zz], [x - 0.06, 1.35, zz], [x - 0.06, 2.35, zz], [x - T + 0.1, 2.35, zz]]); }
  for (let i = 0; i < felder * 5; i++) { const h = 0.12 + rz() * 0.16; k(rz() < 0.5 ? 'leder' : 'innen', 0.2 + rz() * (L - 0.4), [1.515, 1.915, 2.315][Math.floor(rz() * 3)] + h / 2, 0.15, 0.03 + rz() * 0.04, h, 0.15); }
}

function uhr(bau) {
  const x = xm, y = 4.12, z = W.z0 + 0.05, r = 0.72, n = V(0, 0, 1); bau.rohr('gummi', [x, y, z - 0.05], [x, y, z + 0.1], r + 0.12, r + 0.08, 56); bau.rohr('zifferblatt', [x, y, z + 0.1], [x, y, z + 0.106], r, r, 56); bau.dazu('gummi', new THREE.TorusGeometry(r + 0.04, 0.045, 10, 56), new THREE.Matrix4().makeTranslation(x, y, z + 0.1));
  const Z = z + 0.111, zeichen = { I: [[0, -1, 0, 1]], V: [[-0.5, 1, 0, -1], [0.5, 1, 0, -1]], X: [[-0.5, 1, 0.5, -1], [0.5, 1, -0.5, -1]] };
  ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, k) => { const a = k * Math.PI / 6, h = 0.075, br = [...s].map(c => c === 'I' ? 0.034 : 0.072), g = br.reduce((p, q) => p + q, 0); let u = -g / 2; [...s].forEach((c, i) => { const m = u + br[i] / 2; u += br[i]; for (const [x0, y0, x1, y1] of zeichen[c]) { const P = (p, q) => { const lx = m + p * 0.05, ly = 0.56 + q * h; return [x + Math.sin(a) * ly + Math.cos(a) * lx, y + Math.cos(a) * ly - Math.sin(a) * lx, Z]; }; bau.stab('gummi', P(x0, y0), P(x1, y1), x0 * (y0 - y1) > 0 || c === 'I' ? 0.014 : 0.006, 0.004, n); } }); });
  for (let k = 0; k < 60; k++) { const a = k * Math.PI / 30, p = 0.665, q = k % 5 ? 0.68 : 0.7; bau.stab('gummi', [x + Math.sin(a) * p, y + Math.cos(a) * p, Z], [x + Math.sin(a) * q, y + Math.cos(a) * q, Z], 0.006, 0.004, n); }
  for (const [a, l, b] of [[-0.98, 0.36, 0.04], [1.04, 0.55, 0.026]]) { const s = Math.sin(a), c = Math.cos(a); bau.stab('gummi', [x - s * 0.12, y - c * 0.12, Z + 0.008], [x + s * l, y + c * l, Z + 0.008], b, 0.006, n); } bau.rohr('gummi', [x, y, Z], [x, y, Z + 0.02], 0.045, 0.04, 18);
  for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { const P = t => { const w = t * 4.2, q = 0.24 * (1 - t * 0.75); return [x + s * (0.28 + Math.cos(w) * q * 1.1 - 0.05), y + r + 0.22 + Math.sin(w) * q, z + 0.05]; }; bau.stab('gummi', P(k / 14), P((k + 1) / 14), 0.035, 0.035, n); } bau.rohr('gummi', [x, y + r + 0.1, z + 0.05], [x, y + r + 0.52, z + 0.05], 0.05, 0.012, 10);
}

function bank(bau, b, rz) {   // geschwungene Doppelbank
  const L = 2.5, m = b.quer ? new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(b.x, 0, b.z) : new THREE.Matrix4().makeTranslation(b.x, 0, b.z), profil = [[0.5, 0.42], [0.42, 0.44], [0.3, 0.41], [0.2, 0.4], [0.13, 0.46], [0.1, 0.6], [0.085, 0.8], [0.06, 1.0], [0.035, 1.12]];
  const latte = (s, p, q) => { const X = (p[0] + q[0]) / 2 * s, Y = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = Math.atan2(q[1] - p[1], (q[0] - p[0]) * s), n = Math.max(1, Math.round(l / 0.065)); for (let i = 0; i < n; i++) { if (rz() < 0.02) continue; const t = (i + 0.5) / n, a = [l / n - 0.008, 0.022, L - 0.1], g = new THREE.BoxGeometry(...a); bau.kasten('moebelhell', g, a, new THREE.Matrix4().makeRotationZ(w).setPosition((p[0] + (q[0] - p[0]) * t) * s, p[1] + (q[1] - p[1]) * t, 0).premultiply(m)); } };
  for (const s of [-1, 1]) for (let i = 0; i < profil.length - 1; i++) latte(s, profil[i], profil[i + 1]);
  const f = new THREE.Shape(); f.moveTo(-0.4, 0); f.lineTo(-0.3, 0); f.quadraticCurveTo(0, 0.24, 0.3, 0); f.lineTo(0.4, 0); f.quadraticCurveTo(0.36, 0.25, 0.51, 0.36); f.quadraticCurveTo(0.56, 0.44, 0.46, 0.46); f.bezierCurveTo(0.2, 0.42, 0.17, 0.46, 0.14, 0.62); f.lineTo(0.08, 1.12); f.quadraticCurveTo(0, 1.2, -0.08, 1.12); f.lineTo(-0.14, 0.62); f.bezierCurveTo(-0.17, 0.46, -0.2, 0.42, -0.46, 0.46); f.quadraticCurveTo(-0.56, 0.44, -0.51, 0.36); f.quadraticCurveTo(-0.36, 0.25, -0.4, 0); f.closePath();
  for (const z of [-L / 2, -0.03, L / 2 - 0.06]) bau.dazu('moebel', new THREE.ExtrudeGeometry(f, { depth: 0.06, bevelEnabled: false, curveSegments: 10 }), new THREE.Matrix4().makeTranslation(0, 0, z).premultiply(m));
  { const g = new THREE.BoxGeometry(0.1, 0.04, L); bau.kasten('moebel', g, [0.1, 0.04, L], new THREE.Matrix4().makeTranslation(0, 1.15, 0).premultiply(m)); }
}

function leuchter(bau, m, rz) {   // Kronleuchter aus geschwungenem Eisen, m = Lage; Mitte oben bei y = 0
  const P = p => V(...p).applyMatrix4(m).toArray(), zug = (pt, r, n = 12) => { for (let k = 0; k < n; k++) bau.rohr('altgold', P(pt(k / n)), P(pt((k + 1) / n)), r, r, 6); };
  zug(t => [0, -t * 0.62, 0], 0.022, 3); for (const [y, r] of [[-0.12, 0.05], [-0.34, 0.075], [-0.58, 0.05]]) bau.dazu('altgold', new THREE.SphereGeometry(r, 14, 10), new THREE.Matrix4().makeTranslation(0, y, 0).premultiply(m));
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), arm = q => [c * q[0], q[1], s * q[0]]; zug(t => arm([0.05 + t * 0.5, -0.5 - Math.sin(t * Math.PI) * 0.17 + t * t * 0.18]), 0.013); zug(t => { const w = t * 5; return arm([0.22 + Math.cos(w) * 0.09 * (1 - t * 0.6), -0.3 + Math.sin(w) * 0.09 * (1 - t * 0.6)]); }, 0.008); zug(t => arm([0.03 + t * 0.16, -0.12 - Math.sin(t * 3) * 0.05]), 0.008, 6);
    const o = arm([0.55, -0.32]); bau.dazu('altgold', new THREE.CylinderGeometry(0.055, 0.02, 0.03, 14), new THREE.Matrix4().makeTranslation(...o).premultiply(m)); if (rz() < 0.8) bau.dazu('kerze', new THREE.CylinderGeometry(0.014, 0.016, 0.13, 10), new THREE.Matrix4().makeTranslation(o[0], o[1] + 0.08, o[2]).premultiply(m)); }
}
function kette(bau, a, b, n = 24) { const A = V(...a), B = V(...b); for (let k = 0; k < n; k++) { const g = new THREE.TorusGeometry(0.022, 0.005, 5, 10); g.scale(0.7, 1.35, 1); const p = A.clone().lerp(B, (k + 0.5) / n), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), k % 2 ? 1.57 : 0)); bau.dazu('altgold', g, new THREE.Matrix4().compose(p, q, V(1, A.distanceTo(B) / n / 0.05, 1))); } }

function schirm(bau) {   // aufgespannter roter Regenschirm, liegt auf der Seite
  const s = W.schirm, m = new THREE.Matrix4().compose(V(s.x, 0.36, s.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0.6, -1.02, 'YXZ')), V(1, 1, 1)), R = 0.52, P = [], I = [], U = [], N = 6, S = 8;
  const pkt = (k, q, t) => { const a = (k + q) * Math.PI * 2 / S, kante = Math.cos((q - 0.5) * Math.PI / S * 2) , r = R * t * (Math.cos(Math.PI / S) / Math.cos((q - 0.5) * 2 * Math.PI / S)) * (1 - 0.10 * t * Math.sin(q * Math.PI)); return [Math.cos(a) * r, 0.27 * (1 - t ** 1.9) - 0.02 * t * Math.sin(q * Math.PI) * kante, Math.sin(a) * r]; };
  for (let k = 0; k < S; k++) for (let i = 0; i <= N; i++) for (let j = 0; j <= 4; j++) { P.push(...pkt(k, j / 4, i / N)); U.push(k + j / 4, i / N); if (i < N && j < 4) { const o = k * (N + 1) * 5 + i * 5 + j; I.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); bau.dazu('schirm', g, m);
  const Q = p => V(...p).applyMatrix4(m).toArray(); bau.rohr('eisen', Q([0, 0.32, 0]), Q([0, -0.52, 0]), 0.006, 0.006, 8); for (let k = 0; k < S; k++) { const a = k * Math.PI * 2 / S, e = 0.5; bau.rohr('eisen', Q([0, 0.03, 0]), Q([Math.cos(a) * R * e, 0.27 * (1 - e ** 1.9) - 0.006, Math.sin(a) * R * e]), 0.003, 0.003, 5); for (let i = 0; i < 4; i++) bau.rohr('eisen', Q(pkt(k, 0, i / 4).map((v, j) => j === 1 ? v - 0.005 : v)), Q(pkt(k, 0, (i + 1) / 4).map((v, j) => j === 1 ? v - 0.005 : v)), 0.003, 0.003, 5); }
  for (let k = 0; k < 9; k++) { const h = t => { const w = Math.PI * 1.15 * t; return Q([0.05 - Math.cos(w) * 0.05, -0.52 - Math.sin(w) * 0.055, 0]); }; bau.rohr('schirm', h(k / 9), h((k + 1) / 9), 0.012, 0.012, 8); }
}

export function kofferZu(bau, [x, y, z, dreh, B, H2, T]) {
  const m = new THREE.Matrix4().makeRotationY(dreh).setPosition(x, y, z), t = (mat, a, b, c, d, e, f) => bau.kasten(mat, new THREE.BoxGeometry(d, e, f), [d, e, f], new THREE.Matrix4().makeTranslation(a, b, c).premultiply(m)); t('leder', 0, H2 / 2, 0, B, H2, T); const stehend = H2 > T;
  if (stehend) { t('gummi', 0, H2 / 2, T * 0.12, B + 0.004, H2 + 0.004, 0.012); for (const s of [-1, 1]) { t('leder', s * B * 0.27, H2 / 2, 0, 0.04, H2 + 0.012, T + 0.012); t('messing', s * B * 0.27, H2 + 0.008, 0, 0.05, 0.012, 0.05); } bau.dazu('leder', new THREE.TorusGeometry(0.075, 0.011, 6, 16, Math.PI), new THREE.Matrix4().makeTranslation(0, H2, 0).premultiply(m)); }
  else { t('gummi', 0, H2 * 0.62, 0, B + 0.004, 0.012, T + 0.004); for (const s of [-1, 1]) { t('leder', s * B * 0.27, H2 / 2, 0, 0.04, H2 + 0.012, T + 0.012); t('messing', s * B * 0.27, H2 * 0.62, T / 2 + 0.008, 0.05, 0.05, 0.012); } t('leder', 0, H2 * 0.45, T / 2 + 0.028, 0.16, 0.022, 0.018); for (const s of [-0.075, 0.075]) t('messing', s, H2 * 0.45, T / 2 + 0.014, 0.02, 0.03, 0.03); }
  for (const a of [-1, 1]) for (const b of [0, 1]) for (const c of [-1, 1]) t('messing', a * (B / 2 - 0.018), b * H2 + (b ? -0.018 : 0.018), c * (T / 2 - 0.018), 0.042, 0.042, 0.042);
}

export function wartehalleBauen(bau) {
  const rz = zufall(1899); mauern(bau, rz); gewoelbe(bau, rz); ausbau(bau, rz); for (const s of W.schalter) schalter(bau, s.z, s.felder, rz); uhr(bau); for (const b of W.baenke) bank(bau, b, rz);
  { const z = W.schalter[0].z + 0.15, x = W.x1 - 0.012; bau.viereck('wandbild', [[x, 3.02, z], [x, 3.02, z + 6.1], [x, 4.88, z + 6.1], [x, 4.88, z]]); }
  leuchter(bau, new THREE.Matrix4().makeTranslation(xm, 5.75, 3.6), rz); kette(bau, [xm, 5.75, 3.6], [xm, W.wand + W.stich - 0.15, 3.6], 26);
  { const l = W.leuchter; leuchter(bau, new THREE.Matrix4().compose(V(l.x, 0.62, l.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.4, 0.62)), V(1, 1, 1)), rz); kette(bau, [l.x - 0.36, 0.55 + 0.6, l.z + 0.3].map((v, i) => i === 1 ? 0.62 : v), [l.x - 0.9, 0.03, l.z + 0.75], 18); }
  schirm(bau); for (const k of W.koffer) kofferZu(bau, k);
  // Schutt: großer Haufen unter dem Loch, Reste an den Wänden
  const { z01, scheibe, haufen } = bruchstuecke(bau, rz); haufen(-2.4, 12.9, 0.95, 70, 6); haufen(-3.9, 8.6, 1.0, 46, 4); haufen(-2.0, 8.4, 0.9, 44, 6); haufen(-5.6, 9.2, 0.8, 26, 2); haufen(-8.3, 9.2, 0.6, 26, 6); haufen(-0.9, 2.2, 0.7, 26, 5); haufen(-7.9, 16.6, 0.7, 24, 5); haufen(-0.8, 16.6, 0.8, 34, 7);
  for (const [x, z, r, d] of [[-2.7, 13.1, 0.34, 0.05], [-2.0, 12.5, 0.3, 0.06], [-3.1, 12.6, 0.24, 0.04], [-4.1, 8.5, 0.34, 0.05], [-2.0, 8.7, 0.36, 0.06], [-1.6, 8.2, 0.28, 0.05], [-4.4, 14.4, 0.2, 0.035]]) scheibe('brocken', x, z, r, d, 0.18, 0.03, 7, 0.76);
  for (let i = 0; i < 520; i++) { const q = rz(), x = q < 0.4 ? z01(-8.8, -7.6) : q < 0.6 ? z01(-1.6, -0.3) : z01(-8, -0.3); scheibe('brocken', x, z01(1, 17.6), z01(0.01, 0.055), z01(0.005, 0.018), 0.15, 0); }
  for (let i = 0; i < 130; i++) scheibe('scherbe', rz() < 0.6 ? z01(-8.8, -7.4) : z01(-1.2, -0.1), z01(1.5, 17), z01(0.012, 0.075), 0.004, 0.06, 0, 3 + Math.floor(rz() * 3), z01(0.35, 0.9));
  for (let i = 0; i < 34; i++) bau.box('holz', z01(-5.8, -1), 0.02 + rz() * 0.04, z01(6.4, 14.4), 0.05, 0.022, z01(0.3, 1.3), z01(-0.04, 0.04), rz() * 6.3, z01(-0.05, 0.05));
}
