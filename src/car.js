import { V, clamp, damp, rand } from './util.js';
import { makeCar } from './models.js';
import { makeBike } from './bike-model.js';
import { makeAuto, makeJeep, makeBus } from './vehicles.js';
/** Radius, circle places, wheel base and wheel size of each body. */
const BODY = { auto: [0.72, [0.7, 0, -0.7], 2, 0.23, () => makeAuto()], police: [0.86, [1.05, 0, -1.05], 2.3, 0.36, () => makeJeep(true)], jeep: [0.86, [1.05, 0, -1.05], 2.3, 0.36, () => makeJeep(false)], bus: [1.3, [3.2, 0, -3.2], 5.4, 0.48, () => makeBus()] };
export class Car {
  constructor(G, x, z, yaw, color, o = {}) { this.G = G; this.p = V(x, 0, z); this.yaw = yaw; this.v = V(0, 0, 0); this.hp = 100; this.steer = 0; this.rpm = 0; this.roll = this.pitch = 0; this.top = o.top || 23; this.acc = o.acc || 9; this.own = !!o.own; this.bike = !!o.bike; const B = BODY[o.kind]; this.kind = o.kind || 'car'; this.R = B ? B[0] : this.bike ? 0.42 : 0.92; this.K = B ? B[1] : this.bike ? [0.62, 0, -0.62] : [1.35, 0, -1.35]; this.base = B ? B[2] : this.bike ? 1.7 : 2.7; this.wr = B ? B[3] : 0.33; this.m = B ? B[4]() : this.bike ? makeBike(color) : makeCar(color, o.taxi); if (this.bike) this.m.body.rotation.z = 0.16; G.view.scene.add(this.m.root); this.place(); }
  get f() { return V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  get speed() { return Math.hypot(this.v.x, this.v.z); }
  /** Three circles stand in for the body. */
  nodes() { const f = this.f; return this.K.map((k) => ({ x: this.p.x + f.x * k, z: this.p.z + f.z * k })); }
  place() { const r = this.m.root; r.position.copy(this.p); r.rotation.y = this.yaw; }
  update(dt, inp) {
    const G = this.G, drive = !!inp && this.hp > 0; if (!drive && this.speed < 0.03 && !this.moved) return; this.moved = false;
    const f = this.f, r = V(-f.z, 0, f.x); let vf = this.v.x * f.x + this.v.z * f.z, vl = this.v.x * r.x + this.v.z * r.z; const th = drive ? inp.y : 0, hb = drive && inp.hand;
    this.steer = damp(this.steer, drive ? inp.x * (0.6 - 0.44 * clamp(Math.abs(vf) / 22, 0, 1)) : 0, 8, dt);
    if (th > 0) vf += (vf < 0 ? 20 : this.acc * (1 - clamp(vf / this.top, 0, 1))) * th * dt; else if (th < 0) vf += (vf > 0.4 ? -19 : -5.5 * (1 + clamp(vf / 7, -1, 0))) * -th * dt; vf -= vf * (th ? 0.05 : 0.55) * dt; if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 9 * dt); if (!th && Math.abs(vf) < 0.25) vf *= 0.8;
    const slip = Math.abs(vl); vl *= Math.exp(-(hb ? 1.5 : 6.5) * dt); this.yaw -= (vf * Math.tan(this.steer) / this.base) * (hb ? 1.5 : 1) * dt; this.skid = clamp((slip - 1.6) / 4 + (hb && Math.abs(vf) > 4 ? 0.6 : 0), 0, 1);
    const nf = this.f, nr = V(-nf.z, 0, nf.x); if (this.skid < 0.3) { this.v.set(nf.x * vf + nr.x * vl, 0, nf.z * vf + nr.z * vl); } else this.v.set(lerpv(f.x, nf.x) * vf + r.x * vl, 0, lerpv(f.z, nf.z) * vf + r.z * vl);
    this.p.x += this.v.x * dt; this.p.z += this.v.z * dt;
    for (const [i, n] of this.nodes().entries()) { const a = { ...n }, h = G.city.push(n, this.R); if (h) this.bump(n.x - a.x, n.z - a.z, [1, 0, -1][i], 1); }
    for (const c of G.cars) if (c !== this && Math.hypot(c.p.x - this.p.x, c.p.z - this.p.z) < 3 + this.K[0] + c.K[0]) for (const [i, a] of this.nodes().entries()) for (const b of c.nodes()) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz) || 0.01; const w = this.R + c.R - 0.04; if (d < w) { const k = (w - d) / d; c.v.x -= dx * k * 3; c.v.z -= dz * k * 3; c.p.x -= dx * k * 0.4; c.p.z -= dz * k * 0.4; c.moved = true; this.bump(dx * k * 0.6, dz * k * 0.6, [1, 0, -1][i], 0.6); } }
    this.rpm = damp(this.rpm, clamp(Math.abs(vf) / this.top * 1.6 % 0.75 + 0.12 * Math.abs(th) + Math.abs(vf) / this.top * 0.3, 0, 1), 7, dt); this.pitch = damp(this.pitch, th * -0.02 * (vf < 0 ? -1 : 1) + (th < 0 && vf > 1 ? 0.03 : 0), 6, dt); this.roll = damp(this.roll, this.bike ? (drive ? clamp(-this.steer * vf * 0.15, -0.6, 0.6) : 0.16) : this.steer * vf * 0.012, 6, dt);
    const y = Math.max(...this.nodes().map((n) => G.city.groundY(n.x, n.z))); this.p.y = damp(this.p.y, y, 14, dt); this.place(); this.m.body.rotation.set(-this.pitch, 0, this.roll); this.m.body.position.y = drive ? Math.sin(G.t * 60) * 0.0025 : 0; for (const w of this.m.wheels) { w.sp.rotation.x -= vf * dt / this.wr; if (w.front) w.st.rotation.y = -this.steer; }
    if (this.hp < 40 && Math.random() < dt * 14) { const q = this.f; G.view.emit(1, V(this.p.x + q.x * 1.6, 1.05, this.p.z + q.z * 1.6), { c: [0.13, 0.13, 0.14], a: 0.35, size: 0.25, grow: 0.8, life: 1.6, v: V(0, 1.4, 0), j: 0.3 }); } if (this.speed > 6 && Math.random() < dt * 40) for (const s of this.bike ? [0] : [-0.8, 0.8]) G.view.emit(1, V(this.p.x - nf.x * this.K[0] + nr.x * s, 0.1, this.p.z - nf.z * this.K[0] + nr.z * s), { c: [0.45, 0.52, 0.55], a: 0.16, size: 0.12, grow: 0.9, life: 0.5, v: V(this.v.x * 0.3, 1.2, this.v.z * 0.3), j: 0.4 });
  }
  bump(dx, dz, end, k) { const d = Math.hypot(dx, dz); if (d < 1e-4) return; this.p.x += dx; this.p.z += dz; const nx = dx / d, nz = dz / d, vn = this.v.x * nx + this.v.z * nz; if (vn < 0) { const im = -vn; this.v.x -= nx * vn * 1.18; this.v.z -= nz * vn * 1.18; this.v.multiplyScalar(0.985); const f = this.f; this.yaw += end * (f.z * nx - f.x * nz) * Math.min(im, 8) * 0.012; if (im > 5) this.damage((im - 4) * (this.ai ? 0.8 : 1.5) * k, im); } }
  damage(v, im = 0) { const G = this.G; this.hp = Math.max(0, this.hp - v); if (G.car === this && im) { G.sound.crash(clamp(im / 15, 0.2, 1)); G.view.shake = Math.min(1, im / 14); G.addHeat(0.06 + im * 0.006); const f = this.f; G.view.emit(12, V(this.p.x + f.x * 2, 0.8, this.p.z + f.z * 2), { c: [1, 0.7, 0.3], size: 0.035, life: 0.5, j: 4, g: -9 }); if (im > 13) G.damage((im - 11) * 2, 'crash'); if (this.bike && im > 8) this.fling = im; } if (!this.hp && G.car === this && !this.dead) { this.dead = true; G.say('', 'The engine is finished. Get out and run.'); } }
  dispose() { this.G.view.scene.remove(this.m.root); }
}
const lerpv = (a, b) => a * 0.35 + b * 0.65;
