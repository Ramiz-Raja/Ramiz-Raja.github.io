"""Cuts the person out of the garden photo and writes every portrait the site uses.

usage: python prepare-photo.py <photo> <body matte.png> <head matte.png> <output dir>
The mattes cover the crops BODY and HEAD of the original. Needs numpy,
opencv-python and Pillow.

Features are never touched: no smoothing, reshaping or local relighting. The
trees threw a yellow-green glow on the outline, so its colour (not its detail)
is taken from just inside. One mild colour balance is applied to the whole person.
The page versions are then printed like cloth: once in garnet and once in blue.
The page shows each one only inside stripes of the same colour.
"""
import sys
import cv2
import numpy as np
from PIL import Image, ImageOps

photo, body_matte, head_matte, out = sys.argv[1:5]
BODY = (600, 1650, 2250, 4032)
HEAD = (950, 1650, 1850, 2750)
X, Y = BODY[:2]
CHIN = 2490 - Y

im = ImageOps.exif_transpose(Image.open(photo)).convert("RGB")
rgb = np.array(im.crop(BODY)).astype(np.float32) / 255
a = np.array(Image.open(body_matte).convert("L")).astype(np.float32) / 255
H, W = a.shape

# The close-up matte has finer hair. Use it for the head and fade to the full one at the collar.
hx, hy = HEAD[0] - X, HEAD[1] - Y
h = np.array(Image.open(head_matte).convert("L")).astype(np.float32) / 255
row = np.clip((2650 - Y - np.arange(h.shape[0])) / 150, 0, 1)[:, None]
part = a[hy:hy + h.shape[0], hx:hx + h.shape[1]]
part[:] = part * (1 - row) + h * row

a = np.clip((a - 0.35) / 0.58, 0, 1)
_, lab, st, _ = cv2.connectedComponentsWithStats((a > 0.5).astype(np.uint8))
body = (lab == 1 + st[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
a *= cv2.GaussianBlur(cv2.dilate(body, np.ones((9, 9), np.uint8)).astype(np.float32), (0, 0), 1.5)
inside = cv2.distanceTransform(body, cv2.DIST_L2, 5)

# Outline colour: keep each pixel's lightness, take its hue from deeper in.
L = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)


def spread(img, mask, sigma):
    m = mask.astype(np.float32)
    top = cv2.GaussianBlur(img * (m[..., None] if img.ndim == 3 else m), (0, 0), sigma)
    low = np.maximum(cv2.GaussianBlur(m, (0, 0), sigma), 1e-6)
    return top / (low[..., None] if img.ndim == 3 else low)


rows = np.arange(H)[:, None]
reach = np.where(rows < CHIN, 26, 9).astype(np.float32)
band = np.clip(1.25 - inside / reach, 0, 1)
deep = spread(L[..., 1:], inside > reach, 14)
L[..., 1:] = L[..., 1:] * (1 - band[..., None]) + deep * band[..., None]
# The last few pixels are part leaf: their lightness comes from inside too.
rim = np.clip(1.3 - inside / 5, 0, 1) * (a < 0.995)
L[..., 0] = L[..., 0] * (1 - rim) + spread(L[..., 0], inside > 5, 5) * rim

# One balance for the whole person: a little more light, a little less yellow.
l = L[..., 0] / 100
L[..., 0] = 100 * (l ** 0.94 * 0.99)
over = np.maximum(L[..., 2] - 19, 0)
L[..., 2] -= over * 0.5 + 1.5
L[..., 1] += over * 0.14 + 0.5
clean = np.clip(cv2.cvtColor(L, cv2.COLOR_LAB2RGB), 0, 1)
person = Image.fromarray((np.dstack([clean, a]) * 255).astype(np.uint8))


def ramp(l, stops):
    """Maps lightness onto one shirt colour, from its shadow to its highlight."""
    at = [x for x, _ in stops]
    col = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in stops], np.float32)
    return np.dstack([np.interp(l, at, col[:, c]) for c in range(3)]).astype(np.float32)


# The .45 stop is the plain stripe, so mid tones of the photo are exactly the cloth around it.
GARNET = [(0, "#1d0418"), (0.22, "#5c0730"), (0.45, "#930d43"), (0.68, "#d0405f"), (0.86, "#f59a86"), (1, "#ffe0c4")]
BLUE = [(0, "#040a2c"), (0.22, "#08275f"), (0.45, "#0b459b"), (0.68, "#2b70d2"), (0.86, "#78a9ee"), (1, "#c9ddfb")]


def dye(stops, name, natural=0.6, solid=0.96, fade=(0.5, 0.92), width=1700, small=960):
    """Prints the photo in one stripe colour.

    natural: how much of the real skin colour stays on the face.
    solid: opacity of the head. fade: where the body starts and stops dissolving (0 = top, 1 = bottom).
    """
    box = (510, 1776, 2278, 3141)
    c = person.crop((box[0] - X, box[1] - Y, box[2] - X, box[3] - Y))
    hgt = round(width * (box[3] - box[1]) / (box[2] - box[0]))
    px = np.array(c.resize((width, hgt), Image.LANCZOS)).astype(np.float32) / 255
    col, al = px[..., :3], px[..., 3]
    v, u = np.mgrid[0:hgt, 0:width].astype(np.float32) / np.array([hgt, width], np.float32)[:, None, None]
    l = np.clip((col @ np.array([0.3, 0.59, 0.11], np.float32) - 0.06) / 0.8, 0, 1)
    # The white T-shirt would glare, so below the chin the light tones close up towards the cloth.
    shirt = np.clip((v - 0.49) / 0.09, 0, 1)
    l = l * (1 - shirt) + (0.2 + l * 0.46) * shirt
    face = np.exp(-((((u - 0.5) / 0.14) ** 2 + ((v - 0.32) / 0.21) ** 2) ** 2))[..., None] * natural
    out_col = ramp(l, stops) * (1 - face) + col * face
    down = 1 - np.clip((v - fade[0]) / (fade[1] - fade[0]), 0, 1)
    down = down * down * (3 - 2 * down)
    sides = 1 - np.clip((np.abs(u - 0.5) - 0.24) / 0.22, 0, 1) * np.clip((v - 0.5) / 0.15, 0, 1)
    al = cv2.GaussianBlur(al, (0, 0), width / 330) * np.sqrt(al) * down * sides * solid
    img = Image.fromarray((np.dstack([np.clip(out_col, 0, 1), al]) * 255).astype(np.uint8))
    for size, tag in ((width, ""), (small, "-sm")):
        img.resize((size, round(size * hgt / width)), Image.LANCZOS).save(f"{out}/{name}{tag}.webp", quality=88, alpha_quality=90, method=6)


dye(GARNET, "photo-garnet")
dye(BLUE, "photo-blue")

# The crowd holds up seven colours, so even out half of the side light and stretch the range.
m = np.array(person.crop((919 - X, 1785 - Y, 1869 - X, 3000 - Y)).resize((187, 239), Image.LANCZOS)).astype(np.float32)
grey = m[..., :3] @ np.array([0.3, 0.59, 0.11], np.float32)
mask = m[..., 3] / 255
flat = grey / np.maximum(spread(grey, mask, 22), 1) ** 0.5
lo, hi = np.percentile(flat[30:140, 55:130][mask[30:140, 55:130] > 0.9], [2, 95])
tone = np.clip((flat - lo) / (hi - lo), 0, 1) ** 0.95 * 215 + 20
Image.fromarray(np.dstack([tone] * 3 + [m[..., 3]]).astype(np.uint8)).save(f"{out}/portrait-mosaic.png", optimize=True)
