// Echte Oberflächen: eigene Kacheln aus werkzeug/texturen.py, im Bildpunkt gemischt (Schäden, Schmutz, Rost).
// Koordinaten kommen in Metern aus bau.js; "teil" = (Zufallszahl je Bauteil, Flanschbreite für Nieten).
import * as THREE from 'three';
import { Fn, vec2, vec3, float, texture, uv, attribute, positionWorld, normalWorldGeometry, normalMap, mix, smoothstep, abs, fract, floor, min, max, step, clamp, sqrt, length, dot, select, sin, time, positionLocal, transformNormalToView, normalView } from 'three/tsl';
import { STOFFE, LICHT } from './stoffe.js';
import { M } from './masse.js';
import { pfuetzenMaske } from './wasser.js';

const GROESSE = { putz: 2.6, ziegel: 2.0, pflaster: 3.2, fliesen: 2.0, schotter: 1.7, rost: 0.8, holz: 0.8, stein: 1.3, blech: 1.04 };   // Meter je Kachel
export async function texturenLaden() {
  const hol = async (datei, farbe) => {
    const a = await fetch('texturen/' + datei + '.webp'); if (!a.ok) throw new Error('Oberfläche fehlt: ' + datei);
    const t = new THREE.Texture(await createImageBitmap(await a.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  const T = {}; await Promise.all([hol('fleck').then(t => T.fleck = t), hol('glas').then(t => T.glas = t), hol('blaetter', true).then(t => { T.blaetter = t; t.anisotropy = 4; }), hol('blaetter-n').then(t => T.blaetterN = t), hol('wandbild', true).then(t => { T.wandbild = t; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; }), ...Object.keys(GROESSE).flatMap(n => [hol(n + '-f', true).then(t => T[n + 'F'] = t), hol(n + '-n').then(t => T[n + 'N'] = t)])]);
  return T;
}

const ton = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b); };
const normale = xy => { const q = clamp(xy, -0.96, 0.96); return normalMap(vec3(q.mul(0.5).add(0.5), sqrt(max(0.05, dot(q, q).oneMinus())).mul(0.5).add(0.5))); };
const band = (a, b, c, d, x) => smoothstep(a, b, x).mul(smoothstep(c, d, x).oneMinus());

export function stoffeBauen(T) {
  const w = positionWorld, u = uv(), teil = attribute('teil', 'vec2'), zufall = teil.x, S = {};
  const lies = (n, p) => { const q = p.div(GROESSE[n]), a = texture(T[n + 'F'], q).rgb.toVar(), b = texture(T[n + 'N'], q).toVar(); return { f: a, n: b.xy.mul(2).sub(1), rauh: b.z, h: b.w }; };
  const fleck = p => texture(T.fleck, p).toVar(), steig = f => f.yz.mul(2).sub(1);
  const neu = (n, farbe, rauh, xy, metall = STOFFE[n][2], mehr = {}) => { const m = S[n] = new THREE.MeshStandardNodeMaterial(mehr); m.colorNode = farbe; m.roughnessNode = clamp(rauh, 0.08, 1); m.metalnessNode = float(metall); if (xy) m.normalNode = normale(xy); return m; };
  const versetzt = u.add(vec2(fract(zufall.mul(17.3)), fract(zufall.mul(5.7))).mul(4)), stueckTon = zufall.mul(0.5).add(0.75);   // jedes Bauteil ein anderer Ausschnitt und Ton
  const oben = smoothstep(0.6, 0.9, normalWorldGeometry.y);

  // Putz: blättert ab, darunter Ziegel; unten ein alter grüner Ölfarbsockel
  {
    const p = lies('putz', u), z = lies('ziegel', u), a = fleck(u.div(8.3).add(vec2(0.1, 0.37))), b = fleck(u.div(2.3).add(0.31)), lauf = fleck(vec2(u.x.div(1.7), u.y.div(14))).w;
    const s = a.x.mul(0.45).add(a.w.mul(0.27)).add(b.x.mul(0.28)).add(smoothstep(2.3, 0.3, w.y).mul(0.12)).add(smoothstep(6.2, 7.3, w.y).mul(0.04)).toVar();
    const frei = smoothstep(0.622, 0.630, s).toVar(), kante = band(0.606, 0.622, 0.630, 0.645, s), rauputz = smoothstep(0.575, 0.582, s);
    const hoch = w.y.add(b.w.sub(0.5).mul(0.03)), lack = smoothstep(2.02, 2.0, hoch).mul(smoothstep(0.60, 0.585, b.x.mul(0.7).add(a.w.mul(0.3)).add(smoothstep(1.0, 0.1, w.y).mul(0.06)))).mul(rauputz.oneMinus()).mul(step(w.z, 0.7)).toVar();
    let f = mix(p.f, p.f.mul(vec3(1.05, 0.98, 0.88)).mul(0.86), rauputz); f = mix(f, ton(0x7d8470).mul(p.h.mul(0.35).add(0.8)), lack.mul(0.85)); f = mix(f, ton(0x4d4a3c), band(1.965, 1.975, 2.0, 2.01, hoch).mul(lack).mul(0.7));
    const warte = step(0.7, w.z), tuerkis = warte.mul(smoothstep(0.0, 0.012, a.w.mul(0.5).add(b.x.mul(0.35)).add(a.x.mul(0.15)).sub(mix(0.475, 0.545, smoothstep(1.2, 5, w.y))))).mul(rauputz.oneMinus()).toVar(), saum = warte.mul(band(4.52, 4.535, 4.6, 4.615, hoch)).mul(rauputz.oneMinus());
    f = mix(f, ton(0x6d968a).mul(p.h.mul(0.3).add(0.72)).mul(b.w.mul(0.5).add(0.75)), tuerkis.mul(0.86)); f = mix(f, ton(0x7a4a34), saum.mul(0.55));
    f = f.mul(mix(1, 0.72, smoothstep(0.52, 0.72, lauf).mul(0.8))); f = f.mul(mix(1, 0.62, smoothstep(0.9, 0.05, w.y.add(a.w.sub(0.5).mul(1.2))))); f = mix(f, ton(0x5c5a38), smoothstep(0.62, 0.8, a.w).mul(smoothstep(1.4, 0.2, w.y)).mul(0.45));
    f = mix(f, z.f.mul(mix(1, 0.72, kante)), frei);
    neu('putz', f.mul(1.12), mix(mix(p.rauh, 0.55, lack), z.rauh, frei), mix(p.n.mul(1.2), z.n, frei).add(steig(a).mul(0.62).add(steig(b).mul(0.5)).mul(kante).mul(1.5)));
  }
  // Decke der Seitenschiffe: Putz, in den Löchern dunkle Latten
  {
    const p = lies('putz', u.mul(1.1)), h = lies('holz', u.yx), a = fleck(u.div(4.1).add(0.4)), b = fleck(u.div(1.1)), s = a.x.mul(0.65).add(b.x.mul(0.35)).toVar(), frei = smoothstep(0.585, 0.592, s), kante = band(0.57, 0.585, 0.592, 0.605, s), latte = abs(fract(u.y.div(0.09)).sub(0.5)), luecke = smoothstep(0.36, 0.42, latte);
    let f = mix(p.f, ton(0x6b4c2b), smoothstep(0.52, 0.72, a.w).mul(0.5)); f = mix(f, mix(h.f.mul(0.5), vec3(0.008), luecke), frei);
    neu('decke', f.mul(1.1), float(0.92), mix(p.n.mul(1.3), h.n.mul(0.7), frei).add(steig(a).mul(0.6).add(steig(b).mul(0.5)).mul(kante).mul(1.7)));
  }
  // Werkstein: Bahnsteigkante, Sockel, Gesimse
  {
    const p = lies('stein', versetzt), a = fleck(w.xz.div(3.1).add(w.y.div(2.3))), moos = smoothstep(0.56, 0.72, a.x).mul(smoothstep(0.35, -0.1, w.y)), nass = smoothstep(-0.02, -0.5, w.y);
    let f = p.f.mul(stueckTon.mul(0.4).add(0.6)).mul(mix(1.06, 0.55, smoothstep(0.55, 0.8, a.w).mul(0.7))); f = f.mul(mix(1, 0.62, nass)); f = mix(f, ton(0x565a30).mul(p.h.mul(0.8).add(0.5)), moos.mul(0.6));
    neu('stein', f, p.rauh.sub(oben.mul(0.12)), p.n.mul(1.1));
  }
  // Bahnsteig: Platten, vorn ein Feld aus Achteckfliesen, grünes Fliesenband an der Kante, Staub in den Fugen
  {
    const v = vec2(w.x, w.z.negate()), p = lies('pflaster', v.yx), k = lies('fliesen', v.add(vec2(0.41, 0.0))), a = fleck(v.div(6.7)), b = fleck(v.div(1.9).add(0.2)), links = w.x.negate(), rechts = w.x.sub(M.kante.rechts), aussen = max(links, rechts).toVar();
    const B = 0.25, streifen = step(0.41, aussen).mul(step(aussen, 0.41 + B)).mul(step(3.2, v.y)), vorn = 10.5, imFeld = max(step(v.y, vorn).mul(step(0.41, links)), step(v.y, 3)).toVar(), quer = step(vorn - B, v.y).mul(step(v.y, vorn)).mul(step(0.41, links)), gruen = clamp(streifen.add(quer), 0, 1).toVar();
    const g = vec2(select(streifen.greaterThan(0.5), aussen.sub(0.41), v.x.add(0.41)), select(streifen.greaterThan(0.5), v.y, v.y.sub(vorn - B))).div(B), fg = abs(fract(g).sub(0.5)), fuge = smoothstep(0.482, 0.492, max(fg.x, fg.y)), art = texture(T.fleck, floor(g).mul(vec2(0.137, 0.0913)).add(0.07)).level(0).toVar();
    const kaputt = smoothstep(0.0, 0.012, b.x.mul(0.5).add(a.x.mul(0.5)).add(art.w.sub(0.5).mul(0.25)).sub(mix(0.60, 0.53, smoothstep(12, 40, v.y)))), gf = mix(ton(0x56705f), ton(0x748c7a), art.x).mul(k.h.mul(0.15).add(0.85)).mul(b.w.mul(0.6).add(0.65));
    const weg = smoothstep(0.0, 0.01, a.x.mul(0.6).add(b.x.mul(0.4)).sub(mix(0.66, 0.60, smoothstep(6, 10, v.y)))), fliese = imFeld.mul(weg.oneMinus()).toVar(), gr = gruen.mul(kaputt.oneMinus()).toVar(), estrich = ton(0x675a46).mul(b.x.mul(0.8).add(0.55));
    let f = mix(p.f, mix(estrich, k.f.mul(1.02), weg.oneMinus()), imFeld), n = mix(p.n.mul(1.15), mix(steig(b).mul(0.2).add(p.n.mul(0.15)), k.n, weg.oneMinus()), imFeld), r = mix(p.rauh, mix(0.95, k.rauh, weg.oneMinus()), imFeld), h = mix(p.h, mix(0.2, k.h, weg.oneMinus()), imFeld);
    f = mix(f, mix(gf, ton(0x3a3124), fuge), gr); n = mix(n, k.n.mul(0.25), gr); r = mix(r, mix(0.4, 0.95, fuge), gr); h = mix(h, mix(0.75, 0.1, fuge), gr);
    // Staub und Erde: füllt zuerst die Fugen, liegt dichter an der Wand
    const wand = smoothstep(3.5, 0.2, min(w.x.sub(M.wandL), float(M.wandR).sub(w.x))), staub = smoothstep(0.0, 0.16, a.w.mul(0.75).add(b.x.mul(0.35)).add(wand.mul(0.16)).sub(h.mul(0.24)).sub(0.50)).toVar();
    f = mix(f, mix(ton(0x7a6b52), ton(0x54472f), b.x).mul(b.w.mul(0.5).add(0.75)), staub.mul(0.85)); n = mix(n, steig(b).mul(0.13).add(n.mul(0.3)), staub); r = mix(r, 0.97, staub); f = f.mul(mix(1.08, 0.8, smoothstep(0.55, 0.75, a.x)));
    const pm = pfuetzenMaske(T, v).toVar(), tief = pm.z.sub(h.sub(0.5).mul(0.13)), nass = smoothstep(0.0, 0.05, tief).mul(oben).toVar(), feucht = smoothstep(-0.42, 0.02, tief).mul(oben);   // Pfützen: Farbe und Glätte hier, Spiegelbild in wasser.js
    f = f.mul(mix(1, 0.5, feucht)).mul(mix(vec3(1), vec3(0.27, 0.28, 0.26), nass)); r = mix(mix(r, r.mul(0.62), feucht), 0.05, nass); n = mix(n, vec2(0), nass);
    const seite = lies('stein', u), m = neu('pflaster', mix(seite.f.mul(0.6), f, oben), mix(0.95, r, oben), mix(seite.n, n, oben)); m.pfuetze = { mitte: pm.xy, nass };
  }
  // Dach: Wellblech, je Tafel ein eigener Ausschnitt
  {
    const p = lies('blech', u.add(vec2(0, zufall.mul(9)))), a = fleck(w.xz.div(7).add(zufall.mul(0.05))); neu('blech', p.f.mul(stueckTon.mul(0.7).add(0.3)).mul(mix(1.1, 0.7, smoothstep(0.5, 0.75, a.x))), p.rauh, p.n.mul(1.9));
  }
  // Schotter mit Erde und Moos dazwischen
  {
    const v = vec2(w.x, w.z.negate()), p = lies('schotter', v), a = fleck(v.div(5.9).add(0.13)), b = fleck(v.div(1.3)), erde = smoothstep(-0.08, 0.14, a.x.mul(0.8).add(b.x.mul(0.25)).sub(p.h.mul(0.42)).sub(0.36)), gruen = smoothstep(0.5, 0.68, a.w);
    const ef = mix(ton(0x51432f), ton(0x4f5228), gruen.mul(0.75)).mul(b.x.mul(0.9).add(0.6)); neu('schotter', mix(p.f.mul(1.12), ef, erde.mul(0.9)), float(0.96), mix(p.n, steig(b).mul(0.4), erde.mul(0.85)));
  }
  // Alter Lack auf Blech: platzt ab, Rost darunter, Rostläufer nach unten
  const lackiert = (n, { schwelle, grund, laufUV, unten = 0, rauh = 0.5, blass = 1.2 }) => {
    const r = lies('rost', u), a = fleck(u.div(2.9)), b = fleck(u.div(0.71).add(0.4)), lauf = fleck(laufUV).w, s = a.x.mul(0.5).add(b.x.mul(0.5)).add(unten).toVar(), rost = smoothstep(schwelle, schwelle + 0.008, s), ring = band(schwelle - 0.022, schwelle - 0.014, schwelle, schwelle + 0.006, s), blase = band(schwelle - 0.03, schwelle, schwelle, schwelle + 0.02, s);
    const c = new THREE.Color(STOFFE[n][0]), farbe = vec3(c.r, c.g, c.b);
    let f = farbe.mul(mix(0.78, blass, smoothstep(0.3, 0.7, a.w))).mul(b.w.mul(0.35).add(0.85)); f = mix(f, ton(grund), ring.mul(0.6)); f = mix(f, r.f.mul(0.8), smoothstep(0.52, 0.74, lauf).mul(0.6)); f = mix(f, r.f, rost);
    return { f, r: mix(mix(rauh, rauh + 0.25, b.x), r.rauh, rost), n: mix(steig(b).mul(0.05), r.n, rost).add(steig(b).mul(blase).mul(0.9)), rost, metall: mix(STOFFE[n][2], 0.05, rost) };
  };
  {
    const naht = float(0).add(band(0.62, 0.68, 0.80, 0.88, w.y).mul(0.06)).add(band(1.40, 1.52, 1.575, 1.60, w.y).mul(0.05)).add(smoothstep(1.15, 0.7, w.y).mul(0.05)).add(band(2.72, 2.78, 2.95, 3.0, w.y).mul(0.05));
    const l = lackiert('wagen', { schwelle: 0.665, grund: 0x9a8a68, laufUV: vec2(u.x.div(0.9), u.y.div(7)), unten: naht, rauh: 0.42 }); neu('wagen', l.f.mul(1.05), l.r, l.n, l.metall);
    const d = lackiert('wagendach', { schwelle: 0.60, grund: 0xa8a294, laufUV: vec2(u.x.div(7), u.y.div(0.9)), rauh: 0.55, blass: 1.1 }); neu('wagendach', d.f.mul(1.08), d.r, d.n, d.metall);
  }
  // Eisen: dunkler Anstrich mit Rost; breite Flansche haben Nietreihen
  {
    const uv2 = versetzt, r = lies('rost', uv2), b = fleck(uv2.div(1.6)), a = fleck(w.xz.add(w.y).div(4.7)), s = b.x.mul(0.6).add(a.x.mul(0.4)), rost = smoothstep(0.56, 0.60, s), blase = band(0.53, 0.56, 0.57, 0.60, s);
    const flansch = step(0.12, teil.y), nx = abs(u.x).sub(teil.y.mul(0.5).sub(0.028)), ny = fract(u.y.div(0.11)).sub(0.5).mul(0.11), nd = vec2(nx, ny), l = length(nd), niet = smoothstep(0.0125, 0.0105, l).mul(flansch), rd = nd.mul(vec2(select(u.x.greaterThan(0), float(1), float(-1)), 1)).div(0.0125).mul(0.85), hof = smoothstep(0.022, 0.012, l).mul(flansch);
    let f = mix(ton(0x3b3c38).mul(b.w.mul(0.5).add(0.75)), r.f.mul(0.85), rost); f = mix(f, r.f.mul(0.6), hof.mul(0.6));
    neu('eisen', f.mul(1.0), mix(0.55, r.rauh, rost), mix(mix(steig(b).mul(0.06), r.n, rost).add(steig(b).mul(blase).mul(0.8)), rd, niet), mix(0.3, 0.05, rost));
  }
  { const r = lies('rost', versetzt), b = fleck(w.xz.div(1.9)), kopf = oben.mul(smoothstep(M.gleis.oberkante - 0.02, M.gleis.oberkante - 0.005, w.y)); neu('schiene', mix(r.f.mul(1.3).mul(b.x.mul(0.8).add(0.6)), ton(0x6f5644), kopf.mul(smoothstep(0.62, 0.4, b.w)).mul(0.6)), mix(r.rauh, 0.5, kopf.mul(0.7)), r.n.mul(kopf.mul(-0.5).add(1)), mix(0.12, 0.35, kopf)); }
  // Holz
  const holz = (n, dunkel, grau, xy = 1) => { const p = lies('holz', versetzt), b = fleck(w.xz.add(w.y).div(1.7)), c = new THREE.Color(STOFFE[n][0]), o = new THREE.Color(STOFFE.holz[0]), h = k => k.r * 0.2126 + k.g * 0.7152 + k.b * 0.0722, l = dot(p.f, vec3(0.2126, 0.7152, 0.0722)); neu(n, mix(p.f, vec3(l.mul(1.05), l, l.mul(0.92)), grau).mul(h(c) / h(o)).mul(stueckTon).mul(mix(1.15, dunkel, smoothstep(0.5, 0.7, b.x))), p.rauh, p.n.mul(xy)); };
  holz('schwelle', 0.8, 0.3); holz('holz', 0.55, 0.35); holz('stamm', 0.7, 0.4);
  // Kleinteile
  { const b = fleck(versetzt.div(0.42)), c = fleck(versetzt.div(0.13)), ab = smoothstep(0.6, 0.85, b.x.mul(0.6).add(c.x.mul(0.4))); neu('leder', mix(ton(0x46301f).mul(b.w.mul(0.7).add(0.65)), ton(0x8a7050), ab.mul(0.4)), mix(0.5, 0.85, ab), steig(c).mul(0.14), 0, { side: THREE.DoubleSide }); }
  { const b = fleck(versetzt.div(0.6)); neu('gummi', ton(0x141414).mul(b.x.mul(1.2).add(0.6)), b.x.mul(0.3).add(0.6), steig(b).mul(0.08)); }
  { const v = vec2(w.x, w.y), b = fleck(v.div(1.3)), l = fleck(vec2(w.x.div(0.5), w.y.div(4))).w; neu('zifferblatt', mix(ton(0xe9e2cc), ton(0x8a6a40), smoothstep(0.5, 0.8, b.x).mul(0.55).add(smoothstep(0.55, 0.8, l).mul(0.4))).mul(1.05), b.x.mul(0.5).add(0.25), null); }
  { const v = vec2(w.x, w.z.negate()), a = fleck(v.div(9)), b = fleck(v.div(1.1)); const c = fleck(v.div(0.23)), d = fleck(v.div(31)); neu('erde', mix(mix(ton(0x5d6a30), ton(0x8a8148), smoothstep(0.38, 0.66, a.x.mul(0.5).add(d.x.mul(0.5)))), ton(0x65532f), smoothstep(0.56, 0.7, b.w).mul(0.6)).mul(b.x.mul(0.6).add(0.35)).mul(c.x.mul(0.9).add(0.5)), float(1), steig(b).mul(0.5).add(steig(c).mul(0.7))); }
  neu('laub', ton(STOFFE.laub[0]), float(STOFFE.laub[1]), null).flatShading = true;
  neu('wasser', ton(STOFFE.wasser[0]), float(STOFFE.wasser[1]), null);   // Pfützen folgen in Schritt 6
  // Glas: 16 Scheiben zur Auswahl, etwa jede dritte gebrochen oder gesprungen
  {
    const z = floor(fract(zufall.mul(7.13)).mul(4)), art = fract(zufall.mul(3.77)), reihe = select(art.lessThan(0.36), float(0), select(art.lessThan(0.66), float(1), select(art.lessThan(0.84), float(2), float(3)))), q = clamp(u, 0.004, 0.996);
    const g = texture(T.glas, vec2(z.add(select(fract(zufall.mul(23.1)).greaterThan(0.5), q.x, q.x.oneMinus())).div(4), float(3).sub(reihe).add(q.y).div(4))).toVar(), wagen = step(4.5, w.x).mul(step(w.x, 7.8)).mul(step(w.y, 3.3)).mul(step(w.z, -10)), dach = step(9, w.y), innen = step(-1.7, w.x).mul(step(0.7, w.z)).mul(step(w.z, 17.2)).mul(step(w.y, 3));   // Schalterscheiben: dahinter ist kein Himmel
    const schmutz = clamp(g.z.mul(0.85).add(smoothstep(0.5, 0.8, g.w).mul(0.25)).mul(stueckTon), 0, 1).toVar();
    const m = neu('glas', mix(mix(ton(0x9fb0a6), ton(0xa3967a), schmutz), ton(0x26302a), g.y.mul(wagen.oneMinus()).mul(0.9)), mix(0.08, 0.9, schmutz), steig(fleck(u.div(3).add(zufall))).mul(0.03), 0, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
    m.opacityNode = g.x.mul(clamp(schmutz.mul(0.80).add(0.08).add(g.y.mul(0.6)), 0, 0.92)); m.alphaTest = 0.01;
    const hinten = vec3(...LICHT.horizont).mul(LICHT.himmel).mul(ton(0xd8c8a4)); m.emissiveNode = hinten.mul(schmutz.mul(0.30).mul(g.y.oneMinus())).mul(wagen.oneMinus()).mul(innen.oneMinus());   // Himmelslicht scheint durch den Staub
  }
  // Schutt und Wagen innen
  { const p = lies('putz', versetzt), z = lies('stein', versetzt), bruch = smoothstep(0.55, 0.75, abs(normalWorldGeometry.y)).oneMinus(), b = fleck(versetzt.div(0.7)); neu('brocken', mix(p.f, z.f.mul(0.8), bruch).mul(b.x.mul(0.7).add(0.6)).mul(stueckTon.mul(0.6).add(0.45)), float(0.93), mix(p.n, z.n.mul(1.3), bruch)); }
  { const p = lies('stein', versetzt), b = fleck(versetzt.div(0.5)); neu('ziegelstein', mix(mix(ton(0x8a5a44), ton(0x5e4034), zufall).mul(b.x.mul(0.9).add(0.55)).mul(p.h.mul(0.5).add(0.75)), ton(0x8c7f6a), smoothstep(0.42, 0.62, b.w).mul(0.55).add(oben.mul(0.25)).min(0.75)), float(0.93), p.n.mul(1.3)); }
  { const p = lies('blech', versetzt); neu('altblech', p.f.mul(stueckTon), p.rauh, p.n.mul(1.4)); }
  { const b = fleck(versetzt.div(0.4)), d = smoothstep(0.45, 0.7, b.x); neu('scherbe', mix(ton(0x3c4a44), ton(0x8a7f68), d.mul(0.7)), mix(0.06, 0.8, d), null); }
  { const p = lies('holz', versetzt), b = fleck(versetzt.div(1.1)), ab = smoothstep(0.56, 0.6, b.x); neu('innen', mix(ton(0x93805c).mul(b.w.mul(0.5).add(0.7)), p.f.mul(0.8), ab).mul(stueckTon.mul(0.3).add(0.75)), mix(0.45, 0.9, ab), p.n.mul(mix(0.25, 1, ab))); }
  { const b = fleck(versetzt.div(0.5)), c = fleck(versetzt.div(0.11)), riss = smoothstep(0.74, 0.77, b.x); neu('polster', mix(ton(0x4f3327).mul(b.w.mul(0.8).add(0.6)), ton(0x8f7c5c), riss.mul(0.8)), float(0.88), steig(c).mul(0.35)); }
  { const a = fleck(vec2(u.x.div(0.5), u.y.div(0.16))), b = fleck(u.div(0.6)), rinde = smoothstep(0.60, 0.66, a.x); neu('birke', mix(ton(0xcfc7b6).mul(b.x.mul(0.5).add(0.7)), ton(0x2c2620), rinde.mul(0.9)), float(0.85), steig(a).mul(0.2)); }
  // ---- Dampflok: schwarzer Lack, viel Rost, Moos auf allem, was nach oben zeigt
  {
    const lack = (n, schwelle, grund, rauh) => { const l = lackiert(n, { schwelle, grund, laufUV: vec2(u.x.div(0.8), u.y.div(5)), unten: smoothstep(0.9, 0.2, w.y).mul(0.07).add(oben.mul(0.03)), rauh, blass: 1.5 }), b = fleck(w.xz.div(1.3).add(w.y.div(2.1))), moos = smoothstep(0.35, 0.85, normalWorldGeometry.y).mul(smoothstep(0.42, 0.62, b.x.mul(0.6).add(b.w.mul(0.4)))).mul(smoothstep(0.7, 1.4, w.y)).toVar(), staub = smoothstep(0.2, 0.9, normalWorldGeometry.y).mul(0.42);
      let f = mix(l.f, ton(0x6f5a40), staub); f = mix(f, mix(ton(0x4a5524), ton(0x77803a), b.y), moos.mul(0.85)); neu(n, f, mix(l.r, 0.97, max(staub, moos)), l.n.add(steig(b).mul(0.7).mul(moos)), l.metall); };
    lack('lok', 0.505, 0x6a5440, 0.5); lack('lokrot', 0.52, 0x6a5440, 0.55); S.lok.colorNode = S.lok.colorNode.mul(1.45); { const c = S.lok.colorNode, g = dot(c, vec3(0.2126, 0.7152, 0.0722)); S.lok.colorNode = mix(vec3(g).mul(vec3(1.12, 1, 0.84)), c, 0.55); } S.lokrot.colorNode = S.lokrot.colorNode.mul(1.25);
    const b = fleck(versetzt.div(0.3)); neu('kohle', ton(0x1b1a1d).mul(b.x.mul(1.4).add(0.5)), b.w.mul(0.5).add(0.35), steig(b).mul(0.5));
  }
  { const b = fleck(versetzt.div(0.35)), matt = smoothstep(0.3, 0.75, b.x); neu('messing', mix(ton(0xa8864a), ton(0x6a5a36), matt), mix(0.3, 0.75, matt), steig(b).mul(0.06), mix(0.85, 0.35, matt)); neu('altgold', mix(ton(0x5a4028), ton(0x33261c), matt), mix(0.5, 0.9, matt), steig(b).mul(0.15), 0.35); neu('kerze', ton(0xd8caa4).mul(b.x.mul(0.6).add(0.6)), float(0.55), null); const e = fleck(u.add(zufall.mul(7)).div(1.7)), g = fleck(u.add(zufall.mul(3)).div(0.23)), r = lies('rost', versetzt), s = e.x.mul(0.62).add(g.x.mul(0.38)), ab = smoothstep(0.60, 0.612, s), saum = band(0.575, 0.60, 0.612, 0.63, s); neu('heizung', mix(mix(ton(0x9a9583), ton(0x7d6e55), saum.mul(0.8).add(smoothstep(0.45, 0.7, e.w).mul(0.5)).min(1)).mul(g.w.mul(0.25).add(0.85)), r.f.mul(1.15), ab), mix(0.5, r.rauh, ab), mix(steig(g).mul(0.05), r.n, ab).add(steig(g).mul(saum).mul(0.5))); }
  // Möbelholz mit altem Schellack; wo er fehlt, liegt graues Holz frei
  const moebel = (n, ton1, ab1) => { const p = lies('holz', versetzt), b = fleck(w.xz.add(w.y.mul(0.7)).div(0.9)), l = mix(1.02, dot(p.f, vec3(0.2126, 0.7152, 0.0722)).mul(5).clamp(0.22, 1.9), 0.9), ab = smoothstep(ab1, ab1 + 0.22, b.x.mul(0.72).add(b.w.mul(0.2)).add(p.h.mul(0.08))).mul(0.42), staub = oben.mul(0.42), c = ton(ton1).mul(l).mul(stueckTon.mul(0.35).add(0.7)); neu(n, mix(mix(c, ton(0x7d6446).mul(l.mul(0.75).add(0.15)), ab), ton(0x7a6b52), staub), mix(mix(p.rauh.mul(0.55), 0.92, ab), 0.95, staub), p.n.mul(mix(0.22, 0.8, ab))); };
  moebel('moebel', 0x54351f, 0.56); moebel('moebelhell', 0x7d4f2c, 0.52);
  { const q = texture(T.wandbild, u), m = neu('wandbild', q.rgb.mul(fleck(w.zy.div(2.3)).w.mul(0.3).add(0.85)), float(0.9), lies('putz', w.zy).n.mul(0.6), 0); m.opacityNode = q.a; m.alphaTest = 0.5; m.userData.keinSchatten = true; }
  { const b = fleck(versetzt.div(0.5)), falte = abs(fract(u.x).sub(0.5)), m = neu('schirm', ton(0xa81c2a).mul(b.x.mul(0.5).add(0.72)).mul(smoothstep(0.5, 0.47, falte).mul(0.3).add(0.7)), float(0.62), steig(b).mul(0.12), 0, { side: THREE.DoubleSide }); m.emissiveNode = vec3(0); }
  { const b = fleck(versetzt.div(0.09)); neu('halm', mix(ton(0x7d8448), ton(0xa8945c), b.w).mul(b.x.mul(0.5).add(0.7)), float(0.9), null); neu('kolben', ton(0x4f2f1a).mul(b.x.mul(0.9).add(0.5)), float(0.98), steig(b).mul(0.5)); }
  // Blätter und Gras: von hinten scheint die Sonne durch. "art" = (Bild x, Bild y, Ton, Wind)
  const pflanze = (n, farbe, wind, mehr = {}) => {
    const m = S[n] = new THREE.MeshSSSNodeMaterial({ side: THREE.DoubleSide, metalness: 0 }); m.colorNode = farbe; m.roughnessNode = float(0.62); m.thicknessColorNode = farbe.mul(vec3(1.25, 1.2, 0.55)); m.thicknessAttenuationNode = float(0.3); m.thicknessScaleNode = float(1); m.thicknessAmbientNode = float(0.05); m.thicknessDistortionNode = float(0.35);
    const w2 = positionLocal, t = time; m.positionNode = w2.add(vec3(sin(t.mul(1.3).add(w2.x.mul(1.7)).add(w2.z)), sin(t.mul(1.7).add(w2.z.mul(2.1))).mul(0.4), sin(t.mul(1.1).add(w2.x.mul(1.3)).add(2))).mul(wind)); return Object.assign(m, mehr);
  };
  const art = attribute('art', 'vec4');
  { const q = u.mul(0.98).add(0.01), bo = vec2(art.x.add(q.x).div(4), float(3).sub(art.y).add(q.y).div(4)), b = texture(T.blaetter, bo).bias(-1.2).toVar(), k = texture(T.blaetterN, bo).toVar(), grau = dot(b.rgb, vec3(0.2126, 0.7152, 0.0722)), welk = fract(art.z.mul(37.7)), warm = mix(vec3(0.92, 1.0, 0.9), vec3(1.16, 1.03, 0.72), welk.mul(welk));
    const m = pflanze('blatt', mix(vec3(grau), b.rgb, 0.86).mul(warm).mul(art.z), art.w.mul(u.y).mul(0.03)); m.opacityNode = b.a; m.alphaTest = 0.42; m.normalNode = normale(k.xy.mul(2).sub(1).mul(0.85)); m.roughnessNode = mix(float(0.8), 0.58, k.z); m.specularIntensityNode = float(0.3); m.thicknessAmbientNode = float(0.05); m.thicknessColorNode = b.rgb.mul(warm).mul(art.z).mul(vec3(1.35, 1.3, 0.5)).mul(k.z.mul(0.8).add(0.2)); }
  { const h = u.y, z = fract(art.z.mul(53.3)), saft = mix(ton(0x4e6030), ton(0x7f8450), z), f = mix(ton(0x2f3518), mix(saft, ton(0xb8a468), art.x), smoothstep(0, 0.7, h)).mul(art.z).mul(mix(1, 1.18, abs(u.x.sub(0.5)).mul(2))).mul(texture(T.fleck, w.xz.mul(2.3).add(w.y.mul(0.11))).x.mul(1.1).add(0.45)); const m = pflanze('gras', mix(f, ton(0xa08a54), smoothstep(0.82, 1, h).mul(0.45)), art.w.mul(h.mul(h)).mul(0.04)); m.normalNode = normale(vec2(u.x.sub(0.5).mul(1.1), 0)); }
  return S;
}
