"""Stage the rendered red sanders attar bottle as the gallery's vessel photograph.

Input:  assets/pieces-src/vessel.png   the bottle rendered with three.js, cut out
                                        (node scripts/bottle/render.js vessel)
Output: public/pieces/vessel.webp      800 x 1200
        public/pieces/vessel-sm.webp   427 x 640
Run:    node scripts/bottle/render.js vessel && python3 scripts/bottle/vessel.py
Needs:  opencv-python-headless, numpy, Pillow

A low-key studio shot: a dark warm backdrop lit softly behind the bottle, a polished dark surface
that holds its reflection, a contact shadow, and a film grain like the other photographs'. The
frame is made at twice the size and reduced at the end.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "pieces"
W, H = 1600, 2400              # working frame, twice the output
TOP, BASE = 430, 1810          # where the stopper's tip and the bottle's foot sit
CX = W / 2

lin = lambda c: (np.asarray(c, np.float32) / 255) ** 2.2   # work in linear light
srgb = lambda x: np.clip(x, 0, 1) ** (1 / 2.2)

render = np.asarray(Image.open(ROOT / "assets" / "pieces-src" / "vessel.png").convert("RGBA")).astype(np.float32) / 255
ys, xs = np.nonzero(render[..., 3] > 0.5)
render = render[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
s = (BASE - TOP) / render.shape[0]
bw, bh = round(render.shape[1] * s), BASE - TOP
b = cv2.resize(render, (bw, bh), interpolation=cv2.INTER_AREA)
b_rgb, b_a = b[..., :3] ** 2.2, b[..., 3]
x0 = round(CX - bw / 2)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# the backdrop: deep warm brown, lit in a broad soft pool behind the bottle and a little to its
# right (the side the back light comes from), falling off to near black at the edges
glow = np.exp(-(((xx - W * 0.56) / (W * 0.48)) ** 2 + ((yy - H * 0.4) / (H * 0.36)) ** 2))
wall = lin((14, 9, 7)) + (lin((92, 58, 40)) - lin((14, 9, 7))) * glow[..., None] ** 1.15
# the surface: a dark polished top whose far edge melts into the backdrop
horizon = BASE - 150
t = np.clip((yy - horizon) / 260, 0, 1)[..., None]
floor = lin((20, 13, 10)) * (1 - 0.35 * np.clip((yy - BASE) / 500, 0, 1))[..., None]
img = wall * (1 - t) + (floor + (wall - floor) * 0.35 * glow[..., None]) * t

# the reflection: the bottle upside down under its foot, dimmer, softened and fading with distance
ref = np.zeros((H, W, 3), np.float32)
ref_a = np.zeros((H, W), np.float32)
fl_rgb, fl_a = b_rgb[::-1], b_a[::-1]
n = min(bh, H - BASE)
ref[BASE:BASE + n, x0:x0 + bw] = fl_rgb[:n]
ref_a[BASE:BASE + n, x0:x0 + bw] = fl_a[:n]
fade = np.clip(1 - (yy - BASE) / (bh * 0.32), 0, 1) ** 1.6 * (yy >= BASE)
ref = cv2.GaussianBlur(ref, (0, 0), 2.5)
ref_a = cv2.GaussianBlur(ref_a, (0, 0), 2.5) * fade * 0.17
img = img * (1 - ref_a[..., None]) + ref * ref_a[..., None] * 0.9

# contact shadow at the foot, and a soft one thrown back and to the right
foot = bw * 0.36
contact = np.exp(-(((xx - CX) / foot) ** 2 + ((yy - BASE + 4) / 14) ** 2) * 1.8)
thrown = np.exp(-(((xx - CX - bw * 0.22) / (bw * 0.62)) ** 2 + ((yy - BASE + 30) / 46) ** 2) * 1.4) * (yy < BASE + 10)
shade = np.clip(contact * 0.8 + thrown * 0.35, 0, 0.85)
img = img * (1 - shade[..., None])

# the bottle
a = np.zeros((H, W), np.float32)
rgb = np.zeros((H, W, 3), np.float32)
a[TOP:BASE, x0:x0 + bw] = b_a
rgb[TOP:BASE, x0:x0 + bw] = b_rgb
img = img * (1 - a[..., None]) + rgb * a[..., None]

# a gentle vignette, then back to sRGB, reduced, with grain
vig = 1 - 0.35 * np.clip(np.sqrt(((xx - CX) / (W * 0.75)) ** 2 + ((yy - H * 0.45) / (H * 0.72)) ** 2) - 0.35, 0, 1)
out = srgb(img * vig[..., None])
out = cv2.resize(out, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
rng = np.random.default_rng(11)
grain = cv2.GaussianBlur(rng.normal(0, 1, out.shape[:2]).astype(np.float32), (0, 0), 0.55)
out = np.clip(out + (grain * 0.011)[..., None], 0, 1)
im = Image.fromarray((out * 255 + 0.5).astype(np.uint8))
im.save(OUT / "vessel.webp", quality=88, method=6)
im.resize((427, 640), Image.LANCZOS).save(OUT / "vessel-sm.webp", quality=84, method=6)
print("wrote", OUT / "vessel.webp", "and vessel-sm.webp")
