// Small games of the city: gully cricket and seven stones on open ground, carrom in the café.
import { CITY } from '../cities.js';
import { PLACES } from '../city.js';
import { hit, sdf, sight } from '../ground.js';
import { findGround } from './arena.js';
import { Cricket, RIVALS } from './cricket.js';
import { Lagori } from './lagori.js';
import { Carrom, RIVAL } from './carrom.js';
const CSS = `.gaming #hud>*:not(.gm),.gaming #tc,.gaming #tm,.gaming #sub,.gaming #card{display:none!important}.gm{position:fixed;inset:0;z-index:3;display:none;pointer-events:none;font-family:Bahnschrift,'Nirmala UI',sans-serif;font-weight:600}.gm.on{display:block}.menu .gm{display:none}
.gm .sc{position:absolute;left:24px;top:20px;display:grid;padding:9px 18px 10px 14px;background:#05080ac8;border-left:4px solid #ffb347}.gm .sc b{font-size:25px;color:#fff;white-space:pre}.gm .sc i,.gm .sc u{font-style:normal;text-decoration:none;font-size:16px;color:#ffdca6}.gm .sc i{color:#b7c0bd}
.gm .big{position:absolute;left:0;right:0;top:19%;text-align:center;font:700 clamp(34px,6vw,76px)/1 Georgia,"Nirmala UI",serif;color:#fff3d6;opacity:0;text-shadow:0 3px 0 #7a1c10,0 0 30px #000}.gm .big small{display:block;margin-top:8px;font:600 clamp(16px,1.9vw,24px)/1.2 Bahnschrift,sans-serif;color:#ffcf6b;text-shadow:0 1px 5px #000}@keyframes gmbig{0%{opacity:0;transform:scale(1.35)}9%{opacity:1;transform:scale(1)}80%{opacity:1}100%{opacity:0}}
.gm .tip{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);max-width:88vw;text-align:center;font-size:17px;color:#e4e6df}.touch .gm .tip{bottom:auto;top:12px;left:56%;max-width:44vw;font-size:13px}.gm .pw{position:absolute;left:50%;bottom:78px;width:min(340px,60vw);height:16px;margin-left:calc(min(340px,60vw)/-2);background:#05080acc;opacity:0;overflow:hidden}.gm .pw.on{opacity:1}.gm .pw s{position:absolute;left:70%;width:16%;top:0;bottom:0;background:#3fbf6a}.gm .pw i{display:block;height:100%;background:#ffb347cc;transform-origin:left;transform:scaleX(0);mix-blend-mode:screen}
@media(max-height:520px){.gm .sc{left:12px;top:10px;padding:5px 11px 6px 9px}.gm .sc b{font-size:17px}.gm .sc i,.gm .sc u{font-size:12.5px;max-width:200px}.gm .big{top:23%;font-size:36px}.gm .pw{bottom:26px}}
#gtc{position:fixed;inset:0;z-index:3;pointer-events:none}#gtc button{position:absolute;right:26px;bottom:34px;width:92px;height:92px;padding:0;border-radius:50%;background:#0b1114b8;color:#e4e6df;font-size:15px;box-shadow:inset 0 0 0 2px #ffb347;touch-action:none}#gtc button:nth-child(2){right:136px;bottom:28px;width:72px;height:72px;font-size:13px}#gtc button:nth-child(3){right:48px;bottom:144px;width:62px;height:62px;font-size:12px}#gtc button.x{left:auto;right:16px;top:12px;bottom:auto;width:42px;height:42px;font-size:14px;box-shadow:none}#gtc button.on{background:#ffb347;color:#0a0d0f}.menu #gtc{display:none}
#crm{position:fixed;inset:0;z-index:2;touch-action:none;overflow:hidden;background:radial-gradient(ellipse at 48% 42%,#0000 30%,#000c 85%),repeating-linear-gradient(91deg,#3a2415 0 3px,#33200f 3px 7px,#3e2817 7px 12px,#2c1a0c 12px 13px)}.menu #crm{filter:brightness(.4)}`;
export class Play {
  static id = 'play'; static save = { cr: { lv: {}, cup: {}, won: 0, played: 0, best: 0, panes: 0 }, ca: { won: {}, played: 0, streak: 0, best: 0 }, la: { lv: 1, won: 0, played: 0, best: 0 } };
  constructor(G) { this.G = G; this.ground = findGround(G); const c = PLACES.shop; this.table = null; for (const r of [6, 7, 5, 8]) for (let i = 0; i < 24 && !this.table; i++) { const p = { x: c.x + Math.sin(i * 0.2618) * r, y: 0, z: c.z + Math.cos(i * 0.2618) * r }; if (sdf(p.x, p.z) > 0.4 && sdf(p.x, p.z) < 6 && !hit(p.x, p.z, 1, 0.5) && sight(c, p)) this.table = c.clone().set(p.x, 0, p.z); } /* a few steps from the counter, so that one key does not mean both */ document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS })); this.hud = document.createElement('div'); this.hud.className = 'gm'; document.body.appendChild(this.hud); }
  get d() { return this.G.S.x.play; } get lv() { return this.d.cr.lv[CITY.id] || 1; }
  reset() { this.game?.end(); this.game = null; }
  /** Round buttons for a phone. The words of the first three may be changed by the game. */
  touch(l) { if (!this.G.input.touch) return null; const I = this.G.input, r = Object.assign(document.createElement('div'), { id: 'gtc' }); for (const [k, n] of [...l, ['Leave', 'II']]) { const b = Object.assign(document.createElement('button'), { textContent: n }); if (k === 'Leave') b.className = 'x'; b.onpointerdown = (e) => { e.preventDefault(); b.classList.add('on'); if (k === 'Leave') { this.game?.leave(); return; } b.setPointerCapture?.(e.pointerId); I.hit.add(k); I.keys.add(k); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); I.keys.delete(k); }; r.appendChild(b); } document.body.appendChild(r); return r; }
  calm() { return this.G.level === 0 && !this.G.mods.busy && !this.G.hunted; }
  options(add) { if (!this.calm()) return; if (this.ground) { add(this.ground.p, 4.5, 'Join the boys on the ground', 0, () => this.menu()); } if (this.table) add(this.table, 2.2, 'Sit down for carrom', 0, () => { this.near = false; this.G.mods.open('play'); }); }
  pins() { return this.ground ? [[this.ground.p, '#c9d94a', 'Gully cricket', 5]] : []; }
  card() { return { n: 'Small games', side: this.d.cr.won + this.d.la.won ? `Won ${this.d.cr.won + this.d.la.won + Object.values(this.d.ca.won).reduce((a, b) => a + b, 0)}` : '›', d: 'Cricket and seven stones on the open ground, carrom in the café.' }; }
  item(a, n, i, d, off) { return `<button class="item ${off ? 'off' : ''}" data-a="mod" data-v="play:${a}"><b>${n}</b><i>${i}</i><small>${d}</small></button>`; }
  page() {
    const { cr, ca, la } = this.d, here = this.near; this.near = false; const c = Object.values(ca.won).reduce((a, b) => a + b, 0), go = this.ground ? this.item('way', 'Show me the ground', '›', 'Puts a pin on the map. Cricket and seven stones are played there.') : '';
    const G1 = this.item('cricket', 'Gully cricket', `Level ${this.lv}`, `${cr.cup[CITY.id] ? 'The tin cup is yours. ' : `Beat ${RIVALS} five times for the tin cup. `}Best over ${cr.best}.`) + this.item('lagori', 'Seven stones', `Level ${la.lv}`, `Knock the pile down, build it again before the ball gets you.${la.best ? ` Best time ${la.best} s.` : ''}`);
    if (here) return `<h2>The open ground</h2><p class="q">One lamp, one ball, no umpire. The oldest boy decides, and he owns the bat.</p>${G1}`;
    return `<h2>Small games</h2><p class="q">Nobody shoots during carrom. It is the only law everybody keeps.</p>${go}${RIVAL.map((r, i) => this.item('carrom:' + i, `Carrom: ${r.n}`, ca.won[i] ? `Beaten ${ca.won[i]}` : i && !ca.won[i - 1] ? 'Later' : 'New', r.d, i && !ca.won[i - 1])).join('')}<p class="cash">Cricket ${cr.won} · Stones ${la.won} · Carrom ${c}</p>`;
  }
  menu() { this.near = true; this.G.mods.open('play'); }
  act(a, v) {
    if (a === 'stay') { this.game?.stay(); return false; } if (a === 'quit') { this.stop(); return false; } if (a === 'again') { const g = this.game; if (!g) return false; const n = this.make(g.sort, g.level, g.foe); g.end(); this.G.mode = 'play'; this.game = n; n.start(); return false; }
    if (a === 'next') { const g = this.game, n = this.make('carrom', 0, g.foe + 1); g.end(); this.G.mode = 'play'; this.game = n; n.start(); return false; } if (a === 'way') { this.G.way = this.ground.p.clone(); this.G.resume(); this.G.ui.toast('THE GROUND IS ON THE MAP'); return false; } if (a === 'carrom' && +v && !this.d.ca.won[v - 1]) { this.G.sound.bad(); return true; } this.begin(a, +v || 0); return false;
  }
  make(kind, level, foe) { const g = kind === 'cricket' ? new Cricket(this, level) : kind === 'lagori' ? new Lagori(this, level) : new Carrom(this, foe); g.sort = kind; g.foe = foe; return g; }
  begin(kind, v = 0) { const G = this.G; G.resume(); if (G.level > 0 || G.hunted) { G.ui.toast('LOSE THE TROUBLE FIRST'); return; } if (!G.mods.start({ id: 'play', text: () => 'Small game', target: null, end: () => { this.game?.end(); this.game = null; } })) return; this.game = this.make(kind, kind === 'cricket' ? this.lv : this.d.la.lv, v); this.game.start(); }
  stop() { this.G.mods.stop(true); this.G.save(); }
}
