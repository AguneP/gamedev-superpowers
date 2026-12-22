"""The cabin in the storm: builds the scene and renders the layers the web demo relights.

blender -b --factory-startup -P media/demo-art/cabin.py -- --out DIR [--samples 256] [--only main,mirror,...]
"""
import argparse
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

sys.path.insert(0, str(Path(__file__).parent))
from kit import Kit, R, T, hexc  # noqa: E402

W, H = 480, 300
GROUPS = ("fire", "lamp", "lantern", "moon", "sky", "bolt")
F = 0.5            # floor of the cabin above the ground
HW, D = 3.1, 4.4   # half width and depth of the cabin
EAVE, RIDGE = F + 2.25, F + 4.75
HOUSE = T(-0.55, 0.2, 0) @ R("Z", -27)
CAM, AIM = Vector((0.9, -21, 4.5)), Vector((0.35, 0, 3.0))
VIEW_WIDTH = 14.6  # metres across at the cabin

C = dict(red="#b5483c", red2="#9c3a33", cream="#efe2c4", honey="#c98d56", honey2="#b87a47", floor="#a8693f", slate="#6f8aa6", slate2="#5b7590",
         stone="#8f8c8a", stone2="#77757a", dark="#2b2329", bark="#5a4034", wood="#8a5a3a", teal="#3f9a8c", teal2="#2f7d74", coral="#ff6a55", coral2="#d94f44",
         white="#f6f1e2", visor="#1b2226", yellow="#f7c548", grass="#5f8a4d", grass2="#4b7446", dirt="#7a5f4c", pine="#3f7a5c", pine2="#2f6352", brass="#e0a94a")


def ground_height(x, y):
    """Water stands where this is below zero."""
    h = 0.09 + 0.10 * noise.noise((x * 0.35, y * 0.35, 3.1)) + 0.05 * noise.noise((x * 1.1, y * 1.1, 7.7))
    for px, py, rx, ry, deep in PUDDLES:
        d = math.hypot((x - px) / rx, (y - py) / ry) + 0.22 * noise.noise((x * 1.7, y * 1.7, px))
        h -= deep * max(0.0, 1.15 - d)
    lx, ly = to_house(x, y)
    if -HW - 0.5 < lx < HW + 0.6 and -1.8 < ly < D + 0.5:
        h = max(h, 0.05)
    return h


PUDDLES = [(-3.2, -3.7, 2.1, 1.15, 0.16), (0.9, -4.9, 2.3, 1.0, 0.17), (-0.9, -7.6, 2.0, 0.8, 0.15), (4.2, -3.0, 1.7, 1.1, 0.16), (-5.9, -5.9, 1.5, 0.7, 0.14), (4.6, -7.0, 1.7, 0.65, 0.14), (6.7, -1.2, 1.3, 0.7, 0.12)]
PATH = [(-1.75, -1.6), (-2.0, -2.7), (-1.5, -4.2), (-0.4, -5.9), (0.6, -7.8), (1.3, -10.2), (1.6, -13)]


def to_house(x, y):
    p = HOUSE.inverted() @ Vector((x, y, 0))
    return p.x, p.y


def path_distance(x, y):
    best = 9.0
    for (ax, ay), (bx, by) in zip(PATH, PATH[1:]):
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(x - ax - t * dx, y - ay - t * dy))
    return best


def mixc(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def ground_color(x, y):
    grass = mixc(hexc(C["grass"]), hexc(C["grass2"]), 0.5 + 0.5 * noise.noise((x * 0.6, y * 0.6, 1)))
    d = path_distance(x, y) + 0.35 * noise.noise((x * 1.3, y * 1.3, 9))
    return mixc(hexc(C["dirt"]), grass, max(0, min(1, (d - 0.75) / 0.25)))


def build_ground(mat):
    xs, ys = np.arange(-22, 22.01, 0.1), np.concatenate([np.arange(-17, 5, 0.09), np.arange(5, 40, 0.6)])
    nx, ny = len(xs), len(ys)
    verts, low, cols = [], [], []
    for y in ys:
        for x in xs:
            h = ground_height(x, y)
            verts.append((x, y, h + max(0, y - 9) * 0.02))
            low.append(max(0, min(1, (0.05 - h) / 0.12)))
            c = ground_color(x, y)
            k = 1 + 0.10 * noise.noise((x * 5, y * 5, 2))
            cols.append([v * k for v in c])
    faces = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    mesh = bpy.data.meshes.new("ground")
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    for name, data in (("Col", np.c_[np.array(cols), np.ones(len(cols))]), ("Mask", np.c_[np.array(low), np.zeros((len(low), 2)), np.ones(len(low))])):
        mesh.attributes.new(name, "FLOAT_COLOR", "POINT").data.foreach_set("color", data.astype(np.float32).ravel())
    ob = bpy.data.objects.new("ground", mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


# --- the cabin ----------------------------------------------------------------


def roof_z(x):
    return RIDGE - abs(x) * (RIDGE - EAVE) / HW


def build_cabin(k):
    k.base = HOUSE
    rng = k.rng
    # foundation: rows of stones, a little proud of the wall
    for side in ("front", "right"):
        length = 2 * HW if side == "front" else D
        for row in range(2):
            at = 0.0
            while at < length - 0.05:
                w = min(rng.uniform(0.28, 0.55), length - at)
                z = 0.02 + row * 0.24
                c = rng.choice([C["stone"], C["stone2"], "#9a948c"])
                m = T(-HW + at + w / 2, -0.06, z + 0.1) if side == "front" else T(HW + 0.06, at + w / 2, z + 0.1)
                k.box((w - 0.03, 0.3, 0.22) if side == "front" else (0.3, w - 0.03, 0.22), m @ R("X", rng.uniform(-3, 3)), c, 0.14)
                at += w
    k.slab((-HW, 0.02, 0.1), (HW, D, F - 0.06), C["dark"])
    # floor boards run towards the back wall
    n = 26
    for i in range(n):
        x = -HW + (i + 0.5) * 2 * HW / n
        cut = rng.uniform(1.0, 3.4)
        k.slab((x - HW / n + 0.008, 0.0, F - 0.06), (x + HW / n - 0.008, cut, F), C["floor"], 0.13)
        k.slab((x - HW / n + 0.008, cut + 0.01, F - 0.06), (x + HW / n - 0.008, D, F), C["floor"], 0.13)

    # inner boards of the back wall, up into the gable
    z = F
    while z < RIDGE - 0.15:
        half = HW if z + 0.2 <= EAVE else (RIDGE - z - 0.2) * HW / (RIDGE - EAVE)
        if half > 0.1:
            for a, b in ((-half, rng.uniform(-0.8, 0.8)), (None, half)):
                a = last + 0.01 if a is None else a
                hole = window_hole(z)
                if hole and a < hole[1] and b > hole[0]:
                    if hole[0] > a:
                        k.slab((a, D - 0.12, z + 0.006), (hole[0], D, z + 0.2), C["honey"], 0.09)
                    if b > hole[1]:
                        k.slab((hole[1], D - 0.12, z + 0.006), (b, D, z + 0.2), C["honey"], 0.09)
                else:
                    k.slab((a, D - 0.12, z + 0.006), (b, D, z + 0.2), C["honey"], 0.09)
                last = b
        z += 0.2
    # left wall inside, red boards outside
    z = F
    while z < EAVE - 0.02:
        k.slab((-HW, 0.12, z + 0.006), (-HW + 0.1, D, z + 0.2), C["honey2"], 0.09)
        z += 0.2
    k.slab((-HW - 0.08, 0.0, F - 0.1), (-HW, D, EAVE), C["red2"])
    k.slab((-HW, D, F - 0.1), (HW, D + 0.1, EAVE), C["red2"])
    # right wall: red boards with battens, cream corner posts and a window
    n = 15
    wy0, wy1, wz0, wz1 = 1.55, 2.85, F + 0.85, F + 1.75
    for i in range(n):
        y0, y1 = i * D / n, (i + 1) * D / n
        parts = [(F - 0.1, EAVE)] if y1 < wy0 or y0 > wy1 else [(F - 0.1, wz0), (wz1, EAVE)]
        for a, b in parts:
            k.slab((HW - 0.1, y0 + 0.008, a), (HW + 0.05, y1 - 0.008, b), C["red"], 0.10)
            k.slab((HW + 0.05, y1 - 0.03, a), (HW + 0.085, y1 + 0.02, b), C["red2"], 0.05)
    for y in (0.06, D - 0.02):
        k.slab((HW - 0.12, y - 0.09, F - 0.1), (HW + 0.12, y + 0.09, EAVE), C["cream"], 0.03)
    k.slab((-HW - 0.12, -0.03, F - 0.1), (-HW + 0.12, 0.15, EAVE), C["cream"], 0.03)
    frame(k, "x", HW + 0.07, wy0, wy1, wz0, wz1)
    for y0 in (wy0 - 0.46, wy1 + 0.08):
        k.slab((HW + 0.06, y0, wz0 - 0.04), (HW + 0.13, y0 + 0.38, wz1 + 0.04), C["teal2"], 0.04)
        for s in range(5):
            k.slab((HW + 0.13, y0 + 0.05, wz0 + 0.04 + s * 0.17), (HW + 0.15, y0 + 0.33, wz0 + 0.14 + s * 0.17), C["teal"], 0.05)
    k.slab((HW + 0.05, wy0 - 0.08, wz0 - 0.22), (HW + 0.32, wy1 + 0.08, wz0 - 0.06), C["wood"])
    for i in range(9):
        k.ball(0.09, T(HW + 0.2, wy0 + 0.05 + i * 0.15, wz0 + 0.02 + rng.uniform(-0.02, 0.05)), rng.choice([C["pine"], C["coral"], C["yellow"], C["grass"], "#e88fb0"]), 6, 4)
    window = window_hole(F + 1.2)
    frame(k, "y", D - 0.14, window[0], window[1], F + 0.8, F + 1.6)

    # roof: decking, rafters, shingles, cream edge boards
    for s in (-1, 1):
        run = HW + 0.5
        angle = math.degrees(math.atan2(RIDGE - EAVE, HW)) * s
        length = run / math.cos(math.radians(angle))
        mid = T(s * run / 2, D / 2 - 0.05, roof_z(run / 2) + 0.06) @ R("Y", angle)
        k.box((length, D + 0.9, 0.07), mid, C["wood"], 0.02)
        for i in range(7):
            k.box((length - 0.35, 0.1, 0.13), T(s * run / 2, 0.02 + i * (D - 0.05) / 6, roof_z(run / 2) - 0.03) @ R("Y", angle), C["honey2"], 0.06)
        rows = int(length / 0.255)
        for r in range(rows + 1):
            along = length / 2 - 0.10 - r * 0.255
            at = -0.5 - (r % 2) * 0.17
            while at < D + 0.4:
                w = rng.uniform(0.27, 0.40)
                a, b = max(at, -0.5), min(at + w, D + 0.4)
                if b - a > 0.05:
                    m = mid @ T(s * along, (a + b) / 2 - D / 2 + 0.05, 0.055 + rng.uniform(0, 0.012)) @ R("Y", 4.5 * s)
                    k.box((0.33, b - a - 0.018, 0.03), m, rng.choice([C["slate"], C["slate2"], "#64809c", "#7d95ad"]), 0.12)
                at += w
        for y in (-0.52, D + 0.42):
            k.box((length + 0.06, 0.07, 0.24), mid @ T(0, y - D / 2 + 0.05, 0.0), C["cream"], 0.02)
        k.box((0.07, D + 0.9, 0.12), mid @ T(s * (length / 2 + 0.02), 0, 0.0), C["cream"], 0.02)
    at = -0.5
    while at < D + 0.4:
        k.box((0.34, 0.27, 0.06), T(0, at + 0.14, RIDGE + 0.17), C["slate2"], 0.12)
        at += 0.285
    # a beam across the opening, with the lamp and drying herbs on it
    k.box((2 * HW, 0.16, 0.17), T(0, 0.75, EAVE + 0.02), C["wood"])
    k.box((0.14, 0.14, RIDGE - EAVE - 0.1), T(0, 0.75, (RIDGE + EAVE) / 2), C["wood"])
    for x, c in ((-2.3, C["pine"]), (-1.95, "#a98a4d"), (-1.6, C["pine2"])):
        k.rod((x, 0.75, EAVE - 0.05), (x, 0.75, EAVE - 0.16), 0.012, C["dark"])
        k.cyl(0.10, 0.26, T(x, 0.75, EAVE - 0.29), c, 6, r2=0.03, mask=(0, 0.3, 0))
    # loft with a bed
    k.slab((0.35, 2.7, EAVE - 0.02), (HW - 0.1, D - 0.1, EAVE + 0.08), C["wood"])
    for i in range(6):
        k.slab((0.35 + i * 0.44, 2.68, EAVE - 0.03), (0.77 + i * 0.44, 2.75, EAVE + 0.09), C["honey"], 0.12)
    k.slab((0.55, 3.0, EAVE + 0.1), (2.0, 4.1, EAVE + 0.34), C["cream"])
    k.slab((0.95, 2.97, EAVE + 0.14), (2.03, 4.12, EAVE + 0.42), C["teal"])
    k.slab((1.25, 2.965, EAVE + 0.15), (1.4, 4.13, EAVE + 0.425), C["yellow"])
    k.slab((0.58, 3.1, EAVE + 0.34), (0.9, 4.0, EAVE + 0.46), C["white"])
    for s in (0, 0.36):
        k.rod((0.45 + s, 2.15, F), (0.45 + s, 2.68, EAVE + 0.35), 0.03, C["honey2"])
    for i in range(7):
        t = (i + 0.6) / 7.4
        k.rod((0.45, 2.15 + 0.53 * t, F + (EAVE + 0.35 - F) * t), (0.81, 2.15 + 0.53 * t, F + (EAVE + 0.35 - F) * t), 0.022, C["honey"])


def window_hole(z):
    return (0.95, 2.05) if F + 0.79 <= z < F + 1.59 else None


def frame(k, axis, at, a, b, z0, z1):
    """Window frame with a cross. Glass is left out; the night shows through."""
    t = 0.07
    parts = [((a - t, z0 - t), (b + t, z0)), ((a - t, z1), (b + t, z1 + t)), ((a - t, z0), (a, z1)), ((b, z0), (b + t, z1)),
             (((a + b) / 2 - 0.025, z0), ((a + b) / 2 + 0.025, z1)), ((a, (z0 + z1) / 2 - 0.025), (b, (z0 + z1) / 2 + 0.025))]
    for (p, q), (r, s) in parts:
        if axis == "y":
            k.slab((p, at - 0.03, q), (r, at + 0.05, s), C["cream"], 0.02)
        else:
            k.slab((at - 0.05, p, q), (at + 0.03, r, s), C["cream"], 0.02)


def build_room(k):
    k.base = HOUSE
    rng = k.rng
    # fireplace and chimney
    def stones(x0, x1, y0, y1, z0, z1, hole=None):
        z = z0
        while z < z1 - 0.02:
            h = rng.uniform(0.15, 0.22)
            x = x0
            while x < x1 - 0.02:
                w = min(rng.uniform(0.2, 0.42), x1 - x)
                w = x1 - x if x1 - x - w < 0.1 else w
                cx, cz = x + w / 2, z + h / 2
                if not (hole and hole[0] < cx < hole[1] and cz < hole[2]):
                    out = rng.uniform(0, 0.05)
                    k.slab((x + 0.012, y0 - out, z + 0.01), (x + w - 0.012, y1, min(z + h, z1) - 0.004), rng.choice([C["stone"], C["stone2"], "#a39a90", "#857a78"]), 0.12)
                x += w
            z += h
    fx0, fx1 = -2.25, -0.55
    k.slab((fx0 + 0.05, D - 0.55, F), (fx1 - 0.05, D - 0.1, RIDGE - 0.6), C["dark"])
    stones(fx0, fx1, D - 0.72, D - 0.5, F, F + 1.25, hole=(fx0 + 0.36, fx1 - 0.36, F + 0.8))
    stones(fx0 + 0.3, fx1 - 0.3, D - 0.62, D - 0.4, F + 1.36, RIDGE - 0.35)
    k.slab((fx0 - 0.1, D - 0.92, F + 1.25), (fx1 + 0.1, D - 0.4, F + 1.36), C["wood"])
    k.slab((fx0 + 0.02, D - 1.15, F), (fx1 - 0.02, D - 0.6, F + 0.06), C["stone2"])
    for i, (x, r) in enumerate(((-1.62, 14), (-1.2, -10), (-1.4, 4))):
        k.cyl(0.075, 0.62, T(x + 0.0, D - 0.62, F + 0.13 + 0.1 * (i == 2)) @ R("Z", r) @ R("Y", 90), C["bark"], 7)
    # chimney above the roof
    for s in range(10):
        z0 = roof_z(1.4) - 0.3 + s * 0.27
        for j in range(3):
            for side in (0, 1):
                k.box((0.3, 0.34, 0.255), T(-1.4 + (j - 1) * 0.31, D - 0.75 + side * 0.36, z0 + 0.13) @ R("Z", rng.uniform(-3, 3)), rng.choice([C["stone"], C["stone2"], "#a39a90"]), 0.12)
    k.box((1.12, 0.92, 0.12), T(-1.4, D - 0.57, z0 + 0.32), C["stone2"])
    # mantelpiece: clock, candle, tiny picture
    m = F + 1.36
    k.box((0.2, 0.1, 0.24), T(-1.4, D - 0.78, m + 0.12), C["honey"]); k.box((0.13, 0.02, 0.13), T(-1.4, D - 0.84, m + 0.13), C["white"])
    for x in (-2.0, -0.85):
        k.cyl(0.035, 0.16, T(x, D - 0.8, m + 0.08), C["white"], 6); k.ball(0.028, T(x, D - 0.8, m + 0.19), "#ffd27a", 5, 4, mask=(0, 0, 1))
    k.box((0.24, 0.04, 0.2), T(-1.74, D - 0.74, m + 0.1), C["brass"]); k.box((0.18, 0.02, 0.14), T(-1.74, D - 0.77, m + 0.1), C["teal"])

    # bookcase, left of the fire
    x0, x1 = -HW + 0.12, -2.38
    k.slab((x0, D - 0.42, F), (x1, D - 0.12, F + 2.0), C["wood"])
    for s in range(5):
        z = F + 0.08 + s * 0.39
        k.slab((x0 + 0.04, D - 0.44, z), (x1 - 0.04, D - 0.2, z + 0.33), "#3b2620")
        x = x0 + 0.05
        while x < x1 - 0.1:
            w = rng.uniform(0.035, 0.075)
            if rng.random() > 0.12:
                k.slab((x, D - 0.45, z), (x + w - 0.006, D - 0.2, z + rng.uniform(0.2, 0.31)), rng.choice([C["coral"], C["teal"], C["yellow"], C["white"], C["slate"], "#8d5a8f", C["pine"], C["coral2"]]), 0.12)
            x += w
    # sideboard with a radio and a plant under the window
    k.slab((0.85, D - 0.5, F), (2.35, D - 0.12, F + 0.62), C["wood"])
    for i in range(3):
        k.slab((0.9 + i * 0.49, D - 0.52, F + 0.08), (1.33 + i * 0.49, D - 0.5, F + 0.55), C["honey2"], 0.06)
        k.ball(0.022, T(1.115 + i * 0.49, D - 0.54, F + 0.34), C["brass"], 5, 4)
    k.box((0.42, 0.2, 0.26), T(2.02, D - 0.34, F + 0.75), C["coral2"]); k.box((0.18, 0.02, 0.16), T(1.94, D - 0.45, F + 0.75), C["cream"]); k.ball(0.03, T(2.15, D - 0.45, F + 0.78), "#ffd27a", 5, 4, mask=(0, 0, 0.8))
    k.rod((2.18, D - 0.34, F + 0.88), (2.3, D - 0.34, F + 1.2), 0.008, C["stone"])
    pot(k, 1.08, D - 0.34, F + 0.62, 0.11, 0.42)
    pot(k, 2.7, D - 0.45, F, 0.17, 0.95)
    # pictures on the left wall, a yellow raincoat on a hook, boots under it
    for y, z, w, h, c in ((2.6, F + 1.35, 0.5, 0.42, C["teal"]), (3.25, F + 1.5, 0.34, 0.44, C["coral"]), (3.2, F + 0.95, 0.4, 0.3, C["yellow"])):
        k.box((0.04, w, h), T(-HW + 0.12, y, z), C["brass"]); k.box((0.03, w - 0.1, h - 0.1), T(-HW + 0.14, y, z), c, 0.03)
        k.box((0.02, (w - 0.1) * 0.5, (h - 0.1) * 0.45), T(-HW + 0.158, y, z - 0.03), C["cream"], 0.03)
    k.box((0.05, 1.0, 0.07), T(-HW + 0.13, 1.25, F + 1.62), C["wood"])
    k.cyl(0.15, 0.72, T(-HW + 0.26, 1.0, F + 1.18), C["yellow"], 7, r2=0.09); k.ball(0.1, T(-HW + 0.24, 1.0, F + 1.56), C["yellow"], 7, 5)
    k.cyl(0.05, 0.42, T(-HW + 0.26, 0.82, F + 1.22) @ R("X", 9), C["yellow"], 6); k.cyl(0.05, 0.42, T(-HW + 0.26, 1.18, F + 1.22) @ R("X", -9), C["yellow"], 6)
    k.cyl(0.11, 0.6, T(-HW + 0.24, 1.55, F + 1.24), C["slate2"], 7, r2=0.05)
    for y in (0.92, 1.12):
        k.cyl(0.055, 0.26, T(-HW + 0.3, y, F + 0.13), C["coral2"], 7); k.box((0.2, 0.1, 0.08), T(-HW + 0.38, y, F + 0.04), C["coral2"])
    # rug, side table, lamp over the chair
    for r, c in ((1.18, C["coral2"]), (0.98, C["cream"]), (0.86, C["coral2"]), (0.5, C["yellow"]), (0.4, C["teal2"])):
        k.cyl(r, 0.012, T(-0.1, 1.75, F + 0.008 + (1.2 - r) * 0.012) @ Matrix.Diagonal((1.15, 0.92, 1, 1)), c, 26, vary=0.03)
    k.cyl(0.23, 0.04, T(1.78, 1.45, F + 0.52), C["wood"], 12); k.rod((1.78, 1.45, F), (1.78, 1.45, F + 0.5), 0.035, C["wood"]); k.cyl(0.16, 0.03, T(1.78, 1.45, F + 0.02), C["wood"], 10)
    k.slab((1.62, 1.36, F + 0.54), (1.86, 1.56, F + 0.585), C["slate"]); k.slab((1.64, 1.37, F + 0.585), (1.88, 1.55, F + 0.63), C["yellow"])
    lx, ly = LAMP
    k.rod((lx, ly, roof_z(1.0) - 0.45), (lx, ly, F + 2.18), 0.012, C["dark"]); k.rod((0, ly, roof_z(1.0) - 0.45), (lx + 0.12, ly, roof_z(1.0) - 0.45), 0.04, C["wood"])
    k.cyl(0.27, 0.2, T(lx, ly, F + 2.08), C["brass"], 12, r2=0.07); k.ball(0.075, T(lx, ly, F + 1.98), "#fff0c4", 8, 6, mask=(0, 0, 1))
    armchair(k, HOUSE @ CHAIR)
    # string of small lights along the front rafters
    for s in (-1, 1):
        for i in range(8):
            x = s * (0.3 + i * 0.36)
            k.ball(0.035, T(x, -0.36, roof_z(x) - 0.19 - 0.05 * (i % 2)), ["#ffd27a", "#ff9d7a", "#ffe9b0"][i % 3], 5, 4, mask=(0, 0, 1))


LAMP = (0.95, 1.15)
CHAIR = T(0.98, 1.95, F) @ R("Z", -14)


def pot(k, x, y, z, r, h):
    k.cyl(r * 0.75, r * 1.5, T(x, y, z + r * 0.75), "#c96f4a", 8, r2=r)
    for i in range(13):
        a, t = k.rng.uniform(0, 6.3), k.rng.uniform(0.35, 1)
        tip = (x + math.cos(a) * h * 0.42 * (1.2 - t * 0.6), y + math.sin(a) * h * 0.3, z + r * 1.4 + h * t)
        k.rod((x, y, z + r * 1.4), tip, 0.012, C["pine"])
        k.ball(0.075 * (0.7 + h * 0.5), T(*tip), k.rng.choice([C["pine"], C["grass"], C["teal"]]), 6, 4, squash=(1, 0.6, 1.3))


def armchair(k, m):
    keep, k.base = k.base, m
    c, c2 = C["teal"], C["teal2"]
    k.slab((-0.5, -0.42, 0.12), (0.5, 0.42, 0.42), c2); k.slab((-0.36, -0.46, 0.4), (0.36, 0.3, 0.52), c)
    k.box((0.86, 0.2, 0.86), T(0, 0.4, 0.8) @ R("X", -9), c); k.box((0.7, 0.2, 0.14), T(0, 0.47, 1.26) @ R("X", -9), c)
    for s in (-1, 1):
        k.slab((s * 0.36, -0.42, 0.3), (s * 0.54, 0.4, 0.68), c); k.cyl(0.115, 0.86, T(s * 0.45, -0.01, 0.7) @ R("X", 90), c, 9)
        k.box((0.14, 0.3, 0.5), T(s * 0.4, 0.28, 0.98) @ R("X", -9), c)
        for y in (-0.36, 0.36):
            k.cyl(0.035, 0.13, T(s * 0.42, y, 0.065), C["dark"], 6)
    k.base = keep


# --- the robot ------------------------------------------------------------------


def head(k, m, look=(0, 0), blink=False, sad=False):
    m = m @ R("Z", look[0]) @ R("X", look[1])
    k.base = m
    w, h, d = 0.66, 0.5, 0.52
    k.box((w - 0.12, d, h), T(0, 0, h / 2), C["white"], 0.01); k.box((w, d - 0.08, h - 0.12), T(0, 0, h / 2), C["white"], 0.01)
    k.box((w - 0.16, 0.05, h - 0.18), T(0, -d / 2 - 0.005, h / 2 + 0.005), C["visor"], 0)
    for s in (-1, 1):
        size, z = ((0.075, 0.03, 0.03), h / 2 - 0.03) if blink else ((0.075, 0.03, 0.15), h / 2 + 0.01)
        turn = R("Y", -22 * s) if sad else Matrix.Identity(4)
        k.box(size, T(s * 0.12, -d / 2 - 0.035, z) @ turn, C["coral"], 0, mask=(0, 0, 1))
    k.cyl(0.085, 0.05, T(-w / 2 - 0.02, 0, h / 2) @ R("Y", 90), C["coral2"], 8); k.cyl(0.085, 0.05, T(w / 2 + 0.02, 0, h / 2) @ R("Y", 90), C["coral2"], 8)
    k.rod((0.16, 0.08, h), (0.18, 0.08, h + 0.17), 0.014, C["stone"]); k.ball(0.042, T(0.18, 0.08, h + 0.19), C["coral"], 6, 5, mask=(0, 0, 0.7))


def robot_sit(k, frame):
    """Sits in the armchair with a mug, feet towards the fire."""
    m = HOUSE @ CHAIR
    lift = (0, 0.012, 0.028, 0.012, 0, 0)[frame]
    look = ((14, 6), (14, 6), (14, 4), (14, 6), (14, 6), (40, 2))[frame]
    k.base = m
    k.box((0.42, 0.32, 0.44), T(0, 0.06, 0.74 + lift * 0.5) @ R("X", -8), C["coral"], 0.02); k.box((0.2, 0.03, 0.14), T(0, -0.12, 0.78 + lift * 0.5) @ R("X", -8), C["cream"], 0.02)
    for s in (-1, 1):
        k.rod((s * 0.12, -0.02, 0.6), (s * 0.13, -0.5, 0.6), 0.085, C["coral2"], 7); k.rod((s * 0.13, -0.5, 0.6), (s * 0.13, -0.58, 0.2), 0.075, C["coral2"], 7)
        k.box((0.17, 0.27, 0.12), T(s * 0.13, -0.66, 0.13) @ R("X", 14 if frame % 2 and s > 0 else 4), C["white"], 0.02)
        k.rod((s * 0.24, 0.03, 0.88 + lift * 0.5), (s * 0.27, -0.2, 0.74), 0.062, C["coral"], 7); k.rod((s * 0.27, -0.2, 0.74), (s * 0.07, -0.33, 0.86 + lift), 0.055, C["coral"], 7)
    k.cyl(0.085, 0.15, T(0, -0.36, 0.89 + lift), C["yellow"], 9); k.cyl(0.07, 0.01, T(0, -0.36, 0.968 + lift), "#5a3325", 9)
    head(k, m @ T(0, 0.02, 0.97 + lift), look, blink=frame == 4)
    k.base = Matrix.Identity(4)


def robot_umbrella(k, frame):
    """Stands on the wet rug and holds an umbrella that does not help."""
    m = HOUSE @ T(-0.42, 1.2, F) @ R("Z", -10) @ T((0, 0.018, 0, -0.018)[frame], 0, 0)
    look = ((0, -8), (0, -8), (16, 4), (0, -8))[frame]
    k.base = m
    for s in (-1, 1):
        k.rod((s * 0.11, 0, 0.38), (s * 0.11, 0, 0.06), 0.08, C["coral2"], 7); k.box((0.17, 0.27, 0.11), T(s * 0.11, -0.05, 0.055), C["white"], 0.02)
    k.box((0.42, 0.32, 0.44), T(0, 0, 0.55), C["coral"], 0.02); k.box((0.2, 0.03, 0.14), T(0, -0.165, 0.58), C["cream"], 0.02)
    k.rod((-0.23, 0, 0.7), (-0.3, -0.03, 0.42), 0.06, C["coral"], 7)
    k.rod((0.23, 0, 0.7), (0.44, -0.12, 0.72), 0.06, C["coral"], 7); k.rod((0.44, -0.12, 0.72), (0.43, -0.16, 0.9), 0.055, C["coral"], 7)
    head(k, m @ T(0, 0, 0.78), look, sad=True, blink=False)
    k.base = m @ T(0.43, -0.16, 0) @ R("Y", -7)
    k.rod((0, 0, 0.72), (0, 0, 1.92), 0.018, C["wood"]); k.ball(0.03, T(0, 0, 1.95), C["brass"], 5, 4)
    sides, rad = 8, 0.86
    top = (0, 0, 1.9)
    for i in range(sides):
        a, b = 2 * math.pi * i / sides, 2 * math.pi * (i + 1) / sides
        p, q = [(rad * 0.62 * math.cos(t), rad * 0.62 * math.sin(t), 1.77) for t in (a, b)], [(rad * math.cos(t), rad * math.sin(t), 1.5) for t in (a, b)]
        col = C["yellow"] if i % 2 else "#e9a92f"
        k.add([top, *p], [(0, 1, 2)], col); k.add([p[0], q[0], q[1], p[1]], [(0, 1, 2, 3)], col)
    k.base = Matrix.Identity(4)


# --- the yard -------------------------------------------------------------------


def build_yard(k, slabs):
    rng = k.rng
    k.base = HOUSE
    # porch deck, steps, lantern post, eave shelter for the wood pile
    for i in range(6):
        k.slab((-HW + 0.3, -1.36 + i * 0.22, F - 0.16), (0.9, -1.36 + i * 0.22 + 0.205, F - 0.07), C["honey2"], 0.12)
    k.slab((-HW + 0.34, -1.3, 0.0), (0.86, -0.1, F - 0.17), C["dark"])
    for s in range(2):
        k.slab((-1.95, -1.72 - s * 0.3, 0.02), (-0.75, -1.38 - s * 0.3, F - 0.22 - s * 0.14), C["wood"], 0.08)
    for x in (-HW + 0.36, 0.84):
        k.box((0.12, 0.12, 0.95), T(x, -1.3, 0.55), C["cream"], 0.02); k.box((0.17, 0.17, 0.05), T(x, -1.3, 1.04), C["cream"], 0.02)
    lx, ly = LANTERN
    k.box((0.11, 0.11, 2.2), T(lx, ly, 1.1), C["wood"]); k.box((0.62, 0.08, 0.08), T(lx + 0.22, ly, 2.1), C["wood"]); k.rod((lx, ly, 1.75), (lx + 0.32, ly, 2.08), 0.03, C["wood"])
    k.rod((lx + 0.44, ly, 2.08), (lx + 0.44, ly, 1.98), 0.012, C["dark"])
    k.box((0.2, 0.2, 0.04), T(lx + 0.44, ly, 1.97), C["dark"]); k.box((0.2, 0.2, 0.04), T(lx + 0.44, ly, 1.68), C["dark"]); k.box((0.12, 0.12, 0.2), T(lx + 0.44, ly, 1.82), "#ffe2a0", 0, mask=(0, 0, 1))
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.rod((lx + 0.44 + sx * 0.085, ly + sy * 0.085, 1.68), (lx + 0.44 + sx * 0.085, ly + sy * 0.085, 1.97), 0.012, C["dark"], 4)
    # wood pile along the right wall
    for row in range(4):
        for i in range(9 - row % 2):
            k.cyl(0.115, 0.5, T(HW + 0.42, 0.45 + i * 0.235 + (row % 2) * 0.117 - 0.3, 0.17 + row * 0.2) @ R("Y", 90), rng.choice([C["bark"], C["wood"], "#6e4a35"]), 8)
            k.cyl(0.085, 0.51, T(HW + 0.425, 0.45 + i * 0.235 + (row % 2) * 0.117 - 0.3, 0.17 + row * 0.2) @ R("Y", 90), rng.choice(["#d9aa74", "#c99763"]), 8)
    # chopping block with an axe
    k.base = T(4.55, -1.15, 0.05)
    k.cyl(0.3, 0.42, T(0, 0, 0.2), C["bark"], 11, r2=0.27); k.cyl(0.25, 0.02, T(0, 0, 0.42), "#d9aa74", 11)
    k.rod((0.02, 0, 0.5), (0.48, -0.1, 0.92), 0.025, C["honey"]); k.box((0.2, 0.04, 0.14), T(0.0, 0, 0.5) @ R("Y", 35), C["stone"])
    # washing on a line: somebody forgot it
    a, b = HOUSE @ Vector((lx, ly, 2.0)), Vector((-7.1, 1.5, 2.15))
    k.base = Matrix.Identity(4)
    k.rod((b.x, b.y, 0), (b.x, b.y, 2.3), 0.06, C["wood"])
    pts = [a.lerp(b, t / 14) + Vector((0, 0, -0.28 * math.sin(math.pi * t / 14))) for t in range(15)]
    for p, q in zip(pts, pts[1:]):
        k.rod(p, q, 0.012, C["cream"], 4, mask=(0, 0.25, 0))
    along = (b - a).normalized()
    yaw = math.degrees(math.atan2(along.y, along.x))
    def hang(t, w, h, color, kind):
        p = a.lerp(b, t) + Vector((0, 0, -0.28 * math.sin(math.pi * t)))
        m = T(*p) @ R("Z", yaw)
        n = 5
        for i in range(n):
            z0, z1 = -h * i / n, -h * (i + 1) / n
            k.add([(-w / 2, 0, z0), (w / 2, 0, z0), (w / 2, 0, z1), (-w / 2, 0, z1)], [(0, 1, 2, 3)], color if not (kind == "scarf" and i % 2) else C["cream"], matrix=m, mask=(0, 0.5 + 0.1 * i, 0), vary=0.03)
        if kind == "shirt":
            for s in (-1, 1):
                k.add([(s * w / 2, 0, 0), (s * (w / 2 + 0.2), 0, -0.24), (s * (w / 2 + 0.1), 0, -0.32), (s * w / 2, 0, -0.18)], [(0, 1, 2, 3)], color, matrix=m, mask=(0, 0.6, 0), vary=0.03)
        for s in (-0.4, 0.4):
            k.box((0.035, 0.04, 0.09), m @ T(s * w, 0, 0.0), C["yellow"], mask=(0, 0.3, 0))
    hang(0.27, 0.5, 0.62, C["coral"], "shirt"); hang(0.47, 0.42, 0.5, C["cream"], "shirt"); hang(0.62, 0.2, 0.95, C["teal"], "scarf"); hang(0.8, 0.56, 0.66, C["slate"], "shirt")
    # mailbox by the path
    k.base = T(2.75, -5.6, 0.05) @ R("Z", 24)
    k.box((0.09, 0.09, 1.0), T(0, 0, 0.5), C["wood"]); k.box((0.3, 0.52, 0.2), T(0, 0, 1.06), C["coral"], 0.02); k.cyl(0.15, 0.52, T(0, 0, 1.16) @ R("X", 90), C["coral"], 10, vary=0.02)
    k.box((0.02, 0.06, 0.2), T(0.165, 0.05, 1.26), C["yellow"])
    # fence to the right, running back into the trees
    k.base = Matrix.Identity(4)
    fence = [(5.6, -2.6), (7.1, -2.2), (8.6, -1.7), (10.1, -1.0)]
    fence2 = [(-8.9, -2.6), (-7.5, -3.1), (-6.1, -3.7)]
    for line in (fence, fence2):
        for x, y in line:
            k.box((0.12, 0.12, 0.95), T(x, y, 0.45) @ R("Y", rng.uniform(-4, 4)), C["wood"])
        for (x0, y0), (x1, y1) in zip(line, line[1:]):
            for z in (0.42, 0.75):
                k.rod((x0, y0, z + rng.uniform(-0.04, 0.04)), (x1, y1, z + rng.uniform(-0.04, 0.04)), 0.04, C["wood"], 5)
    # flagstones on the path
    for (ax, ay), (bx, by) in zip(PATH, PATH[1:]):
        n = max(1, int(math.hypot(bx - ax, by - ay) / 0.62))
        for i in range(n):
            t = (i + 0.5) / n
            for side in (-0.28, 0.3):
                x, y = ax + (bx - ax) * t + side + rng.uniform(-0.1, 0.1), ay + (by - ay) * t + rng.uniform(-0.16, 0.16)
                h = ground_height(x, y)
                slabs.cyl(rng.uniform(0.2, 0.3), 0.07, T(x, y, h + 0.02) @ Matrix.Diagonal((1.1, 0.85, 1, 1)) @ R("Z", rng.uniform(0, 60)), rng.choice([C["stone"], C["stone2"], "#9b9486"]), 7, vary=0.12)
    # rocks and mushrooms
    for x, y, r in ((-4.9, -2.3, 0.42), (-5.4, -2.0, 0.28), (3.2, -1.9, 0.3), (5.9, -4.3, 0.46), (6.5, -4.6, 0.3), (-7.6, -7.2, 0.5), (7.6, -8.4, 0.42), (-2.7, -9.4, 0.34), (2.2, -3.0, 0.2), (8.4, 0.6, 0.6)):
        k.rock(r, T(x, y, r * 0.25) @ R("Z", rng.uniform(0, 180)), rng.choice([C["stone"], C["stone2"]]))
    for x, y in ((-4.45, -2.6), (-4.7, -2.95), (-4.25, -2.85), (5.4, -4.7), (5.65, -4.95)):
        s = rng.uniform(0.7, 1.2)
        k.cyl(0.035 * s, 0.16 * s, T(x, y, 0.12), C["cream"], 6); k.ball(0.11 * s, T(x, y, 0.2 * s + 0.05), C["coral"], 8, 5, squash=(1, 1, 0.7))
    k.base = Matrix.Identity(4)


def facing(points):
    """Winds a triangle so that its front looks at the camera; Cycles flips the normals of back faces."""
    p, q, r = points
    return (q - p).cross(r - p).dot(CAM - p) > 0


def pine(k, trunk, x, y, h, r, seed):
    """Rings of small needle clumps around a dark core, lit as if they were one cone."""
    rng = random.Random(seed)
    trunk.rod((x, y, -0.1), (x, y, h * 0.8), 0.05 + h * 0.018, C["bark"], 7)
    tone = rng.uniform(0.85, 1.15)
    tiers = int(h * 2.6)
    for t in range(tiers):
        u = t / (tiers - 1)
        z = h * (0.12 + 0.88 * u)
        rad = r * (1 - u) ** 0.8 * (0.8 + 0.3 * ((t * 7) % 3) / 2) + 0.06
        sway = 0.25 + 0.55 * u
        k.cyl(rad * 0.62, h / tiers * 1.7, T(x, y, z - 0.25 * rad), tuple(c * 0.32 * tone for c in hexc(C["pine2"])), 9, r2=rad * 0.3, mask=(0, sway, 0))
        for i in range(int(12 + rad * 46)):
            a = 2 * math.pi * rng.random()
            if math.sin(a) > 0.5:
                continue
            k2 = rad * rng.uniform(0.5, 1.08)
            p = Vector((x + math.cos(a) * k2, y + math.sin(a) * k2, z - 0.42 * k2 + rng.uniform(-0.06, 0.06)))
            n = Vector((math.cos(a), math.sin(a), 0.7 + rng.uniform(-0.2, 0.2))).normalized()
            out, side = Vector((math.cos(a), math.sin(a), -0.7)), Vector((-math.sin(a), math.cos(a), 0))
            s = rng.uniform(0.12, 0.24) * (0.7 + 0.4 * (1 - u))
            tri = [p - side * s * 0.75 - out * s * 0.6, p + side * s * 0.75 - out * s * 0.6, p + out * s * 1.5]
            if not facing(tri):
                tri.reverse()
            base = mixc(hexc(C["pine2"]), hexc(C["pine"]), rng.random())
            k.add(tri, [(0, 1, 2)], tuple(c * tone * (0.55 + 0.6 * k2 / rad) for c in base), mask=(0, sway, 0), normals=[n] * 3, vary=0.14)


def build_plants(mat, trunk):
    k = Kit("foliage", 5)
    trees = [(-9.4, 5.2, 6.3, 1.9), (-7.3, 8.6, 7.0, 2.1), (-5.0, 7.0, 5.6, 1.7), (-11.6, 8.8, 7.6, 2.2), (-2.9, 10.8, 6.4, 1.9), (0.2, 12.5, 6.2, 1.9), (3.1, 11.6, 5.4, 1.7), (5.6, 9.0, 4.6, 1.5), (8.2, 9.4, 5.6, 1.8), (10.4, 5.4, 6.6, 1.9),
             (7.7, 3.6, 3.7, 1.2), (-8.9, 0.7, 4.7, 1.5), (12.4, 10.5, 7.2, 2.1), (-10.8, -1.8, 3.8, 1.3), (9.9, 0.2, 2.6, 0.9), (-6.2, 4.2, 3.2, 1.0), (13.2, 2.4, 5.2, 1.6), (6.6, 12.5, 5.0, 1.6), (-14.0, 4.0, 7.0, 2.0)]
    for i, tree in enumerate(trees):
        pine(k, trunk, *tree, seed=40 + i)
    pines = k.build(mat)
    k = Kit("grass", 7)
    rng = random.Random(8)
    up = Vector((0, 0, 1))
    placed = 0
    while placed < 9500:
        x, y = rng.uniform(-13, 13), rng.uniform(-15.5, 9)
        lx, ly = to_house(x, y)
        if -HW - 0.1 < lx < HW + 0.75 and -2.0 < ly < D + 0.2:
            continue
        if path_distance(x, y) < 0.85 + 0.25 * noise.noise((x * 1.3, y * 1.3, 9)) or ground_height(x, y) < 0.03:
            continue
        thick = noise.noise((x * 0.5, y * 0.5, 20))
        if thick < -0.12 and rng.random() < 0.75:
            continue
        placed += 1
        z = ground_height(x, y)
        tall = rng.uniform(0.09, 0.2) * (1.35 if thick > 0.2 else 1) * (1.6 if rng.random() < 0.04 else 1)
        c = ground_color(x, y)
        for b in range(3):
            a = rng.uniform(0, 6.3)
            bx, by = x + rng.uniform(-0.07, 0.07), y + rng.uniform(-0.05, 0.05)
            tip = (bx + math.cos(a) * tall * 0.4, by - abs(math.sin(a)) * tall * 0.3, z + tall)
            k.add([(bx - 0.022, by, z - 0.02), (bx + 0.022, by, z - 0.02), tip], [(0, 1, 2)], tuple(v * rng.uniform(1.0, 1.35) for v in c), mask=(0, 0.12, 0), normals=[up] * 3)
        if rng.random() < 0.02:
            k.ball(0.04, T(x, y, z + tall + 0.02), rng.choice([C["cream"], C["yellow"], "#e88fb0", "#9fb8e8"]), 5, 3, mask=(0, 0.2, 0))
    return k.build(mat)


# --- rendering ------------------------------------------------------------------

LANTERN = (-HW + 0.05, -1.75)


def material():
    mat = bpy.data.materials.new("paint")
    nt = mat.node_tree
    nt.nodes.clear()
    out, bsdf = nt.nodes.new("ShaderNodeOutputMaterial"), nt.nodes.new("ShaderNodeBsdfDiffuse")
    nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
    for name in ("Col", "Mask"):
        attr = nt.nodes.new("ShaderNodeAttribute")
        attr.attribute_name = name
        if name == "Col":
            nt.links.new(attr.outputs["Color"], bsdf.inputs["Color"])
        aov = nt.nodes.new("ShaderNodeOutputAOV")
        aov.aov_name = "Col_out" if name == "Col" else "Mask_out"
        nt.links.new(attr.outputs["Color"], aov.inputs["Color"])
    return mat


def light(name, kind, where, power, group, radius=0.1, aim=None, angle=0.5):
    data = bpy.data.lights.new(name, kind)
    data.energy = power
    if kind == "SUN":
        data.angle = math.radians(angle)
    else:
        data.shadow_soft_size = radius
    ob = bpy.data.objects.new(name, data)
    ob.location = where
    if aim is not None:
        ob.rotation_euler = (Vector(aim) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
    ob.lightgroup = group
    ob.visible_camera = False
    bpy.context.scene.collection.objects.link(ob)
    return ob


def camera(name, where, aim, width=VIEW_WIDTH):
    data = bpy.data.cameras.new(name)
    data.sensor_width = 36
    data.lens = 36 * abs(CAM.y) / width
    data.clip_end = 400
    ob = bpy.data.objects.new(name, data)
    ob.location = where
    ob.rotation_euler = (Vector(aim) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(ob)
    return ob


def setup(samples):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    s.cycles.device = "GPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = False
    s.cycles.use_denoising = False
    s.cycles.max_bounces = 6
    s.cycles.sample_clamp_indirect = 4
    s.cycles.diffuse_bounces = 5
    s.cycles.pixel_filter_type = "BOX"
    s.cycles.filter_width = 0.01
    s.render.film_transparent = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.media_type = "MULTI_LAYER_IMAGE"
    s.render.image_settings.file_format = "OPEN_EXR_MULTILAYER"
    s.render.image_settings.color_depth = "32"
    vl = bpy.context.view_layer
    vl.use_pass_z = vl.use_pass_normal = True
    for name in ("Col_out", "Mask_out"):
        aov = vl.aovs.add()
        aov.name, aov.type = name, "COLOR"
    for g in GROUPS:
        vl.lightgroups.add(name=g)
    world = bpy.data.worlds.new("sky")
    s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value, bg.inputs[1].default_value = (1, 1, 1, 1), 1.0
    world.lightgroup = "sky"


def render(cam, path, box=None):
    s = bpy.context.scene
    s.camera = cam
    s.render.use_border = bool(box)
    s.render.use_crop_to_border = bool(box)
    if box:
        x, y, w, h = box
        s.render.border_min_x, s.render.border_max_x = x / W, (x + w) / W
        s.render.border_min_y, s.render.border_max_y = 1 - (y + h) / H, 1 - y / H
    s.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--out", type=Path, required=True)
    p.add_argument("--samples", type=int, default=256)
    p.add_argument("--only", default="main,bare,mirror,top,robot")
    o = p.parse_args(sys.argv[sys.argv.index("--") + 1:])
    o.out = o.out.resolve()
    o.out.mkdir(parents=True, exist_ok=True)
    only = o.only.split(",")
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    setup(o.samples)
    mat = material()
    ground = build_ground(mat)
    k = Kit("cabin", 3); build_cabin(k); cabin = k.build(mat)
    k = Kit("room", 4); build_room(k); k.build(mat)
    trunk = Kit("yard", 6); slabs = Kit("slabs", 11); build_yard(trunk, slabs); slabs = slabs.build(mat); grass = build_plants(mat, trunk); trunk.build(mat)
    frames = []
    for name, make, count in (("sit", robot_sit, 6), ("wet", robot_umbrella, 4)):
        for i in range(count):
            k = Kit(f"{name}{i}", 9); make(k, i); frames.append(k.build(mat))
    show = lambda which: [setattr(ob, "hide_render", ob.name != which) for ob in frames]
    show("sit0")

    fire = HOUSE @ Vector((-1.4, D - 0.95, F + 0.42))
    lamp = HOUSE @ Vector((*LAMP, F + 1.86))
    lant = HOUSE @ Vector((LANTERN[0] + 0.44, LANTERN[1] - 0.02, 1.60))
    light("fire", "POINT", fire, 60, "fire", 0.16)
    light("lamp", "POINT", lamp, 60, "lamp", 0.07)
    light("lantern", "POINT", lant, 60, "lantern", 0.05)
    light("moon", "SUN", (9, 14, 15), 3.0, "moon", aim=(0, 0, 0), angle=1.2)
    light("bolt", "SUN", (15, 1, 9), 3.0, "bolt", aim=(0, 0, 0), angle=0.4)
    cam = camera("cam", CAM, AIM)
    mirror = camera("mirror", (CAM.x, CAM.y, -CAM.z), (AIM.x, AIM.y, -AIM.z))
    top = camera("top", (0, 0, 40), (0, 0.0001, 0))
    top.data.type, top.data.ortho_scale = "ORTHO", 26
    top.rotation_euler = (0, 0, 0)

    from bpy_extras.object_utils import world_to_camera_view as wv
    s = bpy.context.scene
    bpy.context.view_layer.update()
    at = lambda v: tuple(round(c, 4) for c in (lambda q: (q.x * W, (1 - q.y) * H, q.z))(wv(s, cam, v)))
    m = cam.matrix_world
    info = {"cam": list(CAM), "right": list(m.col[0][:3]), "up": list(m.col[1][:3]), "back": list(m.col[2][:3]), "tan": 18 / cam.data.lens, "w": W, "h": H,
            "fire": [*fire], "lamp": [*lamp], "lantern": [*lant], "house": [list(r) for r in HOUSE], "floor": F, "half": HW, "depth": D, "eave": EAVE, "ridge": RIDGE,
            "chimney": [*(HOUSE @ Vector((-1.4, D - 0.57, RIDGE + 0.9)))], "mug": [*(HOUSE @ CHAIR @ Vector((0, -0.36, 1.0)))], "firePx": at(fire), "lampPx": at(lamp), "lanternPx": at(lant), "topScale": 26, "box": list(ROBOT_BOX), "chimneyPx": at(HOUSE @ Vector((-1.4, D - 0.57, RIDGE + 1.75))), "mugPx": at(HOUSE @ CHAIR @ Vector((0, -0.36, 1.0)))}
    import json
    (o.out / "info.json").write_text(json.dumps(info, indent=1))
    print("INFO", info["firePx"], info["lampPx"], info["lanternPx"])
    if "main" in only:
        render(cam, o.out / "main.exr")
    if "bare" in only:  # the light on the ground under the grass; the blades take it over
        grass.visible_camera = False
        render(cam, o.out / "bare.exr")
        grass.visible_camera = True
    if "mirror" in only:
        ground.visible_camera = grass.visible_camera = slabs.visible_camera = False
        render(mirror, o.out / "mirror.exr")
        ground.visible_camera = grass.visible_camera = slabs.visible_camera = True
    if "top" in only:
        s.render.resolution_x = s.render.resolution_y = 256
        keep, s.cycles.samples = s.cycles.samples, 1
        render(top, o.out / "top.exr")
        s.render.resolution_x, s.render.resolution_y, s.cycles.samples = W, H, keep
    if "robot" in only:
        for ob in frames:
            show(ob.name)
            render(cam, o.out / f"{ob.name}.exr", ROBOT_BOX)


ROBOT_BOX = (196, 128, 104, 112)
if __name__ == "__main__":
    main()
