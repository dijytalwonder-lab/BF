// Rain, guns, music and horns are computed here. Engines, doors, punches and Kannada voices are short recordings from snd/.
// Engines, doors and punches: "Oculus Audio Pack 01" by Oculus VR, LLC, CC BY 4.0, shortened and re-encoded.
import beg1 from './snd/beg1.mp3';
import beg2 from './snd/beg2.mp3';
import beg3 from './snd/beg3.mp3';
import cling1 from './snd/cling1.mp3';
import cling2 from './snd/cling2.mp3';
import cling3 from './snd/cling3.mp3';
import doorclose from './snd/doorclose.mp3';
import dooropen from './snd/dooropen.mp3';
import enghigh from './snd/enghigh.mp3';
import engslow from './snd/engslow.mp3';
import flyf from './snd/flyf.mp3';
import flym from './snd/flym.mp3';
import punch1 from './snd/punch1.mp3';
import punch2 from './snd/punch2.mp3';
import punch3 from './snd/punch3.mp3';
import scold1 from './snd/scold1.mp3';
import scold2 from './snd/scold2.mp3';
import scold3 from './snd/scold3.mp3';
import scold4 from './snd/scold4.mp3';
import scold5 from './snd/scold5.mp3';
import scold6 from './snd/scold6.mp3';
import wife from './snd/wife.mp3';
import { clamp } from './util.js';
import { extra, voice } from './extra.js';
const OWN = { beg1, beg2, beg3, cling1, cling2, cling3, doorclose, dooropen, enghigh, engslow, flyf, flym, punch1, punch2, punch3, scold1, scold2, scold3, scold4, scold5, scold6, wife }, FILES = new Proxy(OWN, { get: (o, id) => extra(voice(id)) || o[id] }); /* a brought-in recording comes before the game's own */
export class Sound {
  constructor() { this.vol = 0.8; this.ctx = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = (this.ctx = new C()); this.out = c.createGain(); this.out.gain.value = this.vol; const cmp = c.createDynamicsCompressor(); this.out.connect(cmp).connect(c.destination); this.mus = c.createGain(); this.mus.gain.value = this.mvol ?? 0.7; this.mus.connect(cmp); this.talkT = 0; /* music has its own volume */
    const n = (this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; this.rev.connect(rg).connect(this.out);
    this.rainG = this.loop('highpass', 1400, 0.07); this.rumbleG = this.loop('lowpass', 160, 0.16);
    this.band = c.createGain(); this.band.gain.value = 0; this.band.connect(this.out); this.step16 = 0; this.nextNote = 0;
    const e = (this.eng = { o: c.createOscillator(), o2: c.createOscillator(), g: c.createGain(), f: c.createBiquadFilter() }); e.o.type = 'sawtooth'; e.o2.type = 'square'; e.f.type = 'lowpass'; e.f.frequency.value = 300; e.g.gain.value = 0; e.o.connect(e.f); e.o2.connect(e.f); e.f.connect(e.g).connect(this.out); e.o.start(); e.o2.start();
    this.engines(); this.skidG = this.loop('bandpass', 1900, 0);
    const w = (this.siren = { o: c.createOscillator(), g: c.createGain(), f: c.createBiquadFilter() }); w.o.type = 'square'; w.f.type = 'bandpass'; w.f.frequency.value = 900; w.g.gain.value = 0; w.o.connect(w.f).connect(w.g); w.g.connect(this.out); w.g.connect(this.rev); w.o.start();
  }
  loop(type, f, g) { const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; q.type = type; q.frequency.value = f; a.gain.value = g; s.connect(q).connect(a).connect(this.out); s.start(); return a; }
  /** Unpacks a recording once. Resolves to a buffer, or null when the device cannot. */
  file(id) { this.bufs ||= {}; return (this.bufs[id] ||= this.ctx.decodeAudioData(FILES[id].slice().buffer).then((b) => (this.bufs[id].b = b)).catch(() => null)); }
  /** Seconds a recording lasts, judged by its size, so it is known before unpacking. */
  length(id) { return FILES[id].length * 8 / 40000; }
  /** Plays a recording. Returns a handle for hush(). */
  clip(id, vol = 1, pan = 0, rate = 1) { if (!this.ctx || vol < 0.01) return null; if (!/^(door|punch|eng)/.test(id) && vol > 0.15) this.talkT = this.ctx.currentTime + this.length(id); const h = { dead: false }, go = (b) => { if (!b || h.dead) return; const c = this.ctx, s = (h.s = c.createBufferSource()), g = c.createGain(), p = this.pan(pan); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(p).connect(this.out); s.start(); }, f = this.file(id); f.b ? go(f.b) : f.then(go); return h; }
  hush(h) { if (!h) return; h.dead = true; try { h.s?.stop(); } catch { /* never started */ } }
  /** Two engine recordings that loop without a seam: the end is mixed into the start. */
  async engines() { const c = this.ctx, mk = async (id) => { const b = await this.file(id); if (!b) return null; const sr = b.sampleRate, d = b.getChannelData(0), a = Math.round(sr * 0.08), n = d.length - a * 2, x = Math.round(sr * 0.35), o = c.createBuffer(1, n - x, sr), w = o.getChannelData(0); for (let i = 0; i < n - x; i++) { const k = i < x ? i / x : 1; w[i] = d[a + i] * Math.sqrt(k) + (i < x ? d[a + n - x + i] * Math.sqrt(1 - k) : 0); } const s = c.createBufferSource(), g = c.createGain(); s.buffer = o; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.out); s.start(); return { s, g }; }; const [lo, hi] = await Promise.all([mk('engslow'), mk('enghigh')]); if (lo && hi) this.motor = { lo, hi }; }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; }
  setMusic(v) { this.mvol = v; if (this.mus) this.mus.gain.value = v; }
  to(p, v, t = 0.15) { p.setTargetAtTime(v, this.ctx.currentTime, t); }
  pan(x) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(x, -1, 1); return p; }
  tone(f0, f1, dur, vol, type = 'sine', o = {}) { if (!this.ctx || !(vol > 0)) return; const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.a || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(g); const p = this.pan(o.pan || 0); g.connect(p).connect(this.out); if (o.rev) p.connect(this.rev); s.start(t); s.stop(t + dur + 0.05); }
  hiss(type, f0, f1, dur, vol, o = {}) { if (!this.ctx || !(vol > 0)) return; const c = this.ctx, t = c.currentTime + (o.at || 0), s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; q.type = type; q.Q.value = o.q || 0.8; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const p = this.pan(o.pan || 0); s.connect(q).connect(g).connect(p).connect(this.out); if (o.rev) p.connect(this.rev); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
  /** A man shouting. */
  voice(kind, vol, pan = 0) { if (!this.ctx || vol < 0.004) return; const c = this.ctx, t = c.currentTime, dur = kind === 'pain' ? 0.45 : 0.34, o = c.createOscillator(), g = c.createGain(), b = 150 + Math.random() * 60; o.type = 'sawtooth'; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * 1.45, t + 0.09); o.frequency.linearRampToValueAtTime(b * (kind === 'pain' ? 0.6 : 1.05), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setTargetAtTime(0.0001, t + dur * 0.6, 0.05); const p = this.pan(pan); for (const [f, q, k] of [[690, 6, 1], [1180, 8, 0.7], [2500, 9, 0.35]]) { const w = c.createBiquadFilter(), a = c.createGain(); w.type = 'bandpass'; w.frequency.value = f * (kind === 'pain' ? 0.85 : 1); w.Q.value = q; a.gain.value = k * 3; o.connect(w).connect(a).connect(g); } g.connect(p); p.connect(this.out); p.connect(this.rev); o.start(t); o.stop(t + dur + 0.3); }
  /** 1980s bass and drums. Louder and fuller as trouble grows. */
  music(k) { const c = this.ctx; this.to(this.band.gain, 0.25 + k * 0.6, 0.6); if (this.nextNote < c.currentTime) this.nextNote = c.currentTime + 0.05; while (this.nextNote < c.currentTime + 0.2) { const i = this.step16++, s = i % 16, bar = (i >> 4) % 8, at = this.nextNote, root = [55, 55, 65.4, 55, 73.4, 65.4, 55, 49][bar], n = (f, d, v, ty, cut) => { const o = c.createOscillator(), q = c.createBiquadFilter(), g = c.createGain(); o.type = ty; o.frequency.value = f; q.type = 'lowpass'; q.Q.value = 6; q.frequency.setValueAtTime(cut, at); q.frequency.exponentialRampToValueAtTime(cut * 0.3, at + d); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + d); o.connect(q).connect(g).connect(this.band); o.start(at); o.stop(at + d + 0.02); }, z = (f, d, v) => { const b = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); b.buffer = this.noise; q.type = 'highpass'; q.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.001, at + d); b.connect(q).connect(g).connect(this.band); b.start(at, Math.random()); b.stop(at + d + 0.02); }; if ('1001001000101010'[s] === '1') n(root * (s === 12 ? 1.5 : s === 14 ? 1.782 : 1), 0.24, 0.3, 'sawtooth', 420); if (k > 0.12) { if (s % 8 === 0 || (k > 0.6 && s === 10)) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(38, at + 0.14); g.gain.setValueAtTime(0.6, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.2); o.connect(g).connect(this.band); o.start(at); o.stop(at + 0.22); } if (s % 8 === 4) z(1500, 0.14, 0.22); if (s % 2 === 0) z(7000, 0.035, 0.08); } if (k > 0.45 && (s === 3 || s === 6 || s === 11)) for (const m of [4, 4.757, 5.993]) n(root * m, 0.13, 0.07, 'sawtooth', 2400); this.nextNote += 60 / (98 + k * 16) / 4; } }
  step(run, wet) { const gr = this.ground; if (gr === 'grass') { this.hiss('bandpass', 1500, 700, 0.16, run ? 0.1 : 0.045, { q: 0.7, a: 0.02 }); this.hiss('highpass', 3600, 2600, 0.1, run ? 0.035 : 0.016, { at: 0.03 }); return; } if (gr === 'wood') { this.tone(150 + Math.random() * 30, 90, 0.11, run ? 0.2 : 0.1, 'triangle', { rev: 1 }); this.hiss('bandpass', 620, 300, 0.07, run ? 0.14 : 0.06, { q: 2 }); return; } this.hiss('bandpass', wet ? 950 : 480, 240, 0.11, run ? 0.16 : 0.07, { q: 1.2 }); this.tone(95, 48, 0.07, run ? 0.14 : 0.06); if (wet) this.hiss('highpass', 3000, 5200, 0.12, 0.035); }
  swing() { this.hiss('bandpass', 500, 1700, 0.2, 0.16, { q: 2 }); } clang(v = 1) { this.tone(740, 690, 0.35, 0.13 * v, 'triangle'); this.tone(1830, 1790, 0.25, 0.07 * v, 'square'); this.hiss('highpass', 2500, 900, 0.09, 0.2 * v); }
  hit(v = 1, pan = 0) { this.clip('punch' + (1 + (Math.random() * 3 | 0)), 0.75 * v, pan, 0.9 + Math.random() * 0.2); this.hiss('lowpass', 1700, 140, 0.25, 0.16 * v, { pan }); this.tone(170, 55, 0.25, 0.14 * v, 'sine', { pan }); } gun(v = 1) { this.hiss('lowpass', 7000, 160, 0.45, 0.8 * v, { rev: 1 }); this.tone(170, 32, 0.28, 0.6 * v); } click() { this.tone(1400, 900, 0.04, 0.12, 'square'); }
  reload() { this.click(); this.hiss('highpass', 1800, 3000, 0.08, 0.12, { at: 0.5 }); this.tone(900, 500, 0.06, 0.14, 'square', { at: 0.95 }); } hurt() { this.hiss('lowpass', 900, 90, 0.4, 0.6); this.tone(130, 50, 0.4, 0.45, 'sawtooth'); } crash(v) { this.hiss('lowpass', 3600, 120, 0.5, 0.75 * v, { rev: 1 }); this.tone(110, 34, 0.35, 0.6 * v); this.clang(v); }
  horn(v = 1, pan = 0) { for (const f of [392, 494]) this.tone(f, f * 0.99, 0.5, 0.11 * v, 'sawtooth', { a: 0.02, rev: 1, pan }); } cash() { [880, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.16, 0.08, 'triangle', { at: i * 0.06 })); } bell() { [523, 1046, 1571, 2210].forEach((f, i) => this.tone(f, f * 0.995, 3 - i * 0.5, 0.09 / (i + 1), 'sine', { rev: 1 })); }
  thunder(v = 1) { this.hiss('lowpass', 420, 45, 3.6, 0.75 * v, { a: 0.06, rev: 1 }); this.tone(60, 24, 2.6, 0.4 * v, 'sine', { a: 0.1 }); } heart(v) { this.tone(62, 38, 0.13, 0.5 * v); this.tone(56, 34, 0.15, 0.38 * v, 'sine', { at: 0.2 }); } sting() { for (const f of [233, 247, 349, 370, 739]) this.tone(f, f * 1.03, 1.6, 0.1, 'sawtooth', { rev: 1, a: 0.01 }); this.tone(70, 28, 1.3, 0.6); }
  alarm() { for (let i = 0; i < 9; i++) this.tone(1180, 1170, 0.22, 0.09, 'square', { at: i * 0.36, rev: 1 }); }
  tick() { this.tone(2300, 1900, 0.03, 0.09, 'square'); } good() { [392, 523, 659].forEach((f, i) => this.tone(f, f, 0.5, 0.08, 'triangle', { at: i * 0.12, rev: 1 })); } bad() { this.tone(160, 90, 0.35, 0.2, 'square'); }
  /* fights */
  squelch(v = 1, pan = 0) { for (let i = 0; i < 4; i++) this.hiss('bandpass', 700 + Math.random() * 500, 180, 0.09 + Math.random() * 0.08, v * 0.4, { at: i * 0.045, q: 4, pan }); this.tone(150, 55, 0.18, v * 0.3, 'sine', { pan }); }
  crack(v = 1, pan = 0) { for (let i = 0; i < 3; i++) { this.hiss('bandpass', 2400 - i * 500, 700, 0.045, v * 0.9, { at: i * 0.05, q: 2, pan, rev: 1 }); this.tone(320 - i * 60, 70, 0.06, v * 0.4, 'square', { at: i * 0.05, pan }); } this.squelch(v * 0.7, pan); }
  murmur(v, pan = 0) { for (let i = 0; i < 7; i++) this.hiss('bandpass', 1500 + Math.random() * 2600, 1100 + Math.random() * 1500, 0.13 + Math.random() * 0.12, v * (0.5 + Math.random() * 0.5), { at: i * 0.17 + Math.random() * 0.04, a: 0.04, q: 3.5, pan }); }
  thud(v = 1) { this.tone(70, 26, 0.7, v * 0.8, 'sine', { rev: 1 }); this.hiss('lowpass', 300, 50, 0.4, v * 0.5, { rev: 1 }); }
  bang(v = 1, pan = 0) { this.hiss('bandpass', 900, 260, 0.28, v * 0.7, { q: 1.5, pan, rev: 1 }); for (const f of [148, 231, 377]) this.tone(f, f * 0.8, 0.4, v * 0.16, 'square', { pan, rev: 1 }); }
  creak(v = 1, pan = 0) { for (let i = 0; i < 3; i++) this.tone(190 + i * 40, 260 + i * 25, 0.3, v * 0.14, 'sawtooth', { at: i * 0.12, a: 0.1, pan, rev: 1 }); }
  frame(s) { if (!this.ctx) return; const w = this.siren; this.to(w.g.gain, (s.siren || 0) * 0.09, 0.15); w.o.frequency.setTargetAtTime(this.ctx.currentTime % 1.1 < 0.55 ? 660 : 495, this.ctx.currentTime, 0.02); { const n = this.ctx.currentTime, d = Math.min(0.1, n - (this.lastT ?? n)); this.lastT = n; if (this.player) { try { this.player.frame(d); } catch (e) { console.error('music', e); this.player = null; } } else this.music(s.tension || 0); } const e = this.eng, r = s.rpm, thr = s.throttle, K = s.car?.spec?.snd ?? {}, q = { rate: { bus: 0.62, lorry: 0.58, police: 0.92, jeep: 0.88, taxi: 1.08, boat: 0.8, fast: 1.12 }[s.car?.kind] || 1, gain: 1, ...(typeof K === 'number' ? { rate: K } : K) }, M = s.bike ? null : this.motor; /* saloons and buses: recordings; two and three wheels: a computed putt */
    this.to(e.g.gain, s.driving && !M ? (0.06 + thr * 0.05) * q.gain : 0, 0.08); const auto = q.kind === 'putt' || s.car?.kind === 'auto', eb = 0.66 * (s.bike ? q.rate : 1); this.to(e.o.frequency, (38 + r * 95) * eb * (auto ? 1.25 : 1), 0.06); this.to(e.o2.frequency, (auto ? 11 + r * 17 : (19 + r * 47.5) * eb * 0.75), 0.06); this.to(e.f.frequency, 240 + r * 900 + thr * 400, 0.08);
    if (this.motor) { const m = this.motor, on = s.driving && M ? q.gain : 0, h = clamp(r * 1.25 - 0.15, 0, 1); this.to(m.lo.g.gain, on * (0.3 + thr * 0.12) * Math.cos(h * 1.57), 0.08); this.to(m.hi.g.gain, on * (0.26 + thr * 0.16) * Math.sin(h * 1.57), 0.08); this.to(m.lo.s.playbackRate, q.rate * (0.8 + r * 0.75), 0.08); this.to(m.hi.s.playbackRate, q.rate * (0.66 + r * 0.6), 0.08); } this.to(this.skidG.gain, s.skid * 0.13, 0.05); this.to(this.rainG.gain, (s.dawn ? 0.02 : s.inside ? 0.016 : 0.07) * (this.dry ? 0.12 : 1), 0.4); }
}
