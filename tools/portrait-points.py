# Makes the splash portrait's dust (src/components/ui/portraitPoints.ts) from a photo.
# Usage, from a scratch folder holding the photo as src.jpg (needs Pillow):
#   python portrait-points.py        -> points.json (dark theme: grains where the light is)
#   python portrait-points.py ink    -> points-ink.json (light theme: ink where the shadows are)
# then paste big/small and bigInk/smallInk into portraitPoints.ts. SIL is the
# head-to-waist outline and CX/CY/R the disc, in the photo's pixels;
# both need redoing for a new photo. prev.png / ink.png preview the result.

import random, math, base64
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import sys
INK = len(sys.argv) > 1 and sys.argv[1] == 'ink'
random.seed(11)
src = Image.open('src.jpg').convert('RGB')
CX, CY, R, WR = 205, 300, 292, 1.06
SIL = [(157,95),(160,60),(175,35),(205,18),(240,13),(275,21),(298,40),(304,70),(297,100),(290,112),(288,140),(279,160),(271,184),(286,190),(320,214),(355,240),(376,270),(390,320),(396,380),(398,460),(396,560),(392,620),
       (14,620),(12,560),(14,460),(18,380),(24,320),(36,275),(60,245),(110,220),(150,196),(165,181),(172,160),(163,140),(158,112)]
mask = Image.new('L', src.size, 0); ImageDraw.Draw(mask).polygon(SIL, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(2))
box = (0, 0, 406, 620)
g = ImageOps.grayscale(src).crop(box); m = mask.crop(box)
g = ImageOps.autocontrast(g, cutoff=2, mask=m.point(lambda v: 255 if v > 128 else 0))
W, H = g.size
gp, mp = g.load(), m.load()
D = [[0.0]*W for _ in range(H)]
for y in range(H):
    ay = y + box[1]
    for x in range(W):
        mv = mp[x, y] / 255
        if mv < 0.01: continue
        ax = x + box[0]
        r = math.hypot(ax - CX, ay - CY) / R
        if r > 1: continue
        lum = gp[x, y] / 255
        if INK: lum = 1 - lum
        v = ((0.02 + 0.98 * lum ** 2.0) if INK else (0.03 + 0.97 * lum ** 1.9)) * (1 - 0.3 * max(0, min(1, (ay - 200) / 40)))
        if mv < 0.9: v = max(v, (1 - abs(mv - 0.5) / 0.4) * 0.45)
        v *= mv * min(1, (1 - r) / 0.1) * max(0, min(1, (600 - ay) / 70))
        D[y][x] = v
T = sum(map(sum, D))
def dither(n):
    k = math.sqrt(n / T)
    w, h = int(W * k), int(H * k)
    # box-average density onto the coarse grid
    img = Image.new('F', (W, H)); img.putdata([v for row in D for v in row])
    small = img.resize((w, h), Image.BOX); sp = small.load()
    E = [[sp[x, y] for x in range(w)] for y in range(h)]
    out = []
    for y in range(h):
        rng = range(w) if y % 2 == 0 else range(w - 1, -1, -1)
        dirn = 1 if y % 2 == 0 else -1
        for x in rng:
            old = E[y][x]; new = 1.0 if old >= 0.5 else 0.0; err = old - new
            if new: out.append(((x + 0.5 + random.uniform(-0.35, 0.35)) / k + box[0], (y + 0.5 + random.uniform(-0.35, 0.35)) / k + box[1]))
            for dx, dy, wgt in ((dirn, 0, 7/16), (-dirn, 1, 3/16), (0, 1, 5/16), (dirn, 1, 1/16)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and ny < h: E[ny][nx] += err * wgt
    random.shuffle(out)
    while len(out) < n: a = random.choice(out); out.append((a[0] + random.uniform(-1, 1) / k, a[1] + random.uniform(-1, 1) / k))
    return out[:n]
def world(pts):
    res = []
    for ax, ay in pts:
        wx = (ax - CX) / R * WR; wy = -(ay - CY) / R * WR
        mv = mask.getpixel((int(ax), int(ay))) / 255
        wz = 0.2 * mv * max(0, 1 - math.hypot(wx * 1.2, (wy - 0.55) * 0.8)) + random.gauss(0, 0.012)
        lx, ly = int(ax) - box[0], int(ay) - box[1]
        lum = gp[max(0, min(W - 1, lx)), max(0, min(H - 1, ly))] / 255
        if INK: lum = 1 - lum
        res.append((wx, wy, wz, 0.28 + 0.72 * lum ** 1.1))
    return res
def enc(pts):
    q = bytearray()
    for p in pts:
        for c in p[:3]: q += int(max(-127, min(127, round(c / 1.2 * 127)))).to_bytes(1, 'big', signed=True)
        q += int(round(p[3] * 127)).to_bytes(1, 'big', signed=True)
    return base64.b64encode(bytes(q)).decode()
big, small = world(dither(6500)), world(dither(3200))
open('points-ink.json' if INK else 'points.json', 'w').write('{"big":"%s","small":"%s"}' % (enc(big), enc(small)))
for pts, name in ((big, 'ink.png' if INK else 'prev.png'), (small, 'ink-m.png' if INK else 'prev-m.png')):
    S = 700; im = Image.new('RGB', (S, S), (245, 244, 240) if INK else (3, 19, 27)); dr = ImageDraw.Draw(im)
    for (x, y, z, t) in pts:
        px = S / 2 + x / 1.356 * S / 2; py = S / 2 - y / 1.356 * S / 2
        dr.ellipse((px - 1.2, py - 1.2, px + 1.2, py + 1.2), fill=(int(245 - (245 - 140) * t), int(244 - (244 - 40) * t), int(240 - (240 - 30) * t)) if INK else (int(241*t), int(220*t), int(200*t)))
    im.save(name)
print(len(big), len(small))
