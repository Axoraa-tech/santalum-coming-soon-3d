"""Bake the hero's two looks (Sandalwood / Red Sanders) into plain images.

The browser then only crossfades two pictures, instead of running a mask, a blend mode, filters and
glows on large images while they move with the scroll, which was slow and uneven on phones.

Inputs (assets/hero-src/): bowl.webp, contents.webp (cut-outs of the same 2048 x 1144 frame, made
by scripts/cut-hero.py from the supplied photo).
Outputs (public/hero/):
  bg-white.webp, bg-red.webp   a soft gradient in that wood's colours, lighter behind the bowl and
                               fading into the page, with the bowl's shadow on it
  fg-white.webp, fg-red.webp   the bowl and its contents, with the wood's part lit and glowing
Run:  python3 scripts/bake-hero.py      (numpy + Pillow)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "hero-src"
HERE = ROOT / "public" / "hero"

THEMES = {
    # page ground, wash colour, which layer is lit, glow colour (rgb, alpha), glow radius (px in the image)
    "white": dict(bg="#eadfcb", wash="#e2b36b", lit="contents", glow=((214, 160, 74), 0.5), blur=16),
    "red": dict(bg="#efdad3", wash="#d2493a", lit="bowl", glow=((170, 45, 32), 0.42), blur=20),
}


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


def soft_light(cb, cs):
    """W3C soft-light, in sRGB, both 0..1."""
    d = np.where(cb <= 0.25, ((16 * cb - 12) * cb + 4) * cb, np.sqrt(cb))
    return np.where(cs <= 0.5, cb - (1 - 2 * cs) * cb * (1 - cb), cb + (2 * cs - 1) * (d - cb))


def css_filter(rgb, brightness=1.0, saturate=1.0, contrast=1.0):
    """CSS brightness(), saturate(), contrast(), applied in that order on sRGB 0..1."""
    c = rgb * brightness
    s = saturate
    m = np.array([
        [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
        [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
    ], np.float32)
    c = c @ m.T
    c = (c - 0.5) * contrast + 0.5
    return np.clip(c, 0, 1)


def load(name):
    a = np.asarray(Image.open(SRC / name).convert("RGBA")).astype(np.float32) / 255
    return a[..., :3], a[..., 3:4]


def over(dst_rgb, dst_a, src_rgb, src_a):
    out_a = src_a + dst_a * (1 - src_a)
    out = (src_rgb * src_a + dst_rgb * dst_a * (1 - src_a)) / np.maximum(out_a, 1e-6)
    return out, out_a


def glow(alpha, colour, strength, blur):
    g = Image.fromarray((alpha[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    a = np.asarray(g).astype(np.float32)[..., None] / 255 * strength
    return np.broadcast_to(np.array(colour, np.float32) / 255, alpha.shape[:2] + (3,)), a


def save(rgb, a, name, q):
    arr = np.concatenate([rgb, a], -1)
    Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA").save(HERE / name, quality=q, method=6)


bowl, bowl_a = load("bowl.webp")
cont, cont_a = load("contents.webp")
H, W = bowl.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


# where the bowl stands: its foot (lowest row of the cut-out) and its width
rows = np.nonzero(bowl_a[..., 0].max(1) > 0.5)[0]
cols = np.nonzero(bowl_a[..., 0].max(0) > 0.5)[0]
foot_y, top_y = float(rows.max()), float(rows.min())
left_x, right_x = float(cols.min()), float(cols.max())
mid_x = (left_x + right_x) / 2
span = right_x - left_x

# a soft glow behind the bowl, centred a little above its middle, fading out to the page
glow_r = np.sqrt(((xx - mid_x) / (W * 0.46)) ** 2 + ((yy - (top_y + foot_y) * 0.47) / (H * 0.62)) ** 2)
vignette = (1 - smooth((glow_r - 0.35) / 0.65))[..., None]
# the shadow it casts on that ground: a tight dark contact line at the foot and a broad soft pool
shadow = np.zeros((H, W), np.float32)
contact = np.exp(-(((xx - mid_x) / (span * 0.36)) ** 2 + ((yy - foot_y + 6) / 16) ** 2) * 2.2)
pool = np.exp(-(((xx - mid_x - span * 0.03) / (span * 0.55)) ** 2 + ((yy - foot_y + 24) / 70) ** 2) * 1.6)
shadow = np.clip(contact * 0.55 + pool * 0.3, 0, 0.75)[..., None]

for key, th in THEMES.items():
    # background: the page ground, lifted toward a warm light behind the bowl and washed with the
    # wood's own colour, with the bowl's shadow on it
    ground = hexc(th["bg"])
    light = np.clip(ground + (1 - ground) * 0.55, 0, 1)
    halo = (1 - smooth(glow_r / 0.75))[..., None]
    bg = ground * (1 - halo) + light * halo
    bg = soft_light(bg, np.broadcast_to(hexc(th["wash"]), bg.shape) * 0.35 + 0.5 * 0.65)
    bg = bg * (1 - shadow * np.array([0.62, 0.7, 0.78], np.float32))
    save(bg, vignette, f"bg-{key}.webp", 80)

    # foreground: the lit part is brighter and glows, the other recedes a little
    if th["lit"] == "contents":
        b = css_filter(bowl, brightness=1.02, saturate=0.82, contrast=0.95)
        c = css_filter(cont, brightness=1.05, saturate=1.12)
        rgb, a = b, bowl_a.copy()
        gc, ga = glow(cont_a, *th["glow"], th["blur"])
        rgb, a = over(rgb, a, gc, ga)
        rgb, a = over(rgb, a, c, cont_a)
    else:
        b = css_filter(bowl, brightness=1.03, saturate=1.14, contrast=1.06)
        c = css_filter(cont, brightness=0.98, saturate=0.78, contrast=0.95)
        gc, ga = glow(bowl_a, *th["glow"], th["blur"])
        rgb, a = over(np.zeros_like(b), np.zeros_like(bowl_a), gc, ga)
        rgb, a = over(rgb, a, b, bowl_a)
        rgb, a = over(rgb, a, c, cont_a)
    save(rgb, a, f"fg-{key}.webp", 86)
    print("baked", key)
