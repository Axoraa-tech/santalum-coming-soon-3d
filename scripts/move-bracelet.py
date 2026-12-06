"""Move the hero photo's sandalwood bracelet from the powder up onto the sticks.

Input:  assets/hero-src/contents.webp          (the original cut-out, left untouched)
Output: assets/hero-src/contents-moved.webp    (read by scripts/bake-hero.py)
Run:    python3 scripts/move-bracelet.py && python3 scripts/bake-hero.py
Needs:  numpy, Pillow, opencv-contrib-python-headless

The bracelet's own pixels are reused, so it keeps the photo's look:
1. each bead (marked by hand below), the gold beads and the tassel are cut out;
2. the spot they leave is rebuilt: powder by shift-map inpainting, and where a stick ran under the
   beads, the stick's grain is carried along its length so it stays whole;
3. the bracelet is turned to follow the sticks, set on top of them, and given contact shadows.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "hero-src"

# Bead centres and radii in photo px (2048 x 1144 frame), read off a 2x zoom.
_DISP = [(235, 160, 40), (305, 130, 38), (352, 110, 13), (400, 112, 40), (487, 112, 40), (568, 125, 40),
         (645, 150, 40), (705, 185, 37), (755, 232, 40), (783, 292, 40), (780, 352, 40), (745, 412, 40),
         (670, 470, 40), (628, 490, 15), (575, 505, 34), (527, 512, 13), (460, 522, 42), (345, 515, 42),
         (250, 488, 42), (168, 428, 40), (118, 362, 40), (110, 300, 40), (127, 243, 38), (172, 197, 38)]
BEADS = [(780 + x / 2, 380 + y / 2, r / 2) for x, y, r in _DISP]
TASSEL = np.array([(1103, 636), (1126, 630), (1182, 674), (1198, 700), (1202, 738), (1166, 744), (1145, 702)], np.int32)

# Where it goes: centre, scale and turn (degrees, counter-clockwise) to lie along the top stick.
OLD_C = (1003.0, 541.0)
NEW_C = (932.0, 392.0)
SCALE = 0.76
TURN = 9.0

im = np.asarray(Image.open(SRC / "contents.webp").convert("RGBA")).astype(np.float32) / 255
rgb, alpha = im[..., :3].copy(), im[..., 3].copy()
H, W = alpha.shape

# ---------------------------------------------------------------- 1. cut the bracelet out
cut = np.zeros((H, W), np.float32)
for x, y, r in BEADS:
    cv2.circle(cut, (int(round(x * 4)), int(round(y * 4))), int(round((r * 1.04) * 4)), 1.0, -1, cv2.LINE_AA, shift=2)
# the tassel: only its red silk inside the outline, not the powder around it
tas_poly = np.zeros((H, W), np.uint8)
cv2.fillPoly(tas_poly, [TASSEL], 1)
hsv = cv2.cvtColor((rgb * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
silk = (hsv[..., 0] < 15) & (hsv[..., 1] > 90)
silk = cv2.morphologyEx((silk & (tas_poly > 0)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
cut = np.maximum(cut, cv2.GaussianBlur(silk.astype(np.float32), (0, 0), 0.8))
# the short gold cord between the guru bead and the tassel
cv2.line(cut, (1086, 630), (1112, 642), 1.0, 7, cv2.LINE_AA)
cut = np.clip(cut, 0, 1)

# ---------------------------------------------------------------- 2. fill the spot it leaves
hole = (cv2.dilate((cut > 0.02).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0)
hole |= cv2.dilate(tas_poly, np.ones((5, 5), np.uint8)) > 0
# the flat shadowed ledge that sat inside the ring reads as a smear once the ring is gone
ledge = np.zeros((H, W), np.uint8)
cv2.fillPoly(ledge, [np.array([(975, 592), (1060, 585), (1100, 600), (1095, 618), (985, 618)], np.int32)], 1)
hole |= ledge > 0
# small see-through gaps the old beads used to hide (not the real gap beside the bottle)
_yy, _xx = np.mgrid[0:H, 0:W]
near_old = ((_xx - 1003) / 215) ** 2 + ((_yy - 541) / 150) ** 2 <= 1
hole |= near_old & (alpha < 0.9) & (_xx < 1180)
mask = hole.astype(np.uint8) * 255

POWDER = np.array([0.72, 0.52, 0.25], np.float32)
base = np.where(alpha[..., None] > 0.5, rgb, POWDER)
u8 = cv2.cvtColor((np.clip(base, 0, 1) * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGB2BGR)
cx0, cy0, cx1, cy1 = 560, 250, 1240, 860
out = np.zeros_like(u8[cy0:cy1, cx0:cx1])
cv2.xphoto.inpaint(u8[cy0:cy1, cx0:cx1].copy(), 255 - mask[cy0:cy1, cx0:cx1], out, cv2.xphoto.INPAINT_SHIFTMAP)
filled = base.copy()
filled[cy0:cy1, cx0:cx1] = cv2.cvtColor(out, cv2.COLOR_BGR2RGB).astype(np.float32) / 255

# inside the sticks, carry the grain along the stick's length from clean wood on either side
wood_poly = np.array([[700, 330], [1150, 330], [1150, 430], [1020, 492], [865, 567], [815, 640], [700, 640]], np.int32)
wood = np.zeros((H, W), np.uint8)
cv2.fillPoly(wood, [wood_poly], 1)
wood = wood.astype(bool)
src_ok = wood & ~hole & (alpha > 0.95)
AX = np.array([0.928, -0.371])
py, px = np.where(hole & wood)
acc = np.zeros((len(py), 3), np.float32)
wsum = np.zeros(len(py), np.float32)
for sgn in (1, -1):
    found = np.zeros(len(py), bool)
    for k in range(1, 320):
        qx = np.round(px + sgn * AX[0] * k).astype(int)
        qy = np.round(py + sgn * AX[1] * k).astype(int)
        hit = ~found & (qx >= 0) & (qx < W) & (qy >= 0) & (qy < H)
        hit[hit] = src_ok[qy[hit], qx[hit]]
        if hit.any():
            acc[hit] += rgb[qy[hit], qx[hit]] / k
            wsum[hit] += 1 / k
            found |= hit
        if found.all():
            break
ok = wsum > 0
streak = filled.copy()
streak[py[ok], px[ok]] = acc[ok] / wsum[ok, None]
# keep the carried grain's tone, but borrow fine texture from the shift-map fill so it is not streaky
lo = cv2.GaussianBlur(streak, (0, 0), 2.0)
hi = filled - cv2.GaussianBlur(filled, (0, 0), 2.0)
wood_fill = np.clip(lo + hi * 0.7 + (streak - lo) * 0.6, 0, 1)
wf = (hole & wood)[..., None]
filled = np.where(wf, wood_fill, filled)

feather = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 2.0)[..., None]
feather = np.maximum(feather, hole[..., None].astype(np.float32))
clean = rgb * (1 - feather) + filled * feather
clean_a = np.where(hole, 1.0, alpha)

# ---------------------------------------------------------------- 3. set it on the sticks
M = cv2.getRotationMatrix2D(OLD_C, TURN, SCALE)
M[:, 2] += np.array(NEW_C) - np.array(OLD_C)
warp = lambda a, interp=cv2.INTER_CUBIC: cv2.warpAffine(a, M, (W, H), flags=interp, borderValue=0)
b_rgb = np.clip(warp(rgb), 0, 1)
b_a = np.clip(warp(cut, cv2.INTER_LINEAR), 0, 1)

# --- make the pasted beads read as part of the photo, not a crisp sticker on it
# a. tone: the beads were more saturated and evenly bright than the wood they now sit on
lum = (b_rgb @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]
b_rgb = lum + (b_rgb - lum) * 0.9
b_rgb = b_rgb * 0.97
# soften the star-like glints into broad sheen, as on oiled wood
hl = np.clip((lum - 0.72) / 0.28, 0, 1)
b_rgb = b_rgb - hl * (b_rgb - np.clip(lum * 0.93, 0, 1)) * 0.5 - hl * 0.08
# b. form: each bead is lit from above and darker where it turns under toward the wood,
#    with a warm bounce from the sandalwood just at its base
shade_f = np.ones((H, W), np.float32)
bounce = np.zeros((H, W), np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
for x, y, r in BEADS:
    cx, cy = M @ np.array([x, y, 1.0])
    rr = r * SCALE
    x0_, x1_ = int(cx - rr - 2), int(cx + rr + 3)
    y0_, y1_ = int(cy - rr - 2), int(cy + rr + 3)
    sy, sx = slice(y0_, y1_), slice(x0_, x1_)
    v = (yy[sy, sx] - cy) / rr  # -1 top .. 1 bottom
    u = (xx[sy, sx] - cx) / rr
    inside = np.clip(1.25 - np.sqrt(u * u + v * v), 0, 1)
    f = 1.0 - 0.32 * np.clip(v, 0, 1) ** 1.4 + 0.05 * np.clip(-v, 0, 1)
    shade_f[sy, sx] = np.where(inside > 0, np.minimum(shade_f[sy, sx], f), shade_f[sy, sx])
    bounce[sy, sx] = np.maximum(bounce[sy, sx], inside * np.clip((v - 0.55) / 0.45, 0, 1))
b_rgb = b_rgb * shade_f[..., None] + bounce[..., None] * np.array([0.10, 0.05, 0.0], np.float32)
# c. softness: match the photo's slight lens softness, and a hair of edge feather
b_rgb = cv2.GaussianBlur(b_rgb, (0, 0), 0.7)
b_a = cv2.GaussianBlur(b_a, (0, 0), 0.8)
b_a = np.clip((b_a - 0.08) / 0.92, 0, 1)  # trims the dark rim the cut-out carried
# d. grain: the photo has sensor/JPEG grain; the cut-out, scaled down, is too clean
grain = np.random.default_rng(7).normal(0, 0.014, (H, W)).astype(np.float32)
b_rgb = np.clip(b_rgb + cv2.GaussianBlur(grain, (0, 0), 0.6)[..., None], 0, 1)

# contact shadows: a dark occlusion line right where beads touch the wood, a soft shadow cast
# down-right (the light is upper left, like the bottle's), and a broad faint darkening
occl = cv2.GaussianBlur(np.roll(b_a, (4, 1), (0, 1)), (0, 0), 1.6)
cast = cv2.GaussianBlur(np.roll(b_a, (12, 9), (0, 1)), (0, 0), 6)
ambient = cv2.GaussianBlur(b_a, (0, 0), 16)
shade = np.clip(occl * 0.55 + cast * 0.38 + ambient * 0.18, 0, 0.75)[..., None]
clean = clean * (1 - shade * np.array([1.0, 1.06, 1.15], np.float32))  # shadows run a touch warm-dark

# ---------------------------------------------------------------- 4. one bracelet per wood
# The page switches between Classic sandalwood and Red sanders; the beads follow. Only the wooden
# beads change: the gold guru bead, gold spacers and silk tassel stay as they are.
GOLD = {2, 13, 14, 15}  # indices into BEADS
wood_m = np.zeros((H, W), np.float32)
for i, (x, y, r) in enumerate(BEADS):
    if i in GOLD:
        continue
    cx, cy = M @ np.array([x, y, 1.0])
    cv2.circle(wood_m, (int(round(cx * 4)), int(round(cy * 4))), int(round(r * SCALE * 1.06 * 4)), 1.0, -1, cv2.LINE_AA, shift=2)
wood_m = cv2.GaussianBlur(wood_m, (0, 0), 0.8)[..., None]
lum = (b_rgb @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]

# Classic: warm honey-gold sandalwood
classic = np.clip(b_rgb * np.array([1.06, 1.0, 0.86], np.float32), 0, 1)
# Red sanders: the bead's own light and grain, remapped onto deep red heartwood
# (richer than the target: the Red Sanders bake mutes the bowl's contents to saturate 0.78)
t = np.clip((lum - 0.15) / 0.62, 0, 1) ** 1.15
RS_DARK = np.array([0.17, 0.025, 0.015], np.float32)
RS_LIGHT = np.array([0.84, 0.25, 0.12], np.float32)
red = RS_DARK + (RS_LIGHT - RS_DARK) * t
red = red + np.clip((lum - 0.62) / 0.3, 0, 1) * 0.1  # keep an oiled sheen on top

OUT = {"contents-moved.webp": classic, "contents-moved-red.webp": red}
for name, beads_rgb in OUT.items():
    col = b_rgb * (1 - wood_m) + beads_rgb * wood_m
    res_rgb = clean * (1 - b_a[..., None]) + col * b_a[..., None]
    res_a = np.maximum(clean_a, b_a)
    res = np.dstack([res_rgb, res_a])
    Image.fromarray((np.clip(res, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(SRC / name, lossless=True)
    print("wrote", SRC / name)

if __import__("os").environ.get("MOVE_DEBUG"):
    Image.fromarray((np.dstack([rgb * (1 - feather) + filled * feather, clean_a]) * 255).clip(0, 255).astype(np.uint8), "RGBA").save(SRC / "_removed.png")
