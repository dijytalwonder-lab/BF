// Moving and parked vehicles. Drivers keep left, obey one-ways, brake for people, and steer the same car the player drives.
import { V, clamp, angDiff, rand, dist2 } from './util.js';
import { Car } from './car.js';
import { poseHero } from './models.js';
import { Foe, Ped, pavement, onLand, takeMan, giveMan } from './people.js';
import { along, route, spots, NODES } from './ground.js';
const MADE = { fast: [0x8c1410, 0xb8b09a, 0x12306a, 0xb86a10], scooter: [0x8fa88a, 0x9fb8a8, 0x7a98a4, 0xb0a68a] }, any = (l) => l[(Math.random() * l.length) | 0], VEL = { auto: [6, 8.5], bus: [6, 7.5], lorry: [6, 8], scooter: [7, 9], taxi: [8, 11], car: [8.5, 12.5], fast: [12, 16], bike: [10, 15] }, KINDS = ['car', 'fast', 'taxi', 'auto', 'bus', 'lorry', 'bike', 'scooter', 'police', 'jeep'];
const COLS = [0x5d1512, 0x1c3440, 0x3c4434, 0x8a8068, 0x141518, 0x9a968a, 0x2a4a6a];
/** Follows a list of points. mode: 'road' wanders for ever, 'hunt' goes for the player, 'trip' goes to a place. */
export class Driver {
  constructor(car, mode, o = {}) { this.c = car; this.mode = mode; this.path = o.path || []; this.v = o.v || 9; this.r = o.r; this.dir = o.dir || 1; this.t = 0; this.wait = 0; this.crew = o.crew || 0; this.back = 0; car.ai = this; car.m.lights(true); }
  /** Lane points along the current road, then on to the next one. */
  more() { const r = this.r, w = r.one ? r.w * (this.lane ??= Math.random() < 0.5 ? -0.24 : 0.2) : r.w / 4; for (let s = Math.max(this.from || 0, 3); s < r.len - 3; s += 5) { const q = along(r, s, this.dir); this.path.push({ x: q.x + q.fz * w, z: q.z - q.fx * w, c: r.c }); } this.from = 0; const n = this.dir > 0 ? r.b : r.a, l = NODES[n].r.filter((x) => x !== r && !x.shut && (x.a === n || !x.one)); if (!l.length) { this.done = true; return; } const e = along(r, r.len, this.dir), pick = l.map((x) => { const d = x.a === n ? 1 : -1, q = along(x, 0, d); return [x, d, (q.fx * e.fx + q.fz * e.fz + 1.15) * (x.c === 2 ? 0.35 : 1) + 0.02]; }); let k = Math.random() * pick.reduce((s, x) => s + x[2], 0); const g = pick.find((x) => (k -= x[2]) <= 0) || pick[0]; this.r = g[0]; this.dir = g[1]; this.lane = undefined; }
  update(dt) {
    const c = this.c, G = c.G, T = G.pl.p, f = c.f; this.t -= dt; if (c.hp <= 0 || c.air) { c.update(dt, null); return; } if (this.mode === 'road') { while (this.path.length < 6 && !this.done) this.more(); } else if (this.mode === 'hunt' && this.t < 0) { this.t = 1.3; const l = route(c.p, T, false) || []; this.path = l.filter((q, i) => i > 0 || dist2(q, c.p) > 6); if (dist2(c.p, T) < 26 && G.city.sight(c.p, T)) this.path = [{ x: T.x, z: T.z }]; }
    while (this.path.length > 1 && ((q) => Math.hypot(q.x - c.p.x, q.z - c.p.z) < 5 || (Math.hypot(q.x - c.p.x, q.z - c.p.z) < 11 && (q.x - c.p.x) * f.x + (q.z - c.p.z) * f.z < 0))(this.path[0])) this.path.shift(); const q = this.path[0]; if (!q) { this.done = true; c.update(dt, { x: 0, y: -0.4, hand: false }); return; }
    const a = angDiff(c.yaw, Math.atan2(-(q.x - c.p.x), -(q.z - c.p.z))), n2 = this.path[2] || q, bend = Math.abs(angDiff(c.yaw, Math.atan2(-(n2.x - c.p.x), -(n2.z - c.p.z)))), vf = c.v.x * f.x + c.v.z * f.z; let v = this.v * (q.c === 2 ? 0.72 : 1) * clamp(1.25 - bend * 0.85, 0.32, 1); if (this.mode === 'trip' && this.path.length === 1 && dist2(c.p, q) < 6) { this.done = true; v = 0; }
    if (this.mode !== 'hunt' && this.wait < 4) { let near = 99; const look = 5 + vf * 0.9, see = (p, r) => { const x = p.x - c.p.x, z = p.z - c.p.z, al = x * f.x + z * f.z - c.K[0], la = Math.abs(x * -f.z + z * f.x); if (al > 0 && al < look && la < r) near = Math.min(near, al); }; for (const o of G.cars) if (o !== c && Math.abs(o.p.x - c.p.x) < 16 && Math.abs(o.p.z - c.p.z) < 16) for (const n of o.nodes()) see(n, 1.55); if (!G.car) see(T, 1.5); for (const o of G.peds) if (!o.down) see(o.p, 1.35); if (near < 90) v = Math.min(v, Math.max(0, (near - 2.4) * 0.9)); }
    if (v < 0.6 && Math.abs(vf) < 0.6) { this.wait += dt; if (this.wait > 2.4 && this.wait - dt <= 2.4 && dist2(c.p, T) < 40 && Math.random() < 0.6) G.sfxAt('horn', c.p, 0.6); } else if (Math.abs(vf) > 1.5) this.wait = Math.max(0, this.wait - dt * (this.wait > 4 ? 1.2 : 3));
    if (Math.abs(vf) < 0.5 && v > 2) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 1.6) { this.back = 1.3; this.stuck = 0; } } else this.stuck = 0; if (this.back > 0) { this.back -= dt; c.update(dt, { x: clamp(a * 2, -1, 1), y: -0.8, hand: false }); } else c.update(dt, { x: clamp(-a * 1.9, -1, 1), y: vf > 0.5 || v > vf ? clamp((v - vf) * 0.5, -1, 1) : 0, hand: false });
    const b = c.m.beacon; if (b && this.mode === 'hunt') b.material.color.setRGB(Math.sin(G.t * 11) > 0 ? 7 : 0.3, 0.05, 0.05);
    if (this.crew && this.mode === 'hunt' && dist2(c.p, T) < 17 && (c.speed < 6 || dist2(c.p, T) < 9)) this.unload(this.kind || 'cop');
  }
  unload(kind) { const c = this.c, G = c.G, f = c.f; for (let i = 0; i < this.crew; i++) { const s = i % 2 ? 1 : -1, p = V(c.p.x - f.z * 1.6 * s - f.x * i * 0.6, 0, c.p.z + f.x * 1.6 * s - f.z * i * 0.6); G.city.push(p, 0.4); G.spawn(p, { kind, state: 'chase', yaw: c.yaw, gun: kind === 'cop' && G.level > 3 }); } this.crew = 0; if (!G.car) { this.mode = 'stop'; this.path = []; } }
}
export class Traffic {
  constructor(G) { this.G = G; this.pool = {}; this.t = 0; this.n = 0; }
  make(kind, x, z, yaw) { const G = this.G, l = (this.pool[kind] ||= []), c = l.pop(); if (c) { c.p.set(x, 0, z); c.v.set(0, 0, 0); c.yaw = yaw; c.hp = 100; c.sunk = 0; c.stolen = c.dead = c.roof = c.air = c.keep = c.gang = false; c.fling = c.ax = c.az = c.vy = 0; c.ai = null; c.m.lights(false); G.view.scene.add(c.m.root); c.place(); G.cars.push(c); return c; } const taxi = kind === 'taxi', n = new Car(G, x, z, yaw, taxi ? 0x101112 : any(MADE[kind] || COLS), { taxi, bike: kind === 'bike' || kind === 'scooter', kind }); n.pooled = kind; G.cars.push(n); return n; }
  /** One of everything, made and handed to the graphics driver before play, so nothing freezes the first time it is seen. */
  prime() { for (const k of KINDS) { const c = this.make(k, 0, -40, 0); c.m.lights(true); this.primed = (this.primed || []).concat(c); } }
  unprime() { for (const c of this.primed || []) this.drop(c); this.primed = null; }
  /** Puts somebody on a motorcycle. */
  seat(c, role = 'ped') { const h = (c.rider = takeMan(role)); h.hold?.(null); this.G.view.scene.add(h.root); h.role0 = role; poseHero(h, { speed: 0, phase: 0, crouch: 0, aim: 0, swing: 0, look: 0, torch: 0, t: 0 }); c.place(); }
  unseat(c) { const h = c.rider; c.rider = null; h.root.rotation.set(0, 0, 0); this.G.view.scene.remove(h.root); giveMan(h); }
  /** The rider comes off and flies on without the bike. */
  eject(c) { const role = c.rider.role; this.unseat(c); c.ai = null; if (c.gang) { const f = this.G.spawn(c.p.clone(), { kind: 'goon', state: 'chase' }); f.story = !!c.keep; f.throw(c.v.x * 0.8, 4 + c.speed * 0.2, c.v.z * 0.8); return; } void role; const p = this.bail(c); p?.knock({ x: c.v.x * 0.9, z: c.v.z * 0.9 }, 4 + c.speed * 0.25); }
  /** The driver climbs out of a wreck. */
  bail(c) { const l = spots(c.p.x, c.p.z, 0, 30)[0]; return l && this.G.peds.length < 20 ? this.driver(l, c) : null; }
  drop(c) { const G = this.G; if (c.rider) this.unseat(c); G.cars = G.cars.filter((x) => x !== c); G.view.scene.remove(c.m.root); c.ai = null; if (c.pooled && c.hp > 60 && !c.roof) this.pool[c.pooled].push(c); else c.dispose(); }
  clear(x, z, r) { const G = this.G; return !G.cars.some((c) => Math.hypot(c.p.x - x, c.p.z - z) < r) && dist2(G.pl.p, { x, z }) > r; }
  hidden(q, d) { const G = this.G, T = G.pl.p, a = Math.abs(angDiff(G.yaw, Math.atan2(-(q.x - T.x), -(q.z - T.z)))); return d > 95 || a > 1 || !G.city.sight(T, q); }
  /** Starts a vehicle on the road at a spot, facing the lawful way. */
  launch(kind, s, mode, o = {}) { const dir = s.r.one || Math.random() < 0.5 ? 1 : -1, q = along(s.r, dir > 0 ? s.s : s.r.len - s.s, dir), w = s.r.one ? 0 : s.r.w / 4, c = this.make(kind, q.x + q.fz * w, q.z - q.fx * w, Math.atan2(-q.fx, -q.fz)); if (c.bike) this.seat(c, o.role); const d = new Driver(c, mode, { r: s.r, dir, ...o }); d.from = (dir > 0 ? s.s : s.r.len - s.s) + 6; c.v.set(q.fx * 6, 0, q.fz * 6); return c; }
  update(dt) {
    const G = this.G, T = G.pl.p, q = { low: [6, 4, 5], medium: [10, 6, 9], high: [12, 8, 13] }[G.view.qName] || [10, 6, 9]; for (const c of [...G.cars]) { if (c === G.car || c.own) continue; const d = dist2(c.p, T); if (c.keep) continue; if (d > 170 || (c.ai?.done && c.ai.mode === 'road' && this.hidden(c.p, d)) || (c.ai?.wait > 14 && this.hidden(c.p, d))) this.drop(c); }
    G.peds = G.peds.filter((p) => { const k = p.update(dt); if (!k) p.dispose(); return k; }); this.t -= dt; if (this.t > 0) return; this.t = 0.22; const run = G.cars.filter((c) => c.ai?.mode === 'road').length, still = G.cars.filter((c) => !c.ai && !c.own && c !== G.car).length;
    if (run < q[0]) { const l = spots(T.x, T.z, 55, 150), s = l[(Math.random() * l.length) | 0]; if (s && s.r.len > 24 && !s.r.shut && this.clear(s.x, s.z, 12) && this.hidden(s, dist2(s, T))) { const k = Math.random(), kind = k < 0.15 ? 'bike' : k < 0.28 ? 'scooter' : k < 0.48 ? 'auto' : k < 0.59 ? 'taxi' : k < 0.79 || s.r.w < 6.5 ? 'car' : k < 0.85 || s.r.c || s.r.w < 8.5 ? 'fast' : k < 0.93 ? 'bus' : 'lorry'; this.launch(kind, s, 'road', { v: rand(...VEL[kind]) }); } }
    else if (still < q[1]) { const l = spots(T.x, T.z, 30, 120).filter((s) => s.r.c > 0 && s.r.w > 6.5), s = l[(Math.random() * l.length) | 0]; if (s && this.hidden(s, dist2(s, T))) { const sd = Math.random() < 0.5 ? 1 : -1, o = s.r.w / 2 - 1.15, x = s.x - s.fz * o * sd, z = s.z + s.fx * o * sd; if (this.clear(x, z, 6) && !G.city.nearPlace(x, z, 7) && s.s > 12 && s.s < s.r.len - 12) this.make(any(['bike', 'bike', 'scooter', 'scooter', 'auto', 'auto', 'car', 'car', 'car', 'taxi', 'fast', 'bike']), x, z, Math.atan2(-s.fx * -sd, -s.fz * -sd)); } }
    if (G.peds.length < q[2]) { const l = spots(T.x, T.z, 24, 80), s = l[(Math.random() * l.length) | 0], sd = Math.random() < 0.5 ? 1 : -1; if (s) { const p = pavement(s, sd); if (onLand(p) && !G.city.hit(p.x, p.z, 1, 0.3) && this.hidden(p, dist2(p, T) + 40)) G.peds.push(new Ped(G, s, sd)); } }
  }
  /** The driver gets out and runs. */
  driver(s, c) { const G = this.G, p = new Ped(G, s, 1); p.p.set(c.p.x + c.f.z * 1.9, 0, c.p.z - c.f.x * 1.9); G.peds.push(p); return p; }
  /** A police jeep comes from a street away. */
  police() { const G = this.G, T = G.pl.p, l = spots(T.x, T.z, 70, 140).filter((s) => s.r.c < 2), s = l[(Math.random() * l.length) | 0]; if (!s || !this.clear(s.x, s.z, 9) || !this.hidden(s, dist2(s, T))) return null; const c = this.launch('police', s, 'hunt', { v: G.level > 3 ? 28 : 24, crew: G.level > 3 ? 3 : 2 }); return c; }
}
