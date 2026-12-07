"""Set the rendered Santalum bottle into the hero photo, where the amber dropper bottle lay.

Inputs (assets/hero-src/):
  plate.webp          the photo at the 2048 x 1144 frame with the dropper painted out
  dropper-mask.png    where the dropper was (1024 x 572)
  stick-mask.png      the stick across the dropper's foot, kept in front (1024 x 572)
                      (those three from scripts/bottle/plate.py)
  bottle.png          the bottle rendered with three.js, cut out (scripts/bottle/render.js)
Outputs (assets/hero-src/):
  branded.webp        the photo with the Santalum bottle, for scripts/cut-hero.py
  bottle-alpha.png    where the bottle covers the photo (2048 x 1144), also for cut-hero.py
Run:  python3 scripts/place-bottle.py && python3 scripts/cut-hero.py && python3 scripts/bake-hero.py
Needs: opencv-python-headless, numpy, Pillow

The render is scaled, turned and moved so its base sits in the powder where the dropper's did and
it leans the same way; then it is matched to the photo (softness, warmth, the powder seen in the
glass, grain), sunk into the powder with a rough line, kept behind the stick, and given a shadow.
The dropper stood a little further right than the new bottle reaches, so the wall it hid, now
painted in, is put into the bottle's shade: dark next to the glass, fading toward the rim.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "hero-src"
FRAME = (2048, 1144)
BASE = np.array([1236.0, 690.0])  # the middle of the bottle's base, in the frame
ANGLE = np.deg2rad(37.5)          # its lean from upright, toward the right
LENGTH = 560.0                     # base to the top of the cap, in pixels


def gray(name, size=None):
    im = Image.open(SRC / name).convert("L")
    if size:
        im = im.resize(size, Image.BICUBIC)
    return np.asarray(im).astype(np.float32) / 255


render = np.asarray(Image.open(SRC / "bottle.png").convert("RGBA")).astype(np.float32) / 255
beauty, mask = render[..., :3], render[..., 3]
photo = np.asarray(Image.open(SRC / "plate.webp").convert("RGB")).astype(np.float32) / 255
stick = np.clip(gray("stick-mask.png", FRAME), 0, 1)
dropper = np.clip(gray("dropper-mask.png", FRAME), 0, 1)
H, W = photo.shape[:2]
assert (W, H) == FRAME

# the render's own axis, from its mask: the base is the lower end
ys, xs = np.nonzero(mask > 0.5)
c = np.array([xs.mean(), ys.mean()])
w, v = np.linalg.eigh(np.cov(np.stack([xs - c[0], ys - c[1]])))
ax = v[:, np.argmax(w)]
if ax[1] < 0:
    ax = -ax
proj = (xs - c[0]) * ax[0] + (ys - c[1]) * ax[1]
base_r, top_r = c + ax * proj.max(), c + ax * proj.min()
s = LENGTH / (proj.max() - proj.min())
want = np.array([np.sin(ANGLE), -np.cos(ANGLE)])  # base -> top, in the frame
rot = np.arctan2(want[1], want[0]) - np.arctan2(*(top_r - base_r)[::-1])
# a similarity, x' = s R (x - base_r) + BASE; the render is blurred first so the shrink doesn't alias
cr, sr = np.cos(rot), np.sin(rot)
M = np.array([[s * cr, -s * sr, 0], [s * sr, s * cr, 0]], np.float64)
M[:, 2] = BASE - M[:, :2] @ base_r
sigma = max(0.01, 0.45 / s)
rgb = cv2.warpAffine(cv2.GaussianBlur(beauty, (0, 0), sigma), M, (W, H), flags=cv2.INTER_LINEAR)
full = cv2.warpAffine(cv2.GaussianBlur(mask, (0, 0), sigma), M, (W, H), flags=cv2.INTER_LINEAR)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
axis = want.astype(np.float32)
along = (xx - BASE[0]) * axis[0] + (yy - BASE[1]) * axis[1]     # 0 at the base, growing to the top
across = (xx - BASE[0]) * -axis[1] + (yy - BASE[1]) * axis[0]   # > 0 right of the axis
half = LENGTH * 0.183                                            # the body's half width

# match the photo: a touch softer, warm in the shadows
rgb = cv2.GaussianBlur(rgb, (0, 0), 0.55)
rgb = rgb * np.array([1.0, 0.97, 0.92], np.float32) + np.array([0.025, 0.016, 0.006], np.float32)
# the golden powder and sticks around it show in the glass low down on the body
low = np.clip(1 - along / (LENGTH * 0.45), 0, 1) ** 1.6
side = np.clip(np.abs(across) / half, 0, 1) ** 3
rgb = rgb + (low * side)[..., None] * np.array([0.20, 0.13, 0.05], np.float32)

# sunk into the powder: the base is under the surface, with powder-grain roughness on the line
rng = np.random.default_rng(7)
fine = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2.2)
fine /= fine.std() + 1e-6
depth = 30 + 9 * (1 - np.clip(np.abs(across) / half, 0, 1) ** 2) + 2.0 * fine
buried = cv2.GaussianBlur(np.clip((depth - along) / 2.5, 0, 1), (0, 0), 0.8)
a = full * (1 - buried)
crease = np.exp(-(((along - depth - 4) / 4.5) ** 2)) * (a > 0.01)
rgb *= (1 - 0.35 * crease)[..., None]
a = a * (1 - stick)  # the stick lying across the base stays in front

# shadow: light from the upper left, so cast down and to the right, plus contact at the powder line
cast = cv2.GaussianBlur(np.roll(np.roll(full, 18, 0), 30, 1), (0, 0), 14)
contact = cv2.GaussianBlur(full * np.exp(-np.clip(along, 0, None) / 70), (0, 0), 6)
shade = np.clip(cast * 0.45 + contact * 0.45, 0, 0.72) * (1 - stick * 0.6)
# and the wall to its right, where the dropper stood: in the bottle's shade, deepest by the glass
gap = cv2.distanceTransform((full < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
painted = cv2.GaussianBlur(np.clip(cv2.dilate(dropper, np.ones((9, 9), np.uint8)) - full, 0, 1), (0, 0), 10)
wall = cv2.GaussianBlur((0.55 * np.exp(-gap / 34) + 0.25 * painted) * np.clip(across / 20, 0, 1), (0, 0), 3)
shade = np.clip(1 - (1 - shade) * (1 - wall), 0, 0.8)
base = photo * (1 - shade[..., None] * np.array([0.93, 1.0, 1.07], np.float32))

out = base * (1 - a[..., None]) + np.clip(rgb, 0, 1) * a[..., None]
grain = cv2.GaussianBlur(np.random.default_rng(5).normal(0, 0.012, (H, W)).astype(np.float32), (0, 0), 0.6)[..., None]
out = np.where(a[..., None] > 0.02, np.clip(out + grain * a[..., None], 0, 1), out)

Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)).save(SRC / "branded.webp", quality=95, method=6)
Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(SRC / "bottle-alpha.png", optimize=True)
print("wrote", SRC / "branded.webp", "and bottle-alpha.png", f"(scale {s:.3f}, turn {np.rad2deg(rot):.1f} deg)")
