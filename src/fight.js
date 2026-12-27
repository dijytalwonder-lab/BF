// Fighting: combos, heavy blows, dodging and countering, quiet knock-outs, thrown things, the weapon wheel, being held by the police, and the first hints.
import * as THREE from 'three';
import { V, Batch, clamp, lerp, angDiff, rand, dist2 } from './util.js';
import { ARMS, ORDER, SHORT } from './arms.js';
import { real } from './flesh.js';
import { canvas } from './textures.js';
const $ = (s) => document.querySelector(s), BLOW = [{ d: 1, at: 0.15, len: 1, k: 1 }, { d: 1, at: 0.14, len: 1, k: 1 }, { d: 1.5, at: 0.22, len: 1.6, k: 2.2 }], HEAVY = { d: 2.1, at: 0.13, len: 1.6, k: 3 };
const arm = (h, i, x, z, e, y = 0) => { const a = h.arms[i]; a.sh.rotation.set(x, y, z * (i ? 1 : -1)); a.el.rotation.x = e; }, soft = (k) => k * k * (3 - 2 * k);
/** Marks over a head: 0 eye, 1 noticed, 2 a blow is coming, 3 heard something. */
const sheet = () => canvas(256, 64, (g) => { g.clearRect(0, 0, 256, 64); g.lineJoin = g.lineCap = 'round'; const ink = (f) => { g.strokeStyle = '#05080a'; g.lineWidth = 9; f(); g.stroke(); g.fillStyle = '#fff'; f(); g.fill(); };
  ink(() => { g.beginPath(); g.moveTo(8, 32); g.quadraticCurveTo(32, 6, 56, 32); g.quadraticCurveTo(32, 58, 8, 32); g.closePath(); }); g.fillStyle = '#05080a'; g.beginPath(); g.arc(32, 32, 9, 0, 7); g.fill();
  ink(() => { g.beginPath(); g.moveTo(88, 8); g.lineTo(104, 8); g.lineTo(101, 38); g.lineTo(91, 38); g.closePath(); }); ink(() => { g.beginPath(); g.arc(96, 50, 6, 0, 7); });
  ink(() => { g.beginPath(); g.moveTo(160, 56); g.lineTo(136, 12); g.lineTo(184, 12); g.closePath(); });
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 52px Georgia,serif'; g.strokeStyle = '#05080a'; g.lineWidth = 9; g.strokeText('?', 224, 34); g.fillStyle = '#fff'; g.fillText('?', 224, 34); });
const TINT = [[1, 0.8, 0.35], [1, 0.35, 0.2], [1, 0.16, 0.08], [0.75, 0.85, 0.9]];

export class Fight {
  static id = 'fight'; static save = { known: [] };
  constructor(G) {
    this.G = G; G.fight = this; this.a = null; this.n = 0; this.last = -9; this.ch = 0; this.q = false; this.stop = 0; this.slow = 0; this.dodge = null; this.edge = 0; this.turns = new Set(); this.held = null; this.free = 0; this.rec = 0; this.qt = -1; this.wheel = null; this.fly = []; this.fog = []; this.ko = null; this.pace = 1; this.cover = 0; this.hintT = 2; this.kills = 0; this.walked = 0;
    G.on('dead', () => { this.let(); this.a = this.dodge = this.ko = null; this.ch = 0; }); G.on('kill', () => { this.kills++; this.stop = Math.max(this.stop, 0.07); }); this.build(); this.dom(); this.see = V(0, 0, 0);
  }
  get S() { return this.G.S.x.fight; }
  /** Everything that can be held or thrown, made once. */
  build() {
    const G = this.G, metal = real({ metalness: 0.65, roughness: 0.55 }, { kind: 'metal', size: 0.08, bump: 0.8, rough: 0.5 }), wood = real({ roughness: 0.8 }, { size: 0.5, bump: 0.5 }), mk = (f) => { const b = new Batch(), g = new THREE.Group(); f(b); b.build(g); return g; }; this.tools = new WeakMap();
    this.mk = {
      chain: () => mk((b) => { for (let i = 0; i < 20; i++) b.add(new THREE.TorusGeometry(0.017, 0.0045, 5, 9), metal, Math.sin(i * 0.5) * 0.012, -0.03 - i * 0.004 - (i > 5 ? (i - 5) ** 2 * 0.0006 : 0), -0.06 - i * 0.029, 0x6a6258, i % 2 ? Math.PI / 2 : 0, 0, 0); b.add(new THREE.CapsuleGeometry(0.02, 0.07, 4, 8), wood, 0, -0.025, -0.01, 0x241810, Math.PI / 2); }),
      stick: () => mk((b) => { b.add(new THREE.CapsuleGeometry(0.0165, 0.78, 4, 10), wood, 0, -0.02, -0.34, 0xa8834e, Math.PI / 2); b.add(new THREE.CapsuleGeometry(0.018, 0.2, 4, 10), wood, 0, -0.02, -0.02, 0x8a1f18, Math.PI / 2); b.add(new THREE.TorusGeometry(0.06, 0.02, 7, 12, Math.PI), wood, 0, -0.08, -0.75, 0xb08c56, 0, Math.PI / 2, Math.PI / 2 + 1.57); }),
      bottle: () => mk((b) => { b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 12), metal, 0, -0.06, -0.02, 0x2f7a4a); b.add(new THREE.CylinderGeometry(0.012, 0.028, 0.06, 12), metal, 0, 0.035, -0.02, 0x2f7a4a); b.add(new THREE.CylinderGeometry(0.0145, 0.0145, 0.018, 10), metal, 0, 0.07, -0.02, 0xb8482a); }),
      bomb: () => mk((b) => { b.add(new THREE.SphereGeometry(0.058, 14, 10), wood, 0, -0.05, -0.02, 0x4a3c2a); for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.059, 0.0045, 5, 18), wood, 0, -0.05, -0.02, 0x9a8a64, i * 1.05, i * 0.7); b.add(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 5), wood, 0.012, 0.03, -0.02, 0xc8b890, 0, 0, -0.3); }) };
    this.pool = { bottle: [], bomb: [] }; for (const k of ['bottle', 'bomb']) for (let i = 0; i < 3; i++) { const o = this.mk[k](); o.visible = false; o.scale.setScalar(1.25); G.view.scene.add(o); this.pool[k].push(o); }
    const pts = (n, frag, attr) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setDrawRange(0, 0); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: attr, uniforms: { h: { value: innerHeight }, map: { value: attr ? null : sheet() } }, vertexShader: `attribute vec4 c; uniform float h; varying vec4 k; void main(){ k=c; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=${attr ? 'max(3.,h*.09/max(1.,-m.z))' : 'clamp(h*.42/max(1.,-m.z),h*.022,h*.05)'}; }`, fragmentShader: frag })); m.frustumCulled = false; m.renderOrder = 14; m.layers.set(1); G.view.scene.add(m); return m; };
    this.marks = pts(16, 'varying vec4 k; uniform sampler2D map; void main(){ float i=floor(k.a), f=fract(k.a); vec4 t=texture2D(map,vec2((gl_PointCoord.x+i)/4.,1.-gl_PointCoord.y)); float full=step(1.-gl_PointCoord.y,f*1.02+.01); gl_FragColor=vec4(t.rgb*mix(vec3(.32),k.rgb,full)*1.2,t.a*.95); }', false);
    this.arc = pts(18, 'varying vec4 k; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(k.rgb,k.a*smoothstep(1.,.4,r)); }', true);
  }
  dom() {
    const G = this.G, st = document.createElement('style'); st.textContent = '#wheel{left:50%;top:50%;width:330px;height:330px;margin:-165px;border-radius:50%;background:radial-gradient(#05080a22 30%,#05080acc 32%,#05080ab0 70%,transparent 71%);display:none;z-index:4}#wheel.show{display:block}#wheel b{position:absolute;width:86px;margin:-17px -43px;text-align:center;font-size:15px;line-height:1.1;color:#aab4b1;padding:6px 0;border-radius:4px;pointer-events:auto}#wheel b small{display:block;font-size:12px}#wheel b.on{background:#ffb347;color:#0a0d0f;text-shadow:none}#wheel i{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-style:normal;color:#ffdca6}#grab{left:50%;top:38%;transform:translateX(-50%);text-align:center;display:none;font-size:30px;font-weight:700;color:#fff}#grab.show{display:block}#grab small{display:block;font-size:18px;color:#ffdca6}#grab div{width:min(320px,60vw);height:12px;margin:8px auto 0;background:#000b;overflow:hidden}#grab i{display:block;height:100%;background:#e8391f;transform-origin:left}#hint{left:50%;top:73%;transform:translateX(-50%);padding:8px 16px;background:#05080ab8;border-radius:4px;font-size:18px;color:#fff;opacity:0;transition:opacity .25s;white-space:nowrap;max-width:92vw}#hint.show{opacity:1}#hint b{color:#0a0d0f;background:#ffb347;border-radius:3px;padding:1px 8px;margin:0 4px;text-shadow:none}.touch #hint{left:38%;top:auto;bottom:26%;font-size:15px}#say2{left:50%;top:45%;transform:translate(-50%,-50%);font:700 26px/1 Georgia,serif;color:#ffcf6b;opacity:0}#say2.show{animation:say2 .8s}@keyframes say2{0%{opacity:0;transform:translate(-50%,-20%) scale(1.3)}20%,60%{opacity:1}100%{opacity:0;transform:translate(-50%,-90%)}}#cov{left:204px;bottom:18px;font-size:14px;color:#9fd8b0;opacity:0;transition:opacity .2s}#cov.show{opacity:1}.touch #cov{left:18px;bottom:auto;top:218px}.dg{right:262px;bottom:88px}'; document.head.append(st);
    const el = (id, h = '') => { const e = G.mods.el(h); e.id = id; return e; }; this.eW = el('wheel'); this.eG = el('grab', '<span></span><small></small><div><i></i></div>'); this.eH = el('hint'); this.eS = el('say2'); this.eC = el('cov', 'IN COVER');
    this.eW.addEventListener('pointerdown', (e) => { const b = e.target.closest('b'); if (b) { G.pl.weapon = b.dataset.w; this.shut(); e.stopPropagation(); } });
    const b = document.createElement('button'); b.className = 'dg w'; b.textContent = 'DODGE'; b.onpointerdown = (e) => { e.preventDefault(); G.input.hit.add('Space'); b.classList.add('on'); }; b.onpointerup = b.onpointercancel = () => b.classList.remove('on'); $('#tc')?.append(b);
  }
  word(t) { this.eS.textContent = t; this.eS.classList.remove('show'); void this.eS.offsetWidth; this.eS.classList.add('show'); }
  reset() { for (const f of this.fly) f.o.visible = false; this.fly = []; this.fog = []; this.turns.clear(); this.a = this.dodge = this.ko = null; this.let(); this.shut(); this.ch = this.stop = this.slow = this.edge = 0; this.arc?.geometry.setDrawRange(0, 0); this.marks?.geometry.setDrawRange(0, 0); }

  /* ----- what the player owns ----- */
  has(w) { const S = this.G.S, W = ARMS[w]; return w === 'rod' || (W.cnt ? S[W.cnt] > 0 : !!S[w]); }
  list() { return ORDER.filter((w) => this.has(w)); }
  /** Shows the new weapons in the hand; game.js shows the old four. */
  arm(h, w) { let t = this.tools.get(h); if (!t) { t = {}; for (const k in this.mk) { t[k] = this.mk[k](); h.arms[1].hand.add(t[k]); } this.tools.set(h, t); } for (const k in t) t[k].visible = k === w && !(ARMS[k].cnt && this.G.pl.cd > 0.35); }

  /* ----- before each step: time, wheel, the grip of the law ----- */
  pre(dt) {
    const G = this.G, I = G.input, p = G.pl; if (G.mode !== 'play') { if (this.wheel) this.shut(); return dt; }
    if (this.held) this.grip(dt, I); else if (!G.car) {
      if (this.wheel && I.pressed('KeyQ')) { this.shut(); I.hit.delete('KeyQ'); this.qt = -1; I.keys.delete('KeyQ'); } const key = I.down('KeyQ', 'Next'); if (I.pressed('KeyQ') && this.qt < 0 && !p.reload) { this.qt = 0; I.hit.delete('KeyQ'); } else if (I.down('Next') && this.qt < 0) this.qt = 0.001; if (this.qt >= 0) { const wasNext = !I.down('KeyQ') && this.qt > 0 && I.down('Next'); if (key) { this.qt += dt; if (this.qt > 0.24 && !this.wheel) this.show(); } else { if (this.wheel) { if (!I.touch || G.pad.on) this.shut(); } else if (!wasNext && !this.nx) { const l = this.list(); p.weapon = l[(l.indexOf(p.weapon) + 1) % l.length]; G.sound.click(); } this.qt = -1; } this.nx = wasNext; }
      if (this.wheel) { const w = this.wheel; w.x = clamp(w.x + I.mx, -90, 90); w.y = clamp(w.y + I.my, -90, 90); I.mx = I.my = 0; I.hit.delete('Fire'); const R = G.pad.on ? G.pad.R : null, x = R?.l > 0.4 ? R.x * 90 : w.x, y = R?.l > 0.4 ? R.y * 90 : w.y; if (Math.hypot(x, y) > 28) { const a = Math.atan2(x, -y), n = w.l.length, i = (Math.round(a / 6.2832 * n) + n) % n; if (w.l[i] !== p.weapon) { p.weapon = w.l[i]; G.sound.click(); this.paint(); } } }
    } else { if (this.wheel) this.shut(); this.qt = -1; }
    if (this.wheel) return dt * 0.2; if (this.stop > 0) { this.stop -= dt; return dt * 0.08; } if (this.slow > 0) { this.slow -= dt; return dt * 0.4; } return dt;
  }
  show() { this.wheel = { l: this.list(), x: 0, y: 0 }; this.paint(); this.eW.classList.add('show'); this.learn('wheel'); }
  shut() { this.wheel = null; this.eW?.classList.remove('show'); }
  paint() { const l = this.wheel.l, S = this.G.S, p = this.G.pl; this.eW.innerHTML = l.map((w, i) => { const a = i / l.length * 6.2832, W = ARMS[w]; return `<b data-w="${w}" class="${w === p.weapon ? 'on' : ''}" style="left:${165 + Math.sin(a) * 118}px;top:${165 - Math.cos(a) * 118}px">${SHORT[w]}<small>${W.mag ? `${p.mag[w]} | ${S[W.ammo]}` : W.cnt ? 'x' + S[W.cnt] : ORDER.indexOf(w) + 1}</small></b>`; }).join('') + `<i>${SHORT[p.weapon]}</i>`; }

  /* ----- arrest: a constable has hold of the coat ----- */
  grab(f) { const G = this.G; if (this.held || G.t < this.free || this.dodge || G.car || G.pl.air || G.pl.hp <= 0) return false; this.held = { f, v: 0.34, t: 0 }; this.a = null; this.ch = 0; G.pl.focus = G.input.focus = false; this.eG.children[0].textContent = 'A CONSTABLE HAS YOU'; this.eG.children[1].innerHTML = G.word('Tap <b>F</b> fast to break free', 'Tap {0} fast to break free', 'Tap HIT fast to break free'); this.eG.classList.add('show'); G.voiceAt('shout', f.p, 0.5); G.sound.hit(0.5); return true; }
  let() { this.held = null; this.eG?.classList.remove('show'); }
  grip(dt, I) {
    const G = this.G, h = this.held, p = G.pl, f = h.f; if (!f.alive || f.air || f.getup > 0 || dist2(f.p, p.p) > 2.6 || G.car || G.level < 1) { this.let(); return; } h.t += dt; if (I.pressed('KeyF', 'Fire', 'Space', 'ShiftLeft', 'KeyC')) { h.v -= 0.095; G.view.shake = Math.max(G.view.shake, 0.18); } for (const k of ['KeyF', 'Fire', 'Space', 'KeyC']) I.hit.delete(k); h.v += dt * 0.27; this.eG.querySelector('i').style.transform = `scaleX(${clamp(h.v, 0, 1)})`;
    const a = Math.atan2(-(f.p.x - p.p.x), -(f.p.z - p.p.z)); p.yaw += angDiff(p.yaw, a) * Math.min(1, dt * 6); if (h.v <= 0) { this.let(); this.free = G.t + 7; f.throw(-Math.sin(a) * 5, 2, -Math.cos(a) * 5); f.getup = 2.4; G.sound.hit(1); G.view.shake = 0.4; this.word('BROKE FREE'); this.learn('grab'); G.emit('brokefree', {}); } else if (h.v >= 1) { this.let(); G.die('police'); }
  }
  /** Blows that cannot land just now. */
  safe(g, why) { return !!(this.dodge && this.dodge.t < 0.34 && (why === 'gang' || why === 'police') && !(g?.weapon === 'gun')); }

  /* ----- hands ----- */
  hands(dt) {
    const G = this.G, I = G.input, p = G.pl, W = ARMS[p.weapon]; if (!this.has(p.weapon)) p.weapon = 'rod'; this.edge = Math.max(0, this.edge - dt); if (this.held || this.wheel) { this.pace = 0; return; } this.pace = 1;
    if (this.ko) { this.quietStep(dt); return; } if (this.dodge) this.roll(dt); else if (I.pressed('Space') && p.st > 12) this.start(I); if (this.dodge) { if (I.pressed('Fire')) this.q = true; this.ch = 0; this.aimArc(false); return; }
    if (W.mag) { this.a = null; this.ch = 0; this.aimArc(false); if (I.pressed('Fire')) G.attack(); return; } if (W.cnt) { this.throwing(dt, W, I); return; } this.aimArc(false);
    if (I.pressed('Fire')) { this.q = true; this.fresh = true; } if (!this.a && this.q && p.cd <= 0) { this.q = false; const n = G.t - this.last < 0.42 ? (this.n + 1) % 3 : 0; this.blow(BLOW[n], n, W); }
    if (I.fire && this.fresh) { this.hd = (this.hd || 0) + dt; if (this.hd > 0.34 && !this.a) { this.ch = Math.min(0.6, this.ch + dt); this.q = false; this.pace = 0.35; if (this.ch >= 0.6) this.letGo(W); } } else { if (this.ch > 0.12) this.letGo(W); this.ch = 0; this.hd = 0; }
    const A = this.a; if (A) { A.t += dt; this.pace = A.t < A.b.at + 0.1 ? 0.3 : 0.7; if (A.t < A.b.at + 0.04) { p.p.addScaledVector(A.push, dt); G.city.push(p.p, 0.34); G.aroundCars(p.p, 0.3); } p.yaw += angDiff(p.yaw, A.yaw) * Math.min(1, dt * 22); if (!A.hit && A.t >= A.b.at) { A.hit = true; this.land(A, W); } if (A.t > A.len) { this.a = null; this.last = G.t; } }
  }
  letGo(W) { this.ch = 0; this.hd = 0; this.fresh = false; this.blow(HEAVY, 3, W); this.learn('heavy'); }
  /** Starts a blow and steps towards the man it is meant for. */
  blow(b, n, W) { const G = this.G, p = G.pl, flat = G.yaw; let best = null, bs = 9; for (const f of G.foes) { if (!f.alive || f.air) continue; const d = dist2(f.p, p.p), a = Math.abs(angDiff(flat, Math.atan2(-(f.p.x - p.p.x), -(f.p.z - p.p.z)))); if (d < W.reach + 1.5 && a < 1.3 && d + a * 1.5 < bs) { bs = d + a * 1.5; best = f; } } const yaw = best ? Math.atan2(-(best.p.x - p.p.x), -(best.p.z - p.p.z)) : flat, gap = best ? clamp(dist2(best.p, p.p) - W.reach * 0.62, 0, 1.7) : 0.25; this.n = n; this.a = { b, n, t: 0, len: W.cd * b.len, hit: false, yaw, f: best, push: V(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(gap / (b.at + 0.04)) }; p.cd = W.cd * b.len; G.sound.swing(); this.learn('hit'); this.kn = (this.kn || 0) + 1; }
  /** The blow arrives. */
  land(A, W) {
    const G = this.G, p = G.pl, b = A.b, dir = V(-Math.sin(A.yaw), 0, -Math.cos(A.yaw)), count = this.edge > 0, big = A.n === 3 || count, reach = (o, r, w = 1.05) => { const q = dist2(o.p, p.p); return q < r && (q < 0.6 || Math.abs(angDiff(A.yaw, Math.atan2(-(o.p.x - p.p.x), -(o.p.z - p.p.z)))) < w); }; let hit = 0;
    for (const f of G.foes.filter((q) => q.alive && reach(q, W.reach, W.wide ? 1.35 : 1)).sort((x, y) => (x === A.f ? -1 : y === A.f ? 1 : dist2(x.p, p.p) - dist2(y.p, p.p)))) { if (hit && !W.wide && !big) break; const back = f.state !== 'chase' && !f.police ? 2 : 1, v = W.d * b.d * G.perk.dmg * (count ? 2 : 1) * back * (hit ? 0.6 : 1); hit++; f.hurt(v, p.p, W.push * b.k * 0.8, { side: A.n === 1 ? -1 : A.n === 0 ? 1 : 0, big }); if (big && !f.boss && f.alive && !f.air) f.throw(dir.x * (3 + W.push), 2.1, dir.z * (3 + W.push)); G.gore.spray(V(f.p.x, 1.35, f.p.z), p.weapon === 'blade' ? 12 : 6, dir); if (p.weapon === 'blade') G.gore.spill(f.p, rand(0.25, 0.45)); }
    if (hit) { this.edge = 0; if (count) { this.word('COUNTER'); this.learn('dodge'); } this.noise(p.p, 9); } for (const g of G.peds) if (!g.down && reach(g, 2.1)) { hit++; g.knock({ x: dir.x * 3, z: dir.z * 3 }); G.addHeat(0.6); G.panic(g.p, 20); } for (const c of G.cars) if (!hit && c.nodes().some((n) => Math.hypot(n.x - p.p.x, n.z - p.p.z) < c.R + 1.5) && reach(c, 5)) { c.damage(big ? 9 : 4); G.sound.clang(0.8); hit++; break; } if (hit) { G.sound.hit(1); this.stop = Math.max(this.stop, big ? 0.075 : A.n === 2 ? 0.055 : 0.032); G.view.shake = Math.max(G.view.shake, big ? 0.5 : 0.28); }
  }

  /* ----- dodge and counter ----- */
  start(I) {
    const G = this.G, p = G.pl, a = I.axes(), s = Math.sin(G.yaw), c = Math.cos(G.yaw); let x = a.x * c - a.y * s, z = -a.x * s - a.y * c; if (a.l < 0.3) { x = s; z = c; } const l = Math.hypot(x, z) || 1; p.st = Math.max(0, p.st - 16); this.a = null; this.q = false; p.crouch = false; this.dodge = { t: 0, x: x / l, z: z / l }; G.sound.step(true, p.y < 0.1); G.sound.swing(); I.hit.delete('Space');
    if (G.foes.some((f) => f.alive && f.wind > 0 && f.wind < 0.3 && dist2(f.p, p.p) < 3.2)) { this.edge = 1.3; this.slow = 0.32; this.word('NOW HIT BACK'); G.emit('perfect', {}); }
  }
  roll(dt) { const G = this.G, D = this.dodge, p = G.pl; D.t += dt; this.pace = 0; const v = 9.5 * clamp(1.25 - D.t / 0.34, 0.25, 1); p.p.x += D.x * v * dt; p.p.z += D.z * v * dt; G.city.push(p.p, 0.34); G.aroundCars(p.p, 0.3); if (D.t > 0.36) this.dodge = null; }

  /* ----- quiet work ----- */
  /** Something could be heard here: those who idle nearby look up. */
  noise(at, r) { for (const f of this.G.foes) if (f.alive && f.state === 'idle') { const d = dist2(f.p, at); if (d < r) { f.sus = Math.min(1, (f.sus || 0) + 0.35 + 0.8 * (1 - d / r)); f.look2 = V(at.x, 0, at.z); f.ear = 2; } } }
  heard(f) { const w = this.G.mis.wave; if (w && f.story) w.heard = true; }
  behind(f) { const p = this.G.pl.p; return Math.abs(angDiff(f.yaw, Math.atan2(-(p.x - f.p.x), -(p.z - f.p.z)))) > 1.75; }
  options(add) { const G = this.G; if (this.ko || this.held) return; if (G.pl.crouch) for (const f of G.foes) if (f.alive && !f.boss && f.state === 'idle' && !f.air && this.behind(f)) add(f.p, 1.9, 'Knock him out quietly', 0, () => { this.ko = { f, t: 0 }; f.ko = true; this.learn('quiet'); }); }
  quietStep(dt) {
    const G = this.G, K = this.ko, f = K.f, p = G.pl; K.t += dt; this.pace = 0; const a = Math.atan2(-(f.p.x - p.p.x), -(f.p.z - p.p.z)), d = dist2(f.p, p.p) || 1; p.yaw += angDiff(p.yaw, a) * Math.min(1, dt * 14); if (d > 0.5) { const k = Math.min(1, dt * 9) * (d - 0.5) / d; p.p.x += (f.p.x - p.p.x) * k; p.p.z += (f.p.z - p.p.z) * k; }
    if (K.t > 0.85) { this.ko = null; f.ko = false; if (!f.alive) return; f.state = 'dead'; f.dt = 0; f.fall = -1; f.quiet = true; G.S.kills++; G.emit('kill', { f, quiet: true }); if (f.police) G.addHeat(0.25); G.ui.toast(`QUIET  +₹${G.pay(120, 'quiet')}`); G.sfxAt('hit', f.p, 0.35); for (const o of G.foes) if (o !== f && o.alive && o.state === 'idle' && dist2(o.p, f.p) < 16 && !this.behindOf(o, f.p) && G.city.sight(o.p, f.p)) { o.sus = Math.min(1, (o.sus || 0) + 0.6); o.look2 = f.p.clone(); } }
  }
  behindOf(o, q) { return Math.abs(angDiff(o.yaw, Math.atan2(-(q.x - o.p.x), -(q.z - o.p.z)))) > 1.4; }
  /** Crouched behind something the shooter's bullet has to pass. */
  covered(from) { const G = this.G, p = G.pl.p; if (!G.pl.crouch || G.car) return false; const d = dist2(from, p) || 1, x = (from.x - p.x) / d, z = (from.z - p.z) / d; for (let k = 0.4; k < 2.1; k += 0.3) { const X = p.x + x * k, Z = p.z + z * k; if (G.city.hit(X, Z, 0.7)) return true; for (const c of G.cars) if (Math.abs(c.p.x - X) < 5 && Math.abs(c.p.z - Z) < 5 && !c.bike) for (const n of c.nodes()) if (Math.hypot(n.x - X, n.z - Z) < c.R) return true; for (const o of G.props?.l || []) if (o.k.h > 0.5 && Math.abs(o.x - X) < 0.4 && Math.abs(o.z - Z) < 0.4) return true; } return false; }
  /** No more than two men hit at the same time. */
  turn(f) { if (this.held || this.ko) return false; for (const o of this.turns) if (!o.alive || o.state !== 'chase' || o.air || !this.G.foes.includes(o)) this.turns.delete(o); const max = this.G.chap < 1 && this.G.S.kills < 12 ? 1 : 2; if (this.turns.has(f)) return true; if (this.turns.size >= max || this.G.t < (this.next || 0)) return false; this.turns.add(f); return true; }
  done(f) { if (this.turns.delete(f)) this.next = this.G.t + rand(0.15, 0.5); }
  smoky(a, b) { for (const s of this.fog) { const X = b.x - a.x, Z = b.z - a.z, t = clamp(((s.p.x - a.x) * X + (s.p.z - a.z) * Z) / (X * X + Z * Z || 1), 0, 1); if (Math.hypot(a.x + X * t - s.p.x, a.z + Z * t - s.p.z) < 3) return true; } return false; }

  /* ----- throwing ----- */
  toss(W) { const G = this.G, d = G.aimDir(), v = W.v * (this.G.pl.focus ? 1.15 : 1); return V(d.x * v, d.y * v + 3.6, d.z * v); }
  throwing(dt, W, I) { const G = this.G, p = G.pl; this.a = null; if (I.pressed('Fire') || this.q) this.wind = true; this.q = false; const hold = I.fire || p.focus; this.aimArc(hold && p.cd <= 0, W); if (hold) { this.ch = Math.min(0.6, this.ch + dt * 2.5); p.yaw += angDiff(p.yaw, G.yaw) * Math.min(1, dt * 16); this.pace = 0.6; } else this.ch = 0; if (this.wind && !I.fire) { this.wind = false; if (p.cd > 0 || !G.S[W.cnt]) return; G.S[W.cnt]--; p.cd = W.cd; this.ch = 0; const k = p.weapon, o = this.pool[k].find((q) => !q.visible) || this.pool[k][0]; this.fly = this.fly.filter((q) => q.o !== o); o.visible = true; this.fly.push({ k, o, p: G.eye().addScaledVector(this.toss(W).normalize(), 0.5), v: this.toss(W), t: 0, n: 0 }); G.sound.swing(); this.out = 0.3; if (!G.S[W.cnt]) setTimeout(() => { if (ARMS[p.weapon] === W && !G.S[W.cnt]) p.weapon = G.S.blade ? 'blade' : 'rod'; }, 700); } }
  aimArc(on, W) { const g = this.arc.geometry; if (!on) { if (g.drawRange.count) g.setDrawRange(0, 0); return; } const G = this.G, P = g.attributes.position, C = g.attributes.c, q = G.eye(), v = this.toss(W); let n = 0; for (let i = 0; i < 108 && n < 18; i++) { q.addScaledVector(v, 1 / 60); v.y -= 17 / 60; const end = q.y < G.city.groundY(q.x, q.z) + 0.05 || G.city.hit(q.x, q.z, q.y, 0.05); if (i % 6 === 5 || end) { P.setXYZ(n, q.x, q.y, q.z); C.setXYZW(n, 1.6, 0.9, 0.25, end ? 1 : 0.75); n++; } if (end) break; } P.needsUpdate = C.needsUpdate = true; g.setDrawRange(0, n); }
  flight(dt) {
    const G = this.G; for (const f of [...this.fly]) { f.t += dt; f.v.y -= 17 * dt; f.p.addScaledVector(f.v, dt); f.o.rotation.x += dt * (f.n ? 3 : 11); f.o.position.copy(f.p); let end = false, who = null; if (!f.n) who = G.foes.find((q) => q.alive && Math.hypot(q.p.x - f.p.x, q.p.z - f.p.z) < 0.55 && f.p.y > q.y && f.p.y < q.y + 1.9); const g = G.city.groundY(f.p.x, f.p.z) + 0.06, wall = f.p.y < 7 && G.city.hit(f.p.x, f.p.z, f.p.y, 0.05); if (wall) { f.p.addScaledVector(f.v, -dt); f.v.x *= -0.3; f.v.z *= -0.3; } if (f.p.y < g) { f.p.y = g; f.v.set(f.v.x * 0.45, Math.abs(f.v.y) > 2 ? -f.v.y * 0.3 : 0, f.v.z * 0.45); f.n++; }
      if (f.k === 'bottle') end = !!(who || wall || f.n); else { if (who) { f.v.x *= -0.2; f.v.z *= -0.2; f.n++; who.hurt(8, G.pl.p, 1); } end = f.t > 1.7; if (Math.random() < dt * 50) G.view.emit(1, f.p, { c: [1, 0.65, 0.25], size: 0.03, life: 0.25, j: 1.4, g: -3 }); }
      if (f.t > 6) end = true; if (!end) continue; f.o.visible = false; this.fly.splice(this.fly.indexOf(f), 1); if (f.k === 'bomb') { this.boom(f.p); continue; } G.view.emit(16, f.p, { c: [0.4, 0.75, 0.5], a: 0.8, size: 0.03, life: 0.6, j: 3, g: -9, v: V(0, 1.5, 0) }); G.sound.hiss?.('highpass', 3800, 6500, 0.18, 0.3); G.sfxAt('clang', f.p, 0.5); if (who) { who.hurt(ARMS.bottle.d * G.perk.dmg, G.pl.p, 1.2); who.stun = who.boss ? 0.4 : 1.2; G.sound.hit(0.8); } else this.noise(f.p, 17); }
    for (const s of this.fog) { s.t -= dt; if (Math.random() < dt * 22) G.view.emit(1, V(s.p.x + rand(-1.6, 1.6), rand(0.3, 1.4), s.p.z + rand(-1.6, 1.6)), { c: [0.24, 0.235, 0.22], a: 0.3, size: 0.8, grow: 0.9, life: 1.7, j: 0.5, v: V(0.3, 0.5, 0) }); } if (this.fog.length) this.fog = this.fog.filter((s) => s.t > 0);
  }
  /** A country bomb, or a car that ticked. */
  boom(p, k = 1) {
    const G = this.G, v = G.view, me = G.car ? G.car.p : G.pl.p; v.fx.color.set(0xffa040); v.fx.position.set(p.x, 1.6, p.z); v.fx.intensity = 420 * k; v.emit(34, V(p.x, 0.7, p.z), { c: [1, 0.55, 0.16], size: 0.5 * k, grow: 1.6, life: 0.35, j: 5, spread: 0.5 }); v.emit(30, V(p.x, 0.6, p.z), { c: [1, 0.7, 0.3], size: 0.05, life: 0.9, j: 9, g: -9, v: V(0, 5, 0) }); v.emit(20, V(p.x, 1, p.z), { c: [0.1, 0.095, 0.09], a: 0.6, size: 0.9 * k, grow: 1.8, life: 1.8, j: 2.4, v: V(0, 1.8, 0), spread: 0.8 }); this.fog.push({ p: V(p.x, 0, p.z), t: 4.5 });
    const d = dist2(p, me); v.shake = Math.max(v.shake, clamp(1.3 - d / 30, 0, 1)); G.sound.gun(clamp(1.3 - d / 80, 0.2, 1)); G.sound.crash(clamp(1.2 - d / 70, 0.1, 1)); this.stop = 0.05; G.props.blast(p, 8, 11 * k); this.noise(p, 60); G.panic(p, 45); for (const [l, foe] of [[G.foes, 1], [G.peds, 0]]) for (const q of l) { const e = dist2(q.p, p); if (e > 6.5 || (foe && !q.alive) || q.hang) continue; const s = 1 - e / 7.5, x = (q.p.x - p.x) / (e || 1), z = (q.p.z - p.z) / (e || 1); if (foe) { q.throw(x * 9 * s, 6 * s + 1, z * 9 * s); q.hurt(ARMS.bomb.d * s * (q.boss ? 0.8 : 1), p, 0); } else q.knock({ x: x * 8 * s, z: z * 8 * s }, 5 * s + 1); }
    for (const c of G.cars) { const e = dist2(c.p, p); if (e < 6.5) { c.damage(60 * (1 - e / 8)); if (e < 5 && e > 0.3) { c.v.x += (c.p.x - p.x) / e * 5; c.v.z += (c.p.z - p.z) / e * 5; } } } if (d < 5.5 && G.mode === 'play') G.damage(62 * (1 - d / 6.5) * k, 'blast'); G.addHeat(0.5); G.emit('boom', { p });
  }

  /* ----- guns ----- */
  /** Where the bullet leaves, taken from the hand that holds the gun. */
  muzzle(d) { const h = this.G.hero, o = h.arms[1].hand; h.root.updateMatrixWorld(true); const q = V(0, this.G.pl.weapon === 'double' ? -0.62 : -0.24, 0).applyMatrix4(o.matrixWorld); return dist2(q, this.G.pl.p) < 1.4 && q.y > this.G.pl.y + 0.7 && this.G.pl.aim > 0.7 ? q : this.G.eye().addScaledVector(d, 0.9); }
  /** The gun jumps up, and most of it comes down again by itself. */
  kick(v) { const G = this.G; G.pitch += v; this.rec += v * 0.85; G.yaw += rand(-0.3, 0.3) * v; this.noise(G.pl.p, 48); this.learn('hit'); }

  /* ----- every step ----- */
  tick(dt) {
    const G = this.G, p = G.pl, I = G.input; if (this.rec > 1e-4) { const r = this.rec * (1 - Math.exp(-6 * dt)); G.pitch -= r; this.rec -= r; } this.out = Math.max(0, (this.out || 0) - dt); this.flight(dt); if (G.car) { this.a = this.dodge = this.ko = null; this.ch = 0; if (this.held) this.let(); this.aimArc(false); }
    /* a thumb gets a little help: a snap when the aim begins, then a slow pull while the man is near the middle */
    if (I.soft && !G.car && p.focus && ARMS[p.weapon].mag) { const m = G.pad.mark1(); if (m && !G.pad.on && !this.wasF && m.off < 0.42) { G.yaw += m.turn; G.pitch = m.pitch; } else if (m && m.off < 0.2 && !this.rec) { const k = Math.min(1, dt * (G.pad.on ? 1.6 : 3.2)); G.yaw += m.turn * k; G.pitch += (m.pitch - G.pitch) * k * 0.6; } } this.wasF = p.focus;
    this.cT = (this.cT || 0) - dt; if (this.cT < 0) { this.cT = 0.25; const g = G.foes.find((f) => f.alive && f.state === 'chase' && f.shoots && f.los && dist2(f.p, p.p) < 40); this.cover = g && this.covered(g.p) ? 1 : 0; } this.dt = dt; this.hints(dt);
  }
  /** Marks over heads. Called while the world is posed, also when nothing else moves. */
  marksStep() {
    const G = this.G, P = this.marks.geometry.attributes.position, C = this.marks.geometry.attributes.c; let n = 0; if (G.mode === 'play' && !G.inside) for (const f of G.foes) { if (n > 15 || !f.alive || f.air || (f.police && G.level < 1 && f.state === 'idle')) continue; const d = dist2(f.p, G.pl.p); let k = -1, v = 1; if (f.wind > 0 && d < 9) k = 2; else if (f.aim > 0 && f.los && d < 34) k = 2, v = clamp(1 - f.aim / 0.8, 0.1, 1); else if (f.note > 0) k = 1; else if (f.state === 'idle' && f.sus > 0.04 && d < 32) { k = f.ear > 0 ? 3 : 0; v = f.sus; } if (k < 0) continue; P.setXYZ(n, f.p.x, f.y + (k === 2 ? 2.12 : 2.08) * f.m.root.scale.y, f.p.z); C.setXYZW(n, ...TINT[k], k + clamp(v, 0, 0.98)); n++; }
    if (n) P.needsUpdate = C.needsUpdate = true; this.marks.geometry.setDrawRange(0, n); this.marks.material.uniforms.h.value = this.arc.material.uniforms.h.value = G.view.r.domElement.height; const c = !!this.cover && G.mode === 'play'; if (c !== this.cw) { this.cw = c; this.eC.classList.toggle('show', c); }
  }

  /* ----- the body of the player ----- */
  pose(h) {
    this.marksStep(); const G = this.G, p = G.pl, A = this.a, lean = (x, y, z = 0) => { h.body.rotation.x += x; h.body.rotation.y += y; h.body.rotation.z += z; h.head.rotation.y = -y * 0.7; this.hy = true; h.head.rotation.x -= x * 0.6; }; if (this.hy) { h.head.rotation.y = 0; this.hy = false; } if (G.car || p.air || p.up > 0 || G.jack.on || p.swim || G.mode === 'dead') return;
    if (this.held) { const s = Math.sin(G.t * 24) * 0.25; arm(h, 0, 1.0 + s, 0.55, 1.2); arm(h, 1, 1.0 - s, 0.55, 1.2); lean(0.12, Math.sin(G.t * 11) * 0.35); return; }
    if (this.ko) { const k = soft(clamp(this.ko.t / 0.2, 0, 1)), d = soft(clamp((this.ko.t - 0.55) / 0.3, 0, 1)); arm(h, 0, 1.45 * k - 0.55 * d, -0.42 * k, 0.9); arm(h, 1, 1.55 * k - 0.6 * d, -0.35 * k, 1.35 * k); lean(-0.1 * k - 0.25 * d, 0); return; }
    if (this.dodge) { const D = this.dodge, k = Math.sin(clamp(D.t / 0.36, 0, 1) * Math.PI), s = Math.sin(p.yaw), c = Math.cos(p.yaw), fw = -D.x * s - D.z * c, rt = D.x * c - D.z * s; h.body.position.y -= 0.17 * k; lean(-fw * 0.5 * k, 0, -rt * 0.42 * k); h.legs.forEach((l, i) => { l.hip.rotation.x += 0.45 * k * (i ? 1 : 0.4) + fw * 0.35 * k * (i ? 1 : -1); l.hip.rotation.z = rt * 0.35 * k; l.knee.rotation.x -= 0.65 * k; }); arm(h, 0, 0.75 * k + 0.2, 0.5 * k + 0.1, 0.4 + 0.9 * k); return; }
    if (A) { const b = A.b, w = soft(clamp(A.t / b.at, 0, 1)), r = clamp((A.t - b.at + 0.05) / 0.12, 0, 1), o = 1 - soft(clamp((A.t - b.at - 0.16) / Math.max(0.12, A.len - b.at - 0.16), 0, 1)), m = (from, up, end) => (r > 0 ? lerp(up, end, soft(r)) : lerp(from, up, w)) * o + from * (1 - o);
      if (A.n === 0) { arm(h, 1, m(0.3, 2.25, 0.75), m(0.1, 1.0, -0.75), m(0.6, 1.0, 0.15)); lean(m(0, 0.08, -0.22), m(0, -0.6, 0.7)); arm(h, 0, m(0.3, 0.9, -0.2), 0.35, 1.1); } else if (A.n === 1) { arm(h, 1, m(0.3, 1.45, 1.35), m(0.1, -1.0, 1.05), m(0.6, 1.25, 0.12)); lean(m(0, -0.05, -0.12), m(0, 0.75, -0.65)); arm(h, 0, m(0.3, 0.3, 0.8), 0.45, 1.0); }
      else { const big = A.n === 3; arm(h, 1, m(big ? 2.9 : 0.4, 2.95, 0.55), m(0, 0.05, -0.2), m(0.5, 0.9, 0.1)); arm(h, 0, m(big ? 2.7 : 0.4, 2.8, 0.6), m(0, -0.25, -0.4), m(0.5, 0.95, 0.25)); lean(m(0, 0.26, -0.55), m(0, -0.2, 0.25)); h.legs[1].hip.rotation.x += m(0, 0.1, -0.35); h.legs[0].hip.rotation.x += m(0, 0.1, 0.4); h.legs[0].knee.rotation.x -= m(0, 0, 0.35); } return; }
    if (this.ch > 0) { const k = soft(clamp(this.ch / 0.3, 0, 1)), W = ARMS[p.weapon], q = Math.sin(G.t * 40) * 0.02 * k; if (W.cnt) { arm(h, 1, 2.5 * k + q, 0.5 * k, 1.4 * k); arm(h, 0, 1.35 * k, 0.1, 0.25); lean(0.12 * k, -0.45 * k); } else { arm(h, 1, 2.9 * k + q, 0.12, 0.95); arm(h, 0, 2.7 * k + q, -0.25 * k, 1.0); lean(0.26 * k, -0.2 * k); } return; }
    if (this.out > 0) { arm(h, 1, 0.9 + this.out * 3, -0.2, 0.2); lean(-0.2, 0.3); return; }
    if (p.reload > 0) { const W = ARMS[p.weapon], t = 1 - p.reload / (W.r / G.perk.reload), s = Math.sin(t * Math.PI), j = Math.sin(t * 28) * 0.12; h.torch.visible = false; arm(h, 1, 0.55 + 0.4 * s, -0.12, 1.15 * s + 0.2); arm(h, 0, 0.5 + 0.55 * s + j, -0.5 * s, 1.2 * s + 0.25 + j * 0.6); h.head.rotation.x -= 0.3 * s; }
  }

  /* ----- one hint at a time, only until it has been done once ----- */
  learn(id) { const l = this.S.known; if (!l.includes(id)) l.push(id); if (this.hint?.id === id) this.hintT = Math.min(this.hintT, 0.4); }
  hints(dt) {
    const G = this.G, p = G.pl, l = this.S.known, b = (k, pad, touch) => G.word(`<b>${k}</b>`, `<b>${pad}</b>`, `<b>${touch}</b>`); this.hintT -= dt; if (p.speed > 6) this.learn('run'); else if (p.speed > 2) this.walked += dt; if (this.hint) { if (this.hintT < 0) { this.hint = null; this.eH.classList.remove('show'); this.hintT = 2.5; } return; } if (this.hintT > 0 || G.car && this.hintT > -1) return;
    const near = G.foes.filter((f) => f.alive && f.state === 'chase' && dist2(f.p, p.p) < 7 && !f.shoots), H = [
      ['grab', () => false], ['hit', () => near.length || G.foes.some((f) => f.alive && f.story && dist2(f.p, p.p) < 4), () => `${b('Left mouse', '{7}', 'HIT')} hit. Three in a row knock him flat.`], ['dodge', () => l.includes('hit') && near.some((f) => f.wind > 0) && this.kills >= 1, () => `Red mark: ${b('Space', '{0}', 'DODGE')} to step aside, then hit back.`], ['med', () => p.hp < 45 && G.S.med > 0 && p.hp > 0, () => `${b('G', 'D-pad down', 'HEAL')} opens the first aid box.`],
      ['run', () => this.walked > 3 && !near.length, () => (G.input.touch && !G.pad.on ? 'Push the stick to the rim to run.' : `Hold ${b('Shift', '{0}', '')} to run.`)], ['heavy', () => this.kills >= 3 && near.length, () => `Hold ${b('Left mouse', '{7}', 'HIT')} for a heavy blow.`], ['quiet', () => l.includes('hit') && !p.crouch && G.foes.some((f) => f.alive && f.state === 'idle' && f.story && dist2(f.p, p.p) < 30), () => `${b('C', '{1}', 'CROUCH')} and come from behind. Nobody will hear it.`], ['wheel', () => this.list().length > 2 && !near.length && !G.car, () => `Hold ${b('Q', '{5}', 'SWAP')} to choose a weapon.`]];
    const h = H.find(([id, when]) => !l.includes(id) && when()); if (!h) return; if (h[0] === 'med') { l.push('med'); } this.seen = this.seen || {}; const n = (this.seen[h[0]] = (this.seen[h[0]] || 0) + 1); if (n > 3) { l.push(h[0]); return; } this.hint = { id: h[0] }; this.hintT = 5.5; this.eH.innerHTML = h[2](); this.eH.classList.add('show');
  }
}
