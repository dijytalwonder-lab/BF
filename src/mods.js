// Where new features plug in. Every feature lives in its own file as a class and is listed in LIST; it talks to the game through this file only.
//
//   export class Radio { static id = 'radio'; static save = { station: 0 }; constructor(G) {} ... }
//
// Optional parts of a feature (all are called for you):
//   tick(dt)            every step while the player is alive and playing (also while driving). Keep it under 0.2 ms.
//   ui(dt)              about 30 times a second, for its own HUD element (make it with G.mods.el(html, css)).
//   options(add)        things the player can use on foot: add(pos, radius, label, holdSeconds, act).
//   pins()              map pins: [[pos, colour, label, size], ...]
//   card()              { n, d, side? } = a button in the garage; page() = the HTML of its page. Buttons: data-a="mod" data-v="<id>:<action>:<value>" call act(action, value), then the page is drawn again.
//   key: 'KeyJ'         opens its page from the street. G.mods.open(id) does the same.
//   reset()             a new start, death or change of place: drop everything that is under way.
//   far progress        lives in G.S.x[id] (made from static save, kept with the save game, shared by all cities; use CITY.id inside it for things of one city).
// Events: G.on(name, fn), G.emit(name, data): kill {f}, pay {v, why}, zone {id}, chapter {i}, job {id, pay}, jobfail, jump {d}, chaos {n}, enter {car}, exit {car}, jacked {car, how}, wanted {level}, lost {level}, dead {why}, crash {car, im}, horn {car}, headshot {f}, hurt {v}
// Money: G.pay(v, why) for everything that is earned; it applies G.bonus (a map of name -> factor for 'pay'). G.cost(v) takes money (carried first, then hidden) and says whether there was enough.
// Numbers other features may change: G.perk.run, .st, .hp, .dmg, .heat, .pay, .reload, .car (all 1 at the start). Set your own share with G.boost(id, { run: 1.1 }); shares are multiplied.
// Activities: only one at a time. G.mods.start({ id, text(), target, tick(dt), end(ok) }) returns false when a story fight, job or other activity runs. target shows on the map and leads the arrows; stop with G.mods.stop(ok).
import { LIST } from './features.js';
const $ = (s) => document.querySelector(s);
export class Mods {
  constructor(G) {
    this.G = G; this.l = []; this.act = null; this.ev = {}; this.shares = {}; G.perk = { run: 1, st: 1, hp: 1, dmg: 1, heat: 1, pay: 1, reload: 1, car: 1 }; G.on = (n, f) => (this.ev[n] ||= []).push(f); G.emit = (n, d) => { for (const f of this.ev[n] || []) this.safe(() => f(d || {}), n); };
    G.boost = (id, o) => { this.shares[id] = o; for (const k in G.perk) G.perk[k] = Object.values(this.shares).reduce((a, s) => a * (s[k] ?? 1), 1); };
    G.pay = (v, why) => { const n = Math.round(v * G.perk.pay); G.S.hot += n; G.emit('pay', { v: n, why }); return n; };
    G.cost = (v) => { const S = G.S; if (S.hot + S.stash < v) return false; const h = Math.min(S.hot, v); S.hot -= h; S.stash -= v - h; return true; };
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '.modh{position:absolute;pointer-events:none}body.title .modh,body.menu .modh{display:none}' }));
  }
  /** Called once, when the game is complete. */
  load() { for (const C of LIST) this.safe(() => { this.data(C); const m = new C(this.G); m.id = C.id; this.l.push(m); }, C.id); this.reset(); }
  data(C) { const x = (this.G.S.x ||= {}); x[C.id] = { ...structuredClone(C.save || {}), ...x[C.id] }; }
  /** After "New game": every feature starts from nothing. */
  fresh() { for (const C of LIST) this.data(C); }
  /** One broken feature must never stop the game. */
  safe(f, where) { try { return f(); } catch (e) { if (!(this.bad ||= {})[where]) { this.bad[where] = 1; console.error('feature ' + where, e); } } }
  each(k, ...a) { for (const m of this.l) if (m[k]) this.safe(() => m[k](...a), m.id + '.' + k); }
  get(id) { return this.l.find((m) => m.id === id); }
  tick(dt) { this.each('tick', dt); if (this.act) this.safe(() => this.act.tick?.(dt), 'activity ' + this.act.id); const I = this.G.input; for (const m of this.l) if (m.key && I.pressed(m.key)) { I.hit.delete(m.key); this.open(m.id); break; } const t = this.act?.text?.(); if (t !== this.txt) { this.txt = t; this.G.ui.objective(t ?? this.G.mis.text()); } }
  get target() { return this.act?.target || null; }
  get busy() { const M = this.G.mis; return !!(M.wave || M.job || this.act || this.G.mode !== 'play'); }
  start(a) { if (this.busy) { this.G.ui.toast('FINISH THE OTHER THING FIRST'); return false; } this.act = a; this.G.way = null; return true; }
  stop(ok = false) { const a = this.act; if (!a) return; this.act = null; this.safe(() => a.end?.(ok), 'activity ' + a.id); }
  reset() { this.stop(false); this.each('reset'); }
  options(add) { this.each('options', add); }
  pins() { return this.l.flatMap((m) => (m.pins && this.safe(() => m.pins(), m.id + '.pins')) || []); }
  /** The buttons of all features in the garage. */
  cards() { return this.l.filter((m) => m.card).map((m) => { const c = this.safe(() => m.card(), m.id + '.card'); return c ? `<button class="item" data-a="open" data-v="${m.id}"><b>${c.n}</b><i>${c.side || '›'}</i><small>${c.d}</small></button>` : ''; }).join(''); }
  open(id) { const m = this.get(id), G = this.G; if (!m?.page) return; this.street = G.mode !== 'safe'; if (G.mode !== 'safe') G.menu('safe'); this.draw(m); $('#panel').scrollTop = 0; }
  draw(m) { const h = this.safe(() => m.page(), m.id + '.page'); this.G.ui.panel((h || '') + (this.street ? '<button data-a="resume">Close</button>' : '<button data-a="back">Back</button>'), 'side'); }
  press(v) { const [id, a, ...r] = v.split(':'), m = this.get(id); if (!m) return; const y = $('#panel').scrollTop; const stay = this.safe(() => m.act?.(a, r.join(':')), id + '.act'); if (stay !== false && this.G.mode === 'safe') { this.draw(m); $('#panel').scrollTop = y; } }
  /** A HUD element of a feature: hidden on the title and in menus. */
  el(html, css = '') { const e = Object.assign(document.createElement('div'), { className: 'modh', innerHTML: html }); e.style.cssText = css; $('#hud').appendChild(e); return e; }
}
