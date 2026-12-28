// Unpacks the sculpted meshes (sculpt/sculpt.mjs) and dresses them in skin, cloth and hair.
import * as THREE from 'three';
import { unzlibSync } from 'three/examples/jsm/libs/fflate.module.js';
import packed from './flesh.bin';
import { V, rng } from './util.js';
import { detail, canvas } from './textures.js';

const raw = unzlibSync(packed), dv = new DataView(raw.buffer, raw.byteOffset), hl = dv.getUint32(0, true), dir = {};
for (const [n, k, o, r] of JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl)))) (dir[n] ||= {})[k] = [o + 4 + hl, r];
const cache = new Map(), LIN = Float32Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r);
/** One sculpt as geometry in metres, facing -z. flip mirrors left and right. */
export function geo(name, far = false, flip = false) {
  const k = name + far + flip; if (cache.has(k)) return cache.get(k); const e = dir[name], [at, own] = (far && e.far) || e.near, u = (o) => dv.getUint32(o, true), f = (o) => dv.getFloat32(o, true), N = u(at), I = u(at + 4), s = f(at + 20) * 0.1, lo = [0, 1, 2].map((a) => f(at + 8 + a * 4) * 0.1), P = new Float32Array(N * 3), D = new Float32Array(N * 3), C = new Float32Array(N * 3), W = new Float32Array(N), ix = N > 65535 ? new Uint32Array(I) : new Uint16Array(I); let o = at + 32;
  const sg = [(own ? 1 : -1) * (flip ? -1 : 1), 1, own ? 1 : -1]; for (let a = 0; a < 3; a++) { let p = 0; for (let i = 0; i < N; i++) { p = (p + raw[o + i] + (raw[o + N + i] << 8)) & 65535; P[i * 3 + a] = (lo[a] + p * s) * sg[a]; } o += 2 * N; } for (let a = 0; a < 7; a++) { let p = 0; for (let i = 0; i < N; i++) { p = (p + raw[o++]) & 255; if (a < 3) D[i * 3 + a] = (p - 128) / 127 * sg[a]; else if (a < 6) C[i * 3 + a - 3] = LIN[p]; else W[i] = p / 255; } }
  let p = 0; for (let i = 0; i < I; i++) { p += (raw[o + i] | (raw[o + I + i] << 8) | (raw[o + 2 * I + i] << 16)) << 8 >> 8; ix[i] = p; } if (flip) for (let i = 0; i < I; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  const g = new THREE.BufferGeometry(), at3 = (a) => new THREE.BufferAttribute(a, 3); g.setAttribute('position', at3(P)); g.setAttribute('normal', at3(D)); g.setAttribute('color', at3(C)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  if (0) { const M = new Float32Array(N * 3), A = name === 'childHead' ? 0.42 : 0.56, drop = name === 'childHead' ? 0.006 : 0.013; for (let i = 0; i < N; i++) { const w = W[i]; if (!w) continue; const y = P[i * 3 + 1] + 0.03, z = P[i * 3 + 2] + 0.005, c = Math.cos(A * w), n = Math.sin(A * w); M[i * 3 + 1] = y * c + z * n - y - drop * w; M[i * 3 + 2] = -y * n + z * c - z; } g.morphAttributes.position = [at3(M)]; g.morphTargetsRelative = true; }
  g.computeBoundingSphere(); if (g.morphAttributes.position) g.boundingSphere.radius *= 1.5; cache.set(k, g); return g;
}
/** Adds a sculpt to a parent. list collects the meshes that can switch to the lighter version. */
export function part(parent, name, mat, { at = [0, 0, 0], ry = 0, s = 1, flip = false, list = null } = {}) { const m = new THREE.Mesh(geo(name, false, flip), mat); m.position.set(...at); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; m.userData.sc = [name, flip]; parent.add(m); if (list && dir[name].far) list.push(m); return m; }
export const hasFar = (n) => !!dir[n]?.far;
export function lod(m, far) { if (m.isFar === far) return; m.isFar = far; for (const o of m.lod || []) { o.geometry = geo(o.userData.sc[0], far, o.userData.sc[1]); o.castShadow = !far; /* a soft patch under the feet is enough far away */ } }

import { DAY } from './day.js';
/* lit windows, bulbs and signs fade against daylight, in every standard material */
THREE.ShaderChunk.emissivemap_pars_fragment += '\nuniform float dayK;'; THREE.ShaderChunk.emissivemap_fragment += '\ntotalEmissiveRadiance*=1.-.8*dayK;';
/** The puddle picture, shared by the road and its reflection. view.js paints it. */
export const WET = { value: null };
const T = {}, tex = (k) => (T[k] ||= detail(k));
/** Standard material plus close-up surface detail taken from the object's own position, so no unwrapping is needed.
 *  kind: skin, cloth, grit, metal. size = metres per repeat. rim keeps a dark figure readable: its glow sits on the outline only. */
export function real(o = {}, { kind = 'grit', size = 0.5, bump = 0.6, rough = 0.3, rim = false, flat = false, foot = false, sss = 0, tone = 0.56, code = '', head = '', uni = null, sink = null, vert = '', vuni = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, ...o }), t = tex(kind); if (kind === 'skin') m.defines.NOSNOW = 1;
  m.onBeforeCompile = (s) => {
    s.uniforms.dT = { value: t }; s.uniforms.dayK = DAY; if (uni) Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP,oN;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position; oN=normal;' + vert); if (vuni) { Object.assign(s.uniforms, vuni); s.vertexShader = Object.keys(vuni).map((k) => `uniform float ${k};\n`).join('') + s.vertexShader; } s.vertexShader = s.vertexShader.replace('/**/', '');
    if (sink) for (const [k, u] of [['map_fragment', 'vMapUv'], ['normal_fragment_maps', 'vNormalMapUv'], ['emissivemap_fragment', 'vEmissiveMapUv']]) s.fragmentShader = s.fragmentShader.replace(`#include <${k}>`, (k === 'map_fragment' ? sink : '') + THREE.ShaderChunk[k].replaceAll(u, k === 'emissivemap_fragment' ? 'eU' : 'pU') + `\n#include <${k}>`.replace('#include <map_fragment>', '').replace('#include <normal_fragment_maps>', '/*NM*/').replace('#include <emissivemap_fragment>', '/*EM*/'));
    const NM = sink ? '/*NM*/' : '#include <normal_fragment_maps>', EM = sink ? '/*EM*/' : '#include <emissivemap_fragment>';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 oP,oN; uniform sampler2D dT; uniform mat3 normalMatrix; vec4 dS; ${uni ? Object.keys(uni).map((k) => `uniform ${uni[k].value.isTexture ? 'sampler2D' : uni[k].value.isColor ? 'vec3' : 'float'} ${k};`).join('') : ''}${head}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n vec3 aN=abs(oN), dq=oP*${(1 / size).toFixed(4)}; vec3 dB; ${flat ? 'if(aN.y>aN.x&&aN.y>aN.z){dS=texture2D(dT,dq.xz);dB=vec3(dS.x-.5,0.,dS.y-.5);}else if(aN.x>aN.z){dS=texture2D(dT,dq.zy);dB=vec3(0.,dS.y-.5,dS.x-.5);}else{dS=texture2D(dT,dq.xy);dB=vec3(dS.xy-.5,0.);} float mac=texture2D(dT,(aN.y>.7?oP.xz:aN.x>.7?oP.zy:oP.xy)*.043).a; diffuseColor.rgb*=.72+.56*mac;'
        : 'vec3 w3=pow(aN,vec3(3.)); w3/=w3.x+w3.y+w3.z; vec4 dx=texture2D(dT,dq.zy),dy=texture2D(dT,dq.xz),dz=texture2D(dT,dq.xy); dS=dx*w3.x+dy*w3.y+dz*w3.z; dB=vec3(0.,dx.y-.5,dx.x-.5)*w3.x+vec3(dy.x-.5,0.,dy.y-.5)*w3.y+vec3(dz.xy-.5,0.)*w3.z;'} roughnessFactor=clamp(roughnessFactor+(dS.b-.5)*${rough.toFixed(3)},.06,1.); diffuseColor.rgb*=${(1 - tone / 2).toFixed(3)}+${tone.toFixed(3)}*dS.b; ${foot ? 'diffuseColor.rgb*=mix(.42,1.,smoothstep(.1,1.5,oP.y+dS.a*.8-.4))*mix(.7,1.12,dS.a);' : ''} ${code}`)
      .replace(NM, `${NM}\n normal=normalize(normal+normalMatrix*dB*${(bump * 2).toFixed(3)}*smoothstep(${flat ? '45.,12.' : '16.,3.'},length(vViewPosition))${m.side === 2 ? '*faceDirection' : ''});`)
      .replace(EM, `${EM}\n${sink ? 'totalEmissiveRadiance*=1.-jamb; totalEmissiveRadiance*=1.-bar;' : ''}${rim ? 'totalEmissiveRadiance*=.1+2.2*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5); totalEmissiveRadiance*=clamp(vColor.g*4.,.03,1.);' : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${sss ? `reflectedLight.directDiffuse+=reflectedLight.directDiffuse*vec3(${sss.toFixed(2)},.02,0.);` : ''}`);
  }; m.uni = uni; m.customProgramCacheKey = () => [kind, size, bump, rough, rim, flat, foot, sss, tone, code.length, sink?.length, sink?.slice(0, 24), m.side, vert.length].join(); return m;
}
/* ---------- hair: cards with a strand texture ---------- */
let strandT = null; const strands = () => (strandT ||= canvas(128, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(31); for (let i = 0; i < 120; i++) { const x = R() * w, v = 20 + R() * 60 | 0; g.strokeStyle = `rgba(${v},${v * 0.92 | 0},${v * 0.86 | 0},1)`; g.lineWidth = 0.8 + R() * 1.7; g.beginPath(); g.moveTo(x, 0); const e = h * (0.55 + R() * 0.5), q = x + (R() - 0.5) * 26; g.bezierCurveTo(x + (R() - 0.5) * 16, e * 0.3, q, e * 0.7, q + (R() - 0.5) * 18, e); g.stroke(); } }));
let hairM = null; export const hairMat = () => (hairM ||= new THREE.MeshStandardMaterial({ map: strands(), alphaTest: 0.3, side: 2, roughness: 0.6, color: 0x55555a }));
/** curves: list of [points, width]. mid is the head centre the normals point away from. */
export function cards(curves, mid = V(0, 0.18, 0), seg = 8) {
  const P = [], N = [], U = [], I = [], a = V(0, 0, 0), t = V(0, 0, 0), s = V(0, 0, 0), n = V(0, 0, 0); curves.forEach(([pts, w], ci) => { const c = new THREE.CatmullRomCurve3(pts), base = P.length / 3, u0 = (ci * 0.37) % 1; for (let i = 0; i <= seg; i++) { const k = i / seg; c.getPoint(k, a); c.getTangent(k, t); n.copy(a).sub(mid).setY((a.y - mid.y) * 0.3).normalize(); s.crossVectors(t, n).normalize(); for (const q of [-1, 1]) { P.push(a.x + s.x * w * q * 0.5, a.y + s.y * w * q * 0.5, a.z + s.z * w * q * 0.5); N.push(n.x + s.x * q * 0.5, n.y, n.z + s.z * q * 0.5); U.push(u0 + (q + 1) * 0.22, 1 - k); } if (i) { const b = base + i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
