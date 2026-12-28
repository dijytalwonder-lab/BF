// Businesses, their tills and benefits, and the gang war that pushes back.
import * as THREE from 'three';
import { clamp, rand, dist2 } from './util.js';
import { PLACES, ZONES } from './city.js';
import { CITY } from './cities.js';
import { signSheet } from './textures.js';
import { LAST } from './missions.js';
import { BIZ, rs } from './shops.js';
const MIN = 60, CAP = 8, UP = [1, 1.3, 1.6, 2], UPC = [0.4, 0.6, 0.8], bom = CITY.id === 'bom', ID = CITY.id;
const HEIR = { blr: ['KIRIYA DORE', 'The Clockmaster had a younger brother. He cannot tell the time, but he can count to six.'], mys: ['DASARA DAMU', 'Nanjappa’s old accountant kept one book for himself. Your name is on every page.'], mlr: ['TIN ROOF TIMMU', 'The ice man’s cook has taken the factory. He still smells of fish, so you will hear him second.'], bom: ['HARBOUR HAPPY', 'The Seth’s captain never sailed away. Nobody has seen him smile, so be careful if he does.'], hp: ['CEDAR CHANDU', 'The Thakur’s nephew counts apples now. Every fourth apple is not an apple.'], kol: ['POET POLTU', 'Neel Babu’s last clerk. He writes your name in rhyme, and then he sends the men.'] };
export class Empire {
  static id = 'empire'; static save = { own: {}, rival: {}, strike: {}, king: {}, next: 0, press: 0, played: 0 };
  constructor(G) { this.G = G; this.siege = null; this.fight = null; /* street things may have been put before a door since the places were picked */ for (const b of PLACES.biz) for (const o of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) { const x = b.p.x + b.f.ux * o, z = b.p.z + b.f.uz * o; if (!G.city.hit(x, z, 1, 0.38)) { b.p.x = x; b.p.z = z; break; } } this.signs(); this.hud = G.mods.el('', 'left:50%;top:148px;transform:translateX(-50%);font-size:16px;color:#ffb0a0;text-align:center;white-space:nowrap;display:none'); this.boost(); this.sel = null; this.shut = 0; }
  get S() { return this.G.S.x.empire; }
  key(i) { return ID + ':' + BIZ[i].id; }
  mine(i) { return this.S.own[this.key(i)]; }
  /** Level 1 to 4 of a kind of business in any city, or 0. For the radio and others: G.mods.get('empire').has('tape'). */
  has(id) { return Object.keys(this.S.own).filter((k) => k.endsWith(':' + id)).reduce((a, k) => Math.max(a, this.S.own[k].lv + 1), 0); }
  here() { return PLACES.biz.filter((b) => this.mine(b.i)); }
  rate(k, o) { return k.r * UP[o.lv] * (this.S.king[ID] ? 1.1 : 1); }
  cap(k, o) { return Math.round(this.rate(k, o) * CAP); }
  boost() { const p = this.has('press'), c = this.has('cine'); this.G.boost('empire', { pay: c ? 1.05 : 1, heat: p ? 1 - 0.03 * p : 1 }); }
  /** Lit name boards, dark while a place is for sale. One picture for all of them. */
  signs() {
    const L = BIZ.flatMap((k) => { const t = bom ? k.kn[1] : k.kn[0]; return [[t, k.en, ...k.col, 1], [t, 'FOR SALE • ' + rs(k.c), '#17181a', '#8a867a', 0.12]]; }), m = (this.sm = signSheet(L, 2, 1024, 200)); m.emissiveIntensity = 1.9;
    for (const b of PLACES.biz) { const w = Math.min(b.f.L - 0.8, 7.2), g = new THREE.PlaneGeometry(w, w * 0.195 > 1.05 ? 1.05 : w * 0.195), o = new THREE.Mesh(g, m); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); o.position.set(b.f.x + b.f.nx * 0.42, 3.66, b.f.z + b.f.nz * 0.42); o.rotation.y = Math.atan2(b.f.nx, b.f.nz); b.sign = o; this.G.view.scene.add(o); }
    this.light();
  }
  light() { for (const b of PLACES.biz) { const on = !!this.S.own[this.key(b.i)], uv = b.sign.geometry.attributes.uv, c = on ? 0 : 0.5, r = 1 - (b.i + 1) / BIZ.length, h = 1 / BIZ.length; [[c, r + h], [c + 0.5, r + h], [c, r], [c + 0.5, r]].forEach(([u, v], i) => uv.setXY(i, u, v)); uv.needsUpdate = true; } }

  /* ----- every step ----- */
  tick(dt) {
    const S = this.S, G = this.G; S.played += dt; for (const k in S.own) { const o = S.own[k], b = BIZ.find((q) => k.endsWith(':' + q.id)); if (!b) continue; const cap = this.cap(b, o); if (o.till < cap) { o.till = Math.min(cap, o.till + this.rate(b, o) / MIN * dt); if (o.till >= cap && k.startsWith(ID + ':')) G.ui.toast(`THE TILL IS FULL: ${b.n.toUpperCase()}`); } }
    this.wt = (this.wt || 0) - dt; if (this.wt < 0) { this.wt = 0.5; this.war(0.5); }
  }
  ui() { const s = this.siege, G = this.G; const t = s && !this.fight ? `${s.n.toUpperCase()} IS UNDER ATTACK • ${Math.round(dist2(s.p, G.pl.p))} m • ${Math.floor(s.t / 60)}:${String(Math.floor(s.t % 60)).padStart(2, '0')}` : ''; if (t !== this.txt) { this.txt = t; this.hud.textContent = t; this.hud.style.display = t ? 'block' : 'none'; } }
  reset() { this.siege = null; if (this.G.crew) this.boost(); this.light(); this.ui(); }

  /* ----- what can be done at a door ----- */
  open4() { return this.G.chap > 0 || ID !== 'blr'; }
  options(add) {
    const G = this.G; if (!this.open4()) return;
    for (const b of PLACES.biz) { const o = this.mine(b.i); if (dist2(b.p, G.pl.p) > 4) continue; if (o && o.till >= 20) add(b.p, 2.8, `Empty the till: ${rs(o.till)}`, 0.45, () => this.collect(b)); else add(b.p, 2.8, o ? `Go into your ${b.k.n.toLowerCase()}` : `Look at the ${b.k.n.toLowerCase()} for sale`, 0, () => { this.sel = b.i; G.mods.open('empire'); }); }
    if (this.ready() && !G.mods.busy) add(PLACES.hq.p, 4.4, `Storm the house of ${this.heir()}`, 1.5, () => this.assault());
  }
  collect(b) { const G = this.G, o = this.mine(b.i); if (!o) return; const v = Math.floor(o.till); if (v < 1) return; o.till = 0; const n = G.pay(v, 'till'); G.ui.toast(`+${rs(n)} ${b.k.n.toUpperCase()}`); G.sound.cash(); G.emit('till', { id: b.k.id, v: n }); G.save(); }
  pins() { if (!this.open4()) return []; const l = PLACES.biz.map((b) => { const o = this.mine(b.i); return [b.p, o ? (o.till >= this.cap(b.k, o) * 0.5 ? '#ffe27a' : '#d89a3a') : '#7a7470', o ? b.k.n : '', o ? 5 : 4]; }); if (this.siege) l.push([this.siege.p, this.G.t % 1 < 0.5 ? '#ff2a1a' : '#ffffff', 'UNDER ATTACK', 8]); return l; }

  /* ----- pages ----- */
  card() { if (!this.open4()) return null; const l = this.here(), till = l.reduce((a, b) => a + this.mine(b.i).till, 0); this.sel = null; this.cab = false; return { n: 'Your businesses', d: l.length ? `${l.length} of ${PLACES.biz.length} in ${CITY.n}. Tills hold ${rs(till)}.` : 'Six places in this city are for sale.' }; }
  page() {
    const S = this.S, G = this.G, b = this.sel !== null && PLACES.biz.find((q) => q.i === this.sel), money = `<p class="cash">Carrying ${rs(G.S.hot)} · Hidden ${rs(G.S.stash)}</p>`, bt = (a, n, side, d, off, gift) => `<button class="item ${off ? 'off' : ''} ${gift ? 'gift' : ''}" data-a="mod" data-v="empire:${a}"><b>${n}</b><i>${side}</i><small>${d}</small></button>`, rich = (c) => G.S.hot + G.S.stash >= c;
    if (b) {
      const o = this.mine(b.i), k = b.k, near = dist2(b.p, G.pl.p) < 6; if (!o) return `<h2>${k.n}</h2><p class="q">${k.own}</p>${bt('buy:' + b.i, near ? 'Buy it' : 'Go there to buy it', rs(k.c), `About ${rs(k.r)} a minute. The till holds ${rs(k.r * CAP)}; come and empty it.`, !near || !rich(k.c), near)}<p class="q">${k.good}</p>${money}${bt('all', 'All businesses', '›', CITY.n)}`;
      const at = this.wants(k, o, b), u = UPC[o.lv] ? Math.round(k.c * UPC[o.lv] / 100) * 100 : 0; return `<h2>${k.n}</h2><p class="q">${o.lv ? k.up[o.lv - 1] : k.own}</p>${near ? bt('till:' + b.i, 'Empty the till', rs(o.till), `${rs(this.rate(k, o))} a minute, at most ${rs(this.cap(k, o))}.`, o.till < 1, o.till >= 1) : `<p class="cash">Till ${rs(o.till)} of ${rs(this.cap(k, o))}</p>`}${near ? at.map((x) => bt(...x)).join('') : ''}${u ? bt('up:' + b.i, `Upgrade to level ${o.lv + 2}`, rs(u), `${k.up[o.lv]} Earns ${Math.round((UP[o.lv + 1] / UP[o.lv] - 1) * 100)}% more.`, !near || !rich(u)) : '<p class="q">Nothing left to improve. Even the rats wear shoes.</p>'}${money}${bt('all', 'All businesses', '›', CITY.n)}`;
    }
    if (this.cab) return `<h2>Call a taxi</h2><p class="q">The driver knows every place you own. He knows too much.</p>${this.rides().map((r, i) => bt('ride:' + i, r.n, rs(40), `${Math.round(dist2(r.p, G.pl.p))} m away`, !!G.stay() || G.mods.act || dist2(r.p, G.pl.p) < 40)).join('')}${G.stay() ? `<p class="q">${G.stay()}</p>` : ''}${money}${bt('all', 'All businesses', '›', CITY.n)}`;
    const taxi = this.has('taxi') && PLACES.biz.some((q) => q.k.id === 'taxi' && this.mine(q.i)), n = ZONES.filter((z) => G.S.turf.includes(z.id)).length, l = this.here().length;
    return `<h2>Your businesses</h2><p class="q">${this.siege ? `${this.siege.n} is under attack.` : S.king[ID] ? 'Nobody argues with you here any more.' : `Own all ${ZONES.length} streets and ${PLACES.biz.length} businesses, then go to ${this.heir()}. Streets ${n}/${ZONES.length}, businesses ${l}/${PLACES.biz.length}.`}</p>${this.siege ? bt('help', 'Lead me there', '›', 'Puts a pin on the map.', false, true) : ''}${PLACES.biz.map((q) => { const o = this.mine(q.i); return bt('see:' + q.i, q.k.n, o ? `${rs(o.till)}` : rs(q.k.c), o ? `Level ${o.lv + 1}. ${this.guard('b:' + q.k.id)}${rs(this.rate(q.k, o))} a minute.` : `For sale. ${q.k.good}`); }).join('')}${taxi ? bt('cab', 'Call a taxi', rs(40), 'Takes you to any place you own in this city.') : ''}${this.ready() ? bt('hq', `The house of ${this.heir()}`, '›', 'Puts a pin on the map. Bring your crew and first aid.', false, true) : ''}<p class="q">Rival gang in ${CITY.n}: ${ZONES.map((z) => `${z.n} ${Math.round(this.heatOf(z))}%`).join(', ')}.</p>${money}`;
  }
  guard(k) { const m = this.G.crew?.at(k); return m ? `${m.who.n} guards it. ` : ''; }
  rides() { return [{ n: CITY.names.garage, p: PLACES.safe }, ...PLACES.houses.filter((h) => this.G.S.houses.includes(h.id)), ...this.here().map((b) => ({ n: b.k.n, p: b.p }))]; }
  /** The one special thing each kind of place does. */
  wants(k, o, b) {
    const G = this.G, i = b.i, wait = Math.max(0, this.S.press - this.S.played); return { tape: [['go:' + i, 'Take home a new tape', `${o.lv + 1}/4`, 'Each upgrade brings songs to the car radio.', true]], taxi: [['cab', 'Call a taxi', '›', 'To any place you own in this city.']], press: [['go:' + i, 'Print a kinder story', rs(100 * Math.max(1, G.level)), wait > 0 ? `The ink is drying. ${Math.ceil(wait / 60)} min.` : G.level ? `Takes ${Math.min(5, o.lv + 1)} police star${o.lv ? 's' : ''} away.` : 'The police are not looking for you.', wait > 0 || !G.level]], bar: [['go:' + i, 'Eat and drink', 'Free', 'Full health for you, better mood for the crew.']], cold: [['go:' + i, 'Hide the cash and fetch the car', rs(G.S.hot), `Hidden so far ${rs(G.S.stash)}`]], cine: [['go:' + i, 'Watch the late show', 'Free', 'Two hours pass. The police lose interest.', G.near < 40]] }[k.id]; }
  act(a, v) {
    const G = this.G, S = this.S, b = PLACES.biz.find((q) => q.i === +v), o = b && this.mine(b.i), near = b && dist2(b.p, G.pl.p) < 6;
    this.cab = a === 'cab'; if (a === 'cab' || a === 'all') this.sel = null; if (a === 'see') this.sel = +v; else if (a === 'all') this.sel = null; else if (a === 'help' && this.siege) { G.way = this.siege.p.clone(); G.resume(); return false; } else if (a === 'hq') { G.way = PLACES.hq.p.clone(); G.resume(); return false; }
    else if (a === 'buy' && b && !o && near) { if (!G.cost(b.k.c)) { G.sound.bad(); return; } S.own[this.key(b.i)] = { lv: 0, till: 0 }; this.light(); this.boost(); G.sound.cash(); G.sound.good(); G.emit('biz', { id: b.k.id }); G.ui.toast(`${b.k.n.toUpperCase()} IS YOURS`); G.save(); }
    else if (a === 'up' && o && near) { const c = Math.round(b.k.c * UPC[o.lv] / 100) * 100; if (!c || !G.cost(c)) { G.sound.bad(); return; } o.lv++; this.boost(); G.sound.good(); G.emit('bizup', { id: b.k.id, lv: o.lv }); G.save(); }
    else if (a === 'till' && near) this.collect(b);
    else if (a === 'ride') { const r = this.rides()[+v]; if (!r || G.stay() || G.mods.act || dist2(r.p, G.pl.p) < 40 || !G.cost(40)) { G.sound.bad(); return; } G.resume(); this.move(r); return false; }
    else if (a === 'go' && o && near) {
      if (b.k.id === 'press') { if (S.press > S.played || !G.level || !G.cost(100 * G.level)) { G.sound.bad(); return; } S.press = S.played + 240; G.heat = Math.max(0, G.heat - o.lv - 1); if (G.heat < 1) G.heat = 0; G.ui.toast('THE EVENING PAPER BLAMES THE WEATHER'); G.sound.good(); }
      else if (b.k.id === 'bar') { G.pl.hp = G.pl.st = 100; G.crew?.cheer(12); G.sound.good(); G.ui.toast('FISH CURRY. NO QUESTIONS'); }
      else if (b.k.id === 'cold') { G.S.stash += G.S.hot; G.S.hot = 0; G.heroCar.hp = Math.min(G.heroCar.hp, 19); G.bring(b.p); G.sound.cash(); G.save(); }
      else if (b.k.id === 'cine') { G.heat = 0; G.pl.hp = 100; G.clock += 120; G.view.fade = 0; for (const f of G.foes) if (f.police) f.state = 'idle'; G.ui.toast('THE HERO WAS LATE AGAIN'); G.save(); G.resume(); return false; }
    }
  }
  /** Quick travel by taxi. */
  move(r) { const G = this.G; if (G.car) G.exit(true); G.view.fade = 0; G.pl.p.set(r.p.x, 0, r.p.z); G.pl.v.set(0, 0, 0); G.city.stream(G.pl.p, true); G.clock += 6; G.crew?.regroup(); G.ui.toast(`THE METER SAYS ${rs(312)}. YOU PAY ${rs(40)}`); G.sound.doorclose?.(); }

  /* ----- the gang war ----- */
  heir() { return HEIR[ID][0]; }
  /** How strong the rivals are on a street, 0 to 100. */
  heatOf(z) { const own = this.G.S.turf.includes(z.id); if (this.S.king[ID]) return own ? 0 : 40; return clamp(this.S.rival[z.id] ?? (own ? 25 : 55 + z.pay / 15), own ? 0 : 35, 100); }
  soft(z, v) { this.S.rival[z.id] = clamp(this.heatOf(z) + v, 0, 100); }
  spot(k) { const id = k.slice(2); if (k[0] === 'z') { const z = ZONES.find((q) => q.id === id); return z && { p: z.p, n: z.n, z }; } const b = PLACES.biz.find((q) => q.k.id === id); return b && { p: b.p, n: b.k.n, z: ZONES.find((z) => z.id === b.z), b }; }
  owned() { return [...this.here().map((b) => 'b:' + b.k.id), ...ZONES.filter((z) => this.G.S.turf.includes(z.id)).map((z) => 'z:' + z.id)]; }
  ready() { return !this.S.king[ID] && this.G.chap >= LAST && ZONES.every((z) => this.G.S.turf.includes(z.id)) && this.here().length === PLACES.biz.length; }
  war(dt) {
    const G = this.G, S = this.S; for (const z of ZONES) if (G.S.turf.includes(z.id) && this.heatOf(z) < 80) this.soft(z, dt * (S.king[ID] ? 0 : 0.022));
    const s = this.siege; if (this.fight) return; if (s) { s.t -= dt; const d = dist2(s.p, G.pl.p); if (d < 55 && !G.mods.busy && !G.mis.foes.length) { this.defend(s); return; } if (s.t <= 0 && d > 60) this.lost(s); else if (s.t < -90) this.siege = null; return; }
    if (!this.open4() || G.chap < (ID === 'blr' ? 2 : 1)) return; const l = this.owned(); if (l.length < 3) return; if (!S.next) S.next = S.played + 420; if (S.played < S.next || G.mods.busy || G.level > 1 || G.mis.foes.length || G.inside) return;
    /* the strongest neighbours come first; never where the player is standing already */
    const c = l.map((k) => ({ k, ...this.spot(k) })).filter((q) => { const d = dist2(q.p, G.pl.p); return d > 90 && d < 1100; }).sort((a, b) => this.heatOf(b.z) + rand(30) - this.heatOf(a.z) - rand(30))[0]; if (c) this.attack(c.k);
  }
  /** Rivals are on their way to a place: time to get there by car, with room to spare. */
  attack(k) { const G = this.G, q = this.spot(k), S = this.S; if (!q) return; S.next = S.played + rand(480, 660) * (S.king[ID] ? 2 : 1); this.siege = { k, p: q.p, n: q.n, z: q.z, b: q.b, t: 120 + dist2(q.p, G.pl.p) / 6 }; G.say(CITY.names.garageWho, `Guru, their boys are walking towards ${q.n}. ${G.crew?.at(k) ? 'Our man is there, but he is one man.' : 'Nobody of ours is there.'}`, 5); G.sound.bad(); if (!G.way && !G.mis.target) G.way = q.p.clone(); G.emit('siege', { k }); }
  lost(s) {
    const G = this.G, S = this.S; this.siege = null; const m = G.crew?.at(s.k); if (m && Math.random() < 0.4 + 0.12 * m.d.lv) { m.gain(3); this.soft(s.z, -12); G.ui.toast(`${m.who.n.toUpperCase()} HELD ${s.n.toUpperCase()}`); G.sound.good(); return; } if (m) m.beaten();
    const o = s.b && this.mine(s.b.i); if (o) { const v = Math.floor(o.till * 0.5); o.till -= v; G.ui.toast(`${s.n.toUpperCase()} ROBBED${v ? ` −${rs(v)}` : ''}`); } else { const n = (S.strike[s.z.id] = (S.strike[s.z.id] || 0) + 1); if (n >= 2) { delete S.strike[s.z.id]; G.S.turf = G.S.turf.filter((q) => q !== s.z.id); S.rival[s.z.id] = 70; G.ui.toast(`${s.n.toUpperCase()} PAYS THE OTHERS NOW`); } else G.ui.toast(`${s.n.toUpperCase()} IS SHAKEN. NEXT TIME IT CHANGES SIDES`); } this.soft(s.z, 10); G.sound.bad(); G.save();
  }
  /** A fight in groups, kept apart from the story's own men. */
  brawl({ id, name, p, groups, won, fail, boss }) {
    const G = this.G; let men = [], n = 0, t = 0; const come = () => { men = G.mis.gang(p, groups[n], { r0: n ? 14 : 6, r: n ? 26 : 18, name: boss && n === groups.length - 1 ? boss : undefined }); for (const f of men) { f.story = false; f.war = true; if (f.boss && boss) { f.hp = f.max = 520; } } n++; }, left = () => { men = men.filter((f) => f.alive && !(f.ko) && G.foes.includes(f)); return men; };
    const a = { id, text: () => `${name}. Left: ${men.length + groups.slice(n).reduce((s, g) => s + g.length, 0)}`, get target() { return men[0]?.p || p; }, tick: (dt) => { t += dt; if (left().length <= (n < groups.length ? 1 : 0)) { if (n < groups.length) { come(); G.ui.toast('MORE OF THEM ARE COMING'); } else { G.mods.stop(true); return; } } for (const f of men) if (f.state === 'idle' && t % 4 < dt) f.state = 'chase'; if (dist2(G.pl.p, p) > 140) { G.ui.toast('YOU LEFT THE FIGHT'); G.mods.stop(false); } },
      end: (ok) => { this.fight = null; for (const f of left()) { f.dispose(); G.foes = G.foes.filter((q) => q !== f); } men = []; if (ok) won(); else fail?.(); } };
    if (!G.mods.start(a)) return false; this.fight = a; come(); G.voiceAt('shout', p, 0.5); return true;
  }
  defend(s) {
    const h = this.heatOf(s.z), G = this.G, groups = h > 70 ? [['goon', 'goon', 'gunman'], ['goon', 'gunman', 'goon']] : h > 40 ? [['goon', 'goon', 'gunman'], ['goon', 'goon']] : [['goon', 'goon', 'goon']];
    this.brawl({ id: 'defend', name: `Defend ${s.n}`, p: s.p, groups, won: () => { this.siege = null; delete this.S.strike[s.z.id]; this.soft(s.z, -30); const v = G.pay(350 + Math.round(h * 5 / 10) * 10, 'defend'); G.ui.toast(`${s.n.toUpperCase()} IS SAFE  +${rs(v)}`); G.sound.good(); G.crew?.won(); G.emit('defended', { k: s.k }); G.save(); }, fail: () => { if (this.siege === s) { this.siege = null; const o = s.b && this.mine(s.b.i); if (o) o.till *= 0.5; } } });
  }
  /** The last house of the rival gang in this city. */
  assault() {
    const G = this.G, H = HEIR[ID]; if (!this.ready()) return; const ok = this.brawl({ id: 'assault', name: `Storm the house of ${H[0]}`, p: PLACES.hq.p, boss: H[0], groups: [['goon', 'goon', 'gunman', 'goon'], ['gunman', 'goon', 'gunman', 'goon'], ['boss', 'goon', 'gunman']], won: () => { const S = this.S; S.king[ID] = 1; for (const z of ZONES) S.rival[z.id] = 0; const v = G.pay(15000, 'king'); G.S.med += 2; G.ui.card(`${CITY.n.toUpperCase()} IS YOURS`, 'THE LAST HOUSE'); G.ui.toast(`+${rs(v)}  •  ALL TILLS +10%`); G.sound.good(); G.crew?.won(4); G.emit('king', { city: ID }); G.save(); }, fail: () => G.ui.toast('THE HOUSE STILL STANDS. COME BACK') }); if (ok) G.say(G.S.opts.name || 'YOU', H[1], 7);
  }
  /** Red clouds over the streets the rivals hold on the big map. */
  paint(g, P, s) { if (!this.open4()) return; g.save(); for (const z of ZONES) { const h = this.heatOf(z) / 100; if (h < 0.05) continue; const [x, y] = P(z.p), r = 150 * s * (0.6 + h * 0.6), a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, `rgba(255,50,24,${0.5 * h})`); a.addColorStop(0.55, `rgba(220,40,20,${0.24 * h})`); a.addColorStop(1, 'rgba(200,30,20,0)'); g.fillStyle = a; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore(); }
}
