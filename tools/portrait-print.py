# The portrait for the CV's folder, step 1 of 2: cuts him out of the photo. Step 2
# is portrait-print.mjs, which draws his outline and picks the dots. Run both
# beside the photo (src.jpg, 406 x 654, the one portrait-points.py uses); this
# one needs Pillow:
#   python portrait-print.py && node portrait-print.mjs ../src/components/ui
# SIL is the outline of head, shoulders and arms in the photo's pixels and has to
# be drawn again for a new photo.

import base64, json
from PIL import Image, ImageDraw, ImageFilter
W, H = 406, 604
photo = Image.open('src.jpg').convert('RGB').crop((0, 0, W, H))
SIL = [(159,97),(156,78),(158,56),(166,38),(180,24),(200,17),(222,14),(244,13),(268,19),(290,30),(304,46),(306,66),(299,82),(289,97),(286,112),(284,124),(281,140),(275,158),(267,174),(260,184),(264,192),(272,201),(281,209),(292,216),(304,221),(316,227),(331,236),(345,248),(361,267),(374,293),(384,333),(393,373),(398,410),(399,470),(396,525),(392,560),(388,620),
       (12,620),(9,560),(12,510),(17,440),(18,400),(24,350),(34,300),(48,260),(66,238),(100,220),(134,205),(150,186),(163,177),(174,175),(180,170),(178,160),(174,147),(163,138),(160,124)]

# ---- Cut out: a rough outline, then colour decides along it, then a smooth edge
k = 4
big = Image.new('L', (W*k, H*k), 0); ImageDraw.Draw(big).polygon([(x*k, y*k) for x, y in SIL], fill=255)
base = big.resize((W, H), Image.LANCZOS).point(lambda v: 255 if v > 127 else 0)
B = 11  # how wide a band along the outline colour decides in
inner = base.filter(ImageFilter.MinFilter(B)); outer = base.filter(ImageFilter.MaxFilter(B))
px, ip, op, bp = photo.load(), inner.load(), outer.load(), base.load()
R = 15; cut = Image.new('F', (W, H)); cp = cut.load()
def lab(c):  # roughly even steps to the eye
    r, g, b = c; y = .3*r+.59*g+.11*b; return (y, (r-y)*1.1, (b-y)*1.1)
L = [[lab(px[x, y]) for x in range(W)] for y in range(H)]
for y in range(H):
    for x in range(W):
        if ip[x, y]: cp[x, y] = 1.0; continue
        if not op[x, y]: continue
        c = L[y][x]; f = []; b = []
        for yy in range(max(y-R, 0), min(y+R+1, H), 2):
            for xx in range(max(x-R, 0), min(x+R+1, W), 2):
                i, o = ip[xx, yy], op[xx, yy]
                if o and not i: continue
                q = L[yy][xx]; d = (c[0]-q[0])**2+(c[1]-q[1])**2+(c[2]-q[2])**2 + ((xx-x)**2+(yy-y)**2)*.6
                (f if i else b).append(d)
        f.sort(); b.sort(); n = 5
        df = sum(f[:n])/max(1, len(f[:n])) if f else 1e9; db = sum(b[:n])/max(1, len(b[:n])) if b else 1e9
        a = db/(df+db+1e-6); prior = .62 if bp[x, y] else .38
        cp[x, y] = a*prior/(a*prior+(1-a)*(1-prior))
mask = cut.point(lambda v: v*255).convert('L').filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.1)).point(lambda v: max(0, min(255, int((v-96)*255/88)))).load()

# ---- For step 2: a byte a pixel, how much of it is him
cut = bytes(int(mask[x, y]) for y in range(H) for x in range(W))
json.dump({'width': W, 'height': H, 'cut': base64.b64encode(cut).decode()}, open('portrait-maps.json', 'w'))
print('portrait-maps.json written; now: node portrait-print.mjs')
