// Five radio stations, the music that follows the danger, and the title theme. Every piece is made by art/music/ and written for this game.
import { clamp, dist2 } from './util.js';
import { CITY } from './cities.js';
import { PLACES } from './city.js';
import { SONGS } from './synth/songs.js';
import { Deck } from './synth/deck.js';
import { Living } from './synth/living.js';
import { songs, about } from './extra.js';
const BOM = CITY.id === 'bom';
export const STATIONS = [
  { id: 'raatri', n: 'Akashavani Raatri', kn: BOM ? 'आकाशवाणी रात्री' : 'ಆಕಾಶವಾಣಿ ರಾತ್ರಿ', f: '612 kHz', out: 'classical', col: '#9fd0ff', dj: ['The rain is in tune tonight. The roads are not.', 'For all who cannot sleep, and for those who should not.', 'Next, the news. It is the same news.'] },
  { id: 'disco', n: 'Disco 84', kn: BOM ? 'डिस्को ८४' : 'ಡಿಸ್ಕೋ ೮೪', f: '101.4 MHz', out: 'disco', col: '#ff8ad0', dj: ['White shoes on, headlights off!', 'This one is for the man who stole my car. Turn it up.', 'If the police can hear it, they may dance too.'] },
  { id: 'talkies', n: 'Namma Talkies', kn: BOM ? 'नम्मा टॉकीज' : 'ನಮ್ಮ ಟಾಕೀಸ್', f: '747 kHz', out: 'film', col: '#ffc36a', dj: ['He sings. She runs round a tree. It rains.', 'A listener asks for a song without a tree in it. Sorry.', 'Interval in ten minutes. Bring your own peanuts.'] },
  { id: 'rock', n: 'Rock Garage', kn: BOM ? 'रॉक गॅरेज' : 'ರಾಕ್ ಗ್ಯಾರೇಜ್', f: '98.8 MHz', out: 'bombay', col: '#ff6b4a', dj: ['Recorded between two lorries.', 'The drummer is also our mechanic. Hear the difference.', 'Neighbours, we know. We know.'] },
  { id: 'bells', n: 'Bhajan and Bells at 4 am', kn: BOM ? 'भजन आणि घंटा' : 'ಭಜನೆ ಮತ್ತು ಗಂಟೆ', f: '1107 kHz', out: 'folk', col: '#ffe08a', dj: ['Wake up. God is already up.', 'Bring a flower. Leave the revolver at the gate.', 'For the milkmen, the drivers and the sinners.'] },
];
/** Pieces that have to be found: enough cassettes, or a cassette shop of that size. */
const LOCK = { raatri3: [5, 1], disco3: [12, 2] }, LAYERS = { calm: 0.42, sneak: 0.5, tense: 0.5, chase: 0.62, fight: 0.62, boss: 0.68 }, ROUNDS = 2;
export class Radio {
  static id = 'radio'; static save = { st: 0, tapes: 0 };
  constructor(G) {
    this.G = G; this.deck = new Deck(G.sound); this.living = new Living(G); this.layer = {}; this.now = ''; this.hold = 0; this.duck = 1; this.at = 0; this.said = {};
    this.el = G.mods.el('<b></b><small></small><u></u><i></i>', 'left:50%;bottom:31%;transform:translateX(-50%);text-align:center;opacity:0;transition:opacity .35s;padding:9px 20px 10px;background:#05080ac4;border-radius:3px;max-width:86vw'); this.el.id = 'dj';
    document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '#dj b{display:block;font-size:20px}#dj small{display:block;font-size:14px;color:#c9cfca}#dj u{display:block;text-decoration:none;font-size:16px;margin-top:3px}#dj i{display:block;font-size:14px;color:#c4cbc7;margin-top:2px}.touch #dj{bottom:29%}.touch #dj b{font-size:15px}.touch #dj i{display:none}.ra{right:214px;bottom:206px;width:54px!important;height:54px!important}' }));
    G.sound.player = this; G.on('cassette', ({ n }) => { const was = this.open(); this.S.tapes = Math.max(this.S.tapes, n || 0); this.news(was); }); for (const [e, m] of [['chapter', 0], ['zone', 0], ['job', 0]]) G.on(e, () => this.win(m)); G.on('enter', () => { this.told = 0; this.away = false; });
  }
  get S() { return this.G.S.x.radio; }
  /** Pieces the player may hear. */
  open() { const lv = this.G.mods.get('empire')?.has?.('tape') || 0; return Object.keys(SONGS).filter((k) => SONGS[k].s && (!LOCK[k] || this.S.tapes >= LOCK[k][0] || lv >= LOCK[k][1])); }
  list(st) { return [...this.open().filter((k) => SONGS[k].s === st.id), ...songs(st.out)]; }
  news(was) { for (const k of this.open()) if (!was.includes(k)) this.G.ui.toast(`NEW ON THE RADIO: ${SONGS[k].t.toUpperCase()}`); }
  /** What a station sends at this moment. The programme runs on while nobody listens. */
  air(st, t) { const l = this.list(st); if (!l.length) return null; const D = l.map((k) => (SONGS[k] ? SONGS[k].len * ROUNDS : (this.said[k] || 150))), all = D.reduce((a, b) => a + b, 0); let q = (((t + 1000 + st.id.length * 37) % all) + all) % all, i = 0; while (q >= D[i]) { q -= D[i]; i++; } return { id: l[i], q, left: D[i] - q }; }
  name(id) { return SONGS[id]?.t || about(id)?.title || 'A song without a label'; }
  get st() { return STATIONS[this.S.st] || null; }
  turn(d = 1) { const n = STATIONS.length + 1; this.S.st = (this.S.st + d + n) % n; this.G.sound.hiss('bandpass', 700, 2600, 0.35, 0.09, { a: 0.05, q: 1.5 }); this.G.sound.click(); this.dj(); this.G.save(); }
  dj() { const e = this.el, st = this.st, a = st && this.air(st, this.clock()); e.children[0].textContent = st ? st.n : 'Radio off'; e.children[0].style.color = st ? st.col : '#c9cfca'; e.children[1].textContent = st ? `${st.kn}  •  ${st.f}` : 'Only the rain'; e.children[2].textContent = a ? '♪ ' + this.name(a.id) : ''; e.children[3].textContent = st ? st.dj[Math.random() * st.dj.length | 0] : ''; e.style.opacity = 1; this.show = 4.5; }
  clock() { return this.G.sound.ctx ? this.G.sound.ctx.currentTime + this.start0 : 0; }
  tick(dt) { const G = this.G; if (this.show > 0 && (this.show -= dt) <= 0) this.el.style.opacity = 0; if (!G.car) return; if (this.told !== 1) { this.told = 1; if (this.st) this.dj(); } if (G.input.pressed('KeyB')) { G.input.hit.delete('KeyB'); this.turn(); } }
  /** Which music fits, looked at four times a second; danger rises at once and calms down slowly. */
  mood() {
    const G = this.G, L = G.level; if (G.mode === 'title' || (G.mode === 'pick' && G.pickFrom === 'title')) return 'title'; if (G.mode === 'dead') return ''; if (G.mode === 'vault') return 'sneak'; const T = G.pl.p; let near = 99, any = 99; for (const f of G.foes) if (f.alive) { const d = dist2(f.p, T); any = Math.min(any, d); if (f.state === 'chase') near = Math.min(near, d); }
    if (G.mis.boss && dist2(G.mis.boss.p, T) < 45) return 'boss'; if (!G.car && near < 24) return 'fight'; if (L > 1 || (L > 0 && G.seen) || (G.car && near < 40)) return 'chase'; if (L > 0 || near < 60 || G.mis.wave) return 'tense'; if (G.pl.crouch && any < 45 && !G.car) return 'sneak'; return 'calm';
  }
  /** Called by audio.js for every picture, in menus too. */
  frame(dt) {
    const G = this.G, s = G.sound, c = s.ctx; if (!c || !this.S) return; if (!this.bus) { this.bus = c.createGain(); this.bus.gain.value = 0; this.bus.connect(s.mus); this.box = c.createGain(); this.box.gain.value = 0; this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000; this.side = s.pan(0); this.box.connect(this.tone).connect(this.side).connect(s.mus); this.start0 = Math.random() * 400; this.t0 = c.currentTime; }
    const play = G.mode === 'play', live = play || G.mode === 'dead', RANK = ['', 'calm', 'sneak', 'tense', 'chase', 'fight', 'boss']; if (!this.deaf) try { this.living.step(dt, play); } catch (e) { this.deaf = true; console.error('town sounds', e); } /* a fault here must not stop the music */ this.at -= dt; this.hold -= dt; if (this.at < 0) { this.at = 0.25; const m = this.mood(), up = RANK.indexOf(m) > RANK.indexOf(this.now); if (m !== this.now && (up || this.hold < 0 || m === 'title' || this.now === 'title')) { this.now = m; this.hold = { fight: 5, boss: 6, chase: 6, tense: 4 }[m] || 1.5; } else if (m === this.now && this.hold < 2.5) this.hold = 2.5; }
    /* voices first: people speaking push the music back */
    const q = G.ui.q[0], talk = (q?.on && q.who) || s.talkT > c.currentTime, menu = !play && G.mode !== 'title' && G.mode !== 'pick'; this.duck += ((talk ? 0.42 : 1) * (menu ? 0.45 : 1) - this.duck) * Math.min(1, dt * (talk ? 9 : 2));
    /* the wireless: loud in a vehicle, small and far beside a shop */
    const st = this.st, car = live && G.car && G.car.hp > 0, hot = ['chase', 'fight', 'boss'].includes(this.now), shop = play && !G.car && !G.inside ? clamp(1 - this.living.shop / 15, 0, 1) : 0, who = car ? st : shop > 0 ? STATIONS[Math.abs(Math.round(this.living.near.x + this.living.near.z)) % 5] : null; let rv = car && st ? (hot ? 0.24 : 0.62) : shop * 0.2;
    if (who) { const t = this.clock(); if (!this.on || this.on.st !== who || this.on.dead || t > this.on.end) { const a = this.air(who, t); this.on?.h.stop(this.on.st === who ? 1.6 : 0.3); if (a) { const h = this.deck.loop(a.id, this.box, (at) => this.air(who, at + this.start0)?.q || 0); s.to(h.g.gain, 1, this.on?.st === who ? 0.5 : 0.12); this.on = { st: who, h, end: t + a.left }; if (!SONGS[a.id]) this.deck.load(a.id).then((b) => b && (this.said[a.id] = b.duration)); if (car && this.told === 1 && this.show <= 0 && this.away) this.dj(); this.away = true; } else this.on = null; } this.quiet = 0; } else if (this.on && (this.quiet = (this.quiet || 0) + dt) > 3) { this.on.h.stop(0.5); this.on = null; }
    if (!who) rv = 0; s.to(this.box.gain, rv * this.duck, 0.25); s.to(this.tone.frequency, car ? 9000 : 1500, 0.2); this.side.pan.setTargetAtTime(car || !shop ? 0 : this.living.ear(this.living.near, 20)[1] * 0.8, c.currentTime, 0.15);
    /* the score: all layers run on one clock, so they can change over in the middle of a bar */
    const back = car && st ? (hot ? 0.75 : 0) : 1 - shop * 0.6; if (this.now === 'title') { if (!this.theme) { this.theme = this.deck.loop('title', this.bus); this.theme.g.gain.value = 0; s.to(this.theme.g.gain, 0.75, 0.9); } } else if (this.theme) { this.theme.stop(2.5); this.theme = null; this.deck.keep.delete('title'); }
    for (const k in LAYERS) { let h = this.layer[k]; const on = this.now === k && back > 0; if (on && !h) { h = this.layer[k] = this.deck.loop(k, this.bus, (at) => at - this.t0); h.v = 0; h.idle = 0; } if (!h) continue; const v = on ? LAYERS[k] * back : 0; if (h.v !== v) { h.v = v; s.to(h.g.gain, v, on ? (RANK.indexOf(k) > 3 ? 0.25 : 0.9) : 0.9); } h.idle = on ? 0 : h.idle + dt; if (h.idle > 8) { h.stop(0.1); delete this.layer[k]; } }
    s.to(this.bus.gain, this.duck, 0.12);
  }
  /** A short fanfare. Not in the middle of a fight. */
  win() { const s = this.G.sound; if (!s.ctx || !this.bus || this.won > s.ctx.currentTime) return; this.won = s.ctx.currentTime + 9; const h = this.deck.loop('win', this.bus, 0, true); h.g.gain.value = 0.6; setTimeout(() => h.stop(0.2), 9000); }
  reset() { this.now = ''; this.hold = 0; }
  card() { const n = this.open().length; return { n: 'Radio and tapes', d: `Five stations. ${this.G.word('Press B in a vehicle to change.', 'Press left on the cross in a vehicle to change.', 'Press RADIO in a vehicle to change.')}`, side: `${n}/${Object.values(SONGS).filter((q) => q.s).length}` }; }
  page() { const o = this.open(), lv = this.G.mods.get('empire')?.has ? ' A cassette shop of your own brings them too.' : ''; return `<h2>Radio and tapes</h2><p class="q">Choose what plays when you get in.</p>${STATIONS.map((st, i) => `<button class="item ${this.S.st === i ? 'gift' : ''}" data-a="mod" data-v="radio:set:${i}"><b>${st.n}</b><i>${this.S.st === i ? 'On' : st.f}</i><small>${this.list(st).map((k) => this.name(k)).join(', ')}</small></button>`).join('')}<button class="item ${this.st ? '' : 'gift'}" data-a="mod" data-v="radio:set:${STATIONS.length}"><b>Radio off</b><i></i><small>Only the rain and the road.</small></button>${Object.keys(LOCK).filter((k) => !o.includes(k)).map((k) => `<p class="q">Lost tape: find ${LOCK[k][0]} cassettes for “${SONGS[k].t}” (${Math.min(this.S.tapes, LOCK[k][0])}/${LOCK[k][0]}).${lv}</p>`).join('')}`; }
  act(a, v) { if (a === 'set') { this.S.st = clamp(+v, 0, STATIONS.length); this.G.save(); } }
}
