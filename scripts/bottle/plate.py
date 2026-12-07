"""Paint the amber dropper bottle out of the supplied hero photo, ready for the Santalum bottle.

Input:  assets/hero-src/original.png        the photo as supplied (1024 x 572)
Output: assets/hero-src/plate.webp          the photo at the 2048 x 1144 frame, without the dropper
        assets/hero-src/dropper-mask.png    where the dropper was (1024 x 572)
        assets/hero-src/stick-mask.png      the stick lying across its foot, which stays in front of
                                            the new bottle too (1024 x 572)
Run:    python3 scripts/bottle/plate.py path/to/lama_fp32.onnx
Needs:  rembg (its SAM model downloads on first run), onnxruntime, opencv-python-headless, numpy,
        Pillow, and the LaMa inpainting model as 512 x 512 ONNX (lama_fp32.onnx, from the
        Carve/LaMa-ONNX repository on Hugging Face). Only needed again if original.png changes.

1. the photo is enlarged to the frame with Lanczos and a light unsharp mask;
2. SAM, given points on the dropper (and around it, as "not this"), finds the bottle, and then the
   stick in front of its foot;
3. the hole (the bottle's outline, a little wider, less the stick) is filled by LaMa, run on a crop
   around the bottle so it works near the crop's own scale, with the photo's grain added back.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageFilter
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "assets" / "hero-src"
FRAME = (2048, 1144)
CROP = (1040, 90, 720)  # x, y, size of the square LaMa works on, in the frame

if len(sys.argv) < 2:
    sys.exit("usage: plate.py path/to/lama_fp32.onnx")
lama = ort.InferenceSession(sys.argv[1], providers=["CPUExecutionProvider"])

src = Image.open(SRC / "original.png").convert("RGB")
big = src.resize(FRAME, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=45, threshold=2))

sam = new_session("sam")


def segment(pos, neg):
    prompt = [{"type": "point", "data": list(p), "label": 1} for p in pos] + [{"type": "point", "data": list(p), "label": 0} for p in neg]
    return np.asarray(remove(src, session=sam, sam_prompt=prompt, only_mask=True))


# 2. points in the 1024 x 572 photo
dropper = segment(
    [(640, 300), (670, 250), (700, 220), (620, 330), (690, 290), (740, 180), (765, 160), (790, 130), (810, 105), (655, 330)],
    [(600, 370), (680, 380), (770, 300), (790, 260), (560, 250), (540, 320), (650, 110), (840, 200), (830, 330), (860, 90), (720, 345)],
)
stick = segment(
    [(620, 380), (660, 372), (700, 360), (600, 390)],
    [(640, 320), (560, 380), (760, 360), (700, 410), (720, 330), (610, 350)],
)
Image.fromarray(dropper).save(SRC / "dropper-mask.png")
Image.fromarray(stick).save(SRC / "stick-mask.png")

# 3. the hole: the bottle's convex outline (its shadowed edges with it), widened, less the stick
hull = np.zeros_like(dropper)
cnts, _ = cv2.findContours((dropper > 127).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
cv2.fillPoly(hull, [cv2.convexHull(np.vstack(cnts))], 255)
hull = cv2.dilate(hull, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
hole = ((hull > 0) & (stick <= 127)).astype(np.uint8) * 255
hole = (np.asarray(Image.fromarray(hole).resize(FRAME, Image.BILINEAR)) > 60).astype(np.float32)

img = np.asarray(big).astype(np.float32) / 255
x0, y0, size = CROP
crop, mc = img[y0:y0 + size, x0:x0 + size], hole[y0:y0 + size, x0:x0 + size]
c512 = cv2.resize(crop, (512, 512), interpolation=cv2.INTER_AREA)
m512 = (cv2.resize(mc, (512, 512), interpolation=cv2.INTER_LINEAR) > 0.01).astype(np.float32)
out = lama.run(None, {"image": c512.transpose(2, 0, 1)[None], "mask": m512[None, None]})[0][0].transpose(1, 2, 0)
if out.max() > 2:
    out = out / 255
up = cv2.resize(np.clip(out, 0, 1), (size, size), interpolation=cv2.INTER_CUBIC)
# the fill is a touch softer than the photo (it was made at 0.7x): give it the photo's grain back
rng = np.random.default_rng(3)
up = np.clip(up + cv2.GaussianBlur(rng.normal(0, 0.018, up.shape[:2]).astype(np.float32), (0, 0), 0.7)[..., None], 0, 1)
feather = np.maximum(cv2.GaussianBlur(mc, (0, 0), 3), mc)[..., None]
img[y0:y0 + size, x0:x0 + size] = crop * (1 - feather) + up * feather

Image.fromarray((img * 255 + 0.5).astype(np.uint8)).save(SRC / "plate.webp", quality=95, method=6)
print("wrote", SRC / "plate.webp")
