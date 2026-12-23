// Pfützen mit echter Spiegelung (die Halle wird gespiegelt noch einmal gezeichnet), fallende Tropfen und Staub in der Sonne.
import * as THREE from 'three';
import { Fn, vec2, vec3, vec4, float, reflector, uniform, positionWorld, positionLocal, cameraPosition, cameraWorldMatrix, attribute, time, uv, mix, smoothstep, max, min, length, dot, fract, floor, pow, exp, sin, clamp, select, texture, transformNormalToView, normalMap, sqrt } from 'three/tsl';
import { M } from './masse.js';
import { zurSonne } from './licht.js';

// x, z, halbe Breite, halbe Länge
export const PFUETZEN = [[-1.45, -11.9, 1.05, 1.5], [-1.7, -17.6, 0.85, 1.2], [-2.6, -23.3, 1.1, 1.5], [-1.2, -29, 0.7, 1.3], [-6.2, -14.6, 1.1, 0.9], [-2.2, -35, 1.2, 1.8], [-6.0, -42, 1.2, 1.4], [-1.6, -46, 0.9, 1.6], [10.0, -13, 1.1, 1.6], [9.6, -27.5, 0.9, 1.6], [10.4, -39, 1.2, 1.5], [-3.9, -4.6, 1.0, 0.65], [-5.2, 14.7, 0.9, 1.1], [-1.6, 9.9, 0.7, 1.0], [-2.5, -66, 1.3, 1.8]];
export const WASSER_GLEIS = -0.628;

export const pfuetzenMaske = (T, v) => Fn(() => {   // xy = Mitte der nächsten Pfütze, z = Tiefe (über 0 = Wasser)
  const n = texture(T.fleck, v.div(3.1).add(0.21)), f = texture(T.fleck, v.div(0.9)), q = n.w.sub(0.5).mul(1.5).add(f.x.sub(0.5).mul(0.34)).toVar(), b = vec3(0, 0, -9).toVar();
  for (const [x, z, bx, bz] of PFUETZEN) { const d = float(1).sub(length(v.sub(vec2(x, -z)).div(vec2(bx, bz)))).toVar(); b.assign(select(d.greaterThan(b.z), vec3(x, -z, d), b)); }
  return vec3(b.xy, b.z.add(q));
})();
const fresnel = (n, basis) => { const c = clamp(dot(cameraPosition.sub(positionWorld).normalize(), n), 0, 1); return basis.add(basis.oneMinus().mul(pow(c.oneMinus(), 4.2))); };

export function wasserAnlegen(S, T, szene) {
  const oben = vec3(0, 1, 0), spiegel = (y, fein) => { const r = reflector({ resolutionScale: fein, bounces: false }); r.target.rotation.x = -Math.PI / 2; r.target.position.set(3.9, y, -20); szene.add(r.target); return r; };
  const v = vec2(positionWorld.x, positionWorld.z.negate());
  {   // Bahnsteig
    const m = S.pflaster, r = spiegel(0.001, 0.5), p = m.pfuetze, nass = p.nass, d = v.sub(p.mitte), l = length(d), takt = time.div(fract(p.mitte.x.mul(7.7)).mul(2.5).add(2.2)).add(fract(p.mitte.y.mul(3.3))), ph = fract(takt), versatz = vec2(sin(floor(takt).mul(12.9)), sin(floor(takt).mul(7.1))).mul(0.3), e = d.sub(versatz), le = length(e).max(0.001), ring = sin(le.sub(ph.mul(0.9)).mul(75)).mul(exp(pow(le.sub(ph.mul(0.9)).div(0.075), 2).negate())).mul(ph.oneMinus()).mul(0.5);
    const welle = e.div(le).mul(ring).add(texture(T.fleck, v.div(1.4).add(time.mul(0.006))).yz.sub(0.5).mul(0.05)); r.uvNode = r.uvNode.add(vec2(welle.x, welle.y).mul(0.035));
    m.emissiveNode = r.rgb.mul(fresnel(oben, float(0.05))).mul(nass).mul(vec3(0.95, 0.97, 1)); m.needsUpdate = true; S.spiegel1 = r;
  }
  {   // Gleisbett
    const m = S.wasser, r = spiegel(WASSER_GLEIS, 0.4), w = texture(T.fleck, v.div(1.7).add(time.mul(0.008))).yz.sub(0.5).mul(0.06); r.uvNode = r.uvNode.add(w.mul(0.05)); const a = texture(T.fleck, v.div(1.1));
    const drin = smoothstep(-61, -59, positionWorld.z).max(1);
    m.colorNode = mix(vec3(0.018, 0.016, 0.009), vec3(0.05, 0.055, 0.02), smoothstep(0.58, 0.7, a.x)); m.roughnessNode = mix(float(0.09), 0.6, smoothstep(0.62, 0.72, a.x)); m.emissiveNode = r.rgb.mul(fresnel(oben, float(0.05))).mul(smoothstep(0.62, 0.72, a.x).oneMinus().mul(0.9).add(0.1)).mul(drin); m.needsUpdate = true; S.spiegel2 = r;
  }
}

export function staubAnlegen(szene) {   // Staubkörner: nur dort sichtbar, wo die Sonne hinkommt (gleicher Schatten wie die Halle)
  const zahl = 3200, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), k = attribute('korn', 'vec4'), raum = vec3(13, 5, 13);
  const zug = vec3(sin(time.mul(0.21).add(k.w.mul(40))).mul(0.25).add(time.mul(0.018)), sin(time.mul(0.17).add(k.x.mul(50))).mul(0.2).sub(time.mul(0.012)), sin(time.mul(0.19).add(k.y.mul(60))).mul(0.25));
  const mitte = fract(k.xyz.add(zug.sub(cameraPosition).div(raum))).sub(0.5).mul(raum).add(cameraPosition), gr = k.w.mul(k.w).mul(0.0075).add(0.0035);
  m.positionNode = mitte.add(cameraWorldMatrix.mul(vec4(positionLocal.xy, 0, 0)).xyz.mul(gr)); 
  const c = uv().sub(0.5), nah = length(positionWorld.sub(cameraPosition)); m.colorNode = vec3(0.9, 0.82, 0.7); m.opacityNode = smoothstep(0.5, 0.1, length(c)).mul(0.42).mul(smoothstep(0.35, 1.0, nah)).mul(smoothstep(6.4, 4, nah)); m.normalNode = transformNormalToView(vec3(...zurSonne.toArray()));
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.receiveShadow = true; n.name = 'staub'; szene.add(n); return n;
}
