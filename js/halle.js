// Die Bahnhofshalle: Wände, Fenster, Säulen, Bögen, Dach, Oberlicht, Giebel, Bahnsteige, Gleise.
import * as THREE from 'three';
import { M, gewoelbePunkt, gewoelbeHoehe, zufall, dachLoch, schotterHoehe } from './masse.js';

const jochZ = i => -i * M.joch;
const laengsMatrix = x => new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(x, 0, 0);

function bogenOeffnung(mitte, breite, unten, kaempfer) {
  const r = breite / 2, p = new THREE.Path();
  p.moveTo(mitte - r, unten); p.lineTo(mitte - r, kaempfer); p.absarc(mitte, kaempfer, r, Math.PI, 0, true); p.lineTo(mitte + r, unten); p.closePath(); return p;
}

// Sprossenfenster: ort(u, v) liefert den Raumpunkt; u quer von -b/2 bis b/2, v = Höhe; oben(u) = obere Grenze
function sprossen(bau, ort, u0, u1, v0, oben, du, dv, nach, rz, fehlt, glas = 'glas', staerke = 0.045) {
  const nu = Math.round((u1 - u0) / du), max = Math.max(...Array.from({ length: 21 }, (_, i) => oben(u0 + (u1 - u0) * i / 20)));
  const nv = Math.ceil((max - v0) / dv), bu = (u1 - u0) / nu;
  for (let i = 0; i <= nu; i++) { const u = u0 + i * bu, h = oben(u); if (h > v0 + 0.05) bau.stab('eisen', ort(u, v0), ort(u, h), i % 2 ? staerke : staerke * 1.5, 0.07, nach); }
  for (let j = 0; j <= nv; j++) {
    const v = v0 + j * dv; let a = null, b = null;
    for (let k = 0; k <= 80; k++) { const u = u0 + (u1 - u0) * k / 80; if (oben(u) >= v - 1e-6) { a ??= u; b = u; } }
    if (a !== null && b - a > 0.1) bau.stab('eisen', ort(a, v), ort(b, v), 0.07, j % 3 ? staerke : staerke * 1.7);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = u0 + i * bu, b = a + bu, v = v0 + j * dv, ha = Math.min(v + dv, oben(a)), hb = Math.min(v + dv, oben(b));
    if (Math.max(ha, hb) < v + 0.04 || rz() < fehlt) continue;
    bau.viereck(glas, [ort(a, v), ort(b, v), ort(b, Math.max(v, hb)), ort(a, Math.max(v, ha))]);
  }
}

function fachwerkbogen(bau, punkt, n, dicke, nach) {   // punkt(i, 0|1): äußerer/innerer Gurt
  for (let i = 0; i < n; i++) {
    for (const g of [0, 1]) bau.stab('eisen', punkt(i, g), punkt(i + 1, g), dicke * 2.6, dicke * 1.1, nach);
    bau.stab('eisen', punkt(i, 0), punkt(i + 1, 1), dicke, dicke * 0.6, nach); bau.stab('eisen', punkt(i, 1), punkt(i + 1, 0), dicke, dicke * 0.6, nach);
  }
}

function wand(bau, x, f, rz) {
  const L = M.laenge, form = new THREE.Shape([[0, -0.7], [L, -0.7], [L, M.wandHoehe], [0, M.wandHoehe]].map(p => new THREE.Vector2(...p)));
  const innen = x < 0 ? 1 : -1, flaeche = x, r = f.breite / 2;
  for (let i = 0; i < M.joche; i++) form.holes.push(bogenOeffnung((i + 0.5) * M.joch, f.breite, f.bruestung, f.kaempfer));
  bau.extrudiert('putz', form, M.wandDicke, laengsMatrix(innen > 0 ? x - M.wandDicke : x));
  const px = d => flaeche + innen * d;
  for (let i = 0; i <= M.joche; i++) {   // Wandpfeiler
    const z = jochZ(i) + (i === 0 ? -0.45 : i === M.joche ? 0.45 : 0);
    bau.box('putz', px(0.12), 2.75, z, 0.24, 5.5, 0.9); bau.box('stein', px(0.16), 0.3, z, 0.32, 0.6, 1.02); bau.box('stein', px(0.17), 5.35, z, 0.34, 0.22, 1.06); bau.box('stein', px(0.14), 5.16, z, 0.28, 0.1, 0.98);
  }
  bau.box('stein', px(0.1), 7.2, -L / 2, 0.2, 0.3, L);
  bau.box('stein', px(0.04), 0.18, -L / 2, 0.08, 0.36, L);
  for (let i = 0; i < M.joche; i++) {
    const zm = -(i + 0.5) * M.joch, xf = flaeche - innen * 0.42, ort = (u, v) => [xf, v, zm - u];
    const oben = u => f.kaempfer + Math.sqrt(Math.max(0, r * r - u * u));
    sprossen(bau, ort, -r, r, f.bruestung, oben, f.breite / 5, 0.66, new THREE.Vector3(1, 0, 0), rz, 0.3, 'glas');
    bau.box('stein', px(0.05), f.bruestung - 0.07, zm, 0.55, 0.14, f.breite + 0.4);
    for (let k = 0; k < 18; k++) {   // Bogenrahmen aus Stein
      const a = Math.PI * k / 18, b = Math.PI * (k + 1) / 18, R = r + 0.14;
      bau.stab('stein', [px(0.03), f.kaempfer + R * Math.sin(a), zm - R * Math.cos(a)], [px(0.03), f.kaempfer + R * Math.sin(b), zm - R * Math.cos(b)], 0.12, 0.26, new THREE.Vector3(0, Math.sin((a + b) / 2), -Math.cos((a + b) / 2)));
      bau.stab('eisen', [xf, f.kaempfer + (r - 0.04) * Math.sin(a), zm - (r - 0.04) * Math.cos(a)], [xf, f.kaempfer + (r - 0.04) * Math.sin(b), zm - (r - 0.04) * Math.cos(b)], 0.1, 0.09, new THREE.Vector3(0, Math.sin((a + b) / 2), -Math.cos((a + b) / 2)));
    }
    bau.box('stein', px(0.1), f.kaempfer + r + 0.2, zm, 0.26, 0.5, 0.34);
  }
}

function saeulenreihe(bau, x) {
  const s = M.saeuleRadius;
  const profil = [[0, 0], [0.34, 0], [0.34, 0.16], [0.3, 0.2], [0.3, 0.85], [0.33, 0.9], [0.33, 0.98], [0.25, 1.05], [s, 1.15], [s * 0.92, 2.6], [s * 0.86, 4.9], [0.24, 4.95], [0.24, 5.02], [s * 0.86, 5.08], [0.22, 5.2], [0.3, 5.42], [0.36, 5.5], [0.36, 5.6], [0, 5.6]];
  for (let i = 1; i <= M.joche; i++) {
    const z = jochZ(i); bau.drehkoerper('eisen', profil, x, 0, z, 18); bau.box('eisen', x, 5.65, z, 0.7, 0.1, 0.7);
    bau.box('eisen', x, 6.45, z, 0.26, 1.5, 0.26);
  }
  for (let i = 0; i < M.joche; i++) {   // Gitterträger und Bogen zwischen den Säulen
    const z0 = jochZ(i), z1 = jochZ(i + 1), n = 10, q = new THREE.Vector3(0, 1, 0);
    for (const y of [6.5, 7.2]) bau.stab('eisen', [x, y, z0], [x, y, z1], 0.2, 0.08);
    for (let k = 0; k < n; k++) {
      const a = z0 + (z1 - z0) * k / n, b = z0 + (z1 - z0) * (k + 1) / n;
      bau.stab('eisen', [x + 0.04, 6.5, a], [x + 0.04, 7.2, b], 0.05, 0.06, q); bau.stab('eisen', [x - 0.04, 7.2, a], [x - 0.04, 6.5, b], 0.05, 0.06, q);
    }
    const zm = (z0 + z1) / 2, h = M.joch / 2 - 0.2, N = 16;
    fachwerkbogen(bau, (k, g) => { const t = Math.PI * k / N, d = g ? 0.26 : 0; return [x, 4.75 + (1.72 - d * 0.7) * Math.sin(t), zm + (h - d) * Math.cos(t)]; }, N, 0.045, new THREE.Vector3(1, 0, 0));
  }
}

function dach(bau, rz) {
  const g = M.gewoelbe, N = 26, ol = M.oberlicht, t0 = Math.acos(ol.halb / g.halb);   // Winkel am Rand des Oberlichts
  for (let i = 0; i <= M.joche; i++) {
    const z = Math.min(-0.12, Math.max(-M.laenge + 0.12, jochZ(i)));
    fachwerkbogen(bau, (k, s) => [...gewoelbePunkt(Math.PI * k / N, s ? 0.62 : 0.06), z], N, i === M.joche ? 0.11 : 0.075, new THREE.Vector3(0, 0, 1));
  }
  const QUER = 9, LAENGS = 60;
  for (const s of [0, 1]) for (let q = 0; q <= QUER; q++) {   // Pfetten
    const t = t0 * q / QUER, [x, y] = gewoelbePunkt(s ? Math.PI - t : t, 0.02); if (q % 2 === 0 || q === QUER) bau.stab('eisen', [x, y, 0], [x, y, -M.laenge], q === QUER ? 0.2 : 0.09, q === QUER ? 0.34 : 0.13);
  }
  for (const s of [0, 1]) for (let q = 0; q < QUER; q++) for (let l = 0; l < LAENGS; l++) {
    if (dachLoch(s, q, l)) continue;
    const a = t0 * q / QUER, b = t0 * (q + 1) / QUER, A = gewoelbePunkt(s ? Math.PI - a : a, -0.09), B = gewoelbePunkt(s ? Math.PI - b : b, -0.09), z = -(l + 0.5) * M.laenge / LAENGS;
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    bau.box('blech', mx, my + (rz() - 0.5) * 0.02, z, len + 0.06, 0.05, 1.04, 0, 0, Math.atan2(B[1] - A[1], B[0] - A[0]));
  }
  // Oberlicht: angehobener Glasstreifen in der Mitte
  const olY = x => gewoelbeHoehe(x, -0.1) + ol.hoch, OQ = 8, OL = 80, xq = i => g.mitte - ol.halb + 2 * ol.halb * i / OQ, zl = j => -M.laenge * j / OL;
  for (let i = 0; i <= OQ; i++) bau.stab('eisen', [xq(i), olY(xq(i)), 0], [xq(i), olY(xq(i)), -M.laenge], i % 4 ? 0.045 : 0.09, i % 4 ? 0.06 : 0.14);
  for (const s of [-1, 1]) { const x = g.mitte + s * ol.halb; bau.box('blech', x, olY(x) - 0.25, -M.laenge / 2, 0.05, 0.5, M.laenge); }
  for (let j = 0; j <= OL; j++) for (let i = 0; i < OQ; i++) bau.stab('eisen', [xq(i), olY(xq(i)), zl(j)], [xq(i + 1), olY(xq(i + 1)), zl(j)], j % 8 ? 0.035 : 0.09, 0.05);
  for (let j = 0; j < OL; j++) for (let i = 0; i < OQ; i++) if (rz() > 0.38) bau.viereck('glas', [[xq(i), olY(xq(i)), zl(j)], [xq(i + 1), olY(xq(i + 1)), zl(j)], [xq(i + 1), olY(xq(i + 1)), zl(j + 1)], [xq(i), olY(xq(i)), zl(j + 1)]]);
}

function seitenschiff(bau, saeule, wandX, seite) {
  const a = Math.min(saeule, wandX), b = Math.max(saeule, wandX), m = (a + b) / 2, h = (b - a) / 2;
  for (let i = 1; i <= M.joche; i++) {
    const z = jochZ(i) + (i === M.joche ? 0.15 : 0), N = 12;
    fachwerkbogen(bau, (k, g) => { const t = Math.PI * k / N, d = g ? 0.24 : 0; return [m - (h - d) * Math.cos(t), 5.5 + (1.7 - d) * Math.sin(t), z]; }, N, 0.045, new THREE.Vector3(0, 0, 1));
    bau.stab('eisen', [a, 7.28, z], [b, 7.28, z], 0.14, 0.18);
  }
  for (let q = 0; q < 5; q++) for (let l = 0; l < 40; l++) {   // Decke mit Löchern
    if (dachLoch(2 + seite, q + 3, l * 1.4)) continue;
    bau.box('decke', a + (q + 0.5) * (b - a) / 5, 7.43, -(l + 0.5) * 1.5, (b - a) / 5, 0.12, 1.5);
  }
}

function giebelLinie(oberkante, schritte = 40) {   // Umriss des Gewölbes von links nach rechts
  return Array.from({ length: schritte + 1 }, (_, k) => gewoelbePunkt(Math.PI * k / schritte, oberkante));
}

function kopfwand(bau, rz) {
  const g = M.gewoelbe, l = M.wandL - M.wandDicke, r = M.wandR + M.wandDicke;
  const p = [[l, -0.7], [r, -0.7], [r, 7.5], [M.saeuleR + 0.1, 7.5], ...giebelLinie(-0.1).reverse().slice(1, -1), [M.saeuleL - 0.1, 7.5], [l, 7.5]];
  const form = new THREE.Shape(p.map(q => new THREE.Vector2(...q))), t = M.tuer;
  const loch = bogenOeffnung(t.x, t.breite, 0, t.hoehe); form.holes.push(loch);
  const R = 3.6, yL = 7.6, lun = new THREE.Path(); lun.moveTo(g.mitte - R, yL); lun.absarc(g.mitte, yL, R, Math.PI, 0, true); lun.closePath(); form.holes.push(lun);
  bau.extrudiert('putz', form, 0.8, new THREE.Matrix4());
  sprossen(bau, (u, v) => [g.mitte + u, v, 0.35], -R, R, yL, u => yL + Math.sqrt(Math.max(0, R * R - u * u)), 0.72, 0.72, new THREE.Vector3(0, 0, 1), rz, 0.25);
  // Tür zur Wartehalle, verschlossen (zweiter Raum, später)
  bau.box('holz', t.x - t.breite / 4, t.hoehe / 2, 0.3, t.breite / 2 - 0.02, t.hoehe, 0.07); bau.box('holz', t.x + t.breite / 4, t.hoehe / 2, 0.3, t.breite / 2 - 0.02, t.hoehe, 0.07);
  sprossen(bau, (u, v) => [t.x + u, v, 0.3], -t.breite / 2, t.breite / 2, t.hoehe, u => t.hoehe + Math.sqrt(Math.max(0, t.breite * t.breite / 4 - u * u)), 0.4, 0.4, new THREE.Vector3(0, 0, 1), rz, 0.2);
  bau.box('stein', (l + r) / 2, 0.18, -0.04, r - l, 0.36, 0.08); bau.box('stein', (l + r) / 2, 7.2, -0.08, r - l, 0.3, 0.16);
}

function endgiebel(bau, rz) {
  const z = -M.laenge, unten = 6.1;
  for (const y of [5.75, unten]) bau.stab('eisen', [M.saeuleL, y, z], [M.saeuleR, y, z], 0.3, 0.1);
  for (let k = 0; k < 24; k++) { const a = M.saeuleL + 16.8 * k / 24, b = a + 0.7; bau.stab('eisen', [a, 5.75, z], [b, unten, z], 0.06, 0.05); bau.stab('eisen', [a, unten, z], [b, 5.75, z], 0.06, 0.05); }
  sprossen(bau, (u, v) => [u, v, z], M.saeuleL + 0.3, M.saeuleR - 0.3, unten, x => gewoelbeHoehe(x, 0.66), 0.9, 0.8, new THREE.Vector3(0, 0, 1), rz, 0.35, 'glas', 0.06);
  for (const [a, b] of [[M.wandL - M.wandDicke, M.saeuleL], [M.saeuleR, M.wandR + M.wandDicke]]) {   // Stirnwände der Seitenschiffe mit Durchgang
    const f = new THREE.Shape([[a, -0.7], [b, -0.7], [b, 7.5], [a, 7.5]].map(q => new THREE.Vector2(...q))), innenA = Math.max(a, M.wandL), innenB = Math.min(b, M.wandR);
    f.holes.push(bogenOeffnung((innenA + innenB) / 2, 3, 0, 3.6)); bau.extrudiert('putz', f, 0.7, new THREE.Matrix4().makeTranslation(0, 0, z - 0.7));
  }
}

function bahnsteige(bau, rz) {
  const e = M.bahnsteigEnde, q = M.querbahnsteig, l = M.wandL - 0.2, r = M.wandR + 0.2, s = 0.36;
  bau.box('pflaster', (l + r) / 2, -0.35, q / 2 + 0.1, r - l, 0.7, -q + 0.2);
  bau.box('pflaster', (l - s) / 2, -0.35, (q + e) / 2, -s - l, 0.7, q - e); bau.box('pflaster', (M.kante.rechts + s + r) / 2, -0.35, (q + e) / 2, r - M.kante.rechts - s, 0.7, q - e);
  for (const [x, v] of [[M.kante.links - s / 2, 1], [M.kante.rechts + s / 2, -1]]) for (let z = q; z > e + 0.1; z -= 1.2) bau.box('stein', x + v * (rz() * 0.02 + 0.01), -0.345 + rz() * 0.018, z - 0.6, s + 0.03, 0.7, 1.185, 0, (rz() - 0.5) * 0.01, (rz() - 0.5) * 0.012);
  for (let x = M.kante.links; x < M.kante.rechts - 0.1; x += 1.3) bau.box('stein', x + 0.65, -0.335, q - 0.05, 1.28, 0.7, 0.36);
}

function gleise(bau, rz) {
  const g = M.gleis;
  for (const m of g.mitten) {
    for (const s of [-1, 1]) { const x = m + s * (g.spur / 2 + 0.035), l = g.anfang - g.ende, z = (g.anfang + g.ende) / 2, o = g.oberkante; bau.box('schiene', x, o - 0.02, z, 0.07, 0.04, l); bau.box('schiene', x, o - 0.08, z, 0.018, 0.09, l); bau.box('schiene', x, o - 0.138, z, 0.125, 0.02, l); }
    for (let z = g.anfang - 0.3; z > g.ende; z -= 0.63) {
      const fern = z < -110; bau.box('schwelle', m + (rz() - 0.5) * 0.06, g.schwelle - 0.08 - rz() * 0.012, z + (rz() - 0.5) * 0.03, 2.5, 0.16, 0.25, (rz() - 0.5) * 0.02, (rz() - 0.5) * 0.03, (rz() - 0.5) * 0.008);
      if (!fern) for (const s of [-1, 1]) bau.box('schiene', m + s * (g.spur / 2 + 0.035), g.schwelle + 0.008, z, 0.3, 0.018, 0.16);
    }
    const p = M.prellbock;   // Prellbock
    for (const s of [-0.75, 0.75]) { bau.box('schwelle', m + s, 0.02, p, 0.26, 1.2, 0.26); bau.stab('schwelle', [m + s, 0.3, p + 0.1], [m + s, -0.55, p + 0.95], 0.2, 0.2); }
    bau.box('schwelle', m, 0.38, p - 0.22, 2.4, 0.36, 0.2);
  }
  const b = 7.8, zl = 90, geo = new THREE.PlaneGeometry(b, zl, 64, 620); geo.rotateX(-Math.PI / 2); geo.translate(b / 2, 0, -3 - zl / 2);
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setY(i, schotterHoehe(pos.getX(i), pos.getZ(i))); geo.computeVertexNormals(); bau.dazu('schotter', geo);
  bau.box('wasser', b / 2, -0.643, -3 - zl / 2, b, 0.03, zl - 0.1);
  // Gelände draußen: rund um die Halle, nicht darunter
  const h = -0.72, W = 340; bau.box('erde', 3.9, h - 0.1, -93 - W / 2, W, 0.2, W);
  bau.box('erde', M.wandL - 0.7 - 80, h - 0.1, -20, 160, 0.2, 150); bau.box('erde', M.wandR + 0.7 + 80, h - 0.1, -20, 160, 0.2, 150);
  bau.box('erde', -4.6, h - 0.1, -76, 10.2, 0.2, 34); bau.box('erde', 12.6, h - 0.1, -76, 10.2, 0.2, 34);
}

export function halleBauen(bau) {
  const rz = zufall(1907);
  wand(bau, M.wandL, M.fensterL, rz); wand(bau, M.wandR, M.fensterR, rz);
  saeulenreihe(bau, M.saeuleL); saeulenreihe(bau, M.saeuleR);
  seitenschiff(bau, M.saeuleL, M.wandL, 0); seitenschiff(bau, M.saeuleR, M.wandR, 1);
  dach(bau, rz); kopfwand(bau, rz); endgiebel(bau, rz); bahnsteige(bau, rz); gleise(bau, rz);
}
