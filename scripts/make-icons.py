# App icons and splash from a picture taken in the game (tests/icon.cjs writes tests/shots/icon.png).
from PIL import Image, ImageDraw, ImageEnhance
import os
R = os.path.join(os.path.dirname(__file__), '..'); res = os.path.join(R, 'android/app/src/main/res')
a = Image.open(os.path.join(R, 'tests/shots/icon.png')).convert('RGB').crop((150, 150, 950, 950)).resize((1024, 1024), Image.LANCZOS)
a = ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(a).enhance(1.7)).enhance(1.15)).enhance(1.35)
a.resize((512, 512), Image.LANCZOS).save(os.path.join(R, 'scripts/icon-512.png'))
wide = Image.open(os.path.join(R, 'tests/shots/icon.png')).convert('RGB'); wide = ImageEnhance.Color(ImageEnhance.Contrast(ImageEnhance.Brightness(wide).enhance(1.7)).enhance(1.15)).enhance(1.35)
for n, s in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
    d = os.path.join(res, 'mipmap-' + n); q = a.resize((s * 4, s * 4), Image.LANCZOS)
    for name, r in (('ic_launcher', s * 4 // 6), ('ic_launcher_round', s * 2)):
        m = Image.new('L', q.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), r, fill=255); o = q.convert('RGBA'); o.putalpha(m); o.resize((s, s), Image.LANCZOS).save(os.path.join(d, name + '.png'))
    wide.resize((s * 9 // 4,) * 2, Image.LANCZOS).save(os.path.join(d, 'ic_launcher_foreground.png'))
p = os.path.join(res, 'drawable/splash.png'); w, h = Image.open(p).size; k = max(w, h); f = wide.resize((k, k), Image.LANCZOS).crop(((k - w) // 2, (k - h) // 2, (k - w) // 2 + w, (k - h) // 2 + h)); ImageEnhance.Brightness(f).enhance(0.5).save(p)
