"""Looks at the finished files, because nothing may be played aloud here: seams, clipping, balance, clashing notes, and one picture per piece."""
import sys, os, json, subprocess, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(H, '..', '..', 'src', 'snd'); TMP = os.path.join(H, 'tmp'); 
def spectrogram(y, sr, nperseg, noverlap): h = nperseg - noverlap; F = np.lib.stride_tricks.sliding_window_view(y, nperseg)[::h] * np.hanning(nperseg); return np.fft.rfftfreq(nperseg, 1 / sr), np.arange(len(F)) * h / sr, np.abs(np.fft.rfft(F, axis=1)).T ** 2
names = sys.argv[1:] or sorted(f[2:-4] for f in os.listdir(OUT) if f.startswith('m-')); NN = 'C C# D D# E F F# G G# A A# B'.split(); js = open(os.path.join(H, '..', '..', 'src', 'synth', 'songs.js'), encoding='utf-8').read() if os.path.exists(os.path.join(H, '..', '..', 'src', 'synth', 'songs.js')) else ''
rows = []
for n in names:
    radio = n[:-1] in ('raatri', 'disco', 'talkies', 'rock', 'bells'); sr = 16000 if radio else 24000; raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(OUT, f'm-{n}.mp3'), '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True).stdout; y = np.frombuffer(raw, '<i2') / 32768; src = np.load(os.path.join(TMP, n + '.npy')); L = len(src) / 32000; k = int(.12 * sr); m = int(L * sr)
    seam = 0
    if n != 'win': a, b = y[k - 300:k + 300], y[k + m - 300:k + m + 300]; seam = 20 * np.log10(np.sqrt(((a - b) ** 2).mean()) / (np.sqrt((y ** 2).mean()) + 1e-9) + 1e-9)
    f, t, P = spectrogram(y, sr, nperseg=1024, noverlap=512); E = P.sum(1); B = [E[(f >= a) & (f < b)].sum() / E.sum() * 100 for a, b in ((0, 150), (150, 500), (500, 2000), (2000, 5000), (5000, 12000))]
    r = [np.sqrt((y[i:i + sr * 2] ** 2).mean()) for i in range(0, len(y) - sr * 2, sr * 2)]
    N = json.load(open(os.path.join(TMP, n + '.json'))); ev = [(b, b + d, p, bus) for b, bus, (ms, d) in N for p in (ms if isinstance(ms, list) else [ms])]; bad = {}
    for i, (a0, a1, p, u) in enumerate(ev):
        for (b0, b1, q, w) in ev[i + 1:]:
            o = min(a1, b1) - max(a0, b0)
            if o > .45 and u != w and min(a1 - a0, b1 - b0) >= .5 and int(abs(p - q)) % 12 in (1, 11) and p > 48 and q > 48: x = f'{u}/{w} {NN[int(p) % 12]}-{NN[int(q) % 12]}'; bad.setdefault(x, [0, []]); bad[x][0] += o; bad[x][1].append(round(max(a0, b0), 1))
    pcs = sorted({int(p) % 12 for *_, p, _ in ev}); print(f'{n:9} {len(y) / sr:5.1f}s peak {np.abs(y).max():.2f} clip {(np.abs(y) > .985).sum()} seam {seam:.0f} dB  bands <150:{B[0]:.0f} <500:{B[1]:.0f} <2k:{B[2]:.0f} <5k:{B[3]:.0f} >5k:{B[4]:.1f}  swell {min(r) / max(r):.2f}  notes {" ".join(NN[p] for p in pcs)}')
    for x, (o, w) in sorted(bad.items(), key=lambda z: -z[1][0])[:5]: print('     rubs', x, f'{o:.1f} beats at', w[:8])
    Z = 10 * np.log10(P[:, :] + 1e-10); Z = np.clip((Z - Z.max() + 70) / 70, 0, 1)[: int(len(f) * .9)]; from PIL import Image; im = Image.fromarray((Z[::-1] * 255).astype('u1')).resize((620, 150)); rows.append((n, im))
from PIL import Image, ImageDraw
W = Image.new('L', (1250, 170 * ((len(rows) + 1) // 2)))
for i, (n, im) in enumerate(rows): W.paste(im, (i % 2 * 630, i // 2 * 170 + 16)); ImageDraw.Draw(W).text((i % 2 * 630 + 4, i // 2 * 170 + 2), n, fill=255)
W.save(os.path.join(TMP, 'sheet.png'))
