"""Cut the hero photo into the two layers the bake needs: the whole bowl, and its contents.

Input:  assets/hero-src/branded.webp   the supplied photo (original.png, 1024 x 572: a red sanders
                                       bowl holding sandalwood powder, a 108-bead mala, sticks and
                                       oil) at the 2048 x 1144 frame, with the Santalum bottle in place
                                       of the dropper bottle (scripts/place-bottle.py)
Output: assets/hero-src/photo.webp      that photo, as the page's frame
        assets/hero-src/bowl.webp       the bowl with everything in it, cut out of its background
        assets/hero-src/contents.webp   only what is inside the bowl (powder, mala, sticks, the bottle)
Run:    python3 scripts/place-bottle.py && python3 scripts/cut-hero.py && python3 scripts/bake-hero.py
Needs:  rembg (downloads its isnet and SAM models on first run), opencv-python-headless, numpy, Pillow

1. isnet cuts the bowl and its contents out of the table;
2. SAM, given points on the bowl's wall (and on the contents, as "not this"), finds the bowl alone;
3. the contents are the rest, cleaned of specks along the bowl's outer edge;
4. the Santalum bottle's own outline settles the edge beside its neck and cap.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "hero-src"
FRAME = (2048, 1144)

full = Image.open(SRC / "branded.webp").convert("RGB")
assert full.size == FRAME
# the masks are found at the photo's own size; the layers keep the full frame
src = full.resize((1024, 572), Image.LANCZOS)

# 1. the bowl and its contents
obj = remove(src, session=new_session("isnet-general-use"), only_mask=True)

# 2. the bowl alone: points in the 1024 x 572 photo, on the wall (1) and on the contents (0)
WALL = [(120, 300), (200, 420), (500, 500), (800, 470), (880, 300), (860, 200), (400, 60), (650, 50), (250, 170), (300, 330)]
INSIDE = [(450, 230), (380, 300), (500, 330), (700, 300), (470, 380), (640, 140), (800, 330), (765, 150), (560, 370), (700, 250)]
prompt = [{"type": "point", "data": list(p), "label": 1} for p in WALL] + [{"type": "point", "data": list(p), "label": 0} for p in INSIDE]
bowl = remove(src, session=new_session("sam"), sam_prompt=prompt, only_mask=True)

o = np.asarray(obj).astype(np.float32) / 255
b = np.asarray(bowl).astype(np.float32) / 255

# 3. the contents: what is in the object but not the wall. Keep the one large region inside the
# rim (and anything touching it, like the dropper over the rim), dropping specks along the outside.
c = np.clip(o - b, 0, 1)
core = (c > 0.5).astype(np.uint8)
core = cv2.morphologyEx(core, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lab, stats, _ = cv2.connectedComponentsWithStats(core, 8)
keep = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])) if n > 1 else 0
region = (lab == keep).astype(np.uint8)
region = cv2.morphologyEx(region, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
# fill the small holes SAM left inside (specks of wall colour in the powder)
filled = region.copy()
cnts, _ = cv2.findContours(region, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cv2.drawContours(filled, cnts, -1, 1, -1)
c = np.where(filled > 0, np.maximum(c, cv2.GaussianBlur(filled.astype(np.float32), (0, 0), 0.6)), 0) * o

# at the page's frame: the masks are enlarged smoothly
big = full
up = lambda m: np.asarray(Image.fromarray((m * 255 + 0.5).astype(np.uint8)).resize(FRAME, Image.BICUBIC)).astype(np.float32) / 255
o2, c2 = np.clip(up(o), 0, 1), np.clip(up(c), 0, 1)
rgb = np.asarray(big)

# 4. the Santalum bottle (bottle-alpha.png, from place-bottle.py) is contents, all of it. Beside its
# neck and cap, on the side away from the powder, the wall is in its shade and SAM's edge there is
# ragged; so close to the glass on that side only the bottle is contents.
bottle = np.asarray(Image.open(SRC / "bottle-alpha.png").convert("L")).astype(np.float32) / 255
c2 = np.maximum(c2, bottle)
ys, xs = np.nonzero(bottle > 0.5)
mid = np.array([xs.mean(), ys.mean()])
w, v = np.linalg.eigh(np.cov(np.stack([xs - mid[0], ys - mid[1]])))
ax = v[:, np.argmax(w)] * (1 if v[1, np.argmax(w)] < 0 else -1)  # toward the cap (up the frame)
yy, xx = np.mgrid[0:FRAME[1], 0:FRAME[0]].astype(np.float32)
along = (xx - mid[0]) * ax[0] + (yy - mid[1]) * ax[1]
across = (xx - mid[0]) * -ax[1] + (yy - mid[1]) * ax[0]
reach = along[bottle > 0.5].max()
near = cv2.distanceTransform((bottle < 0.5).astype(np.uint8), cv2.DIST_L2, 5)
side = np.clip(across * (1 if ax[0] > 0 else -1) / 12, 0, 1)  # the side the bottle leans to
zone = side * np.clip((along / reach - 0.2) / 0.1, 0, 1) * np.clip((70 - near) / 20, 0, 1)
zone = cv2.GaussianBlur(zone, (0, 0), 3)
c2 = c2 * (1 - zone) + bottle * zone


def save(alpha, name):
    a = (np.clip(alpha, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(np.dstack([rgb, a]), "RGBA").save(SRC / name, lossless=True)
    print("wrote", SRC / name)


big.save(SRC / "photo.webp", quality=92)
save(o2, "bowl.webp")
save(np.minimum(c2, o2), "contents.webp")
