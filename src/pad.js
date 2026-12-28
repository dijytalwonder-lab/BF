// Game controller: Xbox, PlayStation and plain USB pads. It presses the same actions as the keyboard, and moves through menus.
import { clamp, angDiff, dist2 } from './util.js';
const FOOT = { 0: 'ShiftLeft', 1: 'KeyC', 2: 'KeyR', 3: 'KeyF', 4: 'Prev', 5: 'Next', 7: 'Fire', 8: 'KeyM', 12: 'KeyT', 13: 'KeyG', 14: 'Prev', 15: 'KeyX' };
const CAR = { 0: 'Space', 1: 'KeyH', 2: 'KeyK', 3: 'KeyF', 5: 'Space', 8: 'KeyM', 10: 'KeyH', 14: 'KeyB' };
const VAULT = { 0: 'KeyF', 1: 'Escape', 2: 'KeyF', 3: 'KeyF', 7: 'KeyF' };
const XBOX = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'], SONY = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options'];
/** Old USB pads report buttons in their own order; this is the usual one. */
const PLAIN = [2, 1, 3, 0, 4, 5, 6, 7, 8, 9, 10, 11];
const round = (x, y) => { const l = Math.hypot(x, y), k = clamp((l - 0.18) / 0.77, 0, 1); return l < 1e-3 || !k ? { x: 0, y: 0, l: 0 } : { x: x / l * k, y: y / l * k, l: k }; };
export class Pad {
  constructor(G) {
    this.G = G; this.on = false; this.idx = -1; this.was = []; this.held = new Map(); this.L = { x: 0, y: 0, l: 0 }; this.R = { x: 0, y: 0, l: 0 }; this.lt = this.rt = 0; this.ctx = ''; this.sel = null; this.rep = 0; this.shook = 0; this.backT = -1e9;
    const off = () => this.use(false); addEventListener('keydown', off); addEventListener('mousedown', off); addEventListener('touchstart', off, { passive: true }); addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) off(); });
    addEventListener('gamepadconnected', () => G.ui?.toast('CONTROLLER READY')); addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index !== this.idx) return; this.idx = -1; if (!this.on) return; this.use(false); G.ui.toast('CONTROLLER DISCONNECTED'); G.pause(); });
  }
  /** The name printed on button i of the controller in use. */
  name(i) { return (this.sony ? SONY : XBOX)[i]; }
  use(on) { if (this.on === on) return; this.on = on; document.body.classList.toggle('pad', on); this.free(); this.L = { x: 0, y: 0, l: 0 }; this.lt = this.rt = 0; if (!on) this.mark(null); this.G.ui.device(); }
  /** Lets go of everything this controller is holding down. */
  free() { const I = this.G.input; for (const k of this.held.values()) if (k === 'Fire') I.fire = false; else I.keys.delete(k); this.held.clear(); if (this.aiming) I.focus = false; this.aiming = false; if (this.runs) I.keys.delete('ShiftLeft'); this.runs = false; }
  /** One layout for every make: 17 buttons as numbers 0..1, and two sticks. */
  read(g) {
    const v = (i) => { const b = g.buttons[i]; return b ? Math.max(b.value, b.pressed ? 1 : 0) : 0; }, a = (i) => g.axes[i] || 0; if (g.mapping === 'standard') return { b: Array.from({ length: 17 }, (_, i) => v(i)), l: [a(0), a(1)], r: [a(2), a(3)] };
    const b = PLAIN.map(v), h = g.axes.length > 9 ? a(9) : 9, n = Math.round((h + 1) * 3.5), hat = h >= -1.01 && h <= 1.01 && Math.abs((h + 1) * 3.5 - n) < 0.05 && !(h === 0) ? n : -1; b[12] = [7, 0, 1].includes(hat) ? 1 : 0; b[15] = [1, 2, 3].includes(hat) ? 1 : 0; b[13] = [3, 4, 5].includes(hat) ? 1 : 0; b[14] = [5, 6, 7].includes(hat) ? 1 : 0; for (let i = 12; i < 16; i++) if (v(i)) b[i] = 1; b[16] = 0;
    return { b, l: [a(0), a(1)], r: g.axes.length > 5 ? [a(2), a(5)] : [a(2), a(3)] };
  }
  poll(dt) {
    let all = []; try { all = [...(navigator.getGamepads?.() || [])].filter((g) => g && g.connected !== false); } catch { return; /* blocked by the page's host */ }
    let g = all.find((q) => q.index === this.idx); for (const q of all) if (q !== g && (q.buttons.some((b) => b.pressed) || (!g && q.mapping === 'standard' && Math.hypot(q.axes[0], q.axes[1]) > 0.6))) { const wake = this.idx !== q.index; g = q; this.idx = q.index; if (wake) { this.was = []; this.sony = /054c|sony|dualshock|dualsense|playstation|^wireless controller/i.test(q.id); if (this.on) this.G.ui.device(); } break; }
    if (!g) return; const G = this.G, I = G.input, s = this.read(g), down = s.b.map((x, i) => x > (i === 6 || i === 7 ? 0.35 : 0.5)), hit = down.map((d, i) => d && !this.was[i]), up = down.map((d, i) => !d && this.was[i]); this.was = down; this.L = round(...s.l); this.R = round(...s.r); this.gp = g;
    if (!this.on) { if (hit.some(Boolean) || this.L.l > 0.3 || this.R.l > 0.3) this.use(true); else return; } this.lt = s.b[6] < 0.06 ? 0 : s.b[6]; this.rt = s.b[7] < 0.06 ? 0 : s.b[7];
    if (G.tale?.e) { if (hit[0] || hit[3]) G.tale.go(); else if (hit[1] || hit[9]) G.tale.skip(); return; }
    const c = G.mode === 'play' || (G.mode === 'game' && !document.body.classList.contains('menu')) ? (G.car ? 'car' : 'foot') : G.mode === 'vault' ? 'vault' : G.mode === 'dead' ? '' : 'menu'; if (c !== this.ctx) { this.free(); this.ctx = c; this.rep = 0.35; this.dir = ''; } if (hit[1]) this.backT = performance.now(); this.rumble();
    if (c === 'menu') { this.menu(dt, hit, down); return; } if (!c) return;
    const map = c === 'car' ? CAR : c === 'vault' ? VAULT : FOOT; for (const i of Object.keys(map)) { const k = map[i]; if (hit[i]) { I.hit.add(k); this.held.set(i, k); if (k === 'Fire') I.fire = true; else I.keys.add(k); } if (up[i] && this.held.has(i)) { this.held.delete(i); if (k === 'Fire') I.fire = false; else if (![...this.held.values()].includes(k)) I.keys.delete(k); } }
    if (c === 'foot') { if (hit[0]) this.tapT = G.t; if (up[0] && G.t - this.tapT < 0.22) I.hit.add('Space'); } if (c === 'vault') return; if (hit[9]) { G.pause(); return; }
    /* looking round: slow near the middle, fast at the rim, and slower again while the sight is on a man */
    const near = c === 'foot' ? this.mark1() : null, w = this.R.l ** 1.7 / (this.R.l || 1) * (near && near.off < 0.07 ? 0.5 : 1) * dt / 0.0022; I.mx += this.R.x * w * 3.1; I.my += this.R.y * w * 1.9;
    if (c === 'foot') {
      const aim = this.lt > 0.35; if (aim !== !!this.aiming) { this.aiming = aim; I.focus = aim; if (aim && near && near.off < 0.42) { G.yaw += near.turn; G.pitch = near.pitch; } }
      if (hit[10]) this.runs = !this.runs; if (this.runs) { if (this.L.l < 0.3 || I.focus) { this.runs = false; if (![...this.held.values()].includes('ShiftLeft')) I.keys.delete('ShiftLeft'); } else I.keys.add('ShiftLeft'); }
    }
  }
  /** The enemy closest to the middle of the view, and how far to turn to face them. */
  mark1() { const G = this.G, c = G.view.cam.position; let best = null; for (const f of G.foes) { if (!f.alive || (f.state !== 'chase' && !f.story)) continue; const d = dist2(f.p, G.pl.p); if (d > 34) continue; const l = Math.hypot(f.p.x - c.x, f.p.z - c.z), turn = angDiff(G.yaw, Math.atan2(-(f.p.x - c.x), -(f.p.z - c.z))), off = Math.abs(turn); if (off < 0.6 && (!best || off < best.off) && G.city.sight(G.pl.p, f.p)) best = { off, turn, pitch: clamp(Math.atan2(f.y + 1.1 - c.y, l), -0.8, 0.5) }; } return best; }
  /** A short shake for blows, shots and crashes. */
  rumble() { const G = this.G, v = G.mode === 'play' ? G.view.shake : 0; if (v > this.shook + 0.12 && G.S.opts.rumble !== false) this.gp.vibrationActuator?.playEffect?.('dual-rumble', { duration: 90 + v * 160, strongMagnitude: clamp(v, 0, 1), weakMagnitude: clamp(v * 0.7, 0, 1) })?.catch?.(() => {}); this.shook = v; }

  /* ----- menus ----- */
  items() { return [...document.querySelectorAll('#panel.show button, #panel.show input')].filter((e) => e.offsetWidth); }
  key(e) { return e.id || `${e.dataset.a}:${e.dataset.v || ''}`; }
  mark(e) { document.querySelectorAll('.sel').forEach((q) => q !== e && q.classList.remove('sel')); this.sel = e; if (e) { e.classList.add('sel'); this.last = this.key(e); this.lastI = this.items().indexOf(e); e.scrollIntoView({ block: 'nearest' }); } }
  menu(dt, hit, down) {
    if (this.G.mode === 'map' && this.G.ui.mapPad(dt, this.L, hit, down)) return; const G = this.G, l = this.items(); if (!l.length) return; const h = document.querySelector('#panel h2')?.textContent || G.mode;
    if (!this.sel?.isConnected || !l.includes(this.sel)) { const same = h === this.head; this.mark((same && (l.find((e) => this.key(e) === this.last) || l[Math.min(this.lastI ?? 0, l.length - 1)])) || (G.mode === 'pick' ? l.find((e) => e.dataset.a === 'pickgo') : l[0])); } this.head = h;
    const x = this.L.x, y = this.L.y, d = down[12] || y < -0.6 ? 'u' : down[13] || y > 0.6 ? 'd' : down[14] || x < -0.6 ? 'l' : down[15] || x > 0.6 ? 'r' : ''; if (d !== this.dir) { this.dir = d; this.rep = 0.38; if (d) this.go(d, l); } else if (d && (this.rep -= dt) < 0) { this.rep = 0.12; this.go(d, l); }
    if (hit[0]) { if (this.sel.tagName === 'INPUT') this.sel.focus(); else this.sel.click(); return; } if (hit[8] && G.mode === 'map') { G.resume(); return; } if (hit[9] && ['pause', 'map', 'shop', 'safe'].includes(G.mode)) { G.resume(); return; }
    if (hit[1]) { const b = document.querySelector('#panel [data-a=back]'); if (b) b.click(); else G.back(true); }
  }
  /** Moves the mark to the nearest thing in that direction. */
  go(d, l) { document.activeElement?.blur?.(); const r = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }; }, a = r(this.sel); let best = null, bs = 1e9; for (const e of l) { if (e === this.sel) continue; const q = r(e), up = d === 'u' || d === 'd', gap = { u: a.y - q.y, d: q.y - a.y, l: a.x - q.x, r: q.x - a.x }[d]; if (gap < 4) continue; const side = up ? Math.max(0, q.l - a.r, a.l - q.r) : Math.max(0, q.t - a.b, a.t - q.b); if (!up && side > 0) continue; const s = gap + side * 2 + (up ? Math.abs(q.l - a.l) * 0.05 : 0); if (s < bs) { bs = s; best = e; } } if (best) { this.mark(best); this.G.sound.click(); } }
}
