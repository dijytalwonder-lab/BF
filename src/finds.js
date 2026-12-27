// Lost things in every city: 20 cassettes with film songs and 10 old enamel signs. Always at the same places. Plugs in through mods.js.
// A find sends 'cassette' { n, city, i, name } (n = cassettes found in all cities together; the radio may open a song for it) or 'sign' { n, city, i, name }.
// Found numbers are kept in G.S.x.finds.got[city] = { c: [...], s: [...] }.
import * as THREE from 'three';
import { V, rng, clamp, angDiff } from './util.js';
import { CITY } from './cities.js';
import { SPOTS, ISLES, B, sdf, hit, water, pier, onRoad } from './ground.js';
import { canvas } from './textures.js';
export const TAPES = ['Rain on the Tin Roof', 'My Heart Is a Double-Decker', 'Moon over Majestic', 'Inspector, Look Away', 'Jasmine Express', 'One by Two Coffee', 'Tiger in a Silk Shirt', 'Last Show, First Row', 'Hello Hello Trunk Call', 'Umbrella for Two', 'Cycle Bell Disco', 'The Villain Also Cries', 'Coconut Moonlight', 'Night Bus to Hubli', 'Bangles and Bullets', 'Don’t Honk, I’m Dreaming', 'Sugarcane Boogie', 'Wrong Number Darling', 'Mister Moustache', 'Goodbye, Platform Four'];
export const SIGNS = ['Nandi Hair Oil', 'Three Parrots Matches', 'Royal Tooth Powder', 'Cauvery Soap', 'Elephant Brand Cement', 'Moonlight Lamp Oil', 'Victory Cycle Tyres', 'Golden Hen Ink', 'Minerva Radios', 'Snow White Blue'];
const NC = TAPES.length, NS = SIGNS.length, rs = (n) => '₹' + n.toLocaleString('en-IN');
/** The places: on pavements away from doors and piers, spread over the whole town, two cassettes on islands. */
export function places(city) {
  let h = 11; for (const c of CITY.id) h = h * 41 + c.charCodeAt(0); const R = rng(h * 97 + 5), out = [], ok = (x, z) => x > B.x0 + 12 && x < B.x1 - 12 && z > B.z0 + 12 && z < B.z1 - 12 && !water(x, z) && !pier(x, z, 2) && !hit(x, z, 0.8, 0.55) && !city.nearPlace(x, z, 9); for (let i = 0; i < 5; i++) R();
  for (const q of ISLES.filter((q) => q.r > 14).slice(0, 2)) for (let k = 0; k < 40; k++) { const a = R() * 6.28, d = q.r * (0.3 + 0.45 * R()), x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (ok(x, z)) { out.push({ x, z, yaw: a }); break; } }
  /* a free way from the road to the thing */ const clear = (s, x, z) => { for (let t = 0; t < 1; t += 0.06) if (hit(s.x + (x - s.x) * t, s.z + (z - s.z) * t, 0.6, 0.4)) return false; return true; };
  const L = SPOTS.filter((s) => !s.r.shut && s.r.w > 3); for (let gap = 230, tries = 0; out.length < NC + NS && gap > 20; tries++) { if (tries > 260) { tries = 0; gap *= 0.82; } const s = L[Math.floor(R() * L.length) % L.length], k = R() < 0.5 ? 1 : -1, o = s.r.w / 2 + 1.1 + R() * 0.9, x = s.x - s.fz * o * k, z = s.z + s.fx * o * k, e = sdf(x, z); if (e < 0.75 || e > 3 || !ok(x, z) || !clear(s, x, z) || out.some((q) => Math.hypot(q.x - x, q.z - z) < gap)) continue; out.push({ x, z, yaw: Math.atan2(s.fz * k, -s.fx * k) }); }
  /* mixed over the town, not all signs at one end */
  const isl = out.filter((q) => ISLES.some((i) => Math.hypot(i.x - q.x, i.z - q.z) < i.r)), rest = out.filter((q) => !isl.includes(q)), l = [...isl, ...rest]; return l.map((q, i) => ({ ...q, y: city.groundY(q.x, q.z), kind: i < NC ? 'c' : 's', i: i < NC ? i : i - NC }));
}
/** Counts for the diary. */
export const FINDS = (G) => { const g = G.S.x.finds?.got?.[CITY.id] || { c: [], s: [] }; return { c: g.c.length, s: g.s.length, C: NC, Z: NS }; };
export class Finds {
  static id = 'finds'; static save = { got: {} };
  constructor(G) {
    this.G = G; this.L = places(G.city).map((q) => ({ ...q, p: V(q.x, q.y, q.z) })); this.ping = 0; this.near = []; this.nearT = 0; this.o = new THREE.Object3D();
    const tape = canvas(256, 160, (g, w, h) => { g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9d9ae'; g.fillRect(14, 12, w - 28, 104); g.fillStyle = '#c2372a'; g.fillRect(14, 30, w - 28, 10); g.fillStyle = '#e79a2c'; g.fillRect(14, 44, w - 28, 7); g.fillStyle = '#17181b'; g.fillRect(62, 58, 132, 46); for (const x of [88, 168]) { g.fillStyle = '#f4efe2'; g.beginPath(); g.arc(x, 81, 16, 0, 7); g.fill(); g.fillStyle = '#17181b'; for (let i = 0; i < 6; i++) { g.save(); g.translate(x, 81); g.rotate(i * 1.047); g.fillRect(-2, 7, 4, 8); g.restore(); } } g.fillStyle = '#2a2320'; g.font = '700 14px Georgia'; g.fillText('FILM SONGS  •  SIDE A', 24, 27); });
    const plate = canvas(256, 170, (g, w, h) => { g.fillStyle = '#0d3f7c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2e9cf'; g.lineWidth = 7; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f3c63a'; g.beginPath(); g.arc(66, 88, 36, 0, 7); g.fill(); g.fillStyle = '#c2301f'; g.beginPath(); g.moveTo(66, 58); g.lineTo(90, 106); g.lineTo(42, 106); g.fill(); g.fillStyle = '#f8f1dc'; g.textAlign = 'center'; g.font = '700 40px "Nirmala UI",Georgia'; g.fillText('ನಂದಿ', 172, 78); g.font = '700 21px Georgia'; g.fillText('SINCE 1931', 172, 112); for (const [x, y, r] of [[30, 150, 13], [240, 26, 16], [205, 156, 9], [110, 12, 8], [250, 120, 9]]) { g.fillStyle = '#5b2a14'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#1b0f0a'; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill(); } });
    const mat = (m, e) => new THREE.MeshStandardMaterial({ map: m, emissiveMap: m, color: 0x8c8c8c, emissive: 0xffffff, emissiveIntensity: e, roughness: 0.6, metalness: 0 }), face = (g, side) => { /* the picture on both faces, its dark rim on the edges */ const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(n.getZ(i)) < 0.5) u.setXY(i, side, side); return g; };
    const mk = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = false; o.count = 0; o.layers.enable(0); G.view.scene.add(o); return o; }; this.mc = mk(face(new THREE.BoxGeometry(0.44, 0.28, 0.07), 0.01), mat(tape, 0.2), 6); this.ms = mk(face(new THREE.BoxGeometry(0.78, 0.52, 0.03), 0.02), mat(plate, 0.3), 6);
    const n = 12, g = new THREE.BufferGeometry(); this.gp = new Float32Array(n * 3).fill(-99); this.gc = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.gp, 3)); g.setAttribute('c', new THREE.BufferAttribute(this.gc, 3)); this.gl = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, s: { value: 900 } }, vertexShader: 'attribute vec3 c; varying vec3 k; uniform float t,s; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); k=c*(.75+.25*sin(t*2.6+position.x))*smoothstep(75.,35.,-m.z)*smoothstep(1.,9.,-m.z+2.); gl_PointSize=min(1.9*s/max(.6,-m.z),260.); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 k; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(k*pow(max(0.,1.-r),2.4),1.); }' })); this.gl.frustumCulled = false; this.gl.layers.set(1); this.gl.renderOrder = 4; G.view.scene.add(this.gl);
  }
  get got() { return (this.G.S.x.finds.got[CITY.id] ||= { c: [], s: [] }); }
  left() { const g = this.got; return this.L.filter((q) => !g[q.kind].includes(q.i)); }
  reset() { this.nearT = 0; }
  tick(dt) {
    const G = this.G, p = G.pl.p, c = G.car; if ((this.nearT -= dt) < 0) { this.nearT = 0.5; this.near = this.left().filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 80).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 6); }
    this.ping -= dt; const q = this.near[0]; if (!q) return; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 25 && this.ping < 0 && (!c || c.speed < 14)) { this.ping = 0.7 + d / 11; const pan = clamp(-Math.sin(angDiff(G.yaw, Math.atan2(-(q.x - p.x), -(q.z - p.z)))), -1, 1), v = 0.035 * (1.1 - d / 27); for (const [f, at] of q.kind === 'c' ? [[1319, 0], [1760, 0.09]] : [[784, 0], [1175, 0.11]]) G.sound.tone(f, f, 0.5, v, 'sine', { at, rev: 1, pan }); }
    if (d < (c ? (c.bike ? 2 : c.R + 1.5) : 1.5) && (!c || c.speed < 9)) this.take(q);
  }
  take(q) {
    const G = this.G, g = this.got, tape = q.kind === 'c', list = tape ? TAPES : SIGNS, a = g[q.kind]; a.push(q.i); this.nearT = 0; const n = a.length, all = Object.values(G.S.x.finds.got).reduce((s, x) => s + x[q.kind].length, 0), cash = tape ? 100 : 250; G.pay(cash, 'find'); G.ui.toast(`${tape ? 'CASSETTE' : 'OLD SIGN'} ${n}/${list.length}  •  ${list[q.i].toUpperCase()}  +${rs(cash)}`); [1046, 1319, 1568, 2093].forEach((f, i) => G.sound.tone(f, f, 0.6, 0.06, 'triangle', { at: i * 0.07, rev: 1 })); G.view.emit(16, V(q.x, q.y + 1, q.z), { c: tape ? [1, 0.75, 0.3] : [0.4, 0.75, 1], size: 0.05, life: 0.7, j: 2, g: -3 }); G.emit(tape ? 'cassette' : 'sign', { n: all, city: CITY.id, i: q.i, name: list[q.i] });
    const S = G.S; if (tape && n % 5 === 0 && n < NC) { S.stash += 600; S.med++; G.ui.toast(`${n} CASSETTES: ${rs(600)} AND FIRST AID`); } if (n === list.length) { const v = tape ? 5000 : 4000; S.stash += v; G.ui.toast(`${tape ? 'EVERY CASSETTE' : 'EVERY SIGN'} IN ${CITY.n.toUpperCase()}  +${rs(v)}`); G.sound.bell(); G.emit('respect', { v: tape ? 300 : 250, why: 'finds' }); } if (!G.mis.carry) G.save();
  }
  ui() {
    const G = this.G, t = G.t, o = this.o; let a = 0, b = 0, k = 0; for (const q of this.near) { if (this.got[q.kind].includes(q.i)) continue; const y = q.y + (q.kind === 'c' ? 1.02 + Math.sin(t * 1.7 + q.x) * 0.06 : 0.98); o.position.set(q.x, y, q.z); o.rotation.set(0, q.kind === 'c' ? t * 1.2 + q.x : t * 0.7 + q.z, 0.12); o.updateMatrix(); q.kind === 'c' ? this.mc.setMatrixAt(a++, o.matrix) : this.ms.setMatrixAt(b++, o.matrix); this.gp.set([q.x, y, q.z], k * 3); this.gc.set(q.kind === 'c' ? [0.85, 0.42, 0.1] : [0.16, 0.42, 0.8], k * 3); k++; }
    this.mc.count = a; this.ms.count = b; this.mc.instanceMatrix.needsUpdate = this.ms.instanceMatrix.needsUpdate = true; for (; k < 12; k++) this.gp[k * 3 + 1] = -99; for (const n of ['position', 'c']) this.gl.geometry.attributes[n].needsUpdate = true; this.gl.material.uniforms.t.value = t % 1000; this.gl.material.uniforms.s.value = innerHeight * G.view.r.getPixelRatio();
  }
  /** Shown only after buying the map in the café. */
  pins() { if (!this.G.S['lost_' + CITY.id]) return []; return this.left().map((q) => [q.p, q.kind === 'c' ? '#e58bff' : '#7fd4ff', '', 4]); }
}
