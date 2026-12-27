"""All music of the game, written for it. Melodies are given as scale steps (0 = key note, 7 or the length of the scale = an octave up), so they stay inside their scale."""
from band import *
def deg(scale, root): return lambda n: root + scale[int(n) % len(scale)] + 12 * (int(n) // len(scale))
def line(s, st, sc, bus, at, txt, f, v=1, **k):
    """'0:1 2:.5 -:1 ...' = step:beats, '-' = rest, '~' before a step = slide up into it, '^' = accent"""
    b = at
    for w in txt.split():
        n, d = w.split(':'); d = float(d) if '/' not in d else float(d.split('/')[0]) / float(d.split('/')[1])
        if n != '-':
            sl = '~' in n; ac = '^' in n; m = sc(int(n.strip('~^'))); q = dict(k)
            if sl and f in (veena, reed, choir): q['glide'] = [(0, sc(int(n.strip('~^')) - 1) - m), (.07, sc(int(n.strip('~^')) - 1) - m), (.17, 0)]
            s.play(bus, f, b, m, d * st, v * (1.12 if ac else 1) * R.uniform(.93, 1.04), **q)
        b += d
    return b
def breath(s, sc, bus, at, txt, v=1):
    b = 0; l = []
    for w in txt.split():
        n, d = w.split(':'); d = float(d)
        if n == '-':
            if l: s.flute(bus, at + l[0][0], [(a - l[0][0], c, m) for a, c, m in l], v); l = []
        else: l.append((b, d, sc(int(n))))
        b += d
    if l: s.flute(bus, at + l[0][0], [(a - l[0][0], c, m) for a, c, m in l], v)
    return at + b
def beat(s, bus, at, pat, step, f, g=1, acc=None):
    """'x.X.' : x = normal, X = strong, o = soft"""
    for i, c in enumerate(pat.replace(' ', '')):
        if c != '.': s.put(bus, at + i * step, f({'x': .72, 'X': 1., 'o': .4}[c]), g)
def bols(s, at, txt, step, sa, v=1):
    for i, c in enumerate(txt.split()):
        if c != '-':
            for j, q in enumerate(c.split('+')): s.put('tabla', at + (i + j / len(c.split('+'))) * step, tabla(q, v * (1 if i % 4 == 0 else .8) * (.8 if j else 1), sa))
def drone(s, sa, bars, fifth=7):
    for i in range(0, s.beats, bars):
        for j, m in enumerate((sa - 12 + fifth, sa, sa, sa - 12)): s.put('tanpura', i + j * bars / 4, tanpura(m, 4.2, .9))
S = []
def song(*a, **k): s = Song(*a, **k); S.append(s); return s

# ================= Akashavani Raatri =================
s = song('raatri1', 72, 64, title='Midnight Veena', station='raatri'); sc = deg([0, 2, 3, 5, 9, 10], 61); drone(s, 49, 4, 5)
line(s, 1, sc, 'veena', 0, '0:2 -1:1 ~0:3 -:1 2:1 | 3:2 2:1 ~3:1 2:1 1:1 0:2'.replace('| ', ''), veena, .75) # slow opening, no drums
line(s, 1, sc, 'veena', 16, '^~3:1.5 4:.5 3:1 2:1 3:.5 4:.5 5:1 4:2 ^6:1.5 5:.5 4:1 3:1 ~4:.5 3:.5 2:.5 1:.5 0:2', veena, .95)
breath(s, deg([0, 2, 3, 5, 9, 10], 73), 'flute', 32, '-:.5 3:.5 4:1 6:2 5:.5 4:.5 3:2 -:1 4:.5 5:.5 6:1 8:1.5 7:.5 6:2 -:2', .9)
line(s, 1, sc, 'veena2', 32, '0:1 -:1 -3:1 -:1 ' * 4, veena, .4)
line(s, 1, sc, 'veena', 48, '6:.5 5:.5 4:.5 3:.5 4:.5 5:.5 6:1 ^8:1 7:.5 6:.5 5:1 4:1 ' + '3:.25 4:.25 5:.25 4:.25 3:.5 2:.5 ' * 2 + '^~3:.5 2:.5 1:.5 0:1.5 -:1', veena, 1)
breath(s, deg([0, 2, 3, 5, 9, 10], 73), 'flute', 56, '0:4 -:.5 2:.5 3:1 2:.5 1:.5 0:1', .5)
for a in range(16, 64, 16):
    last = a == 48; bols(s, a, 'dha - dhin - dhin - dha - dha - dhin+ti - dhin - dha -', .5, 61, .8); bols(s, a + 8, 'dha - tin - tin - na - ' + ('te+te dha te+te dha te+te dha - -' if last else 'na+te - dhin - dhin - dha ge'), .5, 61, .8)
    beat(s, 'ghatam', a, 'x..o..x. ..x.o.x.' * 4, .25, ghatam, .4)
s.mix(dict(), dict(veena=.3, veena2=.4, flute=.5, tabla=.16, ghatam=.2, tanpura=.2))

s = song('raatri2', 84, 70, title='Rain on Stone', station='raatri', human=.005); sc = deg([0, 2, 5, 7, 10], 62); up = deg([0, 2, 5, 7, 10], 74); drone(s, 50, 7)
for a in range(0, 70, 7): # seven beats: 3 + 2 + 2
    line(s, 1, sc, 'veena', a, ('0:.5 2:.5 3:.5 2:.5 3:1 5:.5 3:.5 4:1 3:.5 2:.5 1:1' if a % 14 else '0:.5 2:.5 3:.5 5:.5 3:1 2:.5 3:.5 2:1 1:.5 2:.5 0:1'), veena, .5, vib=.05)
    if a >= 14: bols(s, a, 'tin - tin - na - dhin - na - dhin - na -' if a % 21 else 'tin - tin te na - dhin ti na - dhin ge na te+te', .5, 62, .8); beat(s, 'ghatam', a, 'x.o. x.o. x... X.oo x... X.ox x.oo', .25, ghatam, .42)
breath(s, up, 'flute', 14, '3:2 2:.5 3:.5 5:3 -:1 4:1 3:1.5 2:.5 1:1 2:3', .95); breath(s, up, 'flute', 28, '3:2 5:.5 6:.5 7:3 -:1 6:.5 7:.5 6:1 5:1 3:1 5:3', 1)
breath(s, up, 'flute', 42, '7:1.5 8:.5 7:1 6:1 5:1 3:1.5 -:.5 5:.5 3:.5 2:1 1:1 2:.5 1:.5 0:2.5 -:.5', 1); line(s, 1, deg([0, 2, 5, 7, 10], 74), 'sant', 56, '5:.5 3:.5 2:.5 3:.5 5:1 7:1 6:1 5:1.5 -:.5 3:.5 5:.5 3:.5 2:.5 1:1 2:1 1:1 0:1.5 -:.5', santoor, .55)
for a in range(28, 70, 7): s.play('pad', strings, a, 50 if a % 14 else 48, 7, .5, a=.8, bright=.5); s.play('pad', strings, a, 57 if a % 14 else 55, 7, .4, a=.8, bright=.5)
s.mix(dict(veena=-3), dict(veena=.3, flute=.55, sant=.45, tabla=.16, pad=.4, ghatam=.2))

s = song('raatri3', 66, 56, title='Deep Lamp', station='raatri'); sc = deg([0, 1, 4, 5, 7, 8, 11], 60); up = deg([0, 1, 4, 5, 7, 8, 11], 72); drone(s, 48, 4)
line(s, 1, sc, 'veena', 0, '0:1.5 1:.5 ~2:2 1:1 0:3 2:1 3:.5 2:.5 ~4:2 3:.5 2:.5 1:1 0:2', veena, .8)
line(s, 1, sc, 'veena', 16, '^4:1 5:.5 4:.5 3:.5 2:.5 ~3:1 4:2 5:.5 6:.5 7:1 ' * 1 + '^7:1.5 6:.5 5:.5 4:.5 5:1 4:.5 3:.5 2:.5 1:.5 0:2', veena, .95)
breath(s, up, 'flute', 32, '0:1 1:.5 2:2.5 3:.5 2:.5 1:1 0:2 -:.5 -1:.5 0:.5 1:.5 2:1 1:.5 0:.5 -1:1 0:3', .8); line(s, 1, sc, 'veena2', 32, '0:2 4:2 0:2 -3:2 ' * 2, veena, .4)
line(s, 1, sc, 'veena', 48, '7:.25 6:.25 5:.25 4:.25 5:.25 4:.25 3:.25 2:.25 3:.25 2:.25 1:.25 2:.25 0:1 ~4:1 2:.5 1:.5 0:2', veena, 1)
for a in range(16, 56, 8): bols(s, a, 'dha - ge - na - tin - na te ke - dhin - dhin -' if a < 48 else 'dha te+te dha - na te+te dha - te+te dha te+te dha te+te dha - -', .5, 60, .8); beat(s, 'ghatam', a, 'X..o x.o. x..o x.oo' * 2, .25, ghatam, .5)
s.mix(dict(), dict(veena=.35, veena2=.4, flute=.55, tabla=.18, ghatam=.2, tanpura=.2))

# ================= Disco 84 =================
MIN, HM, DOR = [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 8, 11], [0, 2, 3, 5, 7, 9, 10]
def disco(s, a, bars, chords, lead=None, full=1, fill=False, wah=1):
    for b in range(bars):
        o = a + b * 4; r, ch = chords[b % len(chords)]
        for q in range(4): s.put('kick', o + q, kick(.95), tight=True)
        if full: beat(s, 'hat', o, 'o.X. o.X. o.X. o.Xo', .25, hat, .8); [s.put('ohat', o + q + .5, hat(.7, 1)) for q in range(4)]; [s.put('clap', o + q, clap(.9)) for q in (1, 3)]; [s.put('snare', o + q, snare(.45)) for q in (1, 3)]
        for i in range(8): s.play('bass', bass, o + i * .5, r + (12 if i % 2 else 0) + ((-2 if i == 6 else 0) if r - 2 in {r - 2 for r, _ in chords} and False else 0), .4, .95 if i % 2 else .85, slap=1 if i % 2 else 0)
        if wah: [s.put('gtr', o + x, chick([m + 12 for m in ch], v)) for x, v in ((.25, .5), (.5, .9), (1.25, .6), (1.75, .5), (2.5, .9), (2.75, .5), (3.25, .6), (3.75, .8))]
        [s.play('ep', epiano, o + x, m, d, .8) for x, d in ((0, 1.2), (1.75, 1), (3, .5)) for m in ch]
        if fill and b == bars - 1: [s.put('tom', o + 2 + i * .25, tom(52 - i * 1.7, .6 + i * .05)) for i in range(8)]
Am, F_, G_, Em, Dm = (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64]), (38, [57, 62, 65])
s = song('disco1', 116, 96, swing=.12, human=.004, title='Neon Rain', station='disco'); sc = deg(MIN, 69); C = [Am, F_, G_, Am]; C2 = [F_, G_, Am, Am, F_, G_, Em, Em]
disco(s, 0, 4, [Am], full=0); disco(s, 16, 8, C); disco(s, 48, 8, C2, fill=True); disco(s, 80, 4, C, fill=True); s.put('crash', 16, crash(.8)); s.put('crash', 48, crash(.9)); s.put('crash', 80, crash(.8))
line(s, 1, sc, 'str', 4, '4:3 2:1 0:4 4:3 ~5:1 4:4'.replace('~', ''), strings, .5, a=.2)
line(s, 1, sc, 'sant', 16, '-:.5 4:.5 4:.5 2:.5 4:1 3:.5 2:.5 -:.5 2:.5 2:.5 0:.5 2:1.5 -:.5 -:.5 1:.5 3:.5 1:.5 3:1 2:.5 1:.5 0:2.5 -:1.5 ' * 2, santoor, .7) # verse: two bars asked, two answered
breath(s, deg(MIN, 69), 'flute', 32, '4:4 5:2 4:2 3:2 1:2 0:3 -:1', .45)
line(s, 1, sc, 'str', 48, '^7:1.5 6:.5 5:1 4:1 ^6:1.5 5:.5 4:1 3:1 4:3 2:1 4:3 -:1 ^7:1.5 6:.5 5:1 7:1 ^8:1.5 7:.5 6:1 8:1', strings, .95, a=.05); [s.play('str', strings, 72 + i * 4, m, 4, .7, a=.05) for i, m in enumerate((83, 80))]
line(s, 1, deg(MIN, 57), 'brass', 48, '-:3 4:.5 4:.5 -:3 3:.5 4:.5 -:2 2:.5 4:.5 7:1 -:4 -:3 4:.5 4:.5 -:3 3:.5 3:.5', brass, .7); [s.play('brass', brass, 76 + x, m, .3, .8) for x in (0, .75, 1.5, 2.5) for m in (56, 59, 64)]
line(s, 1, sc, 'sant', 80, '7:.5 4:.5 2:.5 4:.5 7:.5 4:.5 2:.5 4:.5 5:.5 2:.5 0:.5 2:.5 5:.5 2:.5 0:.5 2:.5 6:.5 3:.5 1:.5 3:.5 6:.5 3:.5 1:.5 3:.5 4:1 2:1 0:1.5 -:.5', santoor, .65); [s.play('pad', strings, a, m, 4, .42, a=.3, bright=.6) for a, c in zip(range(16, 96, 4), C * 2 + C2 + C) for m in c[1]]
s.mix(dict(sant=-2, brass=-6, flute=-7), dict(str=.4, sant=.35, clap=.25, brass=.3, flute=.5, snare=.2, tom=.25, pad=.3))

s = song('disco2', 122, 96, swing=.1, human=.004, title='Last Taxi, First Class', station='disco'); sc = deg(DOR, 64); A = (40, [55, 59, 62, 66][:3]); Bm, D_, A_ = (47 - 12, [54, 59, 62]), (38, [54, 57, 62]), (45 - 12, [57, 61, 64]); Em7 = (40, [55, 59, 64]); C = [Em7, Em7, A_, Em7]; C2 = [D_, A_, Em7, Em7, D_, A_, Bm, Bm]
disco(s, 0, 8, C, wah=1); disco(s, 32, 8, C2, fill=True); disco(s, 64, 4, [Em7], full=0, wah=0); disco(s, 80, 4, C, fill=True)
line(s, 1, sc, 'brass', 0, '^0:.5 -:.25 0:.25 2:.5 3:.5 4:.5 -:1.5 -:4 ^4:.5 -:.25 4:.25 5:.5 4:.5 3:.5 -:1.5 -:4 ' * 2, brass, .85); line(s, 1, deg(DOR, 52), 'brass', 0, '^0:.5 -:.25 0:.25 2:.5 3:.5 4:.5 -:1.5 -:4 ^2:.5 -:.25 2:.25 3:.5 2:.5 0:.5 -:1.5 -:4 ' * 2, brass, .8)
line(s, 1, deg(DOR, 76), 'sant', 4, '4:.5 3:.5 2:.5 0:.5 2:1 0:1 -:4 5:.5 4:.5 3:.5 2:.5 3:.5 2:.5 0:1 -:4 4:.5 3:.5 2:.5 0:.5 2:1 4:1 -:4 5:.25 4:.25 3:.25 2:.25 3:.25 2:.25 0:.25 -1:.25 0:1.5', santoor, .7)
line(s, 1, sc, 'str', 32, '^6:3 5:.5 4:.5 ^5:3 4:.5 2:.5 4:4 2:2 4:2 ^6:3 7:.5 6:.5 ^9:3 8:.5 7:.5 8:4 6:2 4:2', strings, .95, a=.06); line(s, 1, deg(DOR, 52), 'str', 32, '6:4 3:4 4:4 7:4 6:4 7:4 8:4 4:4', strings, .5, a=.1)
for a in range(64, 80, 4): bols(s, a, 'dha - te te ke te dha ti dha ge na te tin na ke te' if a < 76 else 'dha te te dha te te dha te te dha te te dha dha dha dha', .25, 64, .95)
breath(s, sc, 'flute', 64, '-:1 4:.5 5:.5 6:1.5 5:.5 4:2 -:1 3:.5 4:.5 -:.5 4:.5 5:.5 6:.5 7:1.5 6:.5 5:.5 6:.5 5:.5 4:.5 2:2', .8)
line(s, 1, sc, 'str', 80, '4:.5 4:.5 5:.5 4:.5 2:1 0:1 4:.5 4:.5 5:.5 4:.5 7:2 6:1 5:1 4:1 3:1 4:3 -:1', strings, .8, a=.05); [s.put('crash', a, crash(.8)) for a in (0, 32, 80)]
[s.play('pad', strings, a, m, 4, .4, a=.3, bright=.6) for a, c in zip(range(0, 96, 4), C * 2 + C2 + [Em7] * 4 + C) for m in c[1]]
s.mix(dict(sant=-2, brass=-2, tabla=-3), dict(str=.4, sant=.35, clap=.25, brass=.3, flute=.5, tabla=.2, tom=.25))

s = song('disco3', 110, 96, swing=.16, human=.004, title='Roller Skates at Midnight', station='disco'); Dm_, Bb, C_, A7, Gm, F2 = (38, [57, 62, 65]), (46 - 12, [58, 62, 65]), (36, [55, 60, 64]), (33, [57, 61, 64]), (43 - 12, [58, 62, 67]), (41 - 12, [57, 60, 65]); C = [Dm_, Bb, C_, Dm_]; C2 = [Gm, C_, F2, Bb, Gm, A7, Dm_, Dm_]; sc = deg(MIN, 62); hi = deg(MIN, 74)
disco(s, 0, 4, C, full=0); disco(s, 16, 8, C); disco(s, 48, 8, C2, fill=True); disco(s, 80, 4, C, fill=True); [s.put('crash', a, crash(.8)) for a in (16, 48, 80)]
line(s, 1, hi, 'sant', 0, '0:.75 0:.25 2:.5 4:.5 -:2 5:.75 4:.25 2:.5 0:.5 -:2 1:.75 1:.25 3:.5 6:.5 -:2 4:.5 2:.5 1:.5 0:2.5', santoor, .65)
line(s, 1, sc, 'reed', 16, '4:1.5 3:.5 2:1 0:1 2:3 -:1 3:1.5 4:.5 3:.5 2:.5 1:1 0:3 -:1 4:1.5 5:.5 7:1 4:1 5:3 -:1 6:1.5 5:.5 4:.5 3:.5 1:1 0:3 -:1', reed, .85, sharp=1.3)
line(s, 1, hi, 'str', 48, '^3:3 2:1 ^4:3 3:1 2:3 1:1 0:3 -:1 ^3:3 5:1', strings, .9, a=.06); [s.play('str', strings, 68 + x, m, d, .9, a=.05) for x, m, d in ((0, 81, 2), (2, 79, 1), (3, 76, 1), (4, 77, 3), (7, 74, 1), (8, 74, 3))]
line(s, 1, hi, 'sant', 80, '4:.5 2:.5 0:.5 2:.5 4:.5 5:.5 4:.5 2:.5 5:.5 2:.5 0:.5 2:.5 5:1 2:1 6:.5 3:.5 1:.5 3:.5 6:.5 5:.5 3:.5 1:.5 2:1 1:1 0:1.5 -:.5', santoor, .65); [s.play('brass', brass, o + x, m, .3, .75) for o in (60, 76, 92) for x in (2.5, 3, 3.5) for m in ((57, 60, 65) if o == 60 else (57, 62, 65))]
[s.play('pad', strings, a, m, 4, .4, a=.3, bright=.6) for a, c in zip(range(0, 96, 4), C + C * 2 + C2 + C) for m in c[1]]
s.mix(dict(sant=-2), dict(str=.4, sant=.35, clap=.25, brass=.3, reed=.35))

# ================= Namma Talkies =================
MAJ = [0, 2, 4, 5, 7, 9, 11]
def waltz(s, a, ch, sant=1, tab=1, v=1):
    for b, (r, c) in enumerate(ch):
        o = a + b * 3; s.play('bass', bass, o, r, 2.4, .8 * v); s.play('bass', bass, o + 2, r + 7 if b % 2 else r, .8, .5 * v)
        for q in (1, 2): [s.play('pizz', pluck, o + q, m, .5, .55 * v, bright=.4, dec0=.35) for m in c]
        if sant: [s.play('sant', santoor, o + i * .5, c[k] + 12 * u, .5, .34 * v) for i, (k, u) in enumerate(((0, 1), (1, 1), (2, 1), (0, 2), (2, 1), (1, 1)))]
        if tab: bols(s, o, 'dha - tin na tin na' if b % 4 < 3 else 'dha ti tin na te+te na', .5, 65, .7)
        [s.play('pad', strings, o, m, 3, .36 * v, a=.35, bright=.55) for m in c]
F, Dm7, Gm7, C7, Bb, A7, Am7, Bbm = (41, [57, 60, 65]), (38, [57, 62, 65]), (43, [58, 62, 67]), (36, [58, 60, 64]), (46 - 12, [58, 62, 65]), (45 - 12, [57, 61, 64]), (45 - 12, [57, 60, 64]), (46 - 12, [58, 61, 65])
s = song('talkies1', 132, 120, human=.008, title='One Umbrella', station='talkies'); sc = deg(MAJ, 65)
P = [F, Dm7, Gm7, C7] + [F, Dm7, Gm7, C7, F, Am7, Bb, C7] * 1 + [Bb, C7, Am7, Dm7, Gm7, C7, F, F] + [Dm7, A7, Dm7, G_, Gm7, C7, F, C7][:4] + [Gm7, Bbm, F, C7] + [Bb, C7, Am7, Dm7, Gm7, C7, F, F] + [F, Dm7, Gm7, C7]
waltz(s, 0, P)
line(s, 1, sc, 'str', 0, '4:3 5:2 4:1 3:3 1:2 -:1', strings, .6, a=.15)
line(s, 1, sc, 'viol', 12, '2:2 4:1 5:2 4:1 3:2 1:1 4:3 2:2 4:1 7:2 6:1 5:2 3:1 4:2 -:1', strings, .9, a=.08, bright=1.2, vib=.22) # verse: she asks
breath(s, deg(MAJ, 77), 'flute', 12, '-:5 0:.5 1:.5 -:5 1:.5 0:.5 -:5 2:.5 1:.5 -:5 0:1', .6)
line(s, 1, deg(MAJ, 77), 'str', 36, '^3:2 2:1 1:2 0:1 ^2:2 1:1 0:2 -2:1 -1:1 0:1 1:1 2:1 1:1 -1:1 0:5 -:1', strings, 1, a=.07, bright=1.2, vib=.2); line(s, 1, sc, 'str', 36, '3:3 4:3 2:3 0:3 1:3 4:3 2:5 -:1', strings, .55, a=.1)
[s.play('viol', strings, 60 + x, m, d, .85, a=.08, vib=.22) for x, m, d in ((0, 74, 2), (2, 77, 1), (3, 76, 2), (5, 73, 1), (6, 74, 3), (9, 71, 2), (11, 74, 1), (12, 74, 2), (14, 70, 1), (15, 73, 2), (17, 70, 1), (18, 72, 3), (21, 72, 1), (22, 74, 1), (23, 76, 1))]
line(s, 1, deg(MAJ, 77), 'str', 84, '^3:2 2:1 1:2 0:1 ^2:2 1:1 0:2 -2:1 -1:1 0:1 1:1 2:1 1:1 -1:1 0:5 -:1', strings, 1, a=.07, bright=1.2, vib=.2); breath(s, deg(MAJ, 77), 'flute', 84, '5:3 4:3 4:3 2:3 3:2 4:1 5:2 4:1 4:5 -:1', .7)
line(s, 1, deg(MAJ, 77), 'sant2', 108, '2:.5 4:.5 2:.5 1:.5 0:1 0:.5 2:.5 0:.5 -2:.5 -3:1 -1:.5 1:.5 3:.5 1:.5 -1:1 1:2 -:1', santoor, .7)
s.mix(dict(sant=-9), dict(str=.45, viol=.45, flute=.55, sant=.4, sant2=.4, pizz=.3, tabla=.15, pad=.3), size=1.9)

s = song('talkies2', 108, 96, human=.009, title='A Letter from the Night Bus', station='talkies'); Dm_, Gm_, A7_, Bb_, F_2, C_2, Em5 = (38, [57, 62, 65]), (43 - 12, [58, 62, 67]), (33, [57, 61, 64]), (34, [58, 62, 65]), (41 - 12, [57, 60, 65]), (36, [55, 60, 64]), (40 - 12, [58, 62, 64]); sc = deg(HM, 74); lo = deg(HM, 62); nat = deg(MIN, 74)
P = [Dm_, Gm_, A7_, Dm_] + [Dm_, Dm_, Gm_, Gm_, A7_, A7_, Dm_, Dm_] + [F_2, C_2, Bb_, F_2, Gm_, Dm_, Em5, A7_] + [Dm_, Gm_, A7_, Dm_] + [F_2, C_2, Bb_, F_2, Gm_, A7_, Dm_, Dm_]
waltz(s, 0, P, v=.95)
line(s, 1, sc, 'sant2', 0, '4:1.5 3:.5 2:1 3:1.5 2:.5 1:1 1:.5 2:.5 1:.5 -1:.5 1:1 0:2 -:1', santoor, .7)
line(s, 1, lo, 'sing', 12, '-:1 2:1 3:1 4:3 5:1.5 4:.5 3:1 3:2 -:1 -:1 3:1 2:1 1:2 -1:1 0:3 -:3', choir, .75, vowel='o'); breath(s, sc, 'flute', 12, '-:9 4:.5 3:.5 2:2 -:6 2:.5 1:.5 0:2 -:3', .7)
line(s, 1, nat, 'str', 36, '^4:2 2:1 ^3:2 1:1 2:2 0:1 2:3 3:2 2:1 2:1 1:1 0:1 1:3', strings, 1, a=.08, bright=1.2, vib=.22); [s.play('str', strings, 57, 73, 3, .8, a=.1)]; line(s, 1, deg(MIN, 62), 'sing', 36, '4:3 3:3 2:3 2:3 3:3 2:3 1:3', choir, .5)
line(s, 1, sc, 'veena', 60, '4:1 3:.5 2:.5 3:1 3:.5 2:.5 1:.5 0:.5 1:1 1:.5 2:.5 3:.5 2:.5 1:.5 -1:.5 0:2 -:1', veena, .8)
line(s, 1, nat, 'str', 72, '^4:2 2:1 ^3:2 1:1 2:2 0:1 2:3 3:2 2:1', strings, 1, a=.08, bright=1.2, vib=.22); [s.play('str', strings, 87 + x, m, d, .9, a=.08, vib=.2) for x, m, d in ((0, 76, 1), (1, 77, 1), (2, 73, 1), (3, 74, 5.2))]; breath(s, nat, 'flute', 72, '7:3 8:2 6:1 5:3 4:3 5:3 -:3 0:3 2:2', .7)
s.mix(dict(sant=-9, sing=-2), dict(str=.45, sing=.55, flute=.55, sant=.4, sant2=.45, pizz=.3, tabla=.15, veena=.35, pad=.3), size=2.)

# ================= Rock Garage =================
def rock(s, a, bars, kp, ride_=0, fill=True, hatp='X.o.X.o.X.o.X.oo'):
    for b in range(bars):
        o = a + b * 4; beat(s, 'kick', o, kp, .25, kick); [s.put('snare', o + q, snare(.95)) for q in (1, 3)]; beat(s, 'ride' if ride_ else 'hat', o, hatp, .25, ride if ride_ else hat)
        if fill and b == bars - 1: [s.put('tom', o + 2 + i * .25, tom(m, .75)) for i, m in enumerate((53, 53, 50, 50, 46, 46, 41, 41))]; s.put('crash', (o + 4) % s.beats, crash(.8))
s = song('rock1', 138, 112, human=.005, title='Kerosene', station='rock'); PEN = [0, 3, 5, 7, 10]; sc = deg(PEN, 64); lo = deg(PEN, 40)
def riff(a, bars, root=40, g=1):
    for b in range(bars):
        o = a + b * 4
        for x, i, d, mu in ((0, 0, .5, 1), (.5, 0, .5, 1), (1, 3, .75, 0), (1.75, 0, .25, 1), (2, 5, .5, 0), (2.5, 3, .5, 0), (3, 0, .5, 1), (3.5, (3 if b % 2 == 0 else -2), .5, 0)): s.play('gtr', guitar, o + x, [root + i, root + i + 7], d, .95, mute=mu); s.play('bass', bass, o + x, root - 12 + i + (12 if root + i < 40 else 0), d, .9)
def chords(a, l):
    for i, r in enumerate(l): o = a + i * 4; [s.play('gtr', guitar, o + x, [r, r + 7, r + 12], d, v) for x, d, v in ((0, 1.4, 1), (1.5, .5, .8), (2, 1.9, .95))]; [s.play('bass', bass, o + x * .5, r - 12 + (12 if r - 12 < 28 else 0), .45, .9) for x in range(8)]
riff(0, 4); beat(s, 'hat', 0, 'X...' * 12, .25, hat); [s.put('snare', 12 + x, snare(.8)) for x in (2, 2.5, 3, 3.25, 3.5, 3.75)]; [s.put('kick', 12 + x, kick()) for x in (0, 1)]
riff(16, 8); rock(s, 16, 8, 'X.....X.X.x.....'); chords(48, [43, 45, 40, 40, 43, 45, 47, 47]); rock(s, 48, 8, 'X..x..X.X..x..X.', 1); riff(80, 4); riff(96, 4); rock(s, 80, 8, 'X.....X.X.x...x.')
line(s, 1, deg([0, 2, 3, 5, 7, 8, 10], 52), 'sing', 16, '4:1 4:1 3:.5 2:1 -:.5 -:4 4:1 4:.5 5:1 4:.5 3:1 -:4 ' * 1 + '4:1 4:1 3:.5 2:1 -:.5 -:4 6:1 6:.5 5:1 4:.5 2:1 0:2 -:2', choir, .8, vowel='a')
line(s, 1, deg([0, 2, 3, 5, 7, 8, 10], 64), 'sing', 48, '^2:3 1:.5 2:.5 ^3:3 2:.5 1:.5 0:3 -:1 -:4 ^2:3 1:.5 2:.5 ^3:3 4:1 4:4 1:3 -:1', choir, .95); line(s, 1, deg([0, 2, 3, 5, 7, 8, 10], 52), 'sing', 48, '6:4 7:4 4:3 -:1 -:4 6:4 7:4 8:4 8:3 -:1', choir, .6, vowel='o')
def solo(a, txt):
    b = a
    for w in txt.split():
        n, d = w.split(':'); d = float(d)
        if n != '-': bend = '~' in n; m = sc(int(n.strip('~'))); s.play('lead', guitar, b, m, d, .9, drive=7, vib=.25 if d > .6 else 0, glide=[(0, -2), (.12, 0)] if bend else ())
        b += d
solo(80, '~4:1.5 5:.5 4:.5 3:.5 2:1 3:.25 4:.25 3:.25 2:.25 0:.5 2:.5 ~3:2 5:.5 5:.5 6:.5 5:.5 ~7:2 6:.5 5:.5 4:.5 3:.5 ~4:2'); solo(96, '~7:1 7:.5 5:.5 ~7:1 7:.5 5:.5 8:.25 7:.25 5:.25 4:.25 5:.25 4:.25 3:.25 2:.25 ~3:2 5:.25 4:.25 3:.25 2:.25 3:.25 2:.25 0:.25 -1:.25 ~0:2')
s.mix(dict(gtr=-3), dict(sing=.35, lead=.35, snare=.22, tom=.2, gtr=.06), size=1.2)

s = song('rock2', 126, 96, swing=-.3, human=.006, title='Spark Plug Boogie', station='rock'); MIX = [0, 2, 4, 5, 7, 9, 10]; sc = deg(MIX, 69); BL = [45, 45, 45, 45, 50, 50, 45, 45, 52, 50, 45, 52]
for t in (0, 48):
    for i, r in enumerate(BL):
        o = t + i * 4; r0 = r if r < 50 else r - 0
        for q in range(4): s.play('gtr', guitar, o + q, [r0, r0 + (7 if q % 2 == 0 else 9)], .5, .9, drive=3.4, mute=0); s.play('gtr', guitar, o + q + .5, [r0, r0 + (7 if q % 2 == 0 else 9)], .3, .7, drive=3.4, mute=0)
        for q, k in enumerate((0, 4, 7, 9)): s.play('bass', bass, o + q, r0 - 12 + k, .9, .9)
        beat(s, 'kick', o, 'X.X.', 1, kick); beat(s, 'ride', o, 'X.xoX.xoX.xoX.xo'.replace('.', '.'), .25, ride) if t else beat(s, 'hat', o, 'XoXoXoXo', .5, hat); [s.put('snare', o + q, snare(.9)) for q in (1, 3)]
    [s.put('tom', t + 46 + i * .5, tom(52 - 3 * i, .8)) for i in range(4)]; s.put('crash', t, crash(.8))
L1 = '-:.5 4:.5 5:.5 4:.5 2:1 0:1 -:4 -:.5 4:.5 5:.5 6:.5 5:.5 4:.5 2:1 -:4 '; line(s, 1, deg(MIX, 57), 'sing', 0, L1, choir, .85); line(s, 1, deg(MIX, 57), 'sing', 16, '-:.5 3:.5 5:.5 6:.5 5:1 3:1 -:4 -:.5 4:.5 5:.5 4:.5 2:1 0:1 -:4 4:1 4:.5 1:.5 4:1 5:1 3:1 3:.5 0:.5 3:1 5:1 2:1 1:.5 0:2.5 -:4', choir, .85)
def bend(b, txt):
    for w in txt.split():
        n, d = w.split(':'); d = float(d)
        if n != '-': m = sc(int(n.strip('~'))); s.play('lead', guitar, b, m, d, .9, drive=4.5, vib=.25 if d > .6 else 0, glide=[(0, -2), (.1, 0)] if '~' in n else ())
        b += d
bend(4, '2:.5 4:.5 5:.5 7:1 -:1.5'); bend(12, '7:.5 6:.5 5:.5 4:.5 ~2:1.5 -:.5'); bend(48, '~7:1.5 5:.5 4:1 2:1 4:.5 5:.5 4:.5 2:.5 0:2 ~7:1 7:.5 8:.5 9:1 7:1 6:.5 5:.5 4:.5 2:.5 0:2 3:.5 5:.5 7:1 ~8:1 7:1 5:.5 7:.5 5:.5 3:.5 5:2 4:.5 5:.5 7:.5 5:.5 ~4:2 2:.5 1:.5 0:.5 2:.5 0:2'); bend(80, '8:1 8:.5 6:.5 8:1 4:1 7:1 5:.5 3:.5 5:2 4:.5 5:.5 4:.5 2:.5 0:2 -:4')
s.mix(dict(gtr=-4), dict(sing=.3, lead=.3, snare=.22, tom=.2, gtr=.06), size=1.2)

# ================= Bhajan and Bells at 4 am =================
def dholak(s, a, bars, sa, fill=8):
    for b in range(bars): bols(s, a + b * 4, 'dha ge na ti na ke dhin na' if b % fill != fill - 1 else 'dha ge na te+te dha te+te dha te+te', .5, sa, .85); [s.put('manj', a + b * 4 + q, manjira(.9 if q % 2 == 0 else .5, q % 2 == 0)) for q in range(4)]; beat(s, 'manj2', a + b * 4, '..x...x...x...x.', .25, lambda v: manjira(v, 0), .8)
s = song('bells1', 88, 80, human=.009, title='Four O’Clock Bells', station='bells'); BH = [0, 2, 4, 7, 9]; sc = deg(BH, 62); up = deg(BH, 74); drone(s, 50, 4)
[s.put('bell', b, bell(m, v)) for b, m, v in ((0, 74, .9), (4, 74, .6), (8, 74, .9), (14, 81, .4), (32, 74, .6), (64, 74, .7), (72, 81, .4))]
line(s, 1, sc, 'reed', 4, '0:2 1:1 2:3 1:1 0:1 -1:1 0:3', reed, .7)
V1 = '2:1 2:.5 3:.5 2:1 1:1 0:1 1:1 2:2 '; V2 = '1:1 2:.5 1:.5 0:1 -1:1 0:3 -:1 '; H1 = '4:1 5:1 5:1.5 4:.5 3:1 4:1 3:.5 2:1.5 '; H2 = '3:1 2:.5 1:.5 2:1 1:1 0:3 -:1 '
line(s, 1, sc, 'reed', 16, V1 + V2 + V1 + V2 + H1 + H2 + H1 + H2, reed, .7); line(s, 1, sc, 'solo', 16, V1 + V2, choir, .9); line(s, 1, sc, 'crowd', 32, V1 + V2, choir, .75, vowel='o'); line(s, 1, deg(BH, 50), 'crowd', 32, V1 + V2, choir, .8)
line(s, 1, sc, 'solo', 48, H1 + H2, choir, .95); line(s, 1, sc, 'crowd', 64, H1 + H2, choir, .75, vowel='o'); line(s, 1, deg(BH, 50), 'crowd', 64, H1 + H2, choir, .8); breath(s, up, 'flute', 40, '-:4 2:1 1:.5 0:.5 -1:1 0:1', .6); breath(s, up, 'flute', 60, '-:1 0:.5 2:.5 4:2', .6)
dholak(s, 16, 16, 62); [s.put('clap', b, clap(.4)) for b in range(33, 48, 2)]; [s.put('clap', b, clap(.45)) for b in range(65, 80, 2)]
s.mix(dict(), dict(bell=.7, solo=.5, crowd=.7, reed=.35, manj=.4, clap=.45, flute=.6, tabla=.2), size=2.6)

s = song('bells2', 104, 90, human=.008, title='Lamp Before Dawn', station='bells'); KH = [0, 2, 4, 5, 7, 9, 10]; sc = deg(KH, 60); up = deg(KH, 72); drone(s, 48, 6)
A1 = '4:2 5:1 4:1.5 3:.5 2:1 3:2 2:1 4:3 '; A2 = '2:2 3:1 2:1.5 1:.5 0:1 1:1 2:1 1:1 0:3 '; B1 = '7:2 7:1 6:1.5 5:.5 4:1 5:2 6:1 5:1 4:2 '; B2 = '5:1 4:1 3:1 4:1.5 3:.5 2:1 1:1 2:1 1:1 0:2 -:1 '
line(s, 1, up, 'sant', 0, '4:.5 5:.5 4:.5 3:.5 2:1 1:.5 2:.5 1:.5 0:.5 -1:1 0:3', santoor, .6); [s.put('bell', b, bell(m, v)) for b, m, v in ((0, 72, .8), (6, 79, .5), (42, 72, .6), (78, 72, .6))]
line(s, 1, sc, 'reed', 12, A1 + A2 + '-:6 ' + B1 + B2, reed, .7); line(s, 1, sc, 'solo', 12, A1, choir, .9); line(s, 1, sc, 'crowd', 24, A2, choir, .75, vowel='o'); line(s, 1, deg(KH, 48), 'crowd', 24, A2, choir, .7)
line(s, 1, up, 'sant', 36, '0:.5 2:.5 4:.5 5:.5 6:.5 5:.5 4:.5 3:.5 2:.5 1:.5 0:1', santoor, .6); line(s, 1, sc, 'solo', 42, B1, choir, .95); line(s, 1, sc, 'crowd', 54, B2, choir, .75, vowel='o'); line(s, 1, deg(KH, 48), 'crowd', 54, B2, choir, .7)
breath(s, up, 'flute', 66, '4:2 5:1 4:1.5 3:.5 2:1 3:2 2:1 4:2 -:1', .8); line(s, 1, sc, 'crowd', 78, A2, choir, .75, vowel='o'); line(s, 1, deg(KH, 48), 'crowd', 78, A2, choir, .7); line(s, 1, sc, 'reed', 66, A1 + A2, reed, .65)
for b in range(12, 90, 6): bols(s, b, 'dha - dhin - na - dha - tin - na -' if b % 24 else 'dha ti dhin - na te+te dha - tin ge na te+te', .5, 60, .8); [s.put('manj', b + q, manjira(.9 if q % 3 == 0 else .45, q % 3 == 0)) for q in range(6)]
s.mix(dict(sant=-2), dict(bell=.7, solo=.5, crowd=.7, reed=.35, manj=.4, sant=.45, flute=.6, tabla=.2), size=2.6)

# ================= The score: one key (D), one speed (104), so layers can change over each other =================
# The theme of the game: D . F E D A | Bb . A G F E | ...
HD = deg(HM, 62); ND = deg(MIN, 62); BPM = 104
s = song('calm', BPM, 64, human=.01); D5, Bb5, Gm5, A5 = [38, 45, 53, 57], [34, 46, 53, 58], [43, 50, 55, 58], [33, 45, 52, 57]
[s.play('pad', pad, a, c, 8, .8) for a, c in zip(range(0, 64, 8), (D5, D5, Bb5, D5, Gm5, D5, A5, D5))]; [s.play('bass', bass, a + x, c[0], 3, v) for a, c in zip(range(0, 64, 8), (D5, D5, Bb5, D5, Gm5, D5, A5, D5)) for x, v in ((0, .55), (5.5, .3))]
line(s, 1, ND, 'veena', 8, '0:3 2:1 1:1.5 0:.5 -3:2 -:8 5:3 4:1 3:1.5 2:.5 1:2', veena, .7); line(s, 1, HD, 'veena', 48, '-:1 1:1 2:1 1:1 -1:3 -:1 0:5', veena, .7); breath(s, deg(MIN, 74), 'flute', 36, '-:1 0:1 2:1 3:3 2:1 1:1 0:3', .55); beat(s, 'ghatam', 0, ('o.....o. ..o..... ' * 16), .25, ghatam, .35)
s.mix(dict(pad=-5, bass=-10, ghatam=-14), dict(pad=.4, veena=.5, flute=.7, ghatam=.4), size=2.8, damp=2400)
s = song('sneak', BPM, 32, human=.007)
line(s, 1, deg(HM, 50), 'pz', 0, '0:.5 -:1 2:.5 -:1 1:.5 -:.5 0:.5 -:1 -1:.5 -:2 0:.5 -:1 2:.5 -:1 3:.5 -:.5 4:.5 -:1 3:.5 -:.5 1:.5 -1:1 ' + '0:.5 -:1 5:.5 -:1 4:.5 -:.5 3:.5 -:1 2:.5 -:2 1:.5 -:.5 2:.5 -:.5 1:.5 -:1 -1:.5 -1:.5 -:.5 0:.5 -:2', pluck, .95, bright=.4, dec0=.3); beat(s, 'tick', 0, 'x.o.x.ooo.x.x.o.' * 8, .25, lambda v: hat(v * .7), .7); beat(s, 'gh', 0, 'x......o ..x...o.' * 8, .25, lambda v: ghatam(v, 1), .4)
[s.play('low', reed, a, m, 6.5, .5, sharp=.7) for a, m in ((0, 38), (8, 38), (16, 34), (24, 33))]; [s.play('hi', strings, a, m, 7, .28, a=1.5, bright=.8, trem=6) for a, m in ((8, 81), (24, 80))]
s.mix(dict(), dict(pz=.4, tick=.3, gh=.4, low=.4, hi=.6), size=2.2)
s = song('tense', BPM, 32, human=.005)
for a in range(0, 32, 4): r = [38, 38, 34, 34, 38, 38, 31, 33][a // 4]; [s.play('bass', bass, a + x, r + 12 * (x == 2.75), .22, v) for x, v in ((0, 1), (.5, .6), (.75, .7), (1.5, .7), (2, .85), (2.5, .6), (2.75, .7), (3.5, .7))]; [s.play('tr', strings, a, m, 4, .4, a=.4, trem=6.93) for m in ([62, 65], [62, 65], [62, 65], [58, 62], [62, 65], [62, 69], [58, 67], [61, 64])[a // 4]]
beat(s, 'gh', 0, 'X..x..x.o.x.x.oo' * 8, .25, ghatam, .7); beat(s, 'kick', 0, 'X.........x.....' * 8, .25, kick); beat(s, 'sh', 0, 'xoxoxoxo' * 16, .25, shaker, .7); line(s, 1, HD, 'reed', 8, '0:3 2:1 1:1.5 0:.5 -1:2', reed, .5, sharp=1.4); line(s, 1, HD, 'reed', 24, '3:1.5 2:.5 1:2 -1:1.5 1:.5 -1:2', reed, .5, sharp=1.4)
s.mix(dict(reed=-3, bass=-1, gh=-4), dict(tr=.4, gh=.3, reed=.6, kick=.12), size=1.8)
s = song('chase', BPM, 32, human=.004)
for a in range(0, 32, 4):
    r = [38, 38, 41, 43, 38, 38, 34, 33][a // 4]; [s.play('bass', bass, a + i * .25, r + (12 if i % 8 in (3, 6) else 0), .22, .95 if i % 4 == 0 else .65) for i in range(16)]; bols(s, a, 'dha te te dha te te dha te dha te te dha te te na na', .25, 62, 1); beat(s, 'kick', a, 'X...X...X...X.x.', .25, kick); [s.put('snare', a + q, snare(.85)) for q in (1, 3)]; beat(s, 'hat', a, 'XoxoXoxoXoxoXoxo', .25, hat)
    ch = {38: [62, 65, 69], 41: [60, 65, 69], 43: [62, 67, 70], 34: [62, 65, 70], 33: [61, 64, 69]}[r]; [s.play('ost', strings, a + i * .25, ch[[0, 1, 2, 1][i % 4]], .22, .7 if i % 4 else 1, a=.012, bright=1.2) for i in range(16)]
for a, r in ((0, 50), (8, 53), (16, 50), (24, 46), (28, 45)): [s.play('brass', brass, a + x, m, d, .85) for x, d in ((0, .35), (.75, .3), (1.5, .8)) for m in (r, r + 7)]
line(s, 1, HD, 'brass2', 16, '^7:1.5 6:.5 7:1 8:1 ^9:1.5 8:.5 7:2 5:1.5 4:.5 3:1 2:1 ^1:2 -1:2', brass, .75); s.put('crash', 0, crash(.8)); [s.put('tom', 30 + i * .25, tom(50 - i, .8)) for i in range(8)]
s.mix(dict(tabla=-5, bass=-2), dict(ost=.25, brass=.3, brass2=.4, snare=.2, tabla=.12, tom=.25), size=1.5)
s = song('fight', BPM, 32, human=.004)
for a in range(0, 32, 4):
    r = [38, 38, 38, 41, 38, 38, 36, 37][a // 4]; [s.play('gtr', guitar, a + x, [r, r + 7], d, .95, mute=mu) for x, d, mu in ((0, .25, 1), (.25, .25, 1), (.5, .5, 0), (1.25, .25, 1), (1.5, .5, 0), (2, .25, 1), (2.25, .25, 1), (2.75, .75, 0), (3.5, .5, 0))]; [s.play('bass', bass, a + x, r, .24, .95) for x in (0, .25, .5, .75, 1.25, 1.5, 2, 2.25, 2.75, 3, 3.5)]
    beat(s, 'kick', a, 'X.x...x.X.x..x..', .25, kick); [s.put('snare', a + q, snare(1)) for q in (1, 3)]; beat(s, 'hat', a, 'X.x.X.x.X.x.X.x.', .25, hat); beat(s, 'ch', a, 'X..xX.x.X..xXxxx', .25, lambda v: chenda(v), .7); beat(s, 'chh', a, '.x.x..xx.x.x..xx', .25, lambda v: chenda(v, 1), .55)
line(s, 1, deg([0, 1, 4, 5, 7, 8, 10], 62), 'pipe', 8, '~4:1.5 5:.5 4:.5 3:.5 2:1 ~3:1 2:.5 1:.5 0:2', reed, .85, sharp=2); line(s, 1, deg([0, 1, 4, 5, 7, 8, 10], 62), 'pipe', 24, '7:1 6:.5 5:.5 ~4:2 5:.25 4:.25 3:.25 2:.25 1:.5 2:.5 0:1.5 -:.5', reed, .85, sharp=2)
s.put('crash', 0, crash()); s.put('crash', 16, crash(.7)); s.mix(dict(gtr=-1), dict(pipe=.45, snare=.2, ch=.2, chh=.2, gtr=.05), size=1.4)
s = song('boss', BPM, 32, human=.005); PH = deg([0, 1, 4, 5, 7, 8, 11], 62)
beat(s, 'ch', 0, 'X.....X.X.......X.....X.X.x.x.x.' * 4, .25, lambda v: chenda(v * 1.1)); beat(s, 'chh', 0, '..xx.x.x..xx.x.x..xx.x.xx.xxxxxx' * 4, .25, lambda v: chenda(v, 1), .6); beat(s, 'kick', 0, 'X.......X.......' * 8, .25, lambda v: kick(v, 38, .2)); beat(s, 'manj', 0, 'x...o...x...o...' * 8, .25, lambda v: manjira(v))
[s.play('low', choir, a, m, 3.7, .8, vowel='o') for a, l in zip(range(0, 32, 4), ((38, 50), (38, 50), (39, 51), (38, 50), (38, 50), (43, 55), (39, 51), (37, 49))) for m in l]; [s.play('bass', bass, a + x, r, 1.4, .9) for a, r in zip(range(0, 32, 4), (38, 38, 39, 38, 38, 31, 39, 37)) for x in (0, 1.5, 3)]
line(s, 1, PH, 'pipe', 0, '-:4 ~7:2 6:.5 5:.5 4:1 ~5:1.5 4:.5 3:.5 2:.5 1:1 ~2:1 1:.5 0:2.5 ' + '-:4 ~8:1 7:.5 6:.5 5:.5 4:1.5 ~5:.5 4:.5 3:.5 2:.5 1:2 ~-1:3 -:1', reed, 1, sharp=2); [s.put('bell', b, bell(50, .8)) for b in (0, 16)]; [s.play('brass', brass, a + 3 + x, m, .3, .9) for a in range(0, 32, 8) for x in (0, .5) for m in (50, 57)]
s.mix(dict(low=-3), dict(low=.6, pipe=.5, bell=.6, ch=.3, chh=.3, brass=.4), size=2.4)
s = song('win', 104, 14, human=.004, title='sting') # one shot
line(s, 1, deg(MAJ, 62), 'brass', 0, '^0:.5 2:.5 4:.5 7:1 6:.5 7:2.5', brass, .9); line(s, 1, deg(MAJ, 50), 'brass', 0, '0:.5 2:.5 4:.5 4:1 4:.5 4:2.5', brass, .8); line(s, 1, deg(MAJ, 74), 'sant', 3, '7:.25 6:.25 4:.25 2:.25 4:.25 2:.25 1:.25 0:1.5', santoor, .8); [s.play('pad', strings, 3, m, 4.5, .6, a=.05) for m in (50, 57, 62, 66, 69)]; bols(s, 0, 'dha - te te dha te te dha te te dha - dha', .25, 62, 1); s.put('kick', 3, kick()); s.put('crash', 3, crash(.7))
s.mix(dict(pad=-6, brass=0), dict(brass=.4, sant=.5, pad=.4, tabla=.2), size=2)
s = song('title', 88, 64, human=.008); hv = deg(HM, 74)
P = [D5, D5, Bb5, Gm5, A5, A5, D5, D5] * 2; [s.play('pad', pad, a, c, 4, .75) for a, c in zip(range(0, 64, 4), P)]
line(s, 1, deg(HM, 62), 'veena', 0, '0:1.5 -:.5 2:1 1:.5 0:.5 -3:2 -:2 ~5:1.5 4:.5 3:1 2:1 3:1.5 2:.5 1:2 1:1 2:1 1:1 -1:1 1:2 -:2 0:4 -:4', veena, .95)
line(s, 1, deg(HM, 74), 'str', 32, '0:1.5 -:.5 2:1 1:.5 0:.5 -3:3 -:1 5:1.5 4:.5 3:1 2:1 3:1.5 2:.5 1:2 1:1 2:1 1:1 -1:1 1:3 -:1 0:6 -:2', strings, .95, a=.08, bright=1.2, vib=.2); breath(s, hv, 'flute', 40, '7:3 5:1 7:2 5:2 4:4 3:2 4:2 4:5 -:3', .6)
for a, c in zip(range(16, 64, 4), P[4:]): [s.play('bass', bass, a + x, c[0], d, v) for x, d, v in ((0, 1.4, .8), (1.5, .4, .5), (2, 1.2, .7), (3.5, .4, .5))]; bols(s, a, 'dha - te te dha - na te tin - te te dhin ge na te', .25, 62, .7)
for a in range(32, 64, 4): beat(s, 'kick', a, 'X.....x.X.......', .25, kick); [s.put('snare', a + q, snare(.5)) for q in (1, 3)]; beat(s, 'hat', a, 'x.o.x.o.x.o.x.oo', .25, hat)
[s.put('bell', b, bell(62, .6)) for b in (0, 32)]; s.put('crash', 32, crash(.6)); s.mix(dict(pad=-8), dict(veena=.4, str=.5, flute=.6, tabla=.18, pad=.4, bell=.7), size=2.6)
