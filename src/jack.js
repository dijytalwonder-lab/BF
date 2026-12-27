// Taking somebody's vehicle: the driver is pulled out first, and then scolds, begs, or hangs on.
import { V, clamp, damp, angDiff, rand, dist2 } from './util.js';
import { poseHero } from './models.js';
import { Ped } from './people.js';
import { launch } from './fly.js';
import { lod } from './flesh.js';
import { onRoad } from './ground.js';
import LINES from '../art/voice/lines.json';
import { line } from './extra.js';
const T = 0.95, OUT = 0.36, any = (l) => l[(Math.random() * l.length) | 0], ease = (k) => k * k * (3 - 2 * k), side = (c, s, a, b = 0) => { const f = c.f; return V(c.p.x - f.z * s * a + f.x * b, 0, c.p.z + f.x * s * a + f.z * b); };
/** Where the driver sits (metres ahead of the middle, height), and where a stubborn owner holds on: beside or behind, height, how far he leans. */
const SHAPE = { car: { z: 0.1, y: 0.05, hy: 1.12, lean: 0.86 }, bus: { z: 2.7, y: 0.5, hy: 1.62, lean: 0.5 }, lorry: { z: 1.7, y: 0.5, hy: 1.62, lean: 0.5 }, auto: { z: 0.2, y: 0.3, hy: 1.18, lean: 0.8, back: 1.36 }, bike: { z: 0, y: 0, hy: 0.86, lean: 1.02, back: 0.98 } };
const shape = (c) => SHAPE[c.kind] || (c.bike ? SHAPE.bike : SHAPE.car);

/* ----- what the hands say, laid over the captured idle ----- */
const arms = (m, l, r) => m.arms.forEach((a, i) => { const [x, z, e, y = 0] = i ? r : l; a.sh.rotation.set(x, y, z * (i ? 1 : -1)); a.el.rotation.x = e; });
const HANDS = {
  fist: (m, t) => { arms(m, [0.05, 0.62, 1.55], [1.95 + Math.sin(t * 13) * 0.3, 0.12, 1.15 + Math.sin(t * 13 + 0.6) * 0.35]); m.body.rotation.x = -0.12 + Math.sin(t * 6.5) * 0.05; m.head.rotation.x = 0.08 + Math.sin(t * 9) * 0.07; },
  beg: (m, t) => { const q = Math.sin(t * 41) * 0.03; arms(m, [0.98 + q, -0.28, 1.35, -0.2], [0.98 - q, -0.28, 1.35, 0.2]); m.body.rotation.x = -0.42 + q; m.head.rotation.x = 0.3 + Math.sin(t * 7) * 0.12; m.head.rotation.z = q; },
  scared: (m, t) => arms(m, [2.35 + Math.sin(t * 17) * 0.25, 0.22, 0.5], [2.35 + Math.cos(t * 15) * 0.25, 0.22, 0.5]),
  pulled: (m) => arms(m, [1.35, 0.35, 0.35], [1.0, 0.5, 0.6]),
};
const bones = (m, st) => { m.legs.forEach((l, i) => { l.hip.rotation.set(st[i][0], 0, (i ? 1 : -1) * 0.05); l.knee.rotation.x = st[i][1]; }); if (m.swing) { m.swing.legL.value = m.legs[0].hip.rotation.x; m.swing.legR.value = m.legs[1].hip.rotation.x; } };

export class Jack {
  constructor(G) { this.G = G; this.j = null; this.force = null; this.says = []; this.eyes = V(0, 0, 0); const st = document.createElement('style'); st.textContent = '.talk{position:fixed;left:0;top:0;max-width:min(300px,56vw);padding:7px 13px 8px;background:#f4ead2;color:#17120c;border-radius:14px;font:700 18px/1.25 "Nirmala UI","Noto Sans Kannada",sans-serif;text-align:center;pointer-events:none;z-index:3;box-shadow:0 3px 14px #000a}.talk small{display:block;margin-top:2px;font:600 13px/1.25 Bahnschrift,"Roboto Condensed",sans-serif;color:#5a4a34}.talk:after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-8px;border:8px solid transparent;border-top-color:#f4ead2;border-bottom:0}.menu .talk,.title .talk{display:none}'; document.head.append(st); }
  get on() { return !!this.j; }
  /** Somebody sits in it. */
  manned(c) { return !c.own && c.hp > 0 && !!(c.rider || (c.ai && c.ai.mode !== 'stop')); }
  /** The player wants this vehicle. */
  take(c) {
    const G = this.G, p = G.pl; if (this.j) return; if (!this.manned(c)) { G.enter(c); G.sound.clip('doorclose', c.bike || c.kind === 'boat' ? 0 : 0.5); return; }
    const S = shape(c), f = c.f; let s = Math.sign((p.p.x - c.p.x) * -f.z + (p.p.z - c.p.z) * f.x) || 1, at = (s) => side(c, s, c.R + (c.bike ? 0.5 : 0.42), S.z + 0.42); if (G.city.hit(at(s).x, at(s).z, 1, 0.3)) s = -s;
    this.j = { c, S, s, t: 0, from: p.p.clone(), to: at(s), yaw0: p.yaw, who: c.kind === 'police' ? 'cop' : c.gang ? 'goon' : 'ped' }; c.ai = null; c.v.set(0, 0, 0); p.v.set(0, 0, 0); p.crouch = false; p.reload = 0; p.focus = false; G.input.focus = false; c.m.lights(true);
  }
  /** One step. True while the player is busy pulling. */
  update(dt) {
    this.talk(dt); const j = this.j, G = this.G; if (!j) return false; if (G.mode !== 'play') { this.stop(); return false; } const { c, s, S } = j, p = G.pl; j.t += dt; c.v.set(0, 0, 0);
    const k = clamp(j.t / 0.28, 0, 1), y = Math.atan2(c.p.x + c.f.x * (S.z - 0.1) - j.to.x, c.p.z + c.f.z * (S.z - 0.1) - j.to.z) + Math.PI; p.p.lerpVectors(j.from, j.to, ease(k)); p.speed = k < 1 ? 3 : 0; p.phase += p.speed * dt * 2; p.yaw = j.yaw0 + angDiff(j.yaw0, y) * k; p.y = damp(p.y, G.city.groundY(p.p.x, p.p.z), 16, dt); p.swim = false;
    if (j.t > OUT && !j.pulled) { j.pulled = true; if (!c.bike) G.sound.clip('dooropen', 0.7); G.sound.clip('punch' + (1 + (Math.random() * 3 | 0)), 0.7); G.view.shake = Math.max(G.view.shake, 0.25); this.pull(j); }
    if (j.t >= T) { this.j = null; G.enter(c); if (!c.bike) G.sound.clip('doorclose', 0.6); if (j.ped) this.after(j); return false; } return true;
  }
  /** Out he comes. */
  pull(j) {
    const G = this.G, { c, s, S } = j, seat = side(c, s, c.bike ? 0 : c.R * 0.45, S.z), f = c.f, vx = -f.z * s * 3.4 - f.x * 1.2, vz = f.x * s * 3.4 - f.z * 1.2;
    if (j.who !== 'ped') { /* the police and the gangs come back for more */ let e; if (c.rider) { c.v.set(vx, 0, vz); const n = G.foes.length; G.traffic.eject(c); c.v.set(0, 0, 0); e = G.foes[n]; } else { const o = side(c, s, c.R + 0.5, S.z - 0.5); e = G.spawn(o, { kind: j.who, state: 'chase', yaw: c.yaw }); e.throw(vx, 2.2, vz); } if (e) { e.getup = 1; if (j.who === 'goon') { c.gang = !!c.keep; } } G.voiceAt('shout', c.p, 0.4); return; }
    if (c.rider) G.traffic.unseat(c); const q = onRoad(c.p.x, c.p.z), d = (j.ped = new Ped(G, q, 1, c.bike ? undefined : Math.random() < 0.76 ? false : true)); G.peds.push(d); d.seat = seat; d.out = side(c, s, c.R + 1.75, S.z - (c.bike ? 0.5 : 0.75)); d.p.copy(seat); d.p.y = 0; d.yaw = c.yaw; d.pause = 0; d.t = 0; const y0 = c.p.y + S.y, end = Math.atan2(f.z * s, -f.x * s) ;
    d.act = (dt) => { d.t += dt; const k = clamp(d.t / (T - OUT), 0, 1), e = ease(k); d.p.set(seat.x + (d.out.x - seat.x) * e, 0, seat.z + (d.out.z - seat.z) * e); G.city.push(d.p, 0.3); d.y = y0 * (1 - e) + G.city.groundY(d.p.x, d.p.z) * e + Math.sin(k * Math.PI) * 0.1; d.yaw = c.yaw + angDiff(c.yaw, end) * e; this.pose(d, { speed: 2.4 * k, phase: d.phase += dt * 9, crouch: 0.75 * Math.sin(k * Math.PI) }, 'pulled'); d.m.root.rotation.x = -0.42 * Math.sin(k * Math.PI); return true; };
  }
  /** Puts somebody on the spot with one pose and one gesture. */
  pose(d, st, hands) { lod(d.m, this.G.far(d.p)); poseHero(d.m, { speed: 0, phase: d.phase, crouch: 0, aim: 0, swing: 0, look: 0, torch: 0, t: this.G.t, off: d.off, fem: d.fem, idle: d.idle, ...st }); d.m.head.rotation.z = 0; HANDS[hands]?.(d.m, this.G.t + d.off * 9); d.m.root.position.set(d.p.x, d.y, d.p.z); d.m.root.rotation.set(0, d.yaw, 0); if (hands) this.stand(d); }
  /** Lowers or lifts a posed person until the lowest shoe touches the ground. */
  stand(d) { const m = d.m, sc = m.root.scale.y; let low = 9; for (const l of m.legs) { m.body.updateMatrix(); l.hip.updateMatrix(); l.knee.updateMatrix(); for (const z of [0.06, -0.15]) low = Math.min(low, this.eyes.set(0, -0.455, z).applyMatrix4(l.knee.matrix).applyMatrix4(l.hip.matrix).applyMatrix4(m.body.matrix).y); } m.root.position.y -= clamp(low * sc, -0.3, 0.45); }
  /** Back to an ordinary life, on the nearest pavement. */
  free(d, run) { const q = onRoad(d.p.x, d.p.z), g = (d.p.x - q.x) * -q.fz + (d.p.z - q.z) * q.fx; d.act = null; d.hang = false; d.r = q.r; d.s = q.s; d.side = g < 0 ? -1 : 1; d.pause = 0; d.v.set(0, 0, 0); d.m.head.rotation.z = 0; d.m.root.rotation.set(0, d.yaw, 0); if (run) d.scare(this.G.pl.p, run); }
  after(j) {
    const { c, ped: d } = j, w = Math.random(), saloon = !c.bike && !['auto', 'bus', 'lorry'].includes(c.kind); let how = this.force || (w < 0.4 ? 'cling' : w < 0.75 ? 'scold' : 'beg'); if (how === 'beg' && d.fem && !saloon) how = 'scold'; this.last = { how, d, c, run: 0 };
    if (how === 'scold') this.scold(d); else if (how === 'cling') this.cling(d, c, j); else this.beg(d, c, j, saloon);
  }
  scold(d, id = d.fem ? any(['scold5', 'scold6']) : any(['scold1', 'scold2', 'scold3', 'scold4'])) { const G = this.G, L = this.speak(d, id); let t = 0; d.y = G.city.groundY(d.p.x, d.p.z); d.act = (dt) => { t += dt; this.face(d, G.pl.p, dt); this.still(d, dt); this.pose(d, { idle: undefined }, 'fist'); if (t > L + 0.3) this.free(d); return dist2(d.p, G.pl.p) < 160; }; }
  still(d, dt) { const G = this.G; G.aroundCars(d.p, 0.34); G.city.push(d.p, 0.3); d.y = damp(d.y, G.city.groundY(d.p.x, d.p.z), 14, dt); d.sp = 0; }
  face(d, p, dt) { d.yaw += angDiff(d.yaw, Math.atan2(-(p.x - d.p.x), -(p.z - d.p.z))) * Math.min(1, dt * 9); }
  beg(d, c, j, saloon) {
    const G = this.G, L = this.speak(d, d.fem ? 'beg3' : saloon ? 'beg1' : 'beg2'), wife = !d.fem && saloon && G.peds.length < 24 && (this.wife ?? Math.random() < 0.8); let t = 0; d.y = G.city.groundY(d.p.x, d.p.z);
    d.act = (dt) => { t += dt; this.face(d, wife && t > L ? w.p : G.pl.p, dt); this.still(d, dt); this.pose(d, { crouch: 0.9 }, wife && t > L ? 'scared' : 'beg'); if (t > L + (wife ? 1.5 : 0.1)) this.free(d, 13); return dist2(d.p, G.pl.p) < 160; }; if (!wife) return;
    const o = side(c, -j.s, c.R + 0.75, 0), w = new Ped(G, onRoad(o.x, o.z), 1, true); let u = 0, said = 0; w.p.copy(o); w.yaw = c.yaw; w.y = G.city.groundY(o.x, o.z); w.pause = 0; G.peds.push(w); this.last.w = w;
    w.act = (dt) => { u += dt; const l = dist2(w.p, d.p); if (u > L - 0.1 && !said) { for (const b of this.says) if (b.d === d) b.t = 0; said = this.speak(w, 'wife'); } this.face(w, u < 0.4 ? G.pl.p : d.p, dt); if (u > L + 1.4 && l > 1.4 && l < 60) { const v = 5.2; w.v.x = damp(w.v.x, (d.p.x - w.p.x) / l * v, 5, dt); w.v.z = damp(w.v.z, (d.p.z - w.p.z) / l * v, 5, dt); w.p.x += w.v.x * dt; w.p.z += w.v.z * dt; w.sp = Math.hypot(w.v.x, w.v.z); w.phase += w.sp * dt * 1.78; const sp = w.sp; this.still(w, dt); this.pose(w, { speed: sp }, 'fist'); } else { w.v.set(0, 0, 0); this.still(w, dt); this.pose(w, {}, u > L - 0.1 ? 'fist' : ''); } if (u > L + 9 || d.down || !G.peds.includes(d)) this.free(w); return dist2(w.p, G.pl.p) < 160; };
  }
  /** Hangs on to the door, or to the back, until the arms give up. */
  cling(d, c, j) {
    const G = this.G, S = j.S, s = j.s, far = rand(10.4, 14.4), rec = this.last; let run = 0, idle = 0, k = 0, t = 0, again = 1.7; rec.far = far; d.hang = true; this.speak(d, d.fem ? 'cling3' : any(['cling1', 'cling2']));
    d.act = (dt) => {
      t += dt; const f = c.f, v = c.speed, on = G.car === c; run += on ? v * dt : 0; rec.run = run; idle = v < 0.8 ? idle + dt : 0; if (!d.fem && t > 3.4 && run > 3 && again) { again = 0; this.speak(d, 'cling2'); }
      if (run > far || c.air || c.sunk || (!on && v > 4)) { rec.thrown = run; d.hang = false; const q = S.back ? (Math.random() < 0.5 ? -1 : 1) * 1.6 : s * 3.2; d.y = Math.max(0.25, d.y); d.act = null; const r = onRoad(d.p.x, d.p.z); d.r = r.r; d.s = r.s; d.v.set(0, 0, 0); launch(d, c.v.x * (S.back ? 0.55 : 0.85) - f.z * q, 3.6 + v * 0.16, c.v.z * (S.back ? 0.55 : 0.85) + f.x * q); this.speak(d, d.fem ? 'flyf' : 'flym'); if (on) G.chaos(3); return true; }
      if (!on || idle > 5) { rec.let = true; d.hang = false; d.p.copy(S.back ? side(c, 0, 0, -c.K[0] - c.R - 0.6) : side(c, s, c.R + 0.8, S.z)); this.scold(d); return true; }
      k = damp(k, clamp(v / 7, 0, 1), 5, dt); /* the hands stay on the metal; the rest of him follows */
      const lean = S.lean * k + Math.sin(t * 9) * 0.05 * k, a = 1.25 + 1.4 * k, wob = Math.sin(t * 7) * 0.1 * k, yaw = S.back ? c.yaw : c.yaw + s * Math.PI / 2 * (1 - k), sc = d.m.root.scale.y, hand = V(0, 1.4 - 0.6 * Math.cos(a), -0.6 * Math.sin(a)).multiplyScalar(sc), grip = S.back ? side(c, 0, 0, -S.back) : side(c, s, c.R + (k * 0.26 - 0.02), S.z + 0.1), root = d.m.root;
      this.pose(d, {}, ''); arms(d.m, [a, 0.02, 0.12], [a, 0.02, 0.12]); d.m.body.rotation.set(0, 0, wob); d.m.body.position.y = 0.92; d.m.head.rotation.set(0.35 * k, Math.sin(t * 3) * 0.3, 0); const kick = Math.sin(t * 15) * 0.55 * k; bones(d.m, [[-0.25 * k + kick, -0.35 - 0.3 * k - kick * 0.4], [-0.25 * k - kick, -0.35 - 0.3 * k + kick * 0.4]]);
      root.rotation.set(-lean, yaw, wob * 0.8, 'YXZ'); hand.applyQuaternion(root.quaternion); const g = G.city.groundY(d.p.x, d.p.z); d.p.set(grip.x - hand.x, 0, grip.z - hand.z); d.y = Math.max(g + 0.03 + 0.05 * k, c.p.y + S.hy - hand.y); root.position.set(d.p.x, d.y, d.p.z); d.yaw = yaw; return true;
    };
  }
  /** Ends a pull half way: the driver runs, the vehicle stands empty. */
  stop() { const j = this.j; this.j = null; if (j?.ped?.act) this.free(j.ped, 8); for (const b of this.says) b.e.remove(); this.says = []; }

  /* ----- voices ----- */
  /** Says a line aloud, with the words over the head. Returns how long it takes. */
  speak(d, id) { const G = this.G, [, kn, en] = line(id, LINES[id]), secs = G.sound.length(id); for (const b of this.says) if (b.d === d) { b.t = 0; G.sound.hush?.(b.v); } const T = G.car ? G.car.p : G.pl.p, a = Math.atan2(-(d.p.x - T.x), -(d.p.z - T.z)), v = G.sound.clip(id, clamp(1.15 - dist2(d.p, T) / 55, 0.1, 1), -Math.sin(angDiff(G.yaw, a)) * 0.6), e = document.createElement('div'); e.className = 'talk'; e.innerHTML = `${kn}<small>${en}</small>`; e.style.visibility = 'hidden'; document.body.append(e); this.says.push({ d, e, v, t: Math.max(1.6, secs + 0.5) }); return secs; }
  talk(dt) { const G = this.G, cam = G.view.cam; for (const b of this.says) { b.t -= dt; const o = b.d.m.root, q = this.eyes.set(b.d.p.x, o.position.y + 2.0, b.d.p.z), l = dist2(b.d.p, cam.position); q.project(cam); const back = q.z > 1, w = innerWidth, h = innerHeight, m = Math.min(165, w * 0.3), x = clamp((q.x * (back ? -1 : 1) + 1) / 2 * w, m, w - m), y = back ? h * 0.7 : clamp((1 - q.y) / 2 * h, 150, h * 0.72); /* kept on the screen */ b.e.style.visibility = l < 60 ? 'visible' : 'hidden'; b.e.style.transform = `translate(-50%,-100%) translate(${x | 0}px,${y - 6 | 0}px) scale(${clamp(1.15 - l / 60, 0.65, 1)})`; if (b.t <= 0 || !G.peds.includes(b.d)) { b.t = -1; b.e.remove(); } } this.says = this.says.filter((b) => b.t > 0); }
  /** The player's own arms while pulling: reach in, then haul back. */
  hero(h) { const j = this.j; if (!j) return; const t = j.t, k = clamp((t - 0.12) / 0.2, 0, 1), b = ease(clamp((t - OUT) / 0.35, 0, 1)); this.G.arm(null); h.torch.visible = false; arms(h, [1.35 * k - 0.95 * b, 0.12 + b * 0.25, 0.2 + b * 0.45], [1.45 * k - 1.0 * b, 0.12 + b * 0.25, 0.2 + b * 0.45]); h.body.rotation.set(-0.3 * k + 0.45 * b, j.s * 0.7 * b, 0); h.legs.forEach((l, i) => { l.hip.rotation.x += (i ? 0.4 : -0.25) * k; l.knee.rotation.x -= 0.3 * k; }); }
}
