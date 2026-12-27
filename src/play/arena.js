// The open ground for street games: finds a clear place in every city, puts a floodlight, a brick wicket and a painted wall there, and runs one game at a time.
// While a game is on, G.mode is 'game': the city stands still, G.mods.scene gets the time and G.mods.cam holds the camera. Everything is put back at the end.
import * as THREE from 'three';
import { V, Batch, clamp, angDiff, rng, dist2 } from '../util.js';
import { AREAS, insideP, sdf, hit, water, sight, spots, solid, KERB } from '../ground.js';
import { CITY } from '../cities.js';
import { PLACES, ZONES } from '../city.js';
import { takeMan, giveMan } from '../people.js';
import { poseHero } from '../models.js';
import { canvas } from '../textures.js';
import { lod } from '../flesh.js';

const UP = V(0, 1, 0);
export const Y0 = KERB, BALL = 0.045, $ = (s) => document.querySelector(s);
/** A clear rectangle near a street: half width w, from b behind the batsman to f in front of him. */
export function findGround(G) {
  const at = PLACES.shop, busy = [PLACES.safe, PLACES.shop, PLACES.start, PLACES.hq?.p, PLACES.bankDoor, ...ZONES.map((z) => z.p), ...PLACES.houses.map((h) => h.p)].filter(Boolean);
  const l = []; for (const a of AREAS) { if (!['field', 'park', 'army'].includes(a.k)) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of a.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } if (x1 - x0 < 22 || z1 - z0 < 22) continue; for (let x = x0 + 8; x < x1; x += 7) for (let z = z0 + 8; z < z1; z += 7) if (insideP(x, z, a.p)) l.push([x, z, Math.hypot(x - at.x, z - at.z) + (a.k === 'field' ? 0 : a.k === 'army' ? 900 : 160)]); }
  l.sort((p, q) => p[2] - q[2]);
  for (const [w, b, f] of [[14, 8, 29], [12, 7, 27], [10, 6, 24]]) for (const [x, z] of l) {
    if (sdf(x, z) < 3 || hit(x, z, 1, 1) || water(x, z) || busy.some((q) => Math.hypot(q.x - x, q.z - z) < 34)) continue;
    next: for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, s = Math.sin(a), c = Math.cos(a), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; for (let u = -w; u <= w; u += 2) for (let v = -f / 2 - b / 2 - 1; v <= f / 2 + b / 2; v += 2) { const [p, q] = P(u, v); if (sdf(p, q) < 1 || hit(p, q, 1, 0.9) || water(p, q)) continue next; }
      const [ox, oz] = P(0, (f - b) / 2), door = [w - 2, -(w - 2)].map((u) => P(u, (f - b) / 2 + 2)).map(([p, q]) => ({ x: p, z: q })).find((d) => spots(d.x, d.z, 0, 90).some((q) => sight(d, q))); if (!door) continue; return { x: ox, z: oz, a, w, b, f, p: V(door.x, 0, door.z) }; }
  }
  return null;
}

let KIT = null;
/** Things every ground shares, built once. */
const kit = () => { if (KIT) return KIT; const S = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL * 1.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc9d94a, roughness: 0.8, emissive: 0x5a6414, emissiveIntensity: 1.8 })); ball.castShadow = true;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(BALL * 1.3, 1, 10, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1, 0.35), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); tail.renderOrder = 14;
  const bat = () => { const g = new THREE.Group(), b = new Batch(); b.add(new THREE.CylinderGeometry(0.016, 0.018, 0.3, 10), S, 0, 0.02, 0, 0x5a1712); b.box(S, -0.052, -0.68, -0.016, 0.052, -0.13, 0.02, 0xc79c5e); b.box(S, -0.012, -0.66, 0.018, 0.012, -0.2, 0.034, 0xa87c42); b.box(S, -0.053, -0.52, -0.0175, 0.053, -0.46, 0.0215, 0x8a2a1a); b.build(g); return g; };
  return (KIT = { S, ball, tail, bat }); };

/** Somebody who plays: goes where he is told and stands how he is told. */
export class Man {
  constructor(G, role = 'ped') { this.G = G; this.m = takeMan(role); this.role = role; this.m.hold?.(null); this.fem = role === 'ped' && this.m.root.scale.x < 0.945; this.idle = this.fem ? 'fidle' : 'idle2'; this.p = V(0, 0, 0); this.v = V(0, 0, 0); this.yaw = 0; this.phase = Math.random() * 6; this.sp = 0; this.go = null; this.top = 5; this.face = null; this.pose = null; this.off = Math.random(); this.hop = 0; this.crouch = 0; lod(this.m, false); G.view.scene.add(this.m.root); }
  put(p, yaw) { this.p.copy(p); this.v.set(0, 0, 0); this.go = null; if (yaw !== undefined) this.yaw = yaw; return this; }
  update(dt) {
    const g = this.go, d = g ? Math.hypot(g.x - this.p.x, g.z - this.p.z) : 0, v = g && d > 0.12 ? Math.min(this.top, d * 6) : 0, k = Math.min(1, dt * 7); this.v.x += ((v ? (g.x - this.p.x) / d * v : 0) - this.v.x) * k; this.v.z += ((v ? (g.z - this.p.z) / d * v : 0) - this.v.z) * k; this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; this.sp = Math.hypot(this.v.x, this.v.z); this.phase += this.sp * dt * (2.45 - Math.min(this.sp, 8.4) * 0.13);
    const w = this.sp > 0.7 ? Math.atan2(-this.v.x, -this.v.z) : this.face ? Math.atan2(-(this.face.x - this.p.x), -(this.face.z - this.p.z)) : this.yaw; this.yaw += angDiff(this.yaw, w) * Math.min(1, dt * 9); this.hop = Math.max(0, this.hop - dt);
    const m = this.m, up = this.hop > 0 ? Math.abs(Math.sin(this.hop * 8)) * 0.22 : 0; m.root.position.set(this.p.x, Y0 + up, this.p.z); m.root.rotation.set(0, this.yaw, 0); poseHero(m, { speed: this.sp, phase: this.phase, crouch: this.sp < 0.6 ? this.crouch : 0, aim: 0, swing: 0, look: 0, torch: 0, t: this.G.t, off: this.off, fem: this.fem, idle: this.idle });
    if (this.hop > 0) for (const a of m.arms) { a.sh.rotation.set(2.7, 0, a.s * 0.35); a.el.rotation.x = 0.3; } this.pose?.(m, dt);
  }
  dispose() { this.G.view.scene.remove(this.m.root); this.m.root.rotation.set(0, 0, 0); giveMan(this.m); }
}
/** Arm over the shoulder, k = 0 (behind) .. 1 (let go) .. 1.4 (follow through). */
export const throwPose = (m, k) => { const a = m.arms[1]; a.sh.rotation.set(-0.5 - k * 2.9, 0, 0.12); a.el.rotation.x = 0.12 + Math.max(0, 0.6 - k) * 0.8; m.arms[0].sh.rotation.set(1.9 - k * 1.5, 0, -0.15); m.body.rotation.x = 0.12 - k * 0.42; };
export const catchPose = (m, y = 1.2) => { for (const a of m.arms) { a.sh.rotation.set(clamp(0.5 + y * 0.85, 0.5, 2.8), 0, -a.s * 0.22); a.el.rotation.x = 0.35; } };

export class Arena {
  constructor(play) { this.play = play; this.G = play.G; this.at = play.ground; }
  /** Local place (x to the batsman's right, z behind him) to the world. */
  W(x, z, y = 0) { const g = this.at, s = Math.sin(g.a), c = Math.cos(g.a); return V(g.x + x * c + z * s, y, g.z - x * s + z * c); }
  yaw(a) { return this.at.a + a; }
  begin() {
    const G = this.G, p = G.pl; this.keep = { p: p.p.clone(), yaw: p.yaw, G: G.yaw, pitch: G.pitch, torch: p.torchOn, peds: G.peds, foes: G.foes }; p.torchOn = false; p.crouch = false; p.focus = false; p.v.set(0, 0, 0); p.aim = 0; p.swing = 0; G.input.focus = false; this.men = []; this.time = 0; this.slow = 0; this.out = false; this.hidden = [];
    for (const o of [...G.peds, ...G.foes].map((q) => q.m.root).concat(G.cars.filter((c) => dist2(c.p, this.at) < 30).map((c) => c.m.root))) if (o.visible) { o.visible = false; this.hidden.push(o); } G.peds = this.men; G.foes = [];
    G.mods.scene = this; G.mods.cam = (c, dt) => this.look(c, dt); G.ui.hideAll(); G.mode = 'game'; G.input.want = true; G.input.lock(); G.input.end(); G.view.fade = 0; G.fadeTo = 1; document.body.classList.add('gaming'); this.hud = this.play.hud; this.hud.innerHTML = ''; this.hud.className = 'gm on'; this.camP = null; this.dressed();
  }
  man(role) { const m = new Man(this.G, role); this.men.push(m); return m; }
  /** The things on the ground. They stay for the whole evening once somebody has played. */
  dressed() {
    const P = this.play; if (P.set) { P.set.visible = true; return; } const G = this.G, S = kit().S, g = (P.set = new THREE.Group()), b = new Batch(), at = this.at, R = rng(8); g.position.set(at.x, Y0, at.z); g.rotation.y = at.a;
    /* pitch of beaten earth with lime lines */
    const mud = new THREE.MeshStandardMaterial({ map: canvas(256, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#6a543a00'); q.addColorStop(0.16, '#6a543a'); q.addColorStop(0.84, '#6a543a'); q.addColorStop(1, '#6a543a00'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${R() < 0.5 ? '40,30,20' : '150,125,90'},${R() * 0.25})`; c.fillRect(40 + R() * 176, R() * h, 1 + R() * 3, 1 + R() * 5); } c.fillStyle = '#e8e4d4cc'; for (const y of [116, 898]) for (let x = 20; x < 236; x += 2) c.fillRect(x, y + R() * 5, 2 + R(), 9 + R() * 5); }), transparent: true, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 21), mud); strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.012, -7.6); strip.receiveShadow = true; strip.renderOrder = 12; g.add(strip);
    /* the wicket: bricks and a crate, with three lime stumps */
    for (let y = 0; y < 6; y++) for (let x = 0; x < 2; x++) b.box(S, -0.23 + x * 0.232 + (y % 2) * 0.006, y * 0.118, 0.95 + R() * 0.02, -0.004 + x * 0.232, y * 0.118 + 0.11, 1.09 + R() * 0.02, [0x7a3424, 0x8a4430, 0x6a2c20][R() * 3 | 0]); for (const x of [-0.13, 0, 0.13]) b.box(S, x - 0.014, 0.02, 0.938, x + 0.014, 0.69, 0.948, 0xe6e2d2); b.box(S, -0.17, 0.0, -15.95, 0.17, 0.42, -15.65, 0x7a5a34); for (const y of [0.04, 0.2, 0.36]) b.box(S, -0.18, y - 0.03, -15.96, 0.18, y + 0.03, -15.64, 0x5a4024);
    /* lamp post */
    const lx = at.w - 1.2; this.play.lamp = [lx, 9.4, -8]; b.add(new THREE.CylinderGeometry(0.07, 0.11, 9.4, 10), S, lx, 4.7, -8, 0x3a4146); b.add(new THREE.BoxGeometry(0.5, 0.34, 0.9), S, lx - 0.3, 9.3, -8, 0x2a2e31, 0, 0, 0.6);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.86, 0.6).multiplyScalar(9) })); glow.position.set(lx - 0.46, 9.16, -8); glow.rotation.set(-Math.PI / 2, 0, 0); glow.rotation.order = 'YXZ'; glow.rotation.y = -Math.PI / 2; glow.rotation.x = -0.9; g.add(glow);
    /* the wall at the far end: three lit windows of somebody with little patience */
    const F = at.f - 0.4, L = Math.min(at.w * 2 - 2, 20), H = 4.6, wall = new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvas(2048, 512, (c, w, h) => { c.fillStyle = '#8f8468'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${R() < 0.6 ? '50,44,34' : '190,180,150'},${R() * 0.16})`; c.fillRect(R() * w, R() * h, 2 + R() * 9, 2 + R() * 14); } for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(30,30,24,${0.05 + R() * 0.12})`; c.fillRect(R() * w, 0, 3 + R() * 22, 60 + R() * 400); } c.fillStyle = '#5a2a22'; c.fillRect(0, h - 90, w, 90); c.textAlign = 'center'; c.fillStyle = '#f0e6c8dd'; c.font = '700 74px "Nirmala UI",sans-serif'; c.fillText(CITY.id === 'bom' ? 'यहाँ क्रिकेट खेलना मना है' : 'ಇಲ್ಲಿ ಕ್ರಿಕೆಟ್ ಆಡಬಾರದು', w / 2, 330); c.font = '700 44px Bahnschrift,sans-serif'; c.fillText('NO CRICKET HERE. BY ORDER. ALSO YESTERDAY.', w / 2, 392); }) });
    wall.map.anisotropy = 4; const wm = new THREE.Mesh(new THREE.BoxGeometry(L, H, 0.3), wall); wm.position.set(0, H / 2, -F); wm.castShadow = wm.receiveShadow = true; g.add(wm); this.play.panes = [-L * 0.33, 0, L * 0.33].map((x) => ({ x, y: 3.25, w: 0.75, h: 0.62, hurt: 0 })); this.play.wallAt = { z: -F + 0.15, l: L / 2, h: H };
    for (const q of this.play.panes) { b.box(S, q.x - q.w - 0.09, q.y - q.h - 0.09, -F + 0.1, q.x + q.w + 0.09, q.y + q.h + 0.09, -F + 0.2, 0x3a4a3c); const m = (q.m = new THREE.Mesh(new THREE.PlaneGeometry(q.w * 2, q.h * 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.72, 0.36).multiplyScalar(1.5) }))); m.position.set(q.x, q.y, -F + 0.21); g.add(m); for (const s of [-0.36, 0, 0.36]) b.box(S, q.x + s - 0.02, q.y - q.h, -F + 0.215, q.x + s + 0.02, q.y + q.h, -F + 0.24, 0x3a4a3c); }
    /* lime line round the ground, benches */
    for (const s of [-1, 1]) for (let z = -F + 1; z < at.b; z += 1.6) b.box(S, s * (at.w - 0.3) - 0.05, 0, z, s * (at.w - 0.3) + 0.05, 0.012, z + 1.1, 0xb8b4a4); b.box(S, -at.w + 0.6, 0.38, -6, -at.w + 1.0, 0.44, -2, 0x5a4024); for (const z of [-5.7, -2.3]) b.box(S, -at.w + 0.65, 0, z - 0.05, -at.w + 0.95, 0.38, z + 0.05, 0x3c2c1a);
    b.build(g); g.add(kit().ball, kit().tail); G.view.scene.add(g); const c = (x, z) => { const q = this.W(x, z); return [q.x, q.z]; }; solid([c(-L / 2, -F - 0.2), c(-L / 2, -F + 0.2), c(L / 2, -F + 0.2), c(L / 2, -F - 0.2)], H); solid([c(-0.25, 0.9), c(-0.25, 1.15), c(0.25, 1.15), c(0.25, 0.9)], 0.7); solid([c(lx - 0.1, -8.1), c(lx - 0.1, -7.9), c(lx + 0.1, -7.9), c(lx + 0.1, -8.1)], 9);
  }
  get ball() { return kit().ball; }
  /** The ball with a short tail of light, so that the eye can follow it at night. */
  see(p, v) { const b = kit().ball, t = kit().tail, s = v.length(); b.position.copy(p); t.visible = b.visible && s > 4; if (t.visible) { t.position.copy(p); t.scale.set(1, Math.min(s * 0.075, 1.7), 1); t.quaternion.setFromUnitVectors(UP, v.clone().multiplyScalar(-1 / s)); } } bat() { return kit().bat(); }
  /** Called for every picture, after the game has set its own camera. */
  look(cam, dt) {
    const G = this.G, h = G.hero, v = G.view; h.root.visible = true; h.duffel.visible = h.torch.visible = false; G.arm(null); this.hero?.(h, dt); this.camera(cam, dt); if (this.camP) { cam.position.copy(this.camP); cam.lookAt(this.camT); cam.rotateZ(Math.sin(G.t * 61) * 0.012 * v.shake); cam.fov = this.fov || 50; cam.updateProjectionMatrix(); }
    const l = this.play.lamp, b = v.beam, p = this.W(l[0] - 0.4, l[2], l[1] + Y0), t = this.W(-1, -7.5, 0); b.color.set(0xffdfae); b.position.copy(p); b.target.position.copy(t); b.angle = 0.98; b.intensity = 900; const d = t.sub(p).normalize(); v.coneAt(0, p, d, 9, 4.6, 0xffdfae, 0.1); v.coneAt(1, p, d, 1, 1, 0, 0); v.tail.intensity = 0; v.fx.color.set(0xa9c4e0); v.fx.position.copy(this.W(-6, 2, 5)); v.fx.intensity = 14; this.play.set.children.forEach((o) => (o.renderOrder ||= 1));
  }
  tick(raw) {
    const G = this.G, I = G.input, menu = document.body.classList.contains('menu'); if (menu) { if (this.asked && I.pressed('Escape', 'KeyP')) this.stay(); return; } if (I.pressed('KeyP') || (I.pressed('Escape') && !I.locked)) { this.leave(); return; }
    let dt = raw; if (this.slow > 0) { this.slow -= raw; dt = raw * 0.06; } this.time += dt; this.step(dt); if (this.over || G.mods.scene !== this) return; for (const m of this.men) m.update(dt); G.pl.speed = this.heroSp || 0; G.pl.phase += G.pl.speed * dt * (2.45 - Math.min(G.pl.speed, 8.4) * 0.13);
  }
  /** Asks before a game is given up. */
  leave() { if (document.body.classList.contains('menu') || this.over) return; this.asked = true; this.G.input.want = false; this.G.input.unlock(); this.G.ui.panel(`<h2>${this.name}</h2><p class="q">The others are waiting.</p><button data-a="mod" data-v="play:stay">Keep playing</button><button class="dim" data-a="mod" data-v="play:again">Start again</button><button class="dim" data-a="mod" data-v="play:quit">Go home</button>`, 'side'); }
  stay() { this.asked = false; this.G.ui.hideAll(); this.G.input.want = true; this.G.input.lock(); this.G.input.end(); }
  /** The result. lines: small facts. */
  result(win, big, lines, best) { const G = this.G; this.over = true; G.input.want = false; G.input.unlock(); win ? G.sound.good() : G.sound.bad(); G.save(); G.ui.panel(`<h2>${big}</h2>${lines.map((l) => `<p class="q" style="margin:0">${l}</p>`).join('')}<p class="cash">${best}</p><button data-a="mod" data-v="play:again">${win ? 'Next match' : 'Play again'}</button><button class="dim" data-a="mod" data-v="play:quit">Go home</button>`, 'side'); }
  end() {
    const G = this.G, k = this.keep; if (!k) return; this.keep = null; for (const m of this.men) m.dispose(); G.peds = k.peds; G.foes = k.foes; for (const o of this.hidden) o.visible = true; this.done?.(); G.mods.scene = G.mods.cam = null; const p = G.pl; p.p.copy(k.p); p.yaw = k.yaw; G.yaw = k.G; G.pitch = k.pitch; p.torchOn = k.torch; p.speed = 0; p.v.set(0, 0, 0); this.ball.visible = kit().tail.visible = false; this.hud.className = 'gm'; this.hud.innerHTML = ''; document.body.classList.remove('gaming'); G.view.fade = 0; G.fadeTo = 1; if (G.mode === 'game') G.resume();
  }
}
