// Alte Schlepptender-Dampflok, eigener Entwurf (kein echtes Vorbild): Achsfolge 1'C, steht verrostet hinter dem Wagen.
// s = Abstand von der vorderen Pufferfläche, q = -1 links / +1 rechts
import * as THREE from 'three';
import { M, zufall } from './masse.js';

export const KESSEL = { y: 2.42, r: 0.8, von: 3.05, bis: 7.6 };
export function lokBauen(bau) {
  const L = M.lok, X = M.gleis.mitten[L.gleis], Z = s => L.front + s, R = M.gleis.oberkante, K = KESSEL.y, rz = zufall(1911), V = (...a) => new THREE.Vector3(...a);
  const laengs = (mat, r, a, b, n = 40, y = K, x = 0, r2 = r) => bau.rohr(mat, [X + x, y, Z(a)], [X + x, y, Z(b)], r, r2, n);
  const dreh = (mat, punkte, m, n = 32) => { const g = new THREE.LatheGeometry(punkte.map(p => new THREE.Vector2(...p)), n), t = g.attributes.uv; let l = [0]; for (let j = 1; j < punkte.length; j++) l.push(l[j - 1] + Math.hypot(punkte[j][0] - punkte[j - 1][0], punkte[j][1] - punkte[j - 1][1])); for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * 2.4, l[i % punkte.length]); return bau.dazu(mat, g, m); };
  const nachVorn = (x, y, s) => new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(X + x, y, Z(s)), hoch = (y, s, x = 0) => new THREE.Matrix4().makeTranslation(X + x, y, Z(s)), quer = (x, y, s, q) => new THREE.Matrix4().makeRotationZ(-q * Math.PI / 2).setPosition(X + x, y, Z(s));
  const niet = (x, y, s, r = 0.013) => bau.dazu('lok', new THREE.IcosahedronGeometry(r, 0), new THREE.Matrix4().makeTranslation(X + x, y, Z(s)));
  const seitlich = (mat, form, x, dicke) => bau.extrudiert(mat, form, dicke, new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(X + x + dicke / 2, 0, Z(0)));   // Form in (s, y)

  // ---- Rahmen, Pufferbohle, Bahnräumer
  for (const q of [-0.52, 0.52]) bau.box('lokrot', X + q, 0.62, Z(5), 0.05, 0.6, 9.2);
  bau.box('lokrot', X, 0.7, Z(0.52), 2.66, 0.48, 0.07); bau.box('lok', X, 0.96, Z(0.75), 2.6, 0.04, 0.55);
  for (const x of [-0.875, 0.875]) { laengs('lok', 0.15, 0.3, 0.49, 20, 0.68, x, 0.12); laengs('schiene', 0.075, 0.06, 0.32, 14, 0.68, x); dreh('schiene', [[0, -0.02], [0.23, -0.02], [0.235, 0.0], [0.2, 0.025], [0, 0.04]], nachVorn(x, 0.68, 0.04), 28); bau.box('lok', X + x, 0.68, Z(0.47), 0.36, 0.36, 0.03); }
  for (const x of [-1.2, -1.05, -0.5, -0.35, -0.2, 0.2, 0.35, 0.5, 1.05, 1.2]) for (const y of [0.52, 0.88]) niet(x, y, 0.48);
  bau.box('eisen', X, 0.62, Z(0.36), 0.07, 0.16, 0.3); bau.stab('eisen', [X, 0.6, Z(0.26)], [X, 0.28, Z(0.3)], 0.05, 0.05); bau.stab('eisen', [X, 0.28, Z(0.3)], [X, 0.24, Z(0.2)], 0.09, 0.04);
  for (const x of [-0.3, 0.32]) { bau.rohr('gummi', [X + x, 0.5, Z(0.44)], [X + x, 0.2, Z(0.36)], 0.035, 0.03, 8); }
  for (const x of [-0.76, 0.76]) { bau.stab('lok', [X + x, 0.5, Z(0.62)], [X + x, -0.22, Z(0.5)], 0.03, 0.14); bau.box('lok', X + x, -0.2, Z(0.5), 0.16, 0.1, 0.03); }

  // ---- Rauchkammer, Kessel, Stehkessel
  laengs('lok', 0.87, 1.5, 3.08, 48); laengs('lok', 0.9, 1.46, 1.53, 48); laengs('lok', 0.89, 3.03, 3.12, 48); laengs('lok', KESSEL.r, 3.05, 7.62, 48);
  for (const s of [3.95, 4.9, 5.85, 6.8, 7.56]) laengs('lok', KESSEL.r + 0.014, s, s + 0.06, 48);
  dreh('lok', [[0.7, -0.02], [0.7, 0.02], [0.66, 0.05], [0.52, 0.11], [0.3, 0.155], [0, 0.17]], nachVorn(0, K, 1.45), 48);   // Rauchkammertür
  for (const y of [-0.26, 0.26]) { bau.stab('lok', [X - 0.72, K + y, Z(1.38)], [X - 0.05, K + y, Z(1.28)], 0.03, 0.075, V(0, 1, 0)); } bau.rohr('lok', [X - 0.74, K - 0.36, Z(1.39)], [X - 0.74, K + 0.36, Z(1.39)], 0.022, 0.022, 10);
  bau.dazu('eisen', new THREE.TorusGeometry(0.13, 0.014, 8, 24), new THREE.Matrix4().makeTranslation(X, K, Z(1.2))); laengs('eisen', 0.028, 1.18, 1.32, 10); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; bau.stab('eisen', [X, K, Z(1.2)], [X + Math.cos(a) * 0.13, K + Math.sin(a) * 0.13, Z(1.2)], 0.012, 0.012, V(0, 0, 1)); }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + 0.2, c = Math.cos(a), i = Math.sin(a); bau.stab('eisen', [X + c * 0.66, K + i * 0.66, Z(1.4)], [X + c * 0.8, K + i * 0.8, Z(1.41)], 0.05, 0.03, V(0, 0, 1)); }   // Vorreiber
  for (const s of [1.58, 2.98]) for (let k = 0; k < 44; k++) { const a = k * Math.PI / 22; niet(Math.cos(a) * 0.873, K + Math.sin(a) * 0.873, s, 0.012); }
  { const f = new THREE.Shape(); f.moveTo(-0.92, 0.95); f.lineTo(0.92, 0.95); f.lineTo(0.92, K); f.absarc(0, K, 0.92, 0, Math.PI, false); f.closePath(); bau.dazu('lok', new THREE.ExtrudeGeometry(f, { depth: 1.45, bevelEnabled: false, curveSegments: 22 }), new THREE.Matrix4().makeTranslation(X, 0, Z(7.62))); for (const s of [7.7, 8.95]) for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; niet(Math.cos(a) * 0.922, K + Math.sin(a) * 0.922, s); } for (const q of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) niet(q * 0.922, 1.4 + j * 0.24, 7.85 + i * 0.25, 0.011); }
  bau.box('lok', X, 1.28, Z(2.3), 1.05, 0.75, 1.15);
  // Schornstein, Dampfdom, Sanddom, Ventile, Pfeife, Glocke
  dreh('lok', [[0.36, 0], [0.31, 0.07], [0.25, 0.17], [0.235, 0.3], [0.27, 0.78], [0.33, 0.83], [0.335, 0.92], [0.3, 0.95], [0.24, 0.94], [0.2, 0.5]], hoch(K + 0.8, 2.25), 36);
  dreh('lok', [[0.52, -0.08], [0.45, 0.0], [0.40, 0.1], [0.395, 0.46], [0.35, 0.6], [0.24, 0.69], [0, 0.73]], hoch(K + 0.76, 4.45), 36); dreh('lok', [[0.44, -0.08], [0.37, 0.0], [0.33, 0.1], [0.32, 0.34], [0.26, 0.45], [0.12, 0.5], [0, 0.51]], hoch(K + 0.76, 6.15), 32); laengs('eisen', 0.05, 6.1, 6.2, 12, K + 1.29);
  for (const x of [-0.13, 0.13]) { dreh('messing', [[0.075, 0], [0.07, 0.06], [0.045, 0.1], [0.045, 0.3], [0.06, 0.32], [0.03, 0.38], [0, 0.39]], hoch(K + 0.88, 7.95, x), 16); } dreh('messing', [[0.03, 0], [0.03, 0.12], [0.05, 0.14], [0.05, 0.3], [0.02, 0.33], [0, 0.34]], hoch(K + 0.86, 8.6, 0.28), 14);
  // ---- Umlaufbleche mit Kante, Trittstufen, Handläufe, Leitungen
  for (const q of [-1, 1]) {
    bau.box('lok', X + q * 1.13, 1.27, Z(5.1), 0.62, 0.035, 7.8); bau.box('lok', X + q * 1.43, 1.2, Z(5.1), 0.025, 0.17, 7.8); bau.stab('lok', [X + q * 1.13, 1.27, Z(1.2)], [X + q * 1.13, 0.96, Z(0.85)], 0.62, 0.035);
    for (let s = 1.35; s < 9; s += 0.14) niet(q * 1.444, 1.25, s, 0.01);
    for (const [s, y] of [[0.8, 0.5], [0.8, 0.2]]) bau.box('lok', X + q * 1.18, y, Z(s), 0.34, 0.03, 0.22); for (const o of [-0.1, 0.1]) bau.stab('lok', [X + q * 1.33, 0.95, Z(0.8 + o)], [X + q * 1.33, 0.18, Z(0.8 + o)], 0.012, 0.03);
    const hx = q * 0.8, hy = K + 0.42; laengs('eisen', 0.017, 1.6, 8.9, 8, hy, q * 0.93); for (const s of [1.75, 3.1, 4.6, 6.1, 7.5, 8.8]) bau.rohr('eisen', [X + hx * 0.9, hy - 0.02, Z(s)], [X + q * 0.93, hy, Z(s)], 0.014, 0.014, 6);
    laengs('eisen', 0.035, 3.2, 8.9, 8, K - 0.42, q * 0.88); laengs('messing', 0.016, 2.0, 8.95, 6, K - 0.18, q * 0.9);
    bau.rohr('eisen', [X + q * 0.32, K + 0.86, Z(6.15)], [X + q * 0.78, K + 0.3, Z(6.3)], 0.024, 0.024, 8); bau.rohr('eisen', [X + q * 0.8, K + 0.3, Z(6.3)], [X + q * 0.9, 1.25, Z(6.45)], 0.024, 0.024, 8); bau.rohr('eisen', [X + q * 0.76, 1.2, Z(6.45)], [X + q * 0.76, -0.2, Z(6.62)], 0.022, 0.022, 8);
    bau.rohr('lok', [X + q * 0.72, K - 0.45, Z(2.3)], [X + q * 1.05, 1.0, Z(2.6)], 0.12, 0.12, 16);   // Einströmrohr
  }
  dreh('lok', [[0.15, 0], [0.15, 0.36], [0.1, 0.4], [0.1, 0.48], [0.16, 0.52], [0.16, 0.86], [0.08, 0.93], [0, 0.94]], hoch(1.3, 3.55, -1.12), 20);   // Luftpumpe
  laengs('lok', 0.17, 3.9, 5.6, 20, 1.5, -1.2); laengs('lok', 0.17, 4.6, 6.6, 20, 1.5, 1.2);
  // ---- Zylinder, Räder, Gestänge
  const rad = (s, r, naben, speichen, mat, breit = 0.13) => { for (const q of [-1, 1]) { const y = R + r, x = q * 0.765, m = quer(x, y, s, q), i = r - 0.075, b = breit / 2; dreh('schiene', [[i, -b], [r, -b], [r, b], [i, b], [i, -b]], m, 44); dreh('schiene', [[i, -b - 0.03], [r + 0.028, -b - 0.03], [r + 0.028, -b + 0.005], [i, -b + 0.005]], quer(x, y, s, q), 44); dreh(mat, [[i - 0.06, -0.04], [i + 0.005, -0.045], [i + 0.005, 0.045], [i - 0.06, 0.04], [i - 0.06, -0.04]], quer(x, y, s, q), 44); dreh(mat, [[0, -0.07], [naben, -0.07], [naben, 0.08], [naben * 0.75, 0.1], [0, 0.1]], quer(x, y, s, q), 24);
    for (let k = 0; k < speichen; k++) { const a = (k + 0.5) * 2 * Math.PI / speichen; bau.stab(mat, [X + x, y + Math.cos(a) * naben * 0.8, Z(s + Math.sin(a) * naben * 0.8)], [X + x, y + Math.cos(a) * (i - 0.04), Z(s + Math.sin(a) * (i - 0.04))], 0.045, 0.055, V(1, 0, 0)); } } bau.rohr('schiene', [X - 0.76, R + r, Z(s)], [X + 0.76, R + r, Z(s)], 0.085, 0.085, 14); };
  const T = [4.25, 5.8, 7.35], ra = 0.7, ry = R + ra; for (const s of T) rad(s, ra, 0.13, 14, 'lokrot'); rad(1.62, 0.43, 0.09, 9, 'lokrot', 0.12);
  for (const q of [-1, 1]) {
    const w = q < 0 ? 0.55 : 2.1, zp = s => [s + Math.cos(w) * 0.3, ry + Math.sin(w) * 0.3], mitte = zp(T[1]), y = ry + 0.02, kx = mitte[0] - Math.sqrt(2.0 ** 2 - (mitte[1] - y) ** 2);
    for (const s of T) { const g = new THREE.Shape(), a0 = w + Math.PI; g.absarc(0, 0, ra - 0.08, a0 - 0.62, a0 + 0.62, false); g.closePath(); bau.extrudiert('lokrot', g, 0.05, new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0)).setPosition(X + q * 0.82 + 0.025, ry, Z(s))); const p = zp(s); bau.rohr('schiene', [X + q * 0.84, p[1], Z(p[0])], [X + q * 1.1, p[1], Z(p[0])], 0.055, 0.055, 14); bau.rohr('schiene', [X + q * 0.96, p[1], Z(p[0])], [X + q * 1.03, p[1], Z(p[0])], 0.11, 0.11, 18); }
    for (const [a, b] of [[T[0], T[1]], [T[1], T[2]]]) { const A = zp(a), B = zp(b); bau.stab('schiene', [X + q * 0.995, A[1], Z(A[0])], [X + q * 0.995, B[1], Z(B[0])], 0.04, 0.1); }
    bau.stab('schiene', [X + q * 1.075, mitte[1], Z(mitte[0])], [X + q * 1.075, y, Z(kx)], 0.045, 0.1); bau.rohr('schiene', [X + q * 1.04, mitte[1], Z(mitte[0])], [X + q * 1.11, mitte[1], Z(mitte[0])], 0.12, 0.12, 18);
    laengs('lok', 0.35, 2.08, 3.12, 30, y, q * 1.1); for (const s of [2.02, 3.1]) laengs('lok', 0.385, s, s + 0.06, 30, y, q * 1.1); laengs('lok', 0.2, 1.98, 2.04, 20, y, q * 1.1); laengs('lok', 0.17, 1.95, 3.3, 22, 0.88, q * 1.12); bau.box('lok', X + q * 1.05, 0.7, Z(2.6), 0.42, 0.5, 0.95); for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7; niet(q * 1.1 + Math.cos(a) * 0.33, y + Math.sin(a) * 0.33, 2.01, 0.018); }
    laengs('schiene', 0.032, 3.12, kx, 10, y, q * 1.1); bau.box('schiene', X + q * 1.1, y, Z(kx), 0.12, 0.2, 0.22); for (const d of [-0.14, 0.14]) bau.box('schiene', X + q * 1.1, y + d, Z(3.75), 0.09, 0.045, 1.25); bau.stab('lok', [X + q * 1.1, y - 0.16, Z(4.36)], [X + q * 1.1, 1.2, Z(4.36)], 0.12, 0.04, V(0, 0, 1));
    // Steuerung: Schwinge, Schieberstange, Voreilhebel
    bau.stab('schiene', [X + q * 1.2, 0.45, Z(5.02)], [X + q * 1.2, 1.05, Z(5.08)], 0.05, 0.09, V(0, 0, 1)); bau.stab('schiene', [X + q * 1.17, 0.86, Z(5.05)], [X + q * 1.14, 0.88, Z(3.3)], 0.025, 0.06); bau.stab('schiene', [X + q * 1.17, 0.5, Z(5.02)], [X + q * 1.12, mitte[1] + 0.12, Z(mitte[0] + 0.1)], 0.025, 0.06); bau.stab('schiene', [X + q * 1.15, 0.95, Z(3.42)], [X + q * 1.15, 0.12, Z(kx - 0.02)], 0.025, 0.055, V(0, 0, 1));
    for (const s of [3.42, 4.97, 6.52, 8.1]) bau.box('lok', X + q * 0.765, ry - 0.1, Z(s + 0.02), 0.09, 0.42, 0.07);
    for (const s of [T[0], T[1], T[2]]) bau.box('lok', X + q * 0.6, 0.72, Z(s), 0.08, 0.12, 0.95);
  }
  bau.box('lok', X, 0.55, Z(8.5), 1.5, 0.75, 0.9);   // Aschkasten
  // ---- Führerhaus
  {
    const a = 9.05, b = 10.75, u = 1.02, o = 3.2, h = 1.42, f = new THREE.Shape([[a, u], [b + 0.28, u], [b + 0.28, 1.95], [b, 2.1], [b, o], [a, o]].map(p => new THREE.Vector2(...p))), loch = (p, q, y0, y1) => { const l = new THREE.Path(); l.moveTo(p, y0); l.lineTo(q, y0); l.lineTo(q, y1 - 0.08); l.quadraticCurveTo(q, y1, q - 0.08, y1); l.lineTo(p + 0.08, y1); l.quadraticCurveTo(p, y1, p, y1 - 0.08); l.closePath(); return l; };
    f.holes.push(loch(9.28, 9.86, 2.12, 2.86)); f.holes.push(loch(9.98, 10.56, 2.12, 2.86));
    for (const q of [-1, 1]) { seitlich('lok', f, q * h, 0.035); for (const s of [9.57, 10.27]) { bau.box('lok', X + q * (h + 0.02), 2.09, Z(s), 0.05, 0.05, 0.68); } bau.box('glas', X + q * (h - 0.02), 2.49, Z(9.57), 0.008, 0.74, 0.58); for (let s = 9.14; s < 10.8; s += 0.13) for (const y of [1.09, 3.12]) niet(q * (h + 0.02), y, s, 0.011); for (let y = 1.2; y < 3.1; y += 0.13) niet(q * (h + 0.02), y, 9.11, 0.011);
      bau.rohr('messing', [X + q * (h + 0.07), 1.35, Z(b + 0.2)], [X + q * (h + 0.07), 1.95, Z(b + 0.2)], 0.015, 0.015, 8); for (const y of [0.72, 0.38, 0.06]) bau.box('lok', X + q * 1.25, y, Z(b + 0.02), 0.32, 0.03, 0.42);  bau.stab('lok', [X + q * 1.38, 1.05, Z(b - 0.2)], [X + q * 1.38, 0.05, Z(b - 0.18)], 0.02, 0.05); bau.stab('lok', [X + q * 1.38, 1.05, Z(b + 0.24)], [X + q * 1.38, 0.05, Z(b + 0.22)], 0.02, 0.05); }
    const v = new THREE.Shape([[-h, 1.27], [h, 1.27], [h, o]].map(p => new THREE.Vector2(...p))), bog = t => [Math.cos(t) * h, o + Math.sin(t) * 0.42]; for (let k = 1; k <= 20; k++) v.lineTo(...bog(Math.PI * k / 20)); v.closePath(); for (const x of [-1.2, 0.98]) v.holes.push(loch(x, x + 0.24, 2.2, 2.9)); bau.dazu('lok', new THREE.ExtrudeGeometry(v, { depth: 0.03, bevelEnabled: false }), new THREE.Matrix4().makeTranslation(X, 0, Z(a)));
    for (let k = 0; k < 16; k++) { const A = bog(Math.PI * k / 16), B = bog(Math.PI * (k + 1) / 16), g = 1.06; bau.stab('lok', [X + A[0] * g, A[1] + 0.02, Z((a + b) / 2 + 0.15)], [X + B[0] * g, B[1] + 0.02, Z((a + b) / 2 + 0.15)], b - a + 0.7, 0.03, V((A[0] + B[0]) * 0.18, 1, 0)); }
    bau.box('lok', X, 3.68, Z(9.9), 0.7, 0.07, 0.6); bau.box('schwelle', X, 1.22, Z(10.0), 2.75, 0.06, 2.1);
    // Stehkesselrückwand mit Feuertür, Uhren, Rädern, Regler
    const e = 9.09; dreh('lok', [[0.9, -0.05], [0.9, 0], [0.86, 0.03], [0, 0.05]], new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(X, K, Z(e)), 36); bau.box('lok', X, 1.8, Z(e), 1.75, 1.1, 0.06); bau.box('eisen', X, 1.72, Z(e + 0.06), 0.52, 0.36, 0.05); bau.stab('eisen', [X - 0.2, 1.72, Z(e + 0.12)], [X + 0.2, 1.8, Z(e + 0.12)], 0.02, 0.03);
    for (const [x, y, r] of [[-0.28, 2.98, 0.11], [0.05, 3.03, 0.13], [0.36, 2.96, 0.09]]) { laengs('messing', r, e + 0.03, e + 0.1, 20, y, x); laengs('zifferblatt', r * 0.86, e + 0.1, e + 0.104, 20, y, x); bau.stab('gummi', [X + x, y, Z(e + 0.108)], [X + x - r * 0.5, y + r * 0.45, Z(e + 0.108)], 0.008, 0.003, V(0, 0, 1)); }
    for (const [x, y] of [[-0.55, 2.5], [0.5, 2.55], [0.62, 2.2], [-0.62, 2.15], [0.1, 2.35]]) { bau.dazu('lokrot', new THREE.TorusGeometry(0.065, 0.011, 6, 18), new THREE.Matrix4().makeTranslation(X + x, y, Z(e + 0.16))); laengs('messing', 0.014, e + 0.02, e + 0.17, 8, y, x); } bau.stab('eisen', [X - 0.35, 2.62, Z(e + 0.14)], [X + 0.42, 2.72, Z(e + 0.14)], 0.025, 0.045); for (const x of [-0.42, 0.34]) bau.rohr('messing', [X + x, 2.2, Z(e + 0.1)], [X + x, 2.75, Z(e + 0.1)], 0.016, 0.016, 8);
    bau.dazu('eisen', new THREE.TorusGeometry(0.2, 0.014, 6, 24), new THREE.Matrix4().makeRotationY(0).setPosition(X + 1.05, 2.0, Z(9.75))); bau.rohr('eisen', [X + 1.05, 1.24, Z(9.75)], [X + 1.05, 2.0, Z(9.72)], 0.03, 0.03, 8); for (const q of [-1, 1]) bau.box('innen', X + q * 1.12, 1.68, Z(10.35), 0.4, 0.05, 0.36);
  }
  // ---- Tender mit Kohle
  {
    const a = 11.3, b = 16.92, m = (a + b) / 2, l = b - a, h = 1.42; bau.box('lokrot', X, 0.72, Z(m), 2.3, 0.3, l + 0.1); bau.box('lok', X, 1.72, Z(m), 2 * h, 1.5, l); bau.box('lok', X, 0.93, Z(m), 2 * h + 0.12, 0.05, l + 0.12);
    for (const q of [-1, 1]) { seitlich('lok', new THREE.Shape([[a, 2.44], [b - 1.7, 2.44], [b - 1.7, 2.7], [b - 2.1, 2.95], [a, 2.95]].map(p => new THREE.Vector2(...p))), q * (h - 0.03), 0.035); bau.stab('lok', [X + q * h, 2.96, Z(a)], [X + q * h, 2.96, Z(b - 2.1)], 0.06, 0.04); for (let s = a + 0.06; s < b; s += 0.12) for (const y of [1.03, 2.4]) niet(q * (h + 0.002), y, s, 0.011); for (const s of [a + 0.05, a + 1.9, a + 3.75, b - 0.05]) for (let y = 1.14; y < 2.35; y += 0.12) niet(q * (h + 0.002), y, s, 0.011);
      bau.rohr('messing', [X + q * (h + 0.05), 1.2, Z(a + 0.06)], [X + q * (h + 0.05), 2.3, Z(a + 0.06)], 0.015, 0.015, 8);
      for (const s of [12.4, 14.1, 15.8]) { bau.box('lok', X + q * 1.05, 0.3, Z(s), 0.16, 0.3, 0.3); bau.box('lok', X + q * 1.02, 0.62, Z(s), 0.1, 0.07, 1.15); bau.box('lok', X + q * 1.02, 0.56, Z(s), 0.09, 0.05, 0.8); bau.box('lok', X + q * 1.02, 0.4, Z(s - 0.24), 0.05, 0.62, 0.06); bau.box('lok', X + q * 1.02, 0.4, Z(s + 0.24), 0.05, 0.62, 0.06); } }
    bau.box('lok', X, 2.7, Z(b - 1.75), 2 * h - 0.1, 0.5, 0.04); bau.box('lok', X, 2.7, Z(a + 0.02), 2 * h - 0.1, 0.5, 0.04); dreh('lok', [[0.32, 0], [0.32, 0.12], [0.28, 0.16], [0, 0.18]], hoch(2.47, b - 0.7), 24);
    for (const s of [12.4, 14.1, 15.8]) rad(s, 0.5, 0.1, 10, 'lokrot', 0.12);
    for (const x of [-0.875, 0.875]) { laengs('lok', 0.13, b + 0.05, b + 0.3, 18, 0.68, x); laengs('schiene', 0.23, b + 0.5, b + 0.55, 26, 0.68, x); laengs('schiene', 0.07, b + 0.28, b + 0.5, 12, 0.68, x); } bau.box('lokrot', X, 0.7, Z(b + 0.03), 2.66, 0.44, 0.07); bau.box('eisen', X, 0.6, Z(b + 0.35), 0.07, 0.12, 0.7);
    for (let i = 0; i < 260; i++) { const s = a + 0.15 + rz() * (l - 2.1), x = (rz() * 2 - 1) * (h - 0.16), hh = (1 - (x / h) ** 2) * 0.5 * Math.min(1, (b - 1.8 - s) * 0.9) + 0.04, g = new THREE.IcosahedronGeometry(0.06 + rz() * 0.12, 0), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const f = 0.75 + 0.5 * Math.abs(Math.sin(p.getX(k) * 37 + p.getY(k) * 51 + p.getZ(k) * 29 + i)); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.8, p.getZ(k) * f); } g.computeVertexNormals(); bau.dazu('kohle', g, new THREE.Matrix4().makeRotationY(rz() * 6).setPosition(X + x, 2.47 + hh * (0.6 + rz() * 0.4), Z(s))); }
    bau.box('kohle', X, 2.55, Z((a + b - 1.8) / 2), 2 * h - 0.2, 0.2, l - 1.95);
  }
  // Laternen: zwei auf der Pufferbohle, eine oben; Schild mit Nummer
  for (const [x, y, s] of [[-0.95, 1.16, 0.72], [0.95, 1.16, 0.72], [0, 3.52, 1.62]]) { laengs('lok', 0.13, s - 0.14, s + 0.12, 22, y, x); laengs('messing', 0.138, s - 0.16, s - 0.13, 22, y, x); laengs('scherbe', 0.112, s - 0.165, s - 0.16, 22, y, x); bau.box('lok', X + x, y - 0.14, Z(s), 0.1, 0.12, 0.12); bau.rohr('lok', [X + x, y + 0.1, Z(s)], [X + x, y + 0.2, Z(s)], 0.05, 0.035, 12); }
  const ziffer = { 1: 'bc', 7: 'abc', 4: 'fgbc', 2: 'abged' }, strich = { a: [0, 2, 1, 2], b: [1, 2, 1, 1], c: [1, 1, 1, 0], d: [0, 0, 1, 0], e: [0, 0, 0, 1], f: [0, 1, 0, 2], g: [0, 1, 1, 1] };
  const nummer = (ort, gr) => [...'1742'].forEach((z, i) => { for (const t of ziffer[z]) { const [a, b, c, d] = strich[t]; bau.stab('messing', ort((i - 1.85) * gr * 1.5 + a * gr, (b - 1) * gr), ort((i - 1.85) * gr * 1.5 + c * gr, (d - 1) * gr), gr * 0.24, gr * 0.24, V(0.3, 0.2, 1)); } });
  bau.box('lokrot', X, K - 0.5, Z(1.32), 0.6, 0.17, 0.02); nummer((u, v) => [X - u, K - 0.5 + v, Z(1.305)], 0.055);
  for (const q of [-1, 1]) { bau.box('lokrot', X + q * 1.445, 1.62, Z(9.95), 0.015, 0.24, 0.8); nummer((u, v) => [X + q * 1.458, 1.62 + v, Z(9.95 + q * -u)], 0.075); }
}
