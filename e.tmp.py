import sys,re
def ed(f,rs):
    s=open(f,encoding='utf8',newline='').read().replace('\r\n','\n')
    for a,b in rs:
        if s.count(a)!=1: print('BAD',f,s.count(a),a[:90]); sys.exit(1)
        s=s.replace(a,b)
    open(f,'w',encoding='utf8',newline='').write(s)
ed('src/city.js',[("P(0, b1, 0.02), P(0, b0, 0.02), P(r.l, b0, r.h), P(r.l, b1, r.h), N","P(0, b0, 0.02), P(0, b1, 0.02), P(r.l, b1, r.h), P(r.l, b0, r.h), N"),
("P(0, b0, 0.0), P(0, b1, 0.0), P(r.l, b1, r.h - 0.06), P(r.l, b0, r.h - 0.06), N.map","P(0, b1, 0.0), P(0, b0, 0.0), P(r.l, b0, r.h - 0.06), P(r.l, b1, r.h - 0.06), N.map")])
ed('src/view.js',[
("  setScale(k) { this.scale = k; this.resize(true); }","  setScale(k) { this.scale = k; const q = this.q, pr = Math.min(devicePixelRatio || 1, q.pr) * k, w = Math.round(innerWidth * pr), h = Math.round(innerHeight * pr); this.r.setPixelRatio(pr); this.r.setSize(innerWidth, innerHeight, false); this.comp.setSize(w, h); this.bloom?.setSize(w / 2, h / 2); this.aoT?.setSize(w >> 1, h >> 1); this.aoU?.px.value.set(2 / w, 2 / h); this.mixP?.uniforms.px?.value.set(2 / w, 2 / h); this.fin.uniforms.res.value.set(w, h); this.mirror?.getRenderTarget().setSize(Math.max(64, w * q.mirror | 0), Math.max(64, h * q.mirror | 0)); }"),
("    pass(q.ao ? { ao:","    this.mixP = pass(q.ao ? { ao:"),
("if (q.bloom) { const bl = new","this.bloom = null; if (q.bloom) { const bl = this.bloom = new"),
("px: { value: new THREE.Vector2(1 / w, 1 / h) } }, T = this.aoT;","px: { value: new THREE.Vector2(1 / w, 1 / h) } }, T = this.aoT; this.aoU = u;"),
])
ed('src/game.js',[
("import { Foe } from './people.js';","import { Foe, primePeople } from './people.js';\nimport { Props, launch, fly } from './fly.js';"),
("this.gore = new Gore(this);","this.gore = new Gore(this); this.props = new Props(this);"),
("this.ui.title(); requestAnimationFrame(() => this.loop());","this.ui.title(); this.prime(); requestAnimationFrame(() => this.loop());"),
("  /** Swaps the person on screen.","""  /** Draws one hidden frame with everything the game can show, so nothing has to be prepared during play. */
  prime() {
    const v = this.view, s = v.scene, m = this.city.m, all = [...Object.values(m).flat(), ...Object.values(this.city.sg), this.city.lineM, this.city.litM].filter((x) => x?.isMaterial), g = new THREE.Group(), geo = new THREE.PlaneGeometry(0.2, 0.2); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); all.forEach((x, i) => { const o = new THREE.Mesh(geo, x); o.position.set((i % 8) * 0.25 - 1, 1 + (i >> 3) * 0.25, 0); o.castShadow = o.receiveShadow = true; g.add(o); }); s.add(g); this.swatch = g; this.poseWorld(1 / 60); const f = V(0, 0, 0); v.cam.getWorldDirection(f); g.position.copy(v.cam.position).addScaledVector(f, 5); g.position.y -= 1; g.lookAt(v.cam.position);
    this.traffic.prime(); const done = primePeople(s), hide = []; this.traffic.primed.forEach((c, i) => { c.p.copy(v.cam.position).addScaledVector(f, 9 + i * 3); c.p.y = 0; c.place(); }); v.warm(); s.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; hide.push(o); } }); v.render(0); v.render(0); for (const o of hide) o.frustumCulled = true; this.traffic.unprime(); done(); g.visible = false; /* kept, unseen, so a change of quality prepares them again */
  }
  /** Swaps the person on screen."""),
("this.view.setQuality(q === 'auto' ? (weak ? 'medium' : 'high') : q); this.view.warm(); this.slow = 0; }","this.view.setQuality(q === 'auto' ? (weak ? 'low' : 'medium') : q); this.view.warm(); this.slow = 0; this.ms = 16; this.calm = 0; this.cool = 2; }\n  /** Keeps the game smooth: draws a slightly smaller picture when frames take too long, and a larger one when there is time to spare. */\n  pace(raw) { const v = this.view, auto = this.S.opts.q === 'auto'; if (raw > 0.25 || document.hidden) return; this.ms = lerp(this.ms || 16, raw * 1000, 0.06); this.cool = (this.cool ?? 2) - raw; if (this.cool > 0) return; if (this.ms > 19.5 && v.scale > 0.66) { if (this.rose > this.t - 8) this.hold2 = this.t + 90; v.setScale(Math.max(0.65, v.scale - (this.ms > 26 ? 0.18 : 0.08))); this.cool = 1; this.calm = 0; this.ms = 17; } else if (this.ms > 26 && auto && v.qName !== 'low') { this.slow += raw; if (this.slow > 2.5) { v.setQuality('low'); v.setScale(0.9); v.warm(); this.slow = 0; this.cool = 3; this.ms = 17; } } else if (this.ms < 17.6) { this.slow = 0; this.calm = (this.calm || 0) + raw; if (this.calm > 6 && v.scale < 1 && !(this.hold2 > this.t)) { v.setScale(Math.min(1, v.scale + 0.08)); this.rose = this.t; this.calm = 0; this.cool = 1; } } }"),
("{ bike: true, own: true, top: 28, acc: 14 }","{ bike: true, own: true, top: this.S.bike2 ? 62 : 50, acc: this.S.bike2 ? 30 : 23 }"),
("this.home.carYaw, 0x0c0d10,","this.home.carYaw, this.S.bike2 ? 0x8a1410 : 0x0c0d10,"),
("if (!this.S.bike) return; const p = this.home.bike;","const p = this.S.mission === 0 ? this.startBike : this.home.bike;"),
("this.garageCar(first ? P.heroCar : h.car, first ? P.heroYaw : h.carYaw);","this.startBike = first ? V(P.heroCar.x - Math.sin(P.heroYaw) * 5, 0, P.heroCar.z - Math.cos(P.heroYaw) * 5) : null; this.garageCar(first ? P.heroCar : h.car, first ? P.heroYaw : h.carYaw);"),
("top: two ? 29 : 23, acc: two ? 13 : 9.5 }","top: two ? 58 : 44, acc: two ? 27 : 19 }"),
("this.ui.toast('THROWN OFF'); this.damage(8 + (im - 8) * 2.4, 'crash'); return; }","this.ui.toast(['THROWN OFF', 'FLYING LESSON', 'NO HELMET, GURU?'][Math.random() * 3 | 0]); launch(this.pl, v.x * 0.7, Math.min(11, 3 + im * 0.22), v.z * 0.7); this.damage(4 + (im - 8) * 1.1, 'crash'); return; }"),
("g.ram = this.t + 0.8; g.hurt(","g.ram = this.t + 0.8; g.throw(f.x * c.speed * 0.95, 2.5 + c.speed * 0.24, f.z * c.speed * 0.95); this.chaos(2); g.hurt("),
("c.v.multiplyScalar(0.86); }","c.v.multiplyScalar(0.94); }"),
("g.knock({ x: f.x * c.speed * 0.8, z: f.z * c.speed * 0.8 });","g.knock({ x: f.x * c.speed * 0.95 + rand(-2, 2), z: f.z * c.speed * 0.95 + rand(-2, 2) }, 2.5 + c.speed * 0.26); this.chaos(2);"),
("  walk(dt, alive) {\n","""  /** Counts things sent flying in one run. */
  chaos(n) { this.chaosN = (this.chaosT > this.t ? this.chaosN : 0) + n; this.chaosT = this.t + 2.2; }
  chaosStep() { if (!this.chaosN || this.chaosT > this.t) return; const n = this.chaosN; this.chaosN = 0; if (n < 8) return; const v = Math.min(400, n * 10); this.S.hot += v; this.ui.toast(`${n > 40 ? 'TOTAL MADNESS' : n > 20 ? 'WHAT A MESS' : 'CHAOS'} x${n}  +₹${v}`); }
  /** The player's vehicle is back on the ground. */
  landed(c) { const d = c.from ? dist2(c.from, c.p) : 0; if (c.airT < 0.75 || d < 9) return; const v = Math.min(600, Math.round(d) * 10); this.S.hot += v; this.jumps = (this.jumps || 0) + 1; this.jumpD = d; this.ui.toast(`JUMP ${Math.round(d)} m  +₹${v}`); this.sound.good(); }
  /** The player is in the air after a crash. */
  tumble(dt) { const p = this.pl, r = this.hero.root; p.speed = 0; if (fly(p, dt, this, r)) { p.up = 0.7; p.y = this.city.groundY(p.p.x, p.p.z); p.v.set(0, 0, 0); } }
  walk(dt, alive) {
    if (this.pl.air) { this.tumble(dt); return; } if (this.pl.up > 0) this.pl.up -= dt; if (this.pl.up > 0) alive = false;
"""),
("if (this.cars.length) this.traffic.update(dt);","if (this.cars.length) this.traffic.update(dt); this.props.update(dt); this.chaosStep();"),
("this.hero.root.position.set(p.p.x, p.y, p.p.z); this.hero.root.rotation.y = p.yaw;","if (p.air) { p.phase += dt * 16; this.hero.root.visible = true; } else { this.hero.root.position.set(p.p.x, p.y, p.p.z); this.hero.root.rotation.order = 'YXZ'; this.hero.root.rotation.y = p.yaw; if (p.up > 0) { this.hero.root.rotation.x = (p.lie || -1) * Math.PI / 2 * clamp(p.up / 0.6, 0, 1); } }"),
("poseHero(this.hero, { speed: p.speed, phase: p.phase, crouch: p.crK","poseHero(this.hero, { speed: p.air ? 5.5 : p.speed, phase: p.phase, crouch: p.crK"),
("} else this.hero.root.rotation.z = 0; if (this.mode === 'dead' && !car)","} else if (!p.air) this.hero.root.rotation.z = 0; if (p.air || p.up > 0) { /* posed by the fall */ } else if (this.mode === 'dead' && !car)"),
("p.p.z), want = car ?","p.p.z), want = p.air ? 5.5 : car ?"),
("+ car.speed * 0.07 :","+ Math.min(car.speed, 40) * 0.06 :"),("(car ? car.speed * 0.5 :","(car ? Math.min(car.speed, 45) * 0.55 :"),
("p.v.set(0, 0, 0); p.hp = p.st = 100;","p.v.set(0, 0, 0); p.air = null; p.up = 0; p.hp = p.st = 100;"),
("weapon: 'rod', reload: 0, crouch: false });","weapon: 'rod', reload: 0, crouch: false, air: null, up: 0 });"),
("dt = Math.min(raw, 0.05);","dt = (this.dts = lerp(this.dts || 0.0167, Math.min(raw, 0.05), raw > 0.04 ? 1 : 0.35));"),
("    if (this.S.opts.q === 'auto' && this.mode === 'play' && raw < 0.4) { this.slow = this.fps < 36 ? this.slow + raw : Math.max(0, this.slow - raw); if (this.slow > 4 && this.view.qName !== 'low') { this.view.setQuality(this.view.qName === 'high' ? 'medium' : 'low'); this.slow = -3; this.fps = 60; } }","    if (this.mode === 'play') this.pace(raw);"),
("window.__RC.map = { route,","window.__RC.map = { launch, route,"),
])
ed('src/ui.js',[("{ id: 'bike', n: 'Black 350 motorcycle', d: 'Fast and thin. A crash throws you off.', c: 2500, once: 1, buy: (s, G) => { s.bike = true; G.parkBike(); } }","{ id: 'bike2', n: 'Red 500 twin motorcycle', d: 'Over 200 km/h. A crash throws you a long way.', c: 2500, once: 1, buy: (s, G) => { s.bike2 = true; G.parkBike(); } }")])
