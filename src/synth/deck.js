// Plays the pieces of songs.js: unpacks them when needed, loops them without a seam and changes over between them.
import { SONGS } from './songs.js';
import { extra } from '../extra.js';
const LEAD = 0.12; // seconds of overlap in front of every file, see art/music/make.py
export class Deck {
  constructor(sound) { this.s = sound; this.keep = new Map(); this.live = []; }
  get c() { return this.s.ctx; }
  has(id) { return !!SONGS[id] || !!extra(id); }
  /** Unpacks at the speed the file was made for, which halves the memory. */
  load(id) {
    const k = this.keep; if (k.has(id)) { const v = k.get(id); k.delete(id); k.set(id, v); return v; } const S = SONGS[id], data = S ? S.data : extra(id); if (!data) return Promise.resolve(null); const e = { buf: null }; let own; try { own = new OfflineAudioContext(1, 8, S?.rate || 24000); } catch { own = this.c; }
    const p = own.decodeAudioData(data.slice().buffer).then((b) => { e.buf = b; p.buf = b; return b; }).catch(() => null); k.set(id, p); let songs = [...k.keys()].filter((q) => SONGS[q]?.s || !SONGS[q]); while (songs.length > 2) k.delete(songs.shift()); return p;
  }
  /** Starts a loop at a place in it. from: seconds into the piece, or a function that tells it when the file is ready. Returns { g, stop(t) }. */
  loop(id, out, from = 0, once = false) {
    const h = { id, dead: false, g: this.c.createGain(), stop: (t = 0.6) => { if (h.dead) return; h.dead = true; this.live = this.live.filter((q) => q !== h); h.g.gain.cancelScheduledValues(this.c.currentTime); h.g.gain.setTargetAtTime(0, this.c.currentTime, t / 3); try { h.src?.stop(this.c.currentTime + t * 1.6); } catch { /* not started yet */ } setTimeout(() => h.g.disconnect(), t * 1600 + 400); } }; h.g.gain.value = 0; h.g.connect(out); this.live.push(h);
    const go = (b) => { if (!b || h.dead) return; const s = (h.src = this.c.createBufferSource()), own = SONGS[id], lead = own && !once ? LEAD : 0, len = own ? own.len : b.duration; s.buffer = b; h.len = len; if (!once) { s.loop = true; s.loopStart = lead; s.loopEnd = Math.min(b.duration, lead + len); } s.connect(h.g); const at = this.c.currentTime + 0.03; let o = typeof from === 'function' ? from(at) : from; o = ((o % len) + len) % len; s.start(at, lead + o); h.on = true; }, p = this.load(id); p.buf ? go(p.buf) : p.then(go); return h;
  }
}
