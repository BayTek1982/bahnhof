// Kleinteile aus der Nähe: Säulenköpfe mit Blättern und Schnecken, Kanneluren, Fensterrahmen am Wagen, Dächer, Signale und Masten draußen.
// Nur Materialien ohne Lichtkarte benutzen (kein putz, stein, decke, pflaster, blech, schotter, wagen, wagendach), sonst passt das vorberechnete Licht nicht mehr.
import * as THREE from 'three';
import { M, zufall } from './masse.js';
const V = (...a) => new THREE.Vector3(...a);

// Gebogenes Blech aus Punkten: punkt(u, v) mit u, v in 0..1
export function flaeche(bau, mat, punkt, nu, nv, gross = 0.3, beidseitig = false) {
  const P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...punkt(i / nu, j / nv)); U.push(i / nu * gross, j / nv * gross); if (i < nu && j < nv) { const o = i * (nv + 1) + j; I.push(o, o + 1, o + nv + 1, o + 1, o + nv + 2, o + nv + 1); } }
  if (beidseitig) { const n = P.length / 3; I.push(...I.map((q, i) => I[i - i % 3 + 2 - i % 3] + n)); P.push(...P); U.push(...U); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return bau.dazu(mat, g);
}
function saeulen(bau) {
  const s = M.saeuleRadius;
  for (const x of [M.saeuleL, M.saeuleR]) for (let i = 1; i <= M.joche; i++) {
    const z = -i * M.joch;
    for (let k = 0; k < 14; k++) { const a = k * Math.PI / 7, c = Math.cos(a), n = Math.sin(a); bau.rohr('eisen', [x + c * s * 0.985, 1.24, z + n * s * 0.985], [x + c * s * 0.875, 4.8, z + n * s * 0.875], 0.0135, 0.0125, 6); }   // Stege
    for (const [lage, zahl, y0, h, r0, aus] of [[0, 8, 5.04, 0.24, 0.225, 0.11], [1, 8, 5.1, 0.33, 0.235, 0.14]]) for (let k = 0; k < zahl; k++) {   // Akanthusblätter, rollen oben nach außen
      const a = (k + lage * 0.5) * 2 * Math.PI / zahl, c = Math.cos(a), n = Math.sin(a);
      flaeche(bau, 'eisen', (u, v) => { const b = (u - 0.5) * 2, breit = 0.082 * (1 - 0.35 * v) * Math.sqrt(Math.max(0, 1 - Math.max(0, v - 0.7) ** 2 * 9)) * (1 + 0.13 * Math.sin(v * 22)), rolle = Math.max(0, v - 0.72) / 0.28, r = r0 + aus * v ** 2.2 - 0.03 * b * b + 0.02 * (1 - Math.abs(b)) * (1 - v), y = y0 + h * (v - 0.55 * rolle * rolle * 0.6), q = b * breit; return [x + c * r - n * q, y, z + n * r + c * q]; }, 6, 9, 0.2);
    }
    for (let k = 0; k < 4; k++) {   // Schnecken an den Ecken
      const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), pt = t => { const w = t * 10.5, q = 0.072 * (1 - t * 0.82); return [x + c * (0.385 + Math.cos(w) * q), 5.47 + Math.sin(w) * q, z + n * (0.385 + Math.cos(w) * q)]; };
      for (let j = 0; j < 20; j++) bau.stab('eisen', pt(j / 20), pt((j + 1) / 20), 0.05 * (1 - j / 40), 0.012, V(-n, 0, c)); bau.stab('eisen', [x + c * 0.22, 5.28, z + n * 0.22], pt(0), 0.045, 0.016, V(-n, 0, c));
    }
    bau.box('eisen', x, 5.585, z, 0.62, 0.035, 0.62); for (const [r, y] of [[0.335, 0.9], [0.305, 0.24], [0.255, 1.06], [0.215, 5.03]]) bau.dazu('eisen', new THREE.TorusGeometry(r, 0.014, 6, 28), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z));
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) * Math.PI / 4; bau.rohr('eisen', [x + Math.cos(a) * 0.32, 0.155, z + Math.sin(a) * 0.32], [x + Math.cos(a) * 0.32, 0.178, z + Math.sin(a) * 0.32], 0.016, 0.014, 6); }
  }
}
function wagen(bau) {   // Rahmen um die Fenster, Regenrinne, Griffstangen, Lüftungsgitter
  const w = M.wagen, x = M.gleis.mitten[w.gleis], hb = w.breite / 2, z0 = w.vorn, L = w.laenge, u = w.boden + 0.85, o = w.boden + 1.85;
  const rahmen = (a, b, s) => { const X = x + s * (hb + 0.006), n = V(s, 0, 0); for (const y of [u + 0.012, o - 0.012]) bau.stab('gummi', [X, y, z0 - a - 0.05], [X, y, z0 - b + 0.05], 0.026, 0.02, n); for (const q of [a + 0.012, b - 0.012]) bau.stab('gummi', [X, u + 0.05, z0 - q], [X, o - 0.05, z0 - q], 0.026, 0.02, n); };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) { const a = 2.35 + i * 1.72; rahmen(a, a + 1.15, s); bau.box('eisen', x + s * (hb + 0.02), u - 0.035, z0 - a - 0.575, 0.05, 0.018, 1.22, 0, 0, s * -0.25); }
    for (const [a, b] of [[0.74, 1.2], [L - 1.2, L - 0.74]]) { rahmen(a, b, s); bau.box('eisen', x + s * (hb + 0.03), w.boden + 0.72, z0 - a - 0.02, 0.03, 0.12, 0.04); bau.rohr('messing', [x + s * (hb + 0.045), w.boden + 0.74, z0 - a - 0.02], [x + s * (hb + 0.045), w.boden + 0.74, z0 - a - 0.13], 0.011, 0.009, 8); }
    bau.rohr('eisen', [x + s * (hb + 0.05), w.wand + 0.02, z0 - 0.1], [x + s * (hb + 0.05), w.wand + 0.02, z0 - L + 0.1], 0.026, 0.026, 8);
    for (let k = 0; k < 40; k++) for (const y of [w.boden + 0.02, w.boden + 0.68]) bau.rohr('eisen', [x + s * (hb - 0.002), y, z0 - 0.3 - k * (L - 0.6) / 39], [x + s * (hb + 0.007), y, z0 - 0.3 - k * (L - 0.6) / 39], 0.009, 0.006, 6);
  }
}
function draussen(bau) {
  const rz = zufall(505);
  for (const x of [-5, 12.8]) {   // Bahnsteigdächer: Sparren, Blenden, Rinnen, Streben
    const n = x < 0 ? 0.05 : -0.05, y = d => 3.55 + d * Math.tan(n);
    for (let k = 0; k <= 12; k++) bau.box('schwelle', x, 3.45, -65.8 - k * 1.366, 5.0, 0.085, 0.07, 0, 0, n);
    for (const s of [-1, 1]) { bau.box('holz', x + s * 2.6, y(s * 2.6) - 0.045, -74, 0.035, 0.24, 17.04); for (const z of [-68, -74, -80]) bau.stab('eisen', [x, 2.55, z], [x + s * 0.95, y(s * 0.95) - 0.12, z], 0.05, 0.06); }
    for (const z of [-65.5, -82.5]) bau.box('holz', x, 3.5, z, 5.2, 0.24, 0.035, 0, 0, n);
    const t = x < 0 ? -1 : 1, X = x + t * 2.68; bau.rohr('eisen', [X, y(t * 2.6) - 0.1, -65.6], [X, y(t * 2.6) - 0.13, -82.4], 0.06, 0.06, 10); bau.rohr('eisen', [X, y(t * 2.6) - 0.12, -80], [x + t * 0.13, 2.95, -80], 0.035, 0.035, 8); bau.rohr('eisen', [x + t * 0.13, 2.95, -80], [x + t * 0.13, 0.05, -80], 0.035, 0.035, 8);
    for (const z of [-68, -74, -80]) { bau.drehkoerper('eisen', [[0, 0.3], [0.13, 0.28], [0.17, 0.05], [0.19, 0], [0, 0]].reverse(), x, 0, z, 16); bau.drehkoerper('eisen', [[0.1, 3.15], [0.15, 3.2], [0.17, 3.3], [0.1, 3.34]], x, 0, z, 16); }
  }
  for (const [x, z] of [[9.9, -78], [3.9, -112]]) {   // Signale: Blenden, Linsen, Leiter
    bau.box('kohle', x, 5.2, z + 0.16, 0.62, 1.24, 0.02); for (const [y, m] of [[5.48, 'lokrot'], [4.95, 'scherbe']]) { bau.rohr(m, [x, y, z + 0.17], [x, y, z + 0.185], 0.1, 0.1, 22); flaeche(bau, 'gummi', (u, v) => { const a = Math.PI * (0.02 + 0.96 * u); return [x + Math.cos(a) * 0.125, y + Math.sin(a) * 0.125, z + 0.17 + v * 0.24 * (0.55 + 0.45 * Math.sin(a))]; }, 14, 2, 0.3, true); }
    for (const s of [-0.13, 0.13]) bau.rohr('eisen', [x + s, -0.4, z - 0.32], [x + s, 5.5, z - 0.16], 0.012, 0.012, 6); for (let k = 0; k < 18; k++) bau.rohr('eisen', [x - 0.13, 0.05 + k * 0.3, z - 0.308 + k * 0.0082], [x + 0.13, 0.05 + k * 0.3, z - 0.308 + k * 0.0082], 0.009, 0.009, 6); bau.box('schwelle', x, -0.45, z, 0.5, 0.5, 0.5);
  }
  const mast = k => ({ x: -10.6 + rz() * 0.5, z: -69 - k * 19, dx: (rz() - 0.5) * 0.35, h: 6.1 + rz() * 0.4 }), m = [0, 1, 2, 3, 4, 5].map(mast);   // Telegrafenmasten, Drähte hängen durch, einer ist gerissen
  const topf = (p, s, y) => [p.x + p.dx + s, p.h - y, p.z];
  for (const p of m) { bau.rohr('stamm', [p.x, -0.8, p.z], [p.x + p.dx, p.h, p.z], 0.12, 0.085, 10); for (const y of [0.35, 0.85]) { bau.box('schwelle', p.x + p.dx, p.h - y, p.z + 0.09, 1.3, 0.09, 0.07); for (const s of [-0.55, -0.25, 0.25, 0.55]) bau.drehkoerper('kerze', [[0, 0.13], [0.028, 0.12], [0.03, 0.08], [0.02, 0.075], [0.036, 0.05], [0.036, 0.02], [0, 0.02]].reverse(), p.x + p.dx + s, p.h - y + 0.05, p.z + 0.09, 10); } }
  for (let k = 0; k < m.length - 1; k++) for (const [s, y] of [[-0.55, 0.2], [-0.25, 0.2], [0.55, 0.2], [0.25, 0.7], [-0.55, 0.7]]) { if (k === 1 && s === 0.55) continue; const a = topf(m[k], s, y), b = topf(m[k + 1], s, y), h = 0.35 + rz() * 0.35, P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - h * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let j = 0; j < 10; j++) bau.rohr('gummi', P(j / 10), P((j + 1) / 10), 0.007, 0.007, 4); }
}
export function feinheitenBauen(bau) { saeulen(bau); wagen(bau); draussen(bau); }
