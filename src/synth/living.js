// The sounds of a living town, computed: rain on a car roof, the hum of the streets, sea waves, trains, bells, dogs, tea stalls and what is underfoot.
import { clamp, dist2, angDiff } from '../util.js';
import { CITY } from '../cities.js';
import { PLACES } from '../city.js';
import { AREAS, insideP, pier, water, isle, B } from '../ground.js';
const COAST = CITY.id === 'mlr' || CITY.id === 'bom', rnd = (a, b) => a + Math.random() * (b - a);
export class Living {
  constructor(G) { this.G = G; this.t = { train: rnd(35, 80), bell: rnd(20, 60), dog: rnd(12, 40), tea: 1, look: 0, cup: 2, bug: 1 }; this.sea = 0; this.shop = 99; this.holy = (CITY.landmarks || []).filter((l) => ['temple', 'church', 'clocktower'].includes(l.kind)); }
  /** Where something is heard: loudness by distance, left or right by the view. */
  ear(p, far) { const G = this.G, T = G.pl.p, d = dist2(p, T); return [clamp(1.1 - d / far, 0, 1), -Math.sin(angDiff(G.yaw, Math.atan2(-(p.x - T.x), -(p.z - T.z))))]; }
  build(s) {
    const c = s.ctx, sr = c.sampleRate, n = sr * 3, b = c.createBuffer(1, n, sr), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.05; for (let k = 0; k < 1500; k++) { const o = Math.random() * n | 0, f = rnd(260, 900), v = rnd(0.05, 0.4) ** 1.5, q = rnd(90, 260); for (let i = 0; i < sr * 0.03; i++) d[(o + i) % n] += Math.sin(i / sr * 6.283 * f) * v * Math.exp(-i / sr * q); } /* drops on sheet metal */
    const r = c.createBufferSource(), f = c.createBiquadFilter(); this.roof = c.createGain(); this.roof.gain.value = 0; r.buffer = b; r.loop = true; f.type = 'lowpass'; f.frequency.value = 2400; r.connect(f).connect(this.roof).connect(s.out); r.start(); this.hum = s.loop('bandpass', { blr: 150, mys: 120, mlr: 130, bom: 185, hp: 105, kol: 170 }[CITY.id] || 150, 0); this.wave = s.loop('lowpass', 620, 0); this.foam = s.loop('bandpass', 2600, 0); this.crowd = s.loop('bandpass', 640, 0);
  }
  step(dt, on) {
    const G = this.G, s = G.sound, t = this.t, T = G.pl.p; if (!s.ctx) return; if (!this.roof) this.build(s); const go = (k, a, b) => { if ((t[k] -= dt) > 0) return false; t[k] = rnd(a, b); return true; }, car = G.car, dry = G.inside || G.view.dawn > 0.6;
    const lid = car && on && !dry ? (car.bike || car.kind === 'boat' ? 0 : car.kind === 'auto' ? 0.12 : 0.2) : 0; s.to(this.roof.gain, lid, 0.3); s.to(this.hum.gain, on ? (G.inside ? 0.02 : CITY.id === 'bom' ? 0.075 : CITY.id === 'blr' ? 0.055 : 0.035) : 0, 1);
    if ((t.look -= dt) < 0) {
      t.look = 0.5; this.shop = Math.min(dist2(PLACES.shop, T), ...PLACES.shops.map((q) => dist2(q.p, T))); const q = PLACES.shops.reduce((a, b) => (dist2(b.p, T) < dist2(a.p, T) ? b : a), { p: PLACES.shop }); this.near = dist2(PLACES.shop, T) < dist2(q.p, T) ? PLACES.shop : q.p;
      if (COAST) { let m = 0; for (let k = 0; k < 8; k++) for (const r of [12, 35, 70, 110]) { const x = T.x + Math.cos(k * 0.785) * r, z = T.z + Math.sin(k * 0.785) * r; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1 || water(x, z)) { m = Math.max(m, 1 - r / 130); break; } } this.sea = m; }
      s.ground = pier(T.x, T.z) ? 'wood' : isle(T) ? 'grass' : AREAS.some((a) => a.k !== 'army' && insideP(T.x, T.z, a.p)) && (G.pl.y || 0) < 0.1 ? 'grass' : G.inside ? 'stone' : ''; this.green = s.ground === 'grass';
    }
    if (COAST) { const w = 0.5 + 0.5 * Math.sin(G.t * 0.72) * Math.sin(G.t * 0.31 + 1), k = on && !G.inside ? this.sea * (car && lid ? 0.5 : 1) : 0; s.to(this.wave.gain, k * (0.05 + w * 0.2), 0.5); s.to(this.foam.gain, k * Math.max(0, w - 0.55) * 0.12, 0.7); }
    const cr = on && !G.inside ? clamp(1 - this.shop / 16, 0, 1) : 0; s.to(this.crowd.gain, cr * 0.045 * (0.8 + 0.4 * Math.sin(G.t * 1.7)), 0.4); if (!on) return;
    if (cr > 0.2) { const [v, p] = this.ear(this.near, 18); if (go('tea', 1.2, 3.5)) s.murmur(0.018 * v, p); if (go('cup', 2, 7)) { if (Math.random() < 0.35) { s.hiss('bandpass', 2300, 3100, 2.2, 0.03 * v, { a: 0.8, q: 9, pan: p }); } else for (let i = 0; i < 3; i++) s.tone(rnd(2600, 3900), 2500, 0.09, 0.025 * v, 'sine', { at: i * rnd(0.09, 0.16), pan: p }); } }
    if (this.green && !car && go('bug', 0.5, 1.4)) for (let i = 0; i < 4; i++) s.tone(4300, 4250, 0.04, 0.008, 'sine', { at: i * 0.06, pan: Math.sin(G.t * 0.3) });
    if (car && car.speed > 9) return; /* quiet far-off things are lost in the wind */
    if (go('train', 110, 260)) { const p = rnd(-0.8, 0.8), v = 0.016; for (const [at, d] of [[0, 1.5], [1.8, 0.5], [2.5, 2.2]]) for (const f of CITY.id === 'bom' ? [370, 466, 554] : [277, 349, 415]) s.tone(f, f * 0.985, d, v, 'triangle', { at, a: 0.12, rev: 1, pan: p }); for (let i = 0; i < 26; i++) s.hiss('lowpass', 240, 120, 0.12, 0.05 * Math.sin(Math.PI * (i + 0.5) / 26), { at: 2 + i * 0.31 + (i % 2) * -0.13, pan: p * (1 - i / 26) }); }
    if (go('bell', 45, 130)) { const h = this.holy.length ? this.holy[Math.random() * this.holy.length | 0] : null, [v, p] = h ? this.ear(h, 420) : [0.35, rnd(-0.7, 0.7)], church = h && h.kind !== 'temple', n = church ? 4 : 7; if (v > 0.05) for (let i = 0; i < n; i++) for (const [k, a] of [[1, 1], [2.01, 0.6], [2.76, 0.35], [4.1, 0.2]]) s.tone((church ? 392 : 1180) * k, (church ? 390 : 1175) * k, (church ? 2.4 : 0.7) / Math.sqrt(k), 0.022 * v * a, 'sine', { at: i * (church ? 1.7 : 0.33), rev: 1, pan: p }); }
    if (go('dog', 18, 75)) { const p = rnd(-0.9, 0.9), v = rnd(0.012, 0.04), f = rnd(330, 520), n = 2 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) { const at = i * rnd(0.26, 0.4); s.tone(f * 1.3, f * 0.6, 0.13, v, 'sawtooth', { at, pan: p, rev: 1 }); s.hiss('bandpass', 900, 500, 0.12, v * 1.6, { at, q: 1.5, pan: p, rev: 1 }); } if (Math.random() < 0.2) s.tone(f * 0.9, f * 1.5, 1.6, v * 0.4, 'triangle', { at: n * 0.35 + 0.2, a: 0.5, pan: p, rev: 1 }); }
  }
}
