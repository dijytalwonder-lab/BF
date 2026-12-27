"""Draws the launcher icon and splash: the haunt eye in the rain. Usage: python scripts/make-icons.py (needs Pillow)."""
import math, os, random
from PIL import Image, ImageDraw, ImageFilter
RES = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'android', 'app', 'src', 'main', 'res')
BG = (11, 21, 27, 255)

def eye(n, k=0.8):
    S = 1024; out = Image.new('RGBA', (S, S), (0, 0, 0, 0)); c = S / 2; w = S / 2 * k
    lid = [(c + w * math.cos(math.pi * t / 60) * -1, c - w * 0.62 * math.sin(math.pi * t / 60) ** 1.15) for t in range(61)]
    low = [(c + w * math.cos(math.pi * t / 60), c + w * 0.5 * math.sin(math.pi * t / 60) ** 1.15) for t in range(61)]
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([c - w * .75, c - w * .7, c + w * .75, c + w * .7], fill=(255, 42, 24, 120)); out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(70)))
    d = ImageDraw.Draw(out); d.polygon(lid + low, fill=(228, 230, 223, 255)); r = w * 0.44
    m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).polygon(lid + low, fill=255); iris = Image.new('RGBA', (S, S), (0, 0, 0, 0)); q = ImageDraw.Draw(iris)
    q.ellipse([c - r, c - r, c + r, c + r], fill=(150, 14, 8, 255)); q.ellipse([c - r * .84, c - r * .84, c + r * .84, c + r * .84], fill=(255, 52, 26, 255))
    for i in range(44):
        a = i / 44 * math.tau; q.line([c + math.cos(a) * r * .4, c + math.sin(a) * r * .4, c + math.cos(a) * r * .84, c + math.sin(a) * r * .84], fill=(176, 20, 10, 255), width=5)
    q.polygon([(c, c - r * .74), (c + r * .2, c), (c, c + r * .74), (c - r * .2, c)], fill=(5, 6, 8, 255)); q.ellipse([c + r * .22, c - r * .52, c + r * .46, c - r * .28], fill=(255, 235, 220, 255))
    out.paste(iris, (0, 0), Image.composite(iris.getchannel('A'), Image.new('L', (S, S), 0), m)); d = ImageDraw.Draw(out)
    d.line(lid, fill=(5, 8, 10, 255), width=46, joint='curve'); d.line(low, fill=(5, 8, 10, 255), width=20, joint='curve')
    return out.resize((n, n), Image.LANCZOS)

def ground(w, h, seed=4):
    img = Image.new('RGBA', (w, h), BG); d = ImageDraw.Draw(img); R = random.Random(seed)
    for y in range(h):
        k = 1 - abs(y / h - .5) * 1.6; d.line([0, y, w, y], fill=(int(9 + 16 * k), int(17 + 30 * k), int(22 + 38 * k), 255))
    u = max(1, min(w, h) // 160)
    for _ in range(70):
        x, y, l = R.random() * w, R.random() * h, (0.05 + R.random() * .09) * min(w, h); d.line([x, y, x + l * .1, y + l], fill=(96, 130, 145, 255), width=u)
    return img

def square(n):
    b = ground(512, 512); b.alpha_composite(eye(470, .9), (21, 21)); return b.resize((n, n), Image.LANCZOS)

for f, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    d = os.path.join(RES, 'mipmap-' + f); s = square(px); s.save(os.path.join(d, 'ic_launcher.png')); m = Image.new('L', (px * 4, px * 4), 0); ImageDraw.Draw(m).ellipse([0, 0, px * 4 - 1, px * 4 - 1], fill=255)
    o = Image.new('RGBA', (px, px), (0, 0, 0, 0)); o.paste(s, (0, 0), m.resize((px, px), Image.LANCZOS)); o.save(os.path.join(d, 'ic_launcher_round.png'))
    n = px * 108 // 48; a = Image.new('RGBA', (n, n), (0, 0, 0, 0)); e = int(n * .62); a.alpha_composite(eye(e, .9), ((n - e) // 2, (n - e) // 2)); a.save(os.path.join(d, 'ic_launcher_foreground.png'))
p = os.path.join(RES, 'drawable', 'splash.png'); w, h = Image.open(p).size; s = ground(w, h); e = int(min(w, h) * .5); s.alpha_composite(eye(e, .9), ((w - e) // 2, (h - e) // 2)); s.convert('RGB').save(p)
square(512).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon-512.png'))
