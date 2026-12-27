// Shows the way: glowing arrows on the road, the next turn in words, and the player's own pin on the map.
import * as THREE from 'three';
import { V, clamp, angDiff, dist2 } from './util.js';
import { route, onRoad, sdf, B } from './ground.js';
const GAP = 6, NEAR = 5, FAR = 72, N = 14, $ = (s) => document.querySelector(s);
/** The arrow signs of the turn panel, drawn in a 24 x 24 box. Right turns are mirrored left turns. */
const SIGN = { straight: 'M12 2l7 8h-4.500v12h-5V10H5z', left: 'M2 9l8-7v4.500h5a6 6 0 0 1 6 6V22h-5v-8.500a2 2 0 0 0-2-2h-4V16z', back: 'M6 22l-5.500-7H4V9.500a7.500 7.500 0 0 1 15 0V22h-5V9.500a2.500 2.500 0 0 0-5 0V15h3.500z', here: 'M12 1.500a7.500 7.500 0 0 0-7.500 7.500c0 5.500 7.500 13.500 7.500 13.500S19.500 14.500 19.500 9A7.500 7.500 0 0 0 12 1.500zm0 4.700A2.800 2.800 0 1 1 12 11.800 2.800 2.800 0 0 1 12 6.200z' };
export class Guide {
  constructor(G) {
    this.G = G; this.l = null; this.L = []; this.turns = []; this.wait = 0; this.at = null; this.hud = 0;
    const s = new THREE.Shape(), w = 0.85, t = 0.62, k = 0.95; s.moveTo(0, k); s.lineTo(w, -0.1); s.lineTo(w, -0.1 - t); s.lineTo(0, k - t); s.lineTo(-w, -0.1 - t); s.lineTo(-w, -0.1); s.closePath(); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying float a; void main(){ a=instanceColor.r; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(1.,.42,.02)*(1.1+1.9*a),min(1.,a*1.7)); }' }), N); this.m.setColorAt(0, new THREE.Color(1, 1, 1)); this.m.count = 0; this.m.frustumCulled = false; this.m.renderOrder = 13; this.m.layers.set(1); G.view.scene.add(this.m);
    this.mt = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.c = new THREE.Color(); this.p = V(0, 0, 0); this.s = V(1, 1, 1);
  }
  /** Works out the way from the player to the goal, and the turns on it. Called every second, and at once after a wrong turn. */
  plan() {
    const G = this.G, T = G.pl.p, Q = G.goal; this.wait = 0.5; let l = null; this.wet = false;
    if (Q && dist2(Q, T) > 25) { if (G.car?.kind === 'boat' || G.city.isle(T)) { l = [{ x: T.x, z: T.z }, { x: Q.x, z: Q.z }]; this.wet = true; } else l = route(T, Q, !!G.car && Q !== G.mis.car?.p && !(G.chap === 0 && G.mis.step < 3)); }
    this.l = l && l.length > 1 ? l : null; G.gps = this.l; this.L = []; this.turns = []; this.at = null; if (!this.l) return null; let s = 0; this.L.push(0); for (let i = 1; i < l.length; i++) this.L.push((s += Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z))); this.len = s; this.where(); if (!this.wet) this.bends(); return this.l;
  }
  /** Point and direction s metres along the way. */
  along(s) { const l = this.l, L = this.L; s = clamp(s, 0, this.len); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } const d = L[b] - L[a] || 1, k = (s - L[a]) / d; return { x: l[a].x + (l[b].x - l[a].x) * k, z: l[a].z + (l[b].z - l[a].z) * k, fx: (l[b].x - l[a].x) / d, fz: (l[b].z - l[a].z) / d }; }
  /** How far along the way the player is now (s), and how far beside it (off). */
  where() { const l = this.l, T = this.G.pl.p, s0 = this.at ? this.at.s : 0; let best = 1e9; for (let i = 1; i < l.length && this.L[i - 1] < s0 + 90; i++) { if (this.L[i] < s0 - 12) continue; const a = l[i - 1], b = l[i], x = b.x - a.x, z = b.z - a.z, q = x * x + z * z || 1, t = clamp(((T.x - a.x) * x + (T.z - a.z) * z) / q, 0, 1), d = Math.hypot(a.x + x * t - T.x, a.z + z * t - T.z), s = this.L[i - 1] + t * Math.sqrt(q), v = d + Math.abs(s - s0) * 0.02; if (v < best) { best = v; this.now = { s, off: d }; } } this.at = this.now; return this.at; }
  /** Turns: places where the way ten metres on points somewhere else than ten metres back. Bends of one street are not turns. */
  bends() {
    const R = 10, dir = (a, b) => { const p = this.along(a), q = this.along(b); return Math.atan2(q.x - p.x, q.z - p.z); }, out = []; let top = null; const end = () => { if (!top) return; const t = top; top = null; const a = this.along(t.s - 14), b = this.along(t.s + 14), n0 = onRoad(a.x, a.z).r, n1 = onRoad(b.x, b.z).r; if (n0.name && n0.name === n1.name && Math.abs(t.a) < 1.1) return; out.push({ ...t, name: n1.name, kn: n1.kn }); };
    for (let s = Math.max(3, this.at.s); s < Math.min(this.len - 6, this.at.s + 900) && out.length < 3; s += 2.5) { const a = angDiff(dir(Math.max(0, s - R), s), dir(s, Math.min(this.len, s + R))); if (Math.abs(a) > 0.62) { if (top && Math.sign(a) !== Math.sign(top.a)) end(); if (!top || Math.abs(a) > Math.abs(top.a)) top = { s, a }; } else end(); } end(); this.turns = out;
  }
  /** The next thing to do: { k: sign, right, d: metres to it, name, left: metres to the goal, turn: angle for the straight arrow }. */
  next() {
    const G = this.G, Q = G.goal; if (!Q) return null; const T = G.pl.p, d = dist2(Q, T), face = G.car ? G.car.yaw : G.yaw; if (d < 12) return { k: 'here', d, left: d }; const bear = (x, z) => -angDiff(face, Math.atan2(-(x - T.x), -(z - T.z))); if (!this.l || this.wet) return { k: 'straight', turn: bear(Q.x, Q.z), d, left: d };
    const s = this.at.s, left = this.len - s + dist2(this.l.at(-1), Q), p = this.along(s + 4), back = angDiff(face, Math.atan2(-p.fx, -p.fz)), t = this.turns.find((q) => q.s > s - 1); if (Math.abs(back) > 2.2 && !(t && t.s - s < 9)) return { k: 'back', d: 0, left }; if (t) return { k: 'left', right: t.a < 0, d: Math.max(0, t.s - s), name: t.name || 'side street', left }; return { k: 'straight', d: left, left };
  }
  /** Points along the rest of the way for the maps: every gap metres, with direction. */
  marks(gap, far) { const o = []; if (!this.l) return o; const s = this.at?.s || 0; for (let r = Math.floor((this.len - s) / gap) * gap; r > 0; r -= gap) { const q = this.len - r; if (q - s > far) break; o.push(this.along(q)); } return o; }
  /** The rest of the way as corner points. */
  rest() { if (!this.l) return []; const s = this.at?.s || 0; return [this.along(s), ...this.l.filter((_, i) => this.L[i] > s)]; }
  /** Puts the player's own pin on the map, or takes it away. On land it moves to the nearest street. */
  pin(p) { const G = this.G; if (!p) G.way = null; else { p = { x: clamp(p.x, B.x0 + 12, B.x1 - 12), z: clamp(p.z, B.z0 + 12, B.z1 - 12) }; const own = G.city.isle(p) || (G.city.water(p.x, p.z) && G.car?.kind === 'boat'), q = own || (sdf(p.x, p.z) < 6 && !G.city.water(p.x, p.z) && !G.city.hit(p.x, p.z, 1, 0.6)) ? p : onRoad(p.x, p.z); G.way = V(q.x, 0, q.z); } this.plan(); this.hud = 0; }
  floor(x, z) { const C = this.G.city; if (C.water(x, z)) return 0.12; return Math.max(C.groundY(x, z), C.ramp(x, z)); }
  update(dt) {
    const G = this.G, m = this.m, T = G.pl.p; this.wait -= dt; if (G.way && dist2(G.way, T) < 12) { G.way = null; G.sound.good(); G.ui.toast('YOU ARE HERE'); this.plan(); } if (this.last !== G.goal) { this.last = G.goal; this.plan(); }
    if (this.l) { const a = this.where(); if (a.off > 16 && this.wait < 0 && !this.wet) this.plan(); } let n = 0;
    if (this.l && G.mode === 'play') { const s0 = this.at.s, size = G.car ? 1.7 : 1.3, first = Math.floor((this.len - s0 - NEAR) / GAP) * GAP; for (let r = first; r > 2 && n < N; r -= GAP) { const s = this.len - r, d = s - s0; if (d > FAR) break; const a = this.along(s - 1.4), b = this.along(s + 1.4), x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / l, fz = (b.z - a.z) / l, h0 = this.floor(x - fx * 0.6, z - fz * 0.6), h1 = this.floor(x + fx * 0.6, z + fz * 0.6); this.e.set(Math.atan2(h1 - h0, 1.2), Math.atan2(-fx, -fz), 0); m.setMatrixAt(n, this.mt.compose(this.p.set(x, (h0 + h1) / 2 + 0.05, z), this.q.setFromEuler(this.e), this.s.setScalar(size))); const w = 0.5 + 0.5 * Math.cos((d - G.t * 22) / 24 * 6.2832); m.setColorAt(n++, this.c.setScalar(clamp((d - NEAR + 2) / 5, 0, 1) * clamp((FAR - d) / 30, 0, 1) * (0.5 + 0.5 * w * w))); } }
    m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.hud -= dt; if (this.hud < 0) { this.hud = 0.15; this.show(); }
  }
  /** Writes the turn panel, only when something on it has changed. */
  show() {
    const e = $('#turn'), o = this.G.mode === 'play' ? this.next() : null, r = (d) => (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : (d < 30 ? Math.round(d) : Math.round(d / 10) * 10) + ' m'), big = !o ? '' : o.k === 'here' ? 'Here' : o.k === 'back' ? 'Turn round' : r(o.d), name = !o ? '' : o.k === 'left' ? `${o.right ? 'Right' : 'Left'}, ${o.name}` : o.k === 'straight' ? (this.l && !this.wet ? 'Straight on' : 'This way') : '', tot = o && o.k !== 'here' && (o.k !== 'straight') ? `${r(o.left)} to go` : '', deg = o?.turn !== undefined ? Math.round(o.turn * 57.3 / 6) * 6 : 0, key = o ? [o.k, o.right, big, name, tot, deg].join('|') : ''; if (key === this.key) return; const sign = o && o.k + o.right !== this.sg; this.key = key; e.classList.toggle('show', !!o); if (!o) { this.sg = ''; return; }
    if (sign) { this.sg = o.k + o.right; e.firstElementChild.innerHTML = `<path d="${SIGN[o.k]}"/>`; } e.firstElementChild.style.transform = o.right ? 'scaleX(-1)' : deg ? `rotate(${deg}deg)` : ''; const [b, i, u] = e.lastElementChild.children; b.textContent = big; i.textContent = name; u.textContent = tot;
  }
}
/** A small arrow head for the maps, pointing along (fx, fz), in the units of the drawing. */
export function tip(g, x, y, fx, fz, r) { g.beginPath(); g.moveTo(x + fx * r, y + fz * r); g.lineTo(x - fx * r * 0.7 - fz * r * 0.8, y - fz * r * 0.7 + fx * r * 0.8); g.lineTo(x - fx * r * 0.25, y - fz * r * 0.25); g.lineTo(x - fx * r * 0.7 + fz * r * 0.8, y - fz * r * 0.7 - fx * r * 0.8); g.closePath(); g.fill(); }
