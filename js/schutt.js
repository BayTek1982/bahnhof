// Schutt, Scherben, Bretter, Kisten, Gepäckkarren, Hängelampen: was in vielen Jahren heruntergefallen und stehen geblieben ist.
import * as THREE from 'three';
import { M, zufall, dachLoch, gewoelbePunkt, schotterHoehe } from './masse.js';

const boden = (x, z) => x > M.kante.links && x < M.kante.rechts && z < M.querbahnsteig - 0.3 ? schotterHoehe(x, z) : 0;
// Eigene Zufallsfolge für die Bruchkanten, damit alle Stücke liegen bleiben, wo sie waren
const kr = zufall(6161), k01 = (a, b) => a + (b - a) * kr();
const flach = g => { const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); return h; };
function gebrochen(E, dicke, r) {   // Putzplatte mit ausgefransten, schrägen Bruchkanten und unebener Oberseite
  const n = r > 0.2 ? 9 : r > 0.1 ? 6 : 3, R = []; for (let k = 0; k < E.length; k++) { const a = E[k], b = E[(k + 1) % E.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), qx = (b[1] - a[1]) / l, qy = -(b[0] - a[0]) / l; for (let i = 0; i < n; i++) { const t = (i + (i ? k01(-0.3, 0.3) : 0)) / n, s = i ? k01(-0.09, 0.05) * Math.min(l, 0.3) : 0; R.push([a[0] + (b[0] - a[0]) * t + qx * s, a[1] + (b[1] - a[1]) * t + qy * s]); } }
  const N = R.length, ring = (f, z, zj) => R.map(p => { const q = f + k01(-0.035, 0.035); return [p[0] * q, p[1] * q, z + k01(-zj, zj)]; }), A = ring(0.96, 0, 0), B = ring(1.0, dicke * 0.55, dicke * 0.16), C = ring(0.95, dicke, dicke * 0.05), D = ring(0.55, dicke, dicke * 0.05), Z = [0, 0, dicke], P = [], T = (a, b, c) => P.push(...a, ...b, ...c);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const [u, o] of r > 0.1 ? [[A, B], [B, C], [C, D]] : [[A, B], [B, C]]) { T(u[i], u[j], o[j]); T(u[i], o[j], o[i]); } { const O = r > 0.1 ? D : C; T(O[i], O[j], Z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i] + P[i + 2] * 0.7, P[i + 1] + P[i + 2] * 0.7); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return flach(g);
}
function bestossen(b, h, t) {   // Ziegel mit abgeschlagenen Ecken
  const g = new THREE.BoxGeometry(b, h, t, 5, 2, 3), p = g.attributes.position, d = new Map(), ab = [k01(-1, 1) > 0 ? 1 : -1, k01(-1, 1) > 0 ? 1 : -1, k01(-1, 1) > 0 ? 1 : -1], tief = k01(0.1, 0.6);
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = v.map(q => Math.round(q * 2000)).join(); if (!d.has(k)) { const e = [Math.abs(v[0]) / b * 2, Math.abs(v[1]) / h * 2, Math.abs(v[2]) / t * 2], rand = e.filter(q => q > 0.99).length, ecke = v.every((q, j) => q * ab[j] > 0) && rand === 3 ? tief : 0; d.set(k, [v[0] * (1 - ecke * 0.4) + k01(-1, 1) * 0.0025 - Math.sign(v[0]) * (rand > 1) * k01(0, 0.006), v[1] * (1 - ecke * 0.5) + k01(-1, 1) * 0.002 - Math.sign(v[1]) * (rand > 1) * k01(0, 0.005), v[2] * (1 - ecke * 0.5) + k01(-1, 1) * 0.0025 - Math.sign(v[2]) * (rand > 1) * k01(0, 0.006)]); } p.setXYZ(i, ...d.get(k)); }
  return flach(g);
}
export function bruchstuecke(bau, rz) {
  const z01 = (a, b) => a + (b - a) * rz();
  const scheibe = (mat, x, z, r, dicke, neig = 0.1, y = null, ecken = 5 + Math.floor(rz() * 4), schmal = z01(0.55, 1)) => {   // unregelmäßiges flaches Bruchstück
    const f = new THREE.Shape(), a0 = rz() * 7, E = []; for (let k = 0; k < ecken; k++) { const a = a0 + (k + z01(-0.28, 0.28)) * 2 * Math.PI / ecken, q = r * z01(0.65, 1.05); E.push([Math.cos(a) * q, Math.sin(a) * q * schmal]); k ? f.lineTo(...E[k]) : f.moveTo(...E[0]); } f.closePath();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, (y ?? boden(x, z)) + r * Math.abs(neig) * 0.35, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + neig * z01(-1, 1), neig * z01(-1, 1), rz() * 6.3, 'YXZ')), new THREE.Vector3(1, 1, 1)); if (mat === 'brocken' && r > 0.045) bau.dazu(mat, gebrochen(E, dicke, r), m); else bau.extrudiert(mat, f, dicke, m);
  };
  const ziegel = (x, z, y = boden(x, z)) => { const t = 0.115 * (rz() < 0.3 ? 0.6 : 1), w = new THREE.Euler(z01(-0.12, 0.12), rz() * 6.3, z01(-0.15, 0.15)); bau.kasten('ziegelstein', bestossen(0.24, 0.066, t), [0.24, 0.066, t], new THREE.Matrix4().makeRotationFromEuler(w).setPosition(x, y + 0.034, z)); };
  const haufen = (x, z, r, zahl, steine = 0) => { for (let i = 0; i < zahl; i++) { const a = rz() * 6.3, d = r * rz() ** 0.6, g = z01(0.03, 0.22) * (1 - d / r * 0.5), h = Math.max(0, 1 - d / r) * r * 0.16 * rz(); scheibe('brocken', x + Math.cos(a) * d, z + Math.sin(a) * d, g, z01(0.012, 0.045), 0.3, boden(x, z) + h); } for (let i = 0; i < steine; i++) { const a = rz() * 6.3, d = r * rz(); ziegel(x + Math.cos(a) * d, z + Math.sin(a) * d); } };
  return { z01, scheibe, ziegel, haufen };
}
export function schuttBauen(bau) {
  const rz = zufall(1924), { z01, scheibe, ziegel, haufen } = bruchstuecke(bau, rz);
  // Putz unter den kaputten Stellen, vorn links ein größerer Haufen wie im Zielbild
  haufen(-5.4, -9.4, 1.1, 46, 5); haufen(-8.2, -12.6, 0.8, 34, 9); haufen(-3.4, -8.3, 0.7, 16, 1); haufen(-8.3, -30.5, 1.0, 44, 12); haufen(-6.8, -39, 0.9, 30, 4); haufen(-8.4, -50, 0.8, 30, 8); haufen(15.9, -9, 0.9, 40, 10); haufen(14.5, -18, 0.8, 26, 3); haufen(16, -33, 1.0, 44, 12); haufen(13.6, -46, 0.8, 26, 4); haufen(3.8, -24.6, 0.7, 20, 5); haufen(3.4, -1.4, 0.7, 26, 6);
  for (const [x, z, r, d] of [[-5.1, -9.1, 0.42, 0.05], [-5.75, -9.8, 0.34, 0.06], [-4.5, -8.9, 0.3, 0.04], [-8.2, -12.9, 0.4, 0.05], [-7.7, -30.2, 0.45, 0.06], [-8.4, -31, 0.36, 0.05], [15.7, -9.3, 0.42, 0.05], [15.8, -33.4, 0.45, 0.06], [3.7, -24.4, 0.34, 0.05], [-3.0, -7.9, 0.26, 0.035], [-8.3, -50.2, 0.4, 0.05]]) scheibe('brocken', x, z, r, d, 0.16, boden(x, z) + 0.03, 7, 0.75);
  // Vordergrund am Startpunkt: große Putzplatten, Scherben, Splitter
  haufen(-3.75, -9.5, 0.75, 60, 3); haufen(-2.9, -9.0, 0.5, 26, 0); for (const [x, z, r, d, h] of [[-3.7, -9.6, 0.36, 0.05, 0.02], [-3.95, -9.35, 0.27, 0.045, 0.07], [-3.3, -9.9, 0.2, 0.04, 0.01], [-2.7, -9.5, 0.15, 0.03, 0.01], [-4.3, -10.3, 0.3, 0.05, 0.01], [-2.35, -10.3, 0.12, 0.03, 0.01]]) scheibe('brocken', x, z, r, d, 0.14, h, 7, 0.78);
  for (let i = 0; i < 46; i++) { const a = rz() * 6.3, d = rz() ** 0.7 * 0.9; scheibe('scherbe', -2.75 + Math.cos(a) * d, -9.35 + Math.sin(a) * d * 0.7, i < 9 ? z01(0.09, 0.17) : z01(0.015, 0.06), 0.004, 0.06, null, 3 + (i & 1), z01(0.35, 0.8)); }
  for (let i = 0; i < 420; i++) { const l = rz() < 0.6, x = l ? M.wandL + 0.15 + rz() ** 2 * 8 : M.wandR - 0.15 - rz() ** 2 * 7.5; scheibe('brocken', x, -1 - rz() * 58, z01(0.012, 0.06), z01(0.006, 0.02), 0.15); }
  for (let i = 0; i < 38; i++) { const l = rz() < 0.5; ziegel(l ? z01(-8.8, -7) : z01(14.6, 16.6), -2 - rz() * 56); }
  // Glasscherben unter den Fenstern und dem Oberlicht
  for (let i = 0; i < 520; i++) { const t = rz(), x = t < 0.45 ? z01(-8.9, -6.6) : t < 0.6 ? z01(15, 16.7) : t < 0.8 ? z01(-5.6, -2.2) : z01(0.3, 7.5), z = t >= 0.6 && t < 0.8 ? z01(-11, -6.5) : -2 - rz() * 56; scheibe('scherbe', x, z, z01(0.012, 0.085), 0.004, 0.08, null, 3 + Math.floor(rz() * 3), z01(0.35, 0.9)); }
  // Heruntergefallene Blechtafeln unter den Dachlöchern, zwei hängen noch schräg
  let n = 0; for (const s of [0, 1]) for (let q = 0; q < 9; q++) for (let l = 0; l < 58; l++) if (dachLoch(s, q, l) && n < 26 && rz() < 0.42) { const t = Math.acos(M.oberlicht.halb / M.gewoelbe.halb) * (q + 0.5) / 9, x = gewoelbePunkt(s ? Math.PI - t : t)[0] + z01(-0.8, 0.8), z = -l - 0.5 + z01(-0.8, 0.8); if (x > 4.3 && z < -12 && z > -53 || x < 0 && z > -14.5) continue; n++; bau.box('altblech', x, boden(x, z) + 0.07, z, 0.72, 0.02, z01(0.6, 1.02), z01(-0.09, 0.09), rz() * 6.3, z01(-0.12, 0.12)); }
  // Bretter und Äste
  for (let i = 0; i < 30; i++) { const l = rz() < 0.6, x = l ? z01(-8.6, -5) : z01(13, 16.4), z = -4 - rz() * 54; bau.box('holz', x, boden(x, z) + 0.02, z, z01(0.07, 0.16), 0.025, z01(0.5, 1.9), z01(-0.02, 0.02), rz() * 6.3, z01(-0.05, 0.05)); }
  for (let i = 0; i < 150; i++) { const x = z01(-8.6, 16.4), z = -2 - rz() * 57, a = rz() * 6.3, l = z01(0.08, 0.42), y = boden(x, z) + 0.012; if (x > 4.4 && x < 7.8 && z < -13 && z > -53) continue; const mx = x + Math.cos(a) * l * 0.5, mz = z + Math.sin(a) * l * 0.5; bau.rohr('stamm', [x, y, z], [mx, y + 0.015, mz], 0.006, 0.005, 5); bau.rohr('stamm', [mx, y + 0.015, mz], [mx + Math.cos(a + 0.5) * l * 0.5, y, mz + Math.sin(a + 0.5) * l * 0.5], 0.005, 0.002, 5); }
  // Steinplatte an der Wand, zwei Latten daneben
  { const p = M.platte; bau.box('brocken', p.x, 0.68, p.z, 0.05, 1.42, 0.95, 0, 0, 0.24); bau.stab('holz', [-8.35, 0, p.z + 0.75], [-8.93, 1.75, p.z + 0.68], 0.06, 0.03); bau.stab('holz', [-8.2, 0, p.z + 0.9], [-8.93, 2.1, p.z + 0.98], 0.05, 0.03); }
  // Kisten aus Latten
  const kiste = (x, y, z, B, H, T, dreh) => { const m = new THREE.Matrix4().makeRotationY(dreh).setPosition(x, y, z), t = (a, b, c, d, e, f) => { const g = new THREE.BoxGeometry(d, e, f); bau.kasten('holz', g, [d, e, f], new THREE.Matrix4().makeTranslation(a, b, c).premultiply(m)); }; const k = 4; for (let i = 0; i < k; i++) { const h = H * (i + 0.5) / k, e = H / k - 0.012; for (const s of [-1, 1]) { t(0, h, s * T / 2, B, e, 0.016); t(s * B / 2, h, 0, 0.016, e, T); } if (i !== 2) t(0, H, T * ((i + 0.5) / k - 0.5), B, 0.016, T / k - 0.012); } for (const a of [-1, 1]) for (const b of [-1, 1]) t(a * (B / 2 - 0.03), H / 2, b * (T / 2 - 0.03), 0.04, H, 0.04); };
  { const k = M.kisten; kiste(k.x, 0, k.z - 0.32, 0.72, 0.46, 0.52, 0.1); kiste(k.x - 0.08, 0, k.z + 0.42, 0.6, 0.4, 0.48, -0.25); kiste(k.x + 0.02, 0.475, k.z - 0.3, 0.5, 0.32, 0.4, 0.5); }
  // Gepäckkarren
  { const k = M.karren, x = k.x, z = k.z; for (const s of [-0.42, 0.42]) { bau.box('eisen', x + s, 0.42, z, 0.05, 0.06, 1.8); for (const q of [-0.6, 0.6]) { bau.rohr('eisen', [x + s * 0.8 - 0.02, 0.2, z + q], [x + s * 0.8 + 0.02, 0.2, z + q], 0.2, 0.2, 20); bau.box('eisen', x + s * 0.8, 0.3, z + q, 0.03, 0.22, 0.05); } } for (let i = 0; i < 9; i++) if (i !== 5) bau.box('holz', x, 0.465, z - 0.8 + i * 0.2, 0.88, 0.028, 0.17, z01(-0.02, 0.02), z01(-0.03, 0.03), 0); for (const s of [-0.4, 0.4]) bau.stab('eisen', [x + s, 0.42, z - 0.88], [x + s, 1.0, z - 1.02], 0.035, 0.035); bau.stab('eisen', [x - 0.4, 1.0, z - 1.02], [x + 0.4, 1.0, z - 1.02], 0.035, 0.035); bau.stab('eisen', [x, 0.36, z + 0.9], [x + 0.25, 0.04, z + 1.75], 0.035, 0.035); }
  // Hängelampen in den Seitenschiffen, eine fehlt, eine hängt schief
  const schirm = [[0.03, 0.2], [0.05, 0.2], [0.07, 0.13], [0.2, 0.05], [0.24, 0], [0.225, 0], [0.19, 0.04], [0.06, 0.11], [0.03, 0.12]];
  for (const x of [(M.saeuleL + M.wandL) / 2, (M.saeuleR + M.wandR) / 2]) for (let i = 0; i < 10; i++) { if ((i * 7 + (x > 0 ? 3 : 0)) % 6 === 2) continue; const z = -(i + 0.5) * 6; bau.rohr('gummi', [x, 7.35, z], [x + 0.02, 4.75, z], 0.009, 0.009, 5); bau.drehkoerper('eisen', schirm, x + 0.02, 4.55, z, 20); }
  // Kleineisen im Gleis: Schrauben und Laschen
  for (const m of M.gleis.mitten) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = m + s * (M.gleis.spur / 2 + 0.035), z = -7 - i * 11.7 - (s > 0 ? 4 : 0); for (const q of [-1, 1]) bau.box('eisen', x + q * 0.022, -0.45, z, 0.018, 0.07, 0.5); for (const q of [-0.18, -0.06, 0.06, 0.18]) bau.rohr('eisen', [x - 0.045, -0.45, z + q], [x + 0.045, -0.45, z + q], 0.012, 0.012, 6); }
}
