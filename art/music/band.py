"""The band: every instrument of the game's music, computed with numpy. No samples, no recordings.
A Song collects notes on a bar line and renders them as a seamless loop: tails that ring past the end are folded into the start."""
import numpy as np
SR = 32000
R = np.random.default_rng(1984)
def hz(m): return 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
def T(d): return np.arange(int(d * SR)) / SR
def quick(n):
    """the next length that a fast Fourier transform likes"""
    b = 1 << int(np.ceil(np.log2(n))); return min(q for q in (b, b * 3 // 4, b * 5 // 8) if q >= n)
def filt(x, kind, f, o=2):
    """Butterworth curve laid over the spectrum: no time shift, numpy only"""
    n = quick(len(x) + 1200); w = np.fft.rfftfreq(n, 1 / SR); w[0] = 1e-3; lo = lambda c: 1 / np.sqrt(1 + (w / c) ** (2 * o)); hi = lambda c: 1 / np.sqrt(1 + (c / w) ** (2 * o)); return np.fft.irfft(np.fft.rfft(x, n) * (lo(f) if kind == 'low' else hi(f) if kind == 'high' else lo(f[1]) * hi(f[0])), n)[:len(x)]
def env(n, a, r, sus=1.0):
    e = np.full(n, sus); k = max(1, int(a * SR)); e[:k] = np.linspace(0, 1, k)[:n] ** .7 * sus if k < n else np.linspace(0, sus, n); k2 = min(n, max(1, int(r * SR))); e[-k2:] *= np.cos(np.linspace(0, np.pi / 2, k2)) ** 1.5; return e
def noise(n): return R.standard_normal(n)
def curve(m, t, glide=(), vib=0, vf=5.4, vd=.25):
    """Pitch over time in midi numbers: glide = [(seconds, semitones above m), ...], then vibrato that comes in late."""
    p = np.full(len(t), float(m))
    if len(glide): g = np.array(glide, float); p += np.interp(t, g[:, 0], g[:, 1])
    if vib: p += vib * np.sin(2 * np.pi * vf * t + R.uniform(0, 6)) * np.clip((t - vd) / .3, 0, 1)
    return p
def harm(p, amps, dec=None, t=None, inh=0):
    """Sum of harmonics along a pitch curve; dec = seconds for each harmonic to fall to 1/e."""
    f = hz(p); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(len(p)); top = SR / 2 * .92; fm = f.max()
    if dec is None and not inh: # steady harmonics: one cycle is worked out once and read out
        u = np.arange(4097) * (2 * np.pi / 4096); w = sum(a * np.sin(i * u + i * i * .7) for i, a in enumerate(amps, 1) if a and fm * i < top); x = (ph * (4096 / 2 / np.pi)) % 4096; j = x.astype(int); return w[j] + (w[np.minimum(j + 1, 4096)] - w[j]) * (x - j)
    for i, a in enumerate(amps, 1):
        k = i * np.sqrt(1 + inh * i * i)
        if a == 0 or fm * k > top: continue
        y += a * np.sin(k * ph + i * i * .7) * (np.exp(-t / dec[i - 1]) if dec is not None else 1)
    return y
# ---------- strings that are plucked ----------
def veena(m, d, v=1, glide=(), vib=.12):
    t = T(d + .9); n = np.arange(1, 25); pos = np.abs(np.sin(n * np.pi * .13)); amps = pos / n ** (.95 - .2 * v) * (1 + .9 * np.exp(-((n - 7) / 4.) ** 2)); dec = 1.9 / (1 + .16 * n) * (60 / max(40, m)) ** .6
    y = harm(curve(m, t, glide, vib, 5.1, .3), amps, dec, t, 5e-5); y *= env(len(t), .003, .5); y[:500] += noise(min(500, len(t))) * .1 * v * np.linspace(1, 0, 500); return y * v * .34
def tanpura(m, d, v=1):
    t = T(d); n = np.arange(1, 30); y = np.zeros(len(t)); f = hz(m)
    for i in n:
        if f * i > SR * .45: break
        c = .35 + .11 * i; y += np.sin(2 * np.pi * f * i * t + i) * np.exp(-((np.log(t + .05) - np.log(c * .6)) / .75) ** 2) / i ** .55 * np.exp(-t / 3.4)
    return y * v * .12 * env(len(t), .02, .6)
def santoor(m, d, v=1, roll=0):
    t = T(min(d + 1.2, 2.4)); n = np.arange(1, 13); amps = np.array([1, .75, .5, .42, .25, .22, .15, .12, .08, .06, .05, .03]); dec = 1.15 / (1 + .34 * n) * (72 / m)
    y = sum(harm(np.full(len(t), m + c), amps, dec, t, 3e-4) for c in (-.05, .04, .0)) / 3; y *= env(len(t), .001, .3); k = 260; y[:k] += filt(noise(k), 'high', 2500) * .22 * np.linspace(1, 0, k) ** 2
    if roll:
        o = np.zeros(len(t)); s = int(roll * SR)
        for i in range(int(d / roll)):
            g = (.62 + .38 * (i % 2 == 0)) * R.uniform(.85, 1.05) * (.7 + .3 * np.sin(np.pi * (i + 1) / (d / roll + 1))); o[i * s:] += y[:len(o) - i * s] * g * .62
        y = o
    return y * v * .36
def pluck(m, d, v=1, bright=.5, dec0=.5):
    t = T(d + .25); n = np.arange(1, 16); amps = np.abs(np.sin(n * .6)) / n ** (1.6 - bright); return harm(np.full(len(t), float(m)), amps, dec0 / (1 + .3 * n), t, 1e-4) * env(len(t), .002, .12) * v * .42
def bass(m, d, v=1, slap=0):
    t = T(d + .06); n = np.arange(1, 11); amps = np.array([1, .72, .36, .28, .16, .1, .07, .05, .03, .02]) * (1 + slap * n * .16); y = harm(curve(m, t, [(0, .35 * slap), (.02, 0)] if slap else ()), amps, (1.3 - slap * .35) / (1 + .28 * n), t) * env(len(t), .004, .05); return np.tanh(y * 1.1) * v * .5
def guitar(ms, d, v=1, drive=5., mute=0, glide=(), vib=0):
    """Electric guitar: all strings go through one loud amplifier."""
    t = T(d + (.03 if mute else .1)); n = np.arange(1, 20); y = np.zeros(len(t))
    for i, m in enumerate(np.atleast_1d(ms)): y += np.roll(harm(curve(m + R.normal(0, .025), t, glide, vib, 5.6, .18), np.abs(np.sin(n * .5)) / n ** .9, (.11 if mute else 2.2) / (1 + .1 * n), t, 5e-5), i * 60)
    y = np.tanh(y * drive * (.6 + .5 * v)); y = filt(filt(y, 'low', 3600, 3), 'high', 110); y += .5 * filt(y, 'band', [1300, 2800]); return y * env(len(t), .003, .04) * v * .26
def chick(ms, v=1):
    t = T(.07); return filt(sum(harm(np.full(len(t), float(m)), 1 / np.arange(1, 14) ** .5, .03 / (1 + .02 * np.arange(1, 14)), t) for m in ms), 'band', [900, 4200]) * env(len(t), .001, .02) * v * .22
# ---------- things that are blown, bowed or sung ----------
def flute(line, v=1, base=None):
    """One breath: line = [(seconds from start, length, midi, bend_in), ...] joined without a gap."""
    end = max(s + l for s, l, *_ in line) + .12; t = T(end); p = np.zeros(len(t)); a = np.zeros(len(t)); last = None
    for s, l, m, *b in line:
        i, j = int(s * SR), min(len(t), int((s + l + .12) * SR)); q = np.full(j - i, float(m)); g = b[0] if b else (0 if last is None else np.clip(last - m, -3, 3)); k = min(j - i, int((.05 + .035 * abs(g)) * SR)); q[:k] += g * (np.cos(np.linspace(0, np.pi, k)) + 1) / 2
        u = np.arange(j - i) / SR; q += .16 * np.sin(2 * np.pi * 5.2 * u) * np.clip((u - .28) / .4, 0, 1); p[i:j] = q; a[i:j] = np.minimum(1, .72 + .5 * np.sin(np.pi * np.clip(u / (l + .12), 0, 1)) * .6); a[i:i + int(.03 * SR)] *= np.linspace(.55, 1, len(a[i:i + int(.03 * SR)])); last = m
    y0 = np.where(p == 0)[0]; p[y0] = line[0][2]; ker = .004 * .996 ** np.arange(2400); nn = quick(len(a) + 2400); a = np.fft.irfft(np.fft.rfft(a, nn) * np.fft.rfft(ker, nn), nn)[:len(a)]; y = harm(p, [1, .34, .2, .06, .03]); br = filt(noise(len(t)), 'band', [900, 5200]) * .06; return (y * a + br * a ** 2) * env(len(t), .05, .1) * v * .3
def strings(m, d, v=1, a=.12, bright=1., trem=0, vib=.12):
    t = T(d + .28); n = np.arange(1, 18); amps = 1 / n ** (1.35 - .25 * bright) * np.exp(-n / (9 * bright)); y = sum(harm(curve(m + c, t, (), vib, 5.3 + c * 4, .2), amps) for c in (-.09, -.02, .05, .1)) / 4 * env(len(t), a, .26)
    if trem: y *= .55 + .45 * np.abs(np.sin(np.pi * trem * t))
    return filt(y, 'low', 2600 + 2200 * bright) * v * .3
def brass(m, d, v=1, fall=0):
    t = T(d + .08); n = np.arange(1, 16); f = hz(m); y = np.zeros(len(t)); e = env(len(t), .03, .07); p = curve(m, t, [(0, -.6), (.05, 0)] + ([(max(.06, d * .6), 0), (d + .08, -fall)] if fall else []), .1, 5.5, .25); f = hz(p); ph = 2 * np.pi * np.cumsum(f) / SR; op = np.clip(e * v * (1 + .5 * np.exp(-t * 9)), 0, 1.4)
    for i in n:
        if hz(m) * i < SR * .44: y += np.sin(i * ph + i) * op ** (1 + i * .22) / i ** .75
    return y * .2 * v
def reed(m, d, v=1, sharp=1., glide=(), vib=.06):
    """Harmonium (sharp 1) up to a temple pipe (sharp 2)."""
    t = T(d + .1); n = np.arange(1, 22); amps = 1 / n ** (1.15 / sharp) * (1 + .8 * np.exp(-((n * hz(m) - 1100 * sharp) / 500.) ** 2)); y = harm(curve(m + .03, t, glide, vib, 5.6, .3), amps) + .7 * harm(curve(m - .04, t, glide, vib, 5.2, .3), amps); return filt(y, 'low', 3300 * sharp) * env(len(t), .035 / sharp, .09) * v * .16
def choir(m, d, v=1, vowel='a', glide=()):
    F = {'a': [(720, 110, 1), (1150, 140, .55), (2600, 250, .22)], 'o': [(460, 90, 1), (820, 120, .5), (2500, 250, .12)], 'e': [(480, 90, 1), (1850, 160, .4), (2550, 250, .25)]}[vowel]; t = T(d + .22); y = np.zeros(len(t))
    for c in (-.12, .0, .09):
        p = curve(m + c, t, glide, .22, 5 + c * 5, .22); f = hz(m); n = np.arange(1, int(min(28, 4200 / f)) + 1); amps = [sum(k * np.exp(-((i * f - F0) / B) ** 2) for F0, B, k in F) + .05 / i for i in n]; y += harm(p, amps)
    return y / 3 * env(len(t), .07, .2) * v * .5
def pad(ms, d, v=1, cut=1100): return filt(sum(strings(m, d, 1, .5, .6, 0, .05) for m in ms), 'low', cut) * v * .5
def epiano(m, d, v=1):
    t = T(d + .2); f = hz(m); md = np.exp(-t * 5) * 1.6 * v; y = np.sin(2 * np.pi * f * t + md * np.sin(2 * np.pi * f * t)) + .16 * v * np.sin(2 * np.pi * f * 13.98 * t) * np.exp(-t * 16) * (f * 14 < SR / 2.2); return y * np.exp(-t / (1.3 * 60 / m)) * env(len(t), .003, .12) * (1 + .15 * np.sin(2 * np.pi * 5 * t)) * v * .24
# ---------- things that are struck ----------
def modes(fs, amps, decs, d): t = T(d); return sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t / q) for i, (f, a, q) in enumerate(zip(fs, amps, decs)) if f < SR * .45)
def kick(v=1, f=48, click=.4): t = T(.34); return (np.sin(2 * np.pi * (f * t + 5.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 9.5) + click * filt(noise(len(t)), 'low', 3500) * np.exp(-t * 240)) * v * .85
def snare(v=1, tune=185): t = T(.24); return (modes([tune, tune * 1.62], [.5, .3], [.06, .04], .24) + filt(noise(len(t)), 'high', 1300) * np.exp(-t * 19) * .3) * v * .75
def clap(v=1): t = T(.24); e = sum(np.where(t > o, np.exp(-(t - o) * (170 if o < .028 else 20)), 0) for o in (0, .011, .021, .03)); return filt(noise(len(t)), 'band', [900, 3200]) * e * v * .5
def hat(v=1, op=0): t = T(.34 if op else .07); return filt(noise(len(t)), 'high', 6200, 3) * np.exp(-t * (11 if op else 75)) * v * .32
def ride(v=1): t = T(.8); return (filt(noise(len(t)), 'high', 5200) * np.exp(-t * 7) * .1 + modes([3170, 4210, 5380, 6790], [.05] * 4, [.35] * 4, .8)) * v
def crash(v=1): t = T(2.2); return filt(noise(len(t)), 'high', 2800) * np.exp(-t * 2.4) * v * .26
def tom(m=45, v=1): t = T(.42); f = hz(m); return np.sin(2 * np.pi * (f * t + f * .02 * (1 - np.exp(-t * 28)))) * np.exp(-t * 8) * v * .7 + filt(noise(len(t)), 'low', 2000) * np.exp(-t * 90) * .12 * v
def tabla(s, v=1, sa=61):
    """na tin te ti (right hand, tuned to the key note), ge ke (left hand), dha dhin (both)."""
    f = hz(sa)
    if s in ('dha', 'dhin'): a, b = tabla('na' if s == 'dha' else 'tin', v * .85, sa), tabla('ge', v, sa); o = np.zeros(max(len(a), len(b))); o[:len(a)] += a; o[:len(b)] += b; return o
    if s == 'na': y = modes([f * 2, f * 3, f * 4.02, f * 5], [.5, .55, .22, .12], [.16, .13, .07, .04], .5); k = .22
    elif s == 'tin': y = modes([f, f * 2, f * 3], [.6, .3, .08], [.32, .16, .06], .7); k = .12
    elif s in ('te', 'ti'): y = modes([f * 1.4, f * 2.6], [.25, .16], [.022, .015], .12); k = .3 if s == 'te' else .2
    elif s == 'ke': y = modes([140], [.2], [.02], .12); k = .34
    else: t = T(.62); g = 78 * (1 + .42 * np.exp(-((t - .13) / .1) ** 2)); y = np.sin(2 * np.pi * np.cumsum(g) / SR) * np.exp(-t * 5.2) * .95 + .25 * np.sin(4 * np.pi * np.cumsum(g) / SR) * np.exp(-t * 9); k = .1
    n = len(y); y = y + filt(noise(n), 'band', [700, 5000]) * np.exp(-np.arange(n) / SR * 210) * k; return y * v * .55
def ghatam(v=1, hi=0): return (modes([310 * (1 + hi * .9), 890 * (1 + hi * .3), 1730, 2600], [.5 - hi * .25, .35, .22, .1], [.09, .05, .03, .02], .25) + 0) * v * .5
def chenda(v=1, hi=0): t = T(.3); f = 190 if hi else 98; return (np.sin(2 * np.pi * (f * t + 1.4 * (1 - np.exp(-t * 40)))) * np.exp(-t * (17 if hi else 10)) + filt(noise(len(t)), 'band', [600, 4200]) * np.exp(-t * 60) * .5) * v * .65
def manjira(v=1, op=1): return modes([2093, 3310, 4490, 5930, 7400], [.3, .3, .22, .16, .1], [.5 * op + .03] * 5, .9 if op else .12) * v * .2
def bell(m, v=1, d=3.5): f = hz(m); return modes([f * k for k in (.5, 1, 1.19, 1.5, 2, 2.52, 3.01, 4.1)], [.3, .5, .3, .2, .35, .16, .12, .07], np.array([2.6, 2, 1.3, 1, .9, .5, .4, .25]) * d / 3.5, d) * v * .3
def shaker(v=1): t = T(.09); return filt(noise(len(t)), 'band', [3800, 9000]) * np.sin(np.pi * t / .09) ** 2 * v * .22

import os
SKIP = [False]; TAKES = {}
def takes(f, n=3):
    """Every hit exists in a few takes that are used again; nothing is worked out for a piece that is not wanted."""
    def g(*a, **k):
        if SKIP[0]: return np.zeros(1)
        key = (f.__name__, tuple(str(round(x, 2)) if isinstance(x, (int, float)) else str(x) for x in a), str(k), int(R.integers(n)))
        if key not in TAKES: TAKES[key] = f(*a, **k)
        return TAKES[key]
    g.__name__ = f.__name__; return g
for _n in 'tanpura kick snare clap hat ride crash tom tabla ghatam chenda manjira bell shaker chick'.split(): globals()[_n] = takes(globals()[_n])
ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None; KEEP = {}
class Song:
    def __init__(s, name, bpm, beats, swing=0, human=.006, title='', station=''):
        SKIP[0] = bool(ONLY and name not in ONLY); s.name, s.bpm, s.beats, s.swing, s.human, s.title, s.station = name, bpm, beats, swing, human, title, station; s.b = 60 / bpm; s.n = int(round(beats * s.b * SR)); s.bus = {}; s.notes = []; s.gain = {}
    def at(s, beat):
        i, f = divmod(beat, .5); q = round(f * 4) # swing moves the off-sixteenths, or the off-eighths when negative
        if s.swing > 0 and abs(f - .25) < .01: beat += s.swing * .25
        if s.swing < 0 and abs((beat % 1) - .5) < .01: beat += -s.swing * .5
        return beat * s.b
    def put(s, bus, beat, y, g=1, tight=False, note=None):
        if ONLY and s.name not in ONLY: return
        o = s.bus.setdefault(bus, np.zeros(s.n)); t = s.at(beat) + (0 if tight else R.normal(0, s.human)); i = int(round(t * SR)) % s.n; y = y * g * (1 if tight else R.uniform(.92, 1.05)); k = 0
        while k < len(y): m = min(len(y) - k, s.n - i); o[i:i + m] += y[k:k + m]; k += m; i = 0
        if note is not None: s.notes.append((beat, bus, note))
    def play(s, bus, f, beat, m, d, v=1, g=1, **k):
        if ONLY and s.name not in ONLY: return
        key = (f.__name__, str(m), round(d * s.b, 4), round(v * 12), str(k), int(R.integers(2))) # every note has two takes
        if key not in KEEP: KEEP[key] = f(m, d * s.b, v, **k)
        s.put(bus, beat, KEEP[key], g, note=(float(np.min(m)) if np.ndim(m) == 0 else [float(x) for x in m], d))
    def flute(s, bus, beat, l, v=1, g=1):
        """l = [(beat offset, beats, midi), ...] as one breath"""
        if ONLY and s.name not in ONLY: return
        t0 = s.at(beat); s.put(bus, beat, flute([(s.at(beat + b) - t0, d * s.b, *r) for b, d, *r in l], v), g)
        for b, d, m, *_ in l: s.notes.append((beat + b, bus, (float(m), d)))
    def mix(s, over=None, rev=None, size=1.6, damp=3200):
        """Every bus is first measured where it plays, then set to the loudness of its part (ROLE, in dB under the leading voice; over = other values for this piece).
        rev: bus -> how much goes to the room. The room is circular too, so the loop has no seam."""
        if ONLY and s.name not in ONLY: return s
        want = {**ROLE, **(over or {})}; lev = {k: 10 ** (want.get(k, -8) / 20) / gated(s.bus[k]) for k in s.bus}
        dry = sum(s.bus[k] * lev[k] for k in s.bus); wet = sum(s.bus[k] * lev[k] * v for k, v in (rev or {}).items() if k in s.bus)
        if np.ndim(wet):
            t = T(min(size, s.n / SR * .9)); ir = filt(noise(len(t)), 'low', damp) * np.exp(-t * 6.2 / size); ir[:int(.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); dry = dry + np.fft.irfft(np.fft.rfft(filt(np.r_[wet, wet], 'high', 180)[s.n:]) * np.fft.rfft(ir, s.n), s.n)
        s.out = dry; return s
def gated(y):
    """how loud a part is while it plays, with less weight on the lows, as the ear has it"""
    z = filt(y, 'high', 220, 1); k = int(.2 * SR); m = len(z) // k; p = (z[:m * k].reshape(m, k) ** 2).mean(1); q = p[p > p.max() * .02]; return np.sqrt(q.mean()) + 1e-6
ROLE = dict(veena=0, veena2=-8, flute=-1.5, str=-.5, viol=0, sing=0, lead=0, reed=-1, solo=0, crowd=-1.5, sant2=0, sant=-4, pipe=-1, brass2=-2, brass=-4, ost=-4, pz=0,
    tanpura=-13, tabla=-4, ghatam=-10, gh=-6, manj=-13, manj2=-17, bell=-7, ch=-2, chh=-6, tick=-15, sh=-15, kick=-6, snare=-4, clap=-5, hat=-15, ohat=-17, ride=-15, crash=-13, tom=-6,
    bass=-4, gtr=-5, ep=-14, pad=-11, pizz=-10, low=-7, hi=-15, tr=-6)
