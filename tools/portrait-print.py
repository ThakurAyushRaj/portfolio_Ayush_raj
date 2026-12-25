# Makes src/components/ui/portraitPrint.ts, the photo as it is printed: in dots,
# the larger the darker (the loading screen, and the CV's folder). Run it beside
# the photo (src.jpg, 406 x 654, the one portrait-points.py uses); needs Pillow.
# SIL is the outline of head, shoulders and arms in the photo's pixels and has to
# be drawn again for a new photo, like NECK, which keeps the beard out of the shirt.

import math
from PIL import Image, ImageDraw, ImageFilter
PITCH = 4.8  # from one dot to the next, in the photo's pixels
W, H = 406, 604
photo = Image.open('src.jpg').convert('RGB').crop((0, 0, W, H))
SIL = [(159,97),(156,78),(158,56),(166,38),(180,24),(200,17),(222,14),(244,13),(268,19),(290,30),(304,46),(306,66),(299,82),(289,97),(286,112),(284,124),(281,140),(275,158),(267,174),(260,184),(264,192),(272,201),(281,209),(292,216),(304,221),(316,227),(331,236),(345,248),(361,267),(374,293),(384,333),(393,373),(398,410),(399,470),(396,525),(392,560),(388,620),
       (12,620),(9,560),(12,510),(17,440),(18,400),(24,350),(34,300),(48,260),(66,238),(100,220),(134,205),(150,186),(163,177),(174,175),(180,170),(178,160),(174,147),(163,138),(160,124)]
NECK = [(160,0),(306,0),(290,150),(262,180),(251,189),(247,200),(236,214),(205,220),(182,210),(172,190),(170,176)]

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

# ---- Tone: a little more local contrast, most of all in the face
g = photo.convert('L'); gp = g.load()
soft, fine = g.filter(ImageFilter.GaussianBlur(12)).load(), g.filter(ImageFilter.GaussianBlur(3)).load()
neck = Image.new('L', (W, H), 255); ImageDraw.Draw(neck).polygon(NECK, fill=0); np = neck.load()
def light(x, y): return max(0, min(255, gp[x, y] + (gp[x, y]-soft[x, y])*.25 + (gp[x, y]-fine[x, y])*(.9 if y < 215 else 0)))
def shirt(x, y):
    if y <= 176 or not np[x, y]: return 0
    r, gr, b = px[x, y]; return max(0, min(1, (b-r+4)/16)) * max(0, min(1, (.3*r+.59*gr+.11*b-38)/26))

# ---- Dots: in rows, every other one half a step along
STEP = PITCH * math.sqrt(3) / 2
COLS, ROWS = int(W / PITCH) + 1, int(H / STEP)
dots = {}
for j in range(ROWS):
    cy = (j+.5)*STEP
    for i in range(COLS):
        cx = (i+.5+(j % 2)*.5)*PITCH; s = a = w = n = 0; r = PITCH/2
        for y in range(max(0, int(cy-r)), min(H, int(cy+r)+1)):
            for x in range(max(0, int(cx-r)), min(W, int(cx+r)+1)):
                if math.hypot(x+.5-cx, y+.5-cy) > r+.3: continue
                q = mask[x, y]/255; n += 1; a += q; s += light(x, y)*q; w += shirt(x, y)*q
        if n and a/n > .5: dots[i, j] = [max(0, min(31, round((s/a/255-.04)/.88*31))), w/a > .45]
def near(i, j):
    o = j % 2; return [q for q in ((i-1, j), (i+1, j), (i-1+o, j-1), (i+o, j-1), (i-1+o, j+1), (i+o, j+1)) if q in dots]
# small patches of the other colour (a fold, a button) belong to what is round them
for red in (False, True):
    seen = set()
    for at in dots:
        if at in seen or dots[at][1] != red: continue
        patch, todo = [], [at]; seen.add(at)
        while todo:
            q = todo.pop(); patch.append(q)
            for o in near(*q):
                if o not in seen and dots[o][1] == red: seen.add(o); todo.append(o)
        if len(patch) < 60:
            for q in patch: dots[q][1] = not red

CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
cells = ''.join(CODE[dots[i, j][0] + 32*dots[i, j][1]] if (i, j) in dots else '.' for j in range(ROWS) for i in range(COLS))
open('portraitPrint.ts', 'w', newline='\n').write(f'''// Ayush's photo as it is printed, in dots (tools/portrait-print.py; read by
// lib/photoPrint.ts): row by row, every other row half a step along. A letter is
// a dot, by how light the photo is there (A to f, 0 to 31), and in the shirt 32
// further on; a full stop is none.
export const PORTRAIT_PRINT = {{
  /** Dots in a row. */
  cols: {COLS},
  /** From one dot to the next, in the photo's pixels. */
  pitch: {PITCH},
  letters: '{CODE}',
  cells:
    '{cells}',
}};
''')
print(len(dots), 'dots,', len(cells), 'letters')
