"""Vẽ tranh sơn thuỷ nền: python landscape.py light|dark <rộng> <thư mục ra>
Núi là địa hình 3D thật (bản đồ độ cao) chiếu phối cảnh rồi tô mực chàm; tùng, thuyền vẽ tay bằng nét.
Ra hai tấm: back (trời, mặt trời, núi, nước) và front (vách đá + tùng, nền trong suốt) để trượt lệch nhau."""
import sys, numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
from PIL import Image, ImageDraw, ImageFilter
mode, W, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
H = W // 2; S = W / 2400; dark = mode == 'dark'
rng = np.random.default_rng(11)
hexc = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float) / 255
if dark:
    SKY, MIST, INK, MID, SUN, GLOW = map(hexc, ['#070C11', '#5C7C90', '#04090F', '#1F3C52', '#D9532F', '#E8A860'])
else:
    SKY, MIST, INK, MID, SUN, GLOW = map(hexc, ['#F3EEE3', '#F1ECDF', '#16304F', '#5784A0', '#D9532F', '#F3C98E'])
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))

def fbm(h, w, base, octs, seed, ridged=False, gain=.5):
    r = np.random.default_rng(seed); o = np.zeros((h, w)); a = 1; tot = 0
    for i in range(octs):
        gh, gw = max(3, int(base[0]*2**i)), max(3, int(base[1]*2**i))
        if gh > h or gw > w: break
        n = zoom(r.random((gh+3, gw+3)), (h/gh, w/gw), order=3 if i < 5 else 1)[:h, :w]
        if ridged: n = 1 - np.abs(2*n-1)*1.6
        o += a*n; tot += a; a *= gain
    return o/tot

# ── địa hình ── đỉnh núi: (x màn hình, y đỉnh, nửa bề rộng, độ xa)
HOR, F, CAM = .70, .5, .34
def terrain(peaks, x0, x1, z0, z1, n, seed, rough):
    nz, nx = n
    X, Z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz))
    k = (x1-x0)
    wx = (fbm(nz, nx, (3*(z1-z0), 3*k), 5, seed)-.5); wz = (fbm(nz, nx, (3*(z1-z0), 3*k), 5, seed+1)-.5)
    rid = fbm(nz, nx, (1.5*(z1-z0), 1.5*k), 7, seed+2, True, .52)
    hh = np.full((nz, nx), -.02)
    for sx, sy, sw, z in peaks:
        px = (sx-.5)*2*z*F*2; top = CAM + (HOR-sy)*z*F*2; w = sw*2.7*z*F*2
        r = np.hypot((X-px+wx*w*1.1)/w, (Z-z+wz*w*1.1)/(w*.8))
        hh = np.maximum(hh, top*(np.exp(-(r*1.15)**1.7)*1.12-.06)*(1-rough+rough*2*rid))
    return X, Z, hh

def render(peaks, x0, x1, z0, z1, n, seed, rough, steps):
    X, Z, hm = terrain(peaks, x0, x1, z0, z1, n, seed, rough)
    dz, dx = (z1-z0)/n[0], (x1-x0)/n[1]
    gz, gx = np.gradient(gaussian_filter(hm, 1.2), dz, dx)
    nrm = np.sqrt(1+gx**2+gz**2)
    lam = (-gx*.62 + gz*-.35 + .55)/nrm                     # nắng từ phía mặt trời, bên phải
    q = hm.shape[1]/(x1-x0)
    ao = np.clip((gaussian_filter(hm, .05*q)-hm)*9, -1, 1) + np.clip((gaussian_filter(hm, .014*q)-hm)*26, -1, 1)
    zs = np.linspace(z0, z1, steps); cols = (np.arange(W)+.5)/W
    xs = (cols[None]-.5)*2*zs[:, None]*F*2
    c = [(zs[:, None]-z0)/(z1-z0)*(n[0]-1)*np.ones_like(xs), (xs-x0)/(x1-x0)*(n[1]-1)]
    h = map_coordinates(hm, c, order=1, mode='nearest')
    y = (HOR - (h-CAM)/(zs[:, None]*F*2))*H
    ym = np.minimum.accumulate(y, 0)
    idx = np.empty((H, W), int); rows = np.arange(H)
    for i in range(W): idx[:, i] = np.searchsorted(-ym[:, i], -rows, side='left')
    hit = idx < steps; idx = np.minimum(idx, steps-1)
    pick = lambda m: map_coordinates(m, c, order=1, mode='nearest')[idx, np.arange(W)]
    return hit, zs[idx], h[idx, np.arange(W)], pick(lam), pick(ao)

yy, xx = np.mgrid[0:H, 0:W]; u, v = (xx+.5)/W, (yy+.5)/H
mix = lambda a, b, t: a*(1-t[..., None]) + b*t[..., None]
grain = fbm(H, W, (60, 120), 4, 5)
wash = fbm(H, W, (4, 8), 6, 6)
stroke = fbm(H, W, (26, 330), 4, 7)                         # nét dọc, như bút khô quệt theo sườn núi

# ── trời + mặt trời ──
img = np.ones((H, W, 3))*SKY
d = np.hypot((u-.765)*2, (v-.30))
img = mix(img, GLOW, (np.exp(-(d/.42)**2)*(.34 if dark else .42)))
if dark: img = mix(img, hexc('#1B3448'), ss(.05, .7, v)*.75*ss(-.1, .6, u+.25))
R = .128
sun = ss(R+.0016/S, R-.0016/S, d)
sc = mix(np.ones((H, W, 3))*SUN, GLOW, ss(-.15, .16, v-.30)*.45)*(0.95+.10*wash[..., None])
img = mix(img, np.clip(sc, 0, 1), sun*.97)

def paint(img, r, far, near, mist0, st, body):
    hit, z, h, lam, ao = r
    t = np.clip((z-near)/(far-near), 0, 1)                  # 0 gần, 1 xa
    ink = np.clip(.62-lam*.70+ao*.40+(stroke-.5)*st+(wash-.5)*.3+body*ss(.0, 1.1, h/z*2.4), 0, 1)
    ink = ss(.05, .95, ink)
    ink = .55*ink + .45*(np.floor(ink*5+grain*.7)/5)         # phân bậc như bản khắc gỗ
    hi = MIST if not dark else hexc('#54768A')
    col = mix(mix(np.ones(img.shape)*hi, MID, ss(0, .5, ink)), INK, ss(.50, 1, ink)*(1-t*.55))
    edge = np.zeros((H, W)); dzp = np.abs(np.diff(z, axis=0, prepend=z[:1]))   # viền bút ở sống núi
    top = np.zeros((H, W)); 
    lz = np.where(hit, z, far*1.4)
    jump = np.roll(lz, 2, 0)-lz
    edge = gaussian_filter((jump > .10*z).astype(float), .8*S)
    col = mix(col, INK, np.clip(edge*1.3, 0, .8)*(1-t*.75))
    fogc = MIST*(.42 if dark else 1.0) + (0 if not dark else SKY*.35)
    fogc = np.ones(img.shape)*fogc
    if not dark: fogc = mix(fogc, SKY, np.full((H, W), .6))
    fog = np.clip(t**.9*(.66 if dark else .60), 0, 1)
    low = np.exp(-np.maximum(h, 0)/mist0*(.75+wash*.9))
    fog = 1-(1-fog)*(1-np.clip(low*1.05, 0, 1))
    col = mix(col, fogc, fog)
    return hit, np.clip(col, 0, 1), low

# ── núi xa: nhiều lớp, đậm ở sống núi rồi tan xuống sương (lối bokashi của tranh khắc gỗ) ──
# mỗi lớp: đỉnh (x, y, nửa bề rộng), độ đậm 0..1, độ răng của sống núi, hạt giống
LAYERS = [
 ([(.10,.56,.16),(.30,.52,.15),(.47,.40,.13),(.60,.33,.10),(.70,.38,.10),(.86,.25,.12),(1.0,.30,.12)], .20, .010, 1),
 ([(.02,.58,.13),(.20,.60,.13),(.40,.52,.12),(.545,.44,.09),(.655,.42,.08),(.80,.40,.09),(.93,.31,.10),(1.03,.33,.10)], .38, .012, 2),
 ([(.12,.655,.12),(.31,.63,.12),(.475,.555,.08),(.60,.52,.08),(.715,.47,.08),(.86,.46,.08),(.985,.38,.09)], .58, .014, 3),
 ([(.42,.655,.07),(.535,.605,.06),(.655,.60,.06),(.93,.56,.08),(1.03,.47,.09)], .82, .015, 4)]
bump = lambda r: np.where(np.abs(r) < 1, np.maximum(1-np.abs(r), 0)**1.35*(1+.35*np.abs(r)), 0)
img2 = img
MIST2 = mix(np.ones((1, 1, 3))*SKY, MIST, np.full((1, 1), .5))[0, 0] if not dark else hexc('#2C4759')
for pk, dens, jag, sd in LAYERS:
    x = (np.arange(W)+.5)/W; nr = np.random.default_rng(40+sd)
    line = lambda n, seed: zoom(np.random.default_rng(seed).random(n+3), W/n, order=3)[:W]-.5
    xw = x+line(9, sd*7)*.035+line(28, sd*7+1)*.012
    hgt = np.zeros(W)
    for px, py, pw in pk: hgt = np.maximum(hgt, (HOR+.02-py)*bump((xw-px)/pw))
    k = hgt/(hgt.max()+1e-6)
    hgt = hgt*(1+line(22, sd*7+2)*.34+line(60, sd*7+3)*.16)+(line(150, sd*7+4)*1.1+line(420, sd*7+5)*.5)*jag*ss(0, .25, k)
    hgt = gaussian_filter(hgt, 1.1*S); ry = HOR+.02-np.maximum(hgt, 0)
    dd = v-ry[None]                                          # khoảng cách xuống dưới sống núi
    sh = gaussian_filter(np.gradient(hgt)*W, 10*S)           # sườn trái/phải
    q = [np.clip((u+dd*np.clip(sh, -3, 3)[None]*-.10)*W, 0, W-1), None]
    tex = fbm(H, W, (7, 60), 6, 60+sd, True, .55); fine = fbm(H, W, (18, 420), 3, 70+sd)
    rr, cc = np.clip(dd*H*.75, 0, H-1), q[0]
    tex = map_coordinates(tex, [rr, cc], order=1); fine = map_coordinates(fine, [rr, cc], order=1)
    depth = np.maximum(hgt, .02)[None]
    fade = np.exp(-np.maximum(dd, 0)/(depth*.62))
    ink = fade*(.72+.95*(.55-tex)+.55*(fine-.5)+.16*np.sign(-sh)[None]*0) + .30*np.exp(-np.maximum(dd, 0)/.006)
    ink = np.clip(ink, 0, 1); ink = .6*ink+.4*np.floor(ink*5+.5)/5
    deep = mix(np.ones((H, W, 3))*MID, INK, np.full((H, W), dens*.85)) if not dark else np.ones((H, W, 3))*(hexc('#5E8399')*(1-dens*.95)+hexc('#0B1A26')*dens*.95)
    lite = mix(img2, np.ones((H, W, 3))*MIST2, np.full((H, W), .55+.4*dens))
    col = mix(lite, deep, ink*(.52+.62*dens**.7) if not dark else np.clip(ink*(.55+.45*dens)+.10, 0, 1))
    a = ss(-.7/H, .7/H, dd)*np.clip((hgt*60)[None], 0, 1)*(1-ss(HOR-.03, HOR+.03, v))
    img2 = mix(img2, np.clip(col, 0, 1), a)
    n = fbm(H, W, (3, 5), 5, 30+sd)                          # sương giữa hai lớp
    c0 = HOR-.02-.055*(4-sd)
    img2 = mix(img2, MIST2 if dark else hexc('#F6F1E6'), np.exp(-((v-c0-(n-.5)*.14)/.045)**2)*(.45 if dark else .70)*ss(.3, .7, n+.15))
# mặt nước: giấy trắng, vài nét ngang, soi bóng mờ
base = (SKY if not dark else hexc('#0E1F2C'))
refl = img2[np.clip((2*(HOR+.015)*H-yy).astype(int), 0, H-1), xx]
refl = gaussian_filter(refl, (6*S, 14*S, 0))
wv = ss(HOR-.03, HOR+.05, v)
rip = fbm(H, W, (150, 7), 3, 9)
wc = mix(np.ones(img.shape)*base, refl, .55*(1-ss(.7, 1.0, v)))
wc = mix(wc, MID, ss(.60, .78, rip)*.34*ss(.70, .80, v))
sg = np.exp(-((u-.765)/.05)**2)*ss(.70, .74, v)*(1-ss(.8, .98, v))*ss(.5, .66, rip)
wc = mix(wc, SUN*.6+GLOW*.4, sg*.75)
img2 = mix(img2, wc, wv)
# sương vắt ngang
fogc = hexc('#F6F1E6') if not dark else hexc('#4C6A7C')
for cy, th, a, s0 in [(.50,.030,.55,31),(.60,.035,.75,32),(.69,.035,.85,33)]:
    n = fbm(H, W, (3, 5), 5, s0)
    band = np.exp(-((v-cy-(n-.5)*.16)/th)**2)*ss(.35, .65, n+.12)
    img2 = mix(img2, fogc, band*a*(.42 if dark else .8))
img2 *= (1+(rng.random((H, W, 1))-.5)*.022)
back = Image.fromarray((np.clip(img2, 0, 1)*255).astype('uint8'))

# ── vách đá gần ──
near = [(.735,.70,.10,1.5),(.83,.735,.085,1.45),(.655,.80,.075,1.4),(.925,.80,.075,1.42),(.775,.79,.12,1.3)]
r2 = render(near, -1.6, 1.8, 1.05, 1.9, (800, 2400), 57, .42, 1000)
hit2, col2, low2 = paint(img, r2, 4.5, 1.2, .035, .60, .10)
a2 = (hit2 & (r2[2] > -.01)).astype(float)*np.clip(1-low2*1.0, 0, 1)
a2 = gaussian_filter(a2, .6*S)*(1-ss(.93, .995, v+(wash-.5)*.08))
K = 2; pen = Image.new('RGBA', (W*K, H*K), (0, 0, 0, 0)); D = ImageDraw.Draw(pen)
rgb = lambda c, a=255: tuple(int(x*255) for x in np.clip(c, 0, 1))+(int(a),)
TR = hexc('#141A22') if not dark else hexc('#02060A')
LEAF = [hexc(x) for x in (['#14304A', '#1F4560', '#2F5F78', '#4A7F92'] if not dark else ['#03080D', '#0A1822', '#14303F', '#2C5264'])]
surf = np.where(a2.max(0) > .5, (a2 > .5).argmax(0), H)
def limb(p, w0, w1, col):
    p = np.array(p, float); t = np.linspace(0, 1, len(p)); tt = np.linspace(0, 1, 140)
    from scipy.interpolate import CubicSpline
    q = CubicSpline(t, p)(tt); w = w0+(w1-w0)*tt**.8
    for (x, y), ww in zip(q, w):
        j = 1+.18*rng.standard_normal(); rr = ww*j*K*S/2
        D.ellipse([x*K-rr, y*K-rr, x*K+rr, y*K+rr], fill=rgb(col))
    return q
def pad(cx, cy, rx, ry):                                      # một "đám mây" lá tùng: nghìn nét kim toả lên
    n = int(rx*ry/9/S/S)+60
    for tone in range(4):
        for _ in range(n):
            th = rng.uniform(0, 2*np.pi); rr = np.sqrt(rng.random())
            x = cx+np.cos(th)*rr*rx; yb = cy+np.sin(th)*rr*ry*(1 if np.sin(th) < 0 else .35)
            rel = (yb-(cy-ry))/(1.35*ry)
            if tone and rel > .85-.24*tone+rng.normal(0, .08): continue
            for ang in rng.normal(-np.pi/2, .75, 3):
                L = rng.uniform(5, 10)*S
                D.line([x*K, yb*K, (x+np.cos(ang)*L)*K, (yb+np.sin(ang)*L)*K], fill=rgb(LEAF[tone], 235), width=max(1, int(1.5*K*S)))
def pine(sx, size, lean, seed):
    global rng; rng = np.random.default_rng(seed)
    x0 = sx*W; y0 = surf[int(x0)]+8*S; s = size*S
    pts = [(x0, y0+14*S), (x0+lean*.10*s, y0-.22*s), (x0+lean*.42*s, y0-.44*s), (x0+lean*.30*s, y0-.68*s), (x0+lean*.62*s, y0-.92*s)]
    q = limb(pts, .085*s, .022*s, TR)
    br = [(.42, -lean, .46, .10), (.55, lean, .60, .02), (.70, -lean, .40, .10), (.80, lean, .38, .08), (.93, -lean, .22, .06)]
    pads = []
    for f, sd, ln, up in br:
        bx, by = q[int(f*139)]; sgn = np.sign(sd); e = (bx+sgn*ln*s, by-up*s)
        limb([(bx, by), (bx+sgn*ln*.4*s, by+.03*s), (bx+sgn*ln*.75*s, by-up*.4*s), e], .032*s, .010*s, TR)
        pads += [(e[0], e[1]-.02*s, ln*.52*s, .085*s), (bx+sgn*ln*.55*s, by-up*.5*s-.05*s, ln*.42*s, .07*s)]
    tx, ty = q[-1]; pads += [(tx, ty-.03*s, .27*s, .10*s), (tx-lean*.12*s, ty+.06*s, .22*s, .07*s)]
    for p in sorted(pads, key=lambda p: p[1]): pad(*p)
pine(.742, 330, -1, 3); pine(.846, 235, 1, 8); pine(.645, 120, -1, 5); pine(.905, 130, 1, 14); pine(.79, 120, -1, 21)
for _ in range(34):                                          # bụi cây bám vách
    x = rng.uniform(.60, .97)*W; y = surf[int(min(x, W-1))]
    if y < H*.93: pad(x, y+2*S, rng.uniform(10, 30)*S, rng.uniform(5, 11)*S)
pen = pen.resize((W, H), Image.LANCZOS)
rock = np.dstack([col2*(1+(grain[..., None]-.5)*.10), a2]); rock = Image.fromarray((np.clip(rock, 0, 1)*255).astype('uint8'), 'RGBA')
rock.alpha_composite(pen); front = rock

# ── thuyền buồm + chim, vẽ lên tấm sau ──
pen = Image.new('RGBA', (W*K, H*K), (0, 0, 0, 0)); D = ImageDraw.Draw(pen)
def boat(cx, cy, s, a=255):
    P = lambda pts: [((cx*W+x*s*S)*K, (cy*H+y*s*S)*K) for x, y in pts]
    c = rgb(INK if not dark else hexc('#02070B'), a); sail = rgb(hexc('#2B4A66') if not dark else hexc('#C9A46A'), a)
    D.polygon(P([(-46, -6), (-30, 3), (28, 3), (50, -10), (36, 13), (-32, 13)]), fill=c)
    D.line(P([(2, 3), (4, -88)]), fill=c, width=int(3*s*S*K))
    D.polygon(P([(6, -84), (34, -70), (40, -36), (32, -8), (5, -5)]), fill=sail)
    D.polygon(P([(1, -76), (-16, -58), (-22, -30), (-16, -7), (1, -5)]), fill=sail)
    for k in range(1, 6): D.line(P([(-19+abs(3-k)*1.5, -5-13*k), (38-abs(3-k)*2, -9-12*k)]), fill=c, width=max(1, int(1.6*s*S*K)))
    D.rectangle(P([(-26, -6), (-10, 4)])[0]+P([(-26, -6), (-10, 4)])[1], fill=c)
    for k in range(7): D.line(P([(-40+k*4, 18+k*5), (44-k*5, 18+k*5)]), fill=c[:3]+(int(70*(1-k/7)),), width=max(1, int(2.4*s*S*K)))
boat(.500, .815, .86); boat(.435, .748, .34, 170)
back = back.convert('RGBA'); back.alpha_composite(pen.resize((W, H), Image.LANCZOS)); back = back.convert('RGB')
back.save(f'{out}/{mode}-back.png'); front.save(f'{out}/{mode}-front.png')
c = back.convert('RGBA'); c.alpha_composite(front); c.convert('RGB').save(f'{out}/{mode}.png')
