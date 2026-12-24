import * as THREE from 'three';
import { vorbereiten } from './vorbereiten.js';
import { Fn, pass, mrt, output, velocity, velocityViewZ, vec2, vec3, vec4, mix, smoothstep, length, uniform, screenUV, screenCoordinate, time, interleavedGradientNoise, convertToTexture, normalWorldGeometry, min, max, clamp, screenSize } from 'three/tsl';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import { godrays } from 'three/addons/tsl/display/GodraysNode.js';
import { bilateralBlur } from 'three/addons/tsl/display/BilateralBlurNode.js';
import { depthAwareBlend } from 'three/addons/tsl/display/depthAwareBlend.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { LICHTKARTE, LICHT, NUR_LICHT } from './stoffe.js';
import { lichtLaden, lichtAnlegen, glanzAnlegen, himmelBild, himmelHell, zurSonne, indirekt } from './licht.js';
import { texturenLaden, stoffeBauen } from './oberflaechen.js';
import { M } from './masse.js';
import { Bau } from './bau.js';
import { halleBauen } from './halle.js';
import { dingeBauen } from './dinge.js';
import { wasserAnlegen, staubAnlegen } from './wasser.js';
import { Ton } from './ton.js';
import { naturBauen, naturStaemme } from './natur.js';
import { Laeufer } from './laufen.js';
import { Finger, HANDY } from './finger.js';

const el = id => document.getElementById(id);
const fehler = e => { console.error(e); el('meldung').textContent = 'Fehler: ' + (e.message || e); el('start').classList.remove('aus'); };
addEventListener('error', e => fehler(e.error || e)); addEventListener('unhandledrejection', e => { if (e.reason?.name !== 'SecurityError' && e.reason?.name !== 'WrongDocumentError') fehler(e.reason); });

const texturen = await texturenLaden(), materialien = stoffeBauen(texturen);   // echte Oberflächen, siehe oberflaechen.js
for (const n of ['glas', 'wasser', 'erde', 'schotter']) materialien[n].userData.keinSchatten = true;

// Schatten von der sonnenzugewandten Seite rechnen, sonst scheint an Wandkanten Licht durch
for (const m of Object.values(materialien)) m.shadowSide = m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide;

const renderer = new THREE.WebGPURenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene();
szene.backgroundNode = himmelBild(texturen, normalWorldGeometry); szene.fog = new THREE.FogExp2(new THREE.Color(...LICHT.horizont).multiplyScalar(1.3), 0.004);
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 66, innerWidth / innerHeight, 0.05, 420); kamera.rotation.order = 'YXZ'; kamera.layers.enable(1); kamera.layers.enable(2);

const sonne = new THREE.DirectionalLight(new THREE.Color(...LICHT.sonneFarbe), LICHT.sonne), s = zurSonne, mitte = new THREE.Vector3(3.9, 3, -30);
sonne.target.position.copy(mitte); sonne.position.copy(mitte).addScaledVector(s, 90); sonne.castShadow = true;
Object.assign(sonne.shadow.camera, { left: -38, right: 38, /* siehe schattenRahmen */ top: 22, bottom: -22, near: 10, far: 170 }); {   // Der Schatten deckt Halle und Wartehalle ab: Rahmen aus den Ecken des Bahnhofs ausrechnen
  sonne.updateMatrixWorld(); sonne.target.updateMatrixWorld(); const sicht = new THREE.Matrix4().lookAt(sonne.position, sonne.target.position, new THREE.Vector3(0, 1, 0)).setPosition(sonne.position).invert(), k = new THREE.Box3(); for (const x of [-11, 18]) for (const y of [-0.7, 14]) for (const z of [-72, 19]) k.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(sicht));
  Object.assign(sonne.shadow.camera, { left: k.min.x, right: k.max.x, bottom: k.min.y, top: k.max.y });
}
sonne.shadow.mapSize.setScalar(HANDY ? 4096 : 8192); sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.035;
sonne.shadow.camera.layers.enable(1); sonne.shadow.camera.layers.enable(2);   // Pflanzen werfen Schatten, auch wenn zuerst ein Spiegel gezeichnet wird
szene.add(sonne, sonne.target);

const licht = await lichtLaden(); lichtAnlegen(materialien, licht);
const t0 = performance.now(), bau = new Bau(); halleBauen(bau); dingeBauen(bau);
naturStaemme(bau); const halle = bau.netze(materialien, LICHTKARTE, licht.uv, NUR_LICHT); const pflanzen = naturBauen(bau, materialien); halle.add(pflanzen); szene.add(halle);
let dreiecke = 0; halle.traverse(n => { if (n.isMesh) { dreiecke += (n.geometry.index ?? n.geometry.attributes.position).count / 3 * (n.count ?? 1); n.matrixAutoUpdate = false; } });
sonne.shadow.autoUpdate = false; sonne.shadow.needsUpdate = true;   // nichts bewegt sich: Schatten einmal rechnen
const bauzeit = performance.now() - t0;

const schritt = nr => (n, von) => { el('meldung').textContent = `Der Bahnhof wird aufgebaut … Schritt ${nr} von 2: ${n} von ${von}`; };
await glanzAnlegen(materialien, renderer, szene, schritt(1)); wasserAnlegen(materialien, texturen, szene); const staub = staubAnlegen(szene);

// ---- Bildaufbau: Halle -> Sonnenstrahlen im Staub -> Kantenglättung -> Leuchten -> Kamera
const belichtung = uniform(1.35), linse = uniform(1), schaerfe = uniform(0.35), pipeline = new THREE.RenderPipeline(renderer);
const grund = pass(szene, kamera); grund.setMRT(mrt({ output, velocity: vec3(velocity, velocityViewZ) })); grund.getTexture('velocity').type = THREE.HalfFloatType;
const tiefe = grund.getTextureNode('depth'), strahlen = godrays(tiefe, kamera, sonne);
strahlen.raymarchSteps.value = 48; strahlen.density.value = 2.6; strahlen.maxDensity.value = 0.75; strahlen.distanceAttenuation.value = 1.4;
const strahlTon = uniform(new THREE.Color(1.6, 1.0, 0.5));
const kontakt = ao(tiefe, null, kamera); kontakt.resolutionScale = 0.5; kontakt.radius.value = 0.35; kontakt.samples.value = 8; kontakt.distanceExponent.value = 1.5; kontakt.thickness.value = 0.6;   // dunkle Ecken und Auflagen, vor allem im Schatten
const farbig = grund.getTextureNode('output'), hell = farbig.rgb.dot(vec3(0.2126, 0.7152, 0.0722)), schatten = mix(kontakt.getTextureNode().r.mul(0.8).add(0.2), 1, smoothstep(0.35, 1.6, hell).mul(0.8));
const gemischt = depthAwareBlend(convertToTexture(vec4(farbig.rgb.mul(schatten), 1)), bilateralBlur(strahlen.getTextureNode()).getTextureNode(), tiefe, kamera, { blendColor: strahlTon, edgeRadius: 2, edgeStrength: 2 });
const ruhig = convertToTexture(traa(gemischt, tiefe, grund.getTextureNode('velocity'), kamera)), glanz = bloom(ruhig, 0.28, 0.75, 1.6);
pipeline.outputNode = Fn(() => {
  const m = screenUV.sub(0.5), r2 = m.dot(m), k = linse.mul(0.09), o = m.mul(r2.mul(k).add(1).sub(k.mul(0.5))).add(0.5), saum = m.mul(r2).mul(linse.mul(0.0024));
  const px = vec2(1).div(screenSize), c = ruhig.sample(o).rgb.toVar(), n1 = ruhig.sample(o.add(vec2(px.x, 0))).rgb, n2 = ruhig.sample(o.sub(vec2(px.x, 0))).rgb, n3 = ruhig.sample(o.add(vec2(0, px.y))).rgb, n4 = ruhig.sample(o.sub(vec2(0, px.y))).rgb;
  const klein = min(c, min(min(n1, n2), min(n3, n4))), gross = max(c, max(max(n1, n2), max(n3, n4))), scharf = clamp(c.add(c.mul(4).sub(n1).sub(n2).sub(n3).sub(n4).mul(schaerfe)), klein, gross.mul(1.04));   // nachschärfen, ohne helle Säume
  const f = vec3(ruhig.sample(o.add(saum)).r.add(scharf.r.sub(c.r)), scharf.g, ruhig.sample(o.sub(saum)).b.add(scharf.b.sub(c.b))).max(0).add(glanz.sample(o).rgb);
  const rand = mix(0.3, 1, smoothstep(0.92, 0.28, length(m.mul(vec2(1, 1.08))).mul(1.2)));
  return vec4(f.mul(rand).mul(belichtung).mul(interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5).mul(0.035).add(1)), 1);
})();

// Das Auge gewöhnt sich: draußen wird die Blende kleiner und der Dunst dünner, in der Wartehalle geht sie etwas auf. In der Halle bleibt alles wie abgenommen.
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, BLENDE = { halle: 1.35, draussen: 0.4, warte: 1.9 }, auge = { v: null };
const blende = (dt, sofort) => { const z = laeufer.z, d = weich(-55, -66, z), w = weich(-0.5, 2.5, z), ziel = BLENDE.halle * (1 - d) * (1 - w) + BLENDE.draussen * d + BLENDE.warte * w; auge.v = auge.v === null || sofort ? ziel : auge.v + (ziel - auge.v) * (1 - Math.exp(-dt * 1.6)); belichtung.value = auge.v; strahlen.maxDensity.value = 0.75 - 0.67 * d - 0.15 * w; himmelHell.value = 1 - 0.62 * d; glanz.strength.value = 0.28 - 0.17 * d; };

const laeufer = new Laeufer(), tasten = new Set(); let gesperrt = false, messwerte = false, zieht = false;   // gesperrt = Spiel läuft
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat) ton.stumm = !ton.stumm; if (e.code === 'KeyQ' && !e.repeat) stufeWechseln(); if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); } if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code); });
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const ton = new Ton();
const spielen = an => { gesperrt = an; if (an) ton.start(); zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); finger.zeigen(an && beruehrt); if (!an) el('meldung').textContent = `Pause. ${beruehrt ? 'Tippen' : 'Klicken'} zum Weitergehen.`; };
const drehen = (x, y) => { laeufer.gier -= x; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - y)); };
let beruehrt = HANDY;   // zuletzt mit dem Finger (true) oder mit der Maus (false) gestartet
const finger = new Finger({ drehen, pause: () => spielen(false), ton: () => (ton.stumm = !ton.stumm), grafik: () => { stufeWechseln(); return !schnell; } });
el('start').addEventListener('pointerdown', e => { beruehrt = e.pointerType !== 'mouse'; });
document.addEventListener('fullscreenchange', () => { if (beruehrt && gesperrt && !document.fullscreenElement) spielen(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && beruehrt && gesperrt) { spielen(false); ton.ctx?.suspend?.(); } });
const gefangen = () => document.pointerLockElement === renderer.domElement;
// Lässt sich die Maus nicht einfangen, geht es trotzdem los: dann mit gedrückter Maustaste umsehen, Esc = Pause
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
el('start').addEventListener('click', async () => { if (!bereit) return; if (beruehrt) { spielen(true); try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* geht auch ohne Vollbild */ } return; } try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; drehen(e.movementX * 0.0021, e.movementY * 0.0021); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 66; kamera.updateProjectionMatrix(); });

let schnell = false;
const stufeWechseln = (s = !schnell) => { schnell = s; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (s ? 0.67 : 1)); for (const [r, f] of [[materialien.spiegel1, 0.5], [materialien.spiegel2, 0.4]]) r.reflector.resolutionScale = s ? 0.25 : f; staub.visible = !s; strahlen.raymarchSteps.value = s ? 24 : 48; kontakt.samples.value = s ? 4 : 8; };
for (const r of [materialien.spiegel1, materialien.spiegel2]) { const holen = r.reflector.getVirtualCamera.bind(r.reflector); r.reflector.getVirtualCamera = k => { const v = holen(k); v.layers.set(0); if (!schnell) v.layers.enable(2); return v; }; }
if (HANDY) stufeWechseln(true);   // Q: schnelle Stufe, am Handy von Anfang an
const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt;
  if (gesperrt) laeufer.schritt(dt, { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown') + finger.vor, seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft') + finger.seite, rennen: an('ShiftLeft', 'ShiftRight') || finger.rennen, ducken: an('KeyC') || finger.ducken, springen: an('Space') || finger.springen });
  ton.bild(dt, laeufer, gesperrt);
  const g = laeufer.weg * Math.PI / 0.75;
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012, laeufer.y + laeufer.auge + Math.abs(Math.cos(g)) * 0.022 - 0.022, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012);
  kamera.rotation.set(laeufer.nick, laeufer.gier, 0);
  blende(dt); pflanzen.userData.fern(laeufer.z); pipeline.render();
  if (++bilder && jetzt - seit > 500) { bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none'; if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}  Höhe ${laeufer.y.toFixed(2)}   ${laeufer.beruehrt}`; }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), schritt(2));
for (let i = 0; i < 2; i++) { renderer._nodes.nodeFrame.update(); bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = HANDY ? 'Tippen zum Losgehen' : 'Klicken zum Losgehen';

window.BH = { ton, finger, kontakt, stufeWechseln, staub, belichtung, linse, strahlen, strahlTon, glanz, indirekt, pipeline, bild, laeufer, kamera, szene, renderer, sonne, materialien, ohneMenue: () => el('start').classList.add('aus'),
  BLENDE, schaerfe, sicht: (x, z, gier = 0, nick = 0) => { Object.assign(laeufer, { x, z, gier, nick, y: z > M.querbahnsteig || x <= 0 || x >= M.kante.rechts ? 0 : M.gleis.schotter, vx: 0, vz: 0, vy: 0 }); blende(0, true); },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke, bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, aufrufe: renderer.info.render.drawCalls }) };
