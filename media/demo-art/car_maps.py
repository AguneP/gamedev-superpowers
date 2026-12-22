"""Panel gaps and rust for the hatchback of car.py. python media/demo-art/car_maps.py web/public/handbook/assets/cars

car-map.webp holds three gray sheets, one under the other. Each is seen from four sides at 400 px per metre: the flank, the roof below it, the nose and the tail on the right.
First the panel gaps. Then when rust reaches a spot: it starts at arches, sills, seams, trim holes and stone chips,
and spreads from there to its neighbours in random steps, after Merillou and others, 2001. Last the gap blurred to
a soft valley: the dent that a gap leaves when it is cut before the surface is smooth.
"""
import heapq
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, zoom

OUT = Path(sys.argv[1])
PX, WIDE, TALL = 400, 1880, 1160
AXLES, ARCH = (1.22, -1.22), (0.320, 0.345)
rng = np.random.default_rng(7)

side = lambda x, z: ((x + 1.95) * PX, 580 - z * PX)
top = lambda x, y: ((x + 1.95) * PX, 580 + abs(y) * PX)
nose = lambda y, z: (1560 + abs(y) * PX, 580 - z * PX)
tail = lambda y, z: (1560 + abs(y) * PX, 1160 - z * PX)
AREAS = {side: (0, 0, 1560, 580), top: (0, 580, 1560, 900), nose: (1560, 0, 1880, 580), tail: (1560, 580, 1880, 1160)}

GAPS = [
    (side, [(0.61, 0.235), (0.625, 0.50), (0.615, 0.80), (0.585, 0.875), (0.155, 1.338), (0.10, 1.348), (-0.41, 1.362), (-0.462, 1.345), (-0.465, 0.90), (-0.462, 0.27), (-0.44, 0.235), (0.61, 0.235)]),
    (side, [(0.645, 0.90), (0.70, 0.862), (1.05, 0.826), (1.45, 0.776), (1.70, 0.725)]),
    (side, [(1.50, 0.30), (1.62, 0.52), (1.80, 0.52)]),
    (side, [(-1.55, 0.30), (-1.62, 0.52), (-1.80, 0.52)]),
    (side, [(-1.06, 0.66), (-1.06, 0.78), (-1.19, 0.78), (-1.19, 0.66), (-1.06, 0.66)]),
    (top, [(0.665, 0), (0.668, 0.60), (0.70, 0.688), (1.05, 0.700), (1.45, 0.694), (1.735, 0.676), (1.765, 0.64), (1.768, 0)]),
    (top, [(-1.375, 0), (-1.375, 0.44), (-1.40, 0.515), (-1.60, 0.580), (-1.74, 0.640)]),
    (tail, [(0.500, 1.33), (0.640, 0.90), (0.655, 0.78), (0.500, 0.76), (0.500, 0.545), (0, 0.545)]),
]


def gaps():
    big = Image.new("L", (WIDE * 3, TALL * 3))
    draw = ImageDraw.Draw(big)
    for view, points in GAPS:
        draw.line([(3 * u, 3 * v) for u, v in (view(*p) for p in points)], fill=255, width=10, joint="curve")
    return np.asarray(big.resize((WIDE, TALL), Image.LANCZOS)) / 255


def noise(shape, size):
    small = rng.standard_normal((int(shape[0] / size) + 4, int(shape[1] / size) + 4))
    n = zoom(small, size, order=3)[: shape[0], : shape[1]]
    return n / n.std()


def seeds():
    """(view, point, year it starts, how easily it goes on from there)"""
    out = []
    pick = lambda a, b: float(rng.uniform(a, b))
    for axle in AXLES:
        for _ in range(30):
            a = pick(-0.15, np.pi + 0.15)
            back = 0.7 if np.cos(a) < 0 else 1.0
            out.append((side, (axle + np.cos(a) * (ARCH[1] + 0.012), ARCH[0] + np.sin(a) * (ARCH[1] + 0.012)), pick(3, 17) * back))
    for _ in range(26):
        out.append((side, (pick(-0.86, 0.86), pick(0.205, 0.25)), pick(4, 18)))
    for _ in range(14):
        out.append((side, (pick(-0.45, 0.60), 0.248), pick(4, 15)))
    for x in np.linspace(-0.82, 0.78, 11):
        out.append((side, (x + pick(-0.02, 0.02), 0.474), pick(8, 24)))
    for _ in range(9):
        out.append((side, (pick(-1.25, 0.10), pick(1.345, 1.365)), pick(9, 26)))
    for x, z in ((0.50, 0.872), (-0.44, 0.888), (-0.53, 0.890), (-1.30, 0.902), (-1.12, 0.655), (-1.19, 0.655)):
        out.append((side, (x, z), pick(7, 16)))
    for _ in range(26):
        out.append((top, (1.78 - abs(rng.normal(0, 0.16)), pick(0, 0.66)), pick(5, 26)))
    for _ in range(9):
        out.append((top, (0.69, pick(0.1, 0.68)), pick(9, 24)))
    for _ in range(12):
        out.append((top, (pick(-1.3, 0.05), 0.548), pick(8, 24)))
    for _ in range(9):
        out.append((top, (0.105, pick(0, 0.55)), pick(9, 23)))
    for _ in range(10):
        out.append((top, (-1.375, pick(0, 0.5)), pick(9, 24)))
    for _ in range(26):
        out.append((nose, (pick(0, 0.70), pick(0.66, 0.73)), pick(5, 24)))
    for _ in range(12):
        out.append((nose, (pick(0, 0.70), pick(0.28, 0.33)), pick(6, 18)))
    for _ in range(16):
        out.append((tail, (pick(0, 0.68), pick(0.535, 0.56)), pick(4, 17)))
    for _ in range(12):
        out.append((tail, (pick(0, 0.62), pick(0.885, 0.925)), pick(6, 20)))
    for _ in range(12):
        out.append((tail, (pick(0, 0.70), pick(0.29, 0.34)), pick(5, 18)))
    return out


def rust(years=32):
    """Year in which rust gets to each spot. A neighbour is reached after a random wait."""
    h, w = TALL // 2, WIDE // 2
    wait = 0.86 * np.exp(0.55 * noise((h, w), 26) + 0.45 * noise((h, w), 7) + rng.standard_normal((h, w)) * 0.8)
    area = np.zeros((h, w), int)
    for k, (x0, y0, x1, y1) in enumerate(AREAS.values(), 1):
        area[y0 // 2:y1 // 2, x0 // 2:x1 // 2] = k
    when = np.full((h, w), np.inf)
    heap = []
    for view, point, year in seeds():
        u, v = (int(c / 2) for c in view(*point))
        if 0 <= u < w and 0 <= v < h:
            heapq.heappush(heap, (year, v, u, area[v, u]))
    steps = [(0, 1, 1), (1, 0, 0.92), (0, -1, 1), (-1, 0, 1.12), (1, 1, 1.41), (1, -1, 1.41), (-1, 1, 1.5), (-1, -1, 1.5)]
    while heap:
        t, v, u, k = heapq.heappop(heap)
        if t >= when[v, u] or t > years * 1.25:
            continue
        when[v, u] = t
        for dv, du, far in steps:
            b, a = v + dv, u + du
            if 0 <= b < h and 0 <= a < w and area[b, a] == k and when[b, a] == np.inf:
                heapq.heappush(heap, (t + wait[b, a] * far * (1 + 0.045 * t), b, a, k))
    return np.clip(np.where(np.isinf(when), years, when) / years, 0, 1)


grown = rust()
fine = zoom(gaussian_filter(grown, 0.6), 2, order=1)[:TALL, :WIDE]
cut = gaps()
valley = gaussian_filter(cut, 9)
sheet = np.concatenate([cut, fine, valley / valley.max()])
Image.fromarray(np.round(np.clip(sheet, 0, 1) * 255).astype(np.uint8)).save(OUT / "car-map.webp", quality=90, method=6)
for year in (8, 16, 25):
    print(year, "years:", round(float((grown < year / 32).mean()) * 100, 1), "% rusty")
print((OUT / "car-map.webp").stat().st_size // 1024, "KB")
