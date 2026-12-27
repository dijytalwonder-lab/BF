// Blood spilled in fights: marks on the ground and drops in the air.
import * as THREE from 'three';
import { V, rng, rand } from './util.js';
import { canvas } from './textures.js';

/* ---------- one sheet of 4 x 4 blood marks ---------- */
const sheet = () => canvas(1024, 1024, (g, W) => {
  const R = rng(77), Q = W / 4; g.clearRect(0, 0, W, W); const ink = (a = 1) => `rgba(${50 + R() * 22 | 0},${2 + R() * 4 | 0},${3 + R() * 4 | 0},${a})`, dot = (x, y, r, a = 1) => { g.fillStyle = ink(a); g.beginPath(); g.ellipse(x, y, r, r * (0.7 + R() * 0.5), R() * 3, 0, 7); g.fill(); };
  const cell = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * Q, (i / 4 | 0) * Q, Q, Q); g.clip(); g.translate((i % 4) * Q + Q / 2, (i / 4 | 0) * Q + Q / 2); f(); g.restore(); };
  const drip = (x, y, l, w) => { g.strokeStyle = ink(0.95); g.lineCap = 'round'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + l); g.stroke(); dot(x, y + l, w * 0.75); };
  for (let i = 0; i < 4; i++) cell(i, () => { /* pools */ for (let k = 0; k < 26; k++) { const a = R() * 6.3, d = R() * 52; dot(Math.cos(a) * d, Math.sin(a) * d * 0.8, 18 + R() * 30); } for (let k = 0; k < 40; k++) { const a = R() * 6.3, d = 70 + R() * 48; dot(Math.cos(a) * d, Math.sin(a) * d, 1 + R() * 4); } });
  for (let i = 4; i < 7; i++) cell(i, () => { /* spray */ const a0 = R() * 6.3; for (let k = 0; k < 210; k++) { const a = a0 + (R() + R() - 1) * 1.5, d = Math.pow(R(), 0.7) * 118; dot(Math.cos(a) * d, Math.sin(a) * d, (1 + R() * 9) * (1.15 - d / 125)); } for (let k = 0; k < 5; k++) drip((R() - 0.5) * 80, (R() - 0.5) * 60, 20 + R() * 50, 1.5 + R() * 2.5); });
});
const uv = (i) => { const x = (i % 4) / 4, y = 1 - ((i / 4 | 0) + 1) / 4, e = 0.002; return [x + e, y + e, x + 0.25 - e, y + 0.25 - e]; };

export class Gore {
  constructor(G) {
    this.G = G; this.mat = new THREE.MeshStandardMaterial({ map: sheet(), transparent: true, depthWrite: false, roughness: 0.16, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    /* fresh blood: a ring of marks that get reused */
    this.max = 72; this.fresh = [0, 5].map((k) => { const [u0, v0, u1, v1] = uv(k), q = new THREE.PlaneGeometry(2, 2); q.rotateX(-Math.PI / 2); q.attributes.uv.array.set([u0, v1, u1, v1, u0, v0, u1, v0]); const o = new THREE.InstancedMesh(q, this.mat, this.max); o.count = 0; o.frustumCulled = false; o.layers.set(1); o.renderOrder = 1; G.view.scene.add(o); return { o, i: 0 }; });
  }
  /** Leaves a mark on the ground. big = pool, otherwise splashes. */
  spill(p, size = 0.6, big = false) { const f = this.fresh[big ? 0 : 1], k = f.i++ % this.max; f.o.count = Math.max(f.o.count, k + 1); f.o.setMatrixAt(k, new THREE.Matrix4().compose(V(p.x, this.G.city.groundY(p.x, p.z) + 0.022 + k * 0.0001, p.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rand(6.28)), V(size, 1, size))); f.o.instanceMatrix.needsUpdate = true; }
  /** Blood in the air. away = direction it is thrown. */
  spray(p, n, away = null, k = 1) { const v = this.G.view, a = away || V(0, 0, 0); v.emit(n, p, { c: [0.13, 0.004, 0.004], a: 0.95, size: 0.045 * k, spread: 0.14, life: 0.8, v: V(a.x * 3, 1.6, a.z * 3), j: 2.4 * k, g: -9 }); v.emit(Math.ceil(n / 4), p, { c: [0.16, 0.01, 0.01], a: 0.35, size: 0.2 * k, grow: 0.7, spread: 0.15, life: 0.45, v: V(a.x, 0.3, a.z), j: 0.7 }); }
}
