"""Renders all music: python -I -X utf8 art/music/make.py [names]  Writes src/snd/m-*.mp3, src/synth/songs.js and a report. Plays nothing aloud."""
import sys, os, json, subprocess
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
if sys.argv[1:]: os.environ['ONLY'] = ','.join(sys.argv[1:])
from pieces import *
def resample(z, up, down): n = len(z) // down * down; Z = np.fft.rfft(z[:n]); m = n * up // down; Z = Z[:m // 2 + 1] if m < n else Z; return np.fft.irfft(Z, m) * m / n
def slide(e, w, f): # running maximum or mean over w samples
    if f == 'max': b = np.lib.stride_tricks.sliding_window_view(np.pad(e, (w // 2, w - 1 - w // 2), 'edge'), w)[:, ::max(1, w // 32)]; return b.max(1)
    c = np.cumsum(np.pad(e, (w // 2 + 1, w - 1 - w // 2), 'edge')); return (c[w:] - c[:-w]) / w
OUT = os.path.join(H, '..', '..', 'src', 'snd'); TMP = os.path.join(H, 'tmp'); os.makedirs(TMP, exist_ok=True)
def loud(y):
    """rough loudness in LUFS: K weighting by two filters, quiet parts left out"""
    z = filt(filt(y, 'high', 60), 'high', 1500, 1) * .55 + filt(y, 'high', 60) * .8; k = int(.4 * SR); p = np.array([(z[i:i + k] ** 2).mean() for i in range(0, len(z) - k, k // 4)]); q = p[p > 1e-7]; q = q[q > q.mean() * .1]; return -0.69 + 10 * np.log10(q.mean())
def level(y, t, lim=.84):
    y = y * 10 ** ((t - loud(y)) / 20)
    for _ in range(2): # a slow-release peak limiter that also works across the seam
        e = np.abs(np.r_[y, y, y]); w = int(.004 * SR); g = np.minimum(1, lim / np.maximum(1e-6, slide(e, w * 2 + 1, 'max'))); g = slide(np.minimum(g, slide(g, w * 12, 'mean')), w, 'mean'); y = y * g[len(y):2 * len(y)]
    return np.clip(y, -.95, .95)
def am(y):
    """a small wooden radio: no deep bass, no air, a bit of warmth and hiss"""
    z = np.r_[y, y]; z = filt(filt(z, 'high', 95), 'low', 6800, 3); z = z + .35 * filt(z, 'band', [700, 2600], 1); z = z / np.abs(z).max(); z = np.tanh(1.7 * z + .06) - np.tanh(.06); return z[len(y):]
if __name__ == '__main__':
    only = sys.argv[1:]; META = {}; total = 0
    for s in S:
        if only and s.name not in only: continue
        radio = bool(s.station); y = level(am(s.out) if radio else s.out, -16.5 if radio else -18); L = s.n / SR; pre = 0 if s.name == 'win' else .12; k = int(pre * SR); z = y if not pre else np.r_[y[-k:], y, y[:2 * k]] # the loop is cut inside this overlap, so the coder's own silence never shows
        if s.name == 'win': z = z * env(len(z), .001, .8)
        rate = 16000 if radio else 24000; z = np.clip(resample(z, 1, 2) if radio else resample(z, 3, 4), -.98, .98); w = os.path.join(TMP, s.name + '.wav'); import wave; f = wave.open(w, 'wb'); f.setparams((1, 2, rate, 0, 'NONE', '')); f.writeframes((z * 32767).astype('<i2').tobytes()); f.close()
        o = os.path.join(OUT, f'm-{s.name}.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-c:a', 'libmp3lame', '-b:a', '32k' if s.name in ('calm', 'title') else '24k', o], check=True); b = os.path.getsize(o); total += b
        META[s.name] = dict(len=round(L, 5), t=s.title, s=s.station, rate=rate); np.save(os.path.join(TMP, s.name + '.npy'), y.astype('f4')); json.dump([(b, k, m) for b, k, m in s.notes], open(os.path.join(TMP, s.name + '.json'), 'w'))
        print(f'{s.name:9} {L:5.1f}s {b / 1024:5.0f} KB  peak {np.abs(y).max():.2f}  loud {loud(y):.1f}  crest {20 * np.log10(np.abs(y).max() / np.sqrt((y ** 2).mean())):.1f} dB')
    print('total', total // 1024, 'KB')
    if not only or 'all' in only: # python make.py all: only writes the list; the lengths come from the bars
        META = {s.name: dict(len=round(s.n / SR, 5), t=s.title, s=s.station, rate=16000 if s.station else 24000) for s in S}
        with open(os.path.join(OUT, '..', 'synth', 'songs.js'), 'w', encoding='utf-8', newline='\n') as f:
            f.write('// Made by art/music/make.py. All pieces are written for this game. len = seconds of one round; the file holds a little more at both ends, so the loop has no seam.\n' + ''.join(f"import {n} from '../snd/m-{n}.mp3';\n" for n in META)); f.write('export const SONGS = {\n' + ''.join(f"  {n}: {{ data: {n}, len: {m['len']}, rate: {m['rate']}, t: {json.dumps(m['t'], ensure_ascii=False)}, s: '{m['s']}' }},\n" for n, m in META.items()) + '};\n')
