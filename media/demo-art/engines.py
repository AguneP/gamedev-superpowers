"""The sets of the engine history demos, as small mesh files.

blender -b --factory-startup -t 4 -P media/demo-art/engines.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is depot (what a game engine does), caretaker (engine family trees), harbor (renderware and middleware) or island (rage engine history).
Shapes, colors, baked light and the file layout are those of levels.py.
Blender faces +y with z up, the file faces -z with y up.
"""
import math
import random
import sys
from pathlib import Path

from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
import levels  # noqa: E402
from dive import C, Part, at, bezier, dome, turn  # noqa: E402
from levels import CLOTH, GLOW, LEAF, MATTE, METAL, STONE, Bush, scaled, worn  # noqa: E402

WOOD, RUBBER = 7, 8
C.update(yellow="#f2a51e", yellow2="#c97a12", charcoal="#2b2d33", tire="#1d1e22", steel="#9aa6b0", steel2="#5c6872", red="#d8432f", cream="#f1e6cd", skin="#e8a77c", overall="#2f6fae", helmet="#f4f0e4",
         plank="#c48a4e", plank2="#a06c38", nail="#4a4038", chest="#7d4424", chest2="#5b2f1a", gold="#f0b63c", green="#3fae62", green2="#2a8a4d", belly="#f3dfa2", horn="#f6ecd2", wing="#e2604a", claw="#f6ecd2", maw="#7a1f2e",
         wall="#7f9aa6", wall2="#5e7986", pane="#ffe2a8", shelf="#c9502f", box1="#c99f68", box2="#8fb3b0", box3="#d8c9a4", lampshade="#2f4e57", bulb="#fff0c8", castle="#a99f92", castle2="#8b8279", roof="#4d5f86", flag="#c8372a", flag2="#e9b44c",
         enamel="#1f4a50", enamel2="#17383d", brass="#d9a441", bakelite="#241d1b", cart="#3a3d46", cart2="#2a2c33", copper="#cf7a44", door="#6d7f86")


def maker(parts):
    def new(name, distance=0.6, floor=False, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p
    return new


# ---------------------------------------------------------------- what the forklift and the dragon are made of
def forklift(new):
    b = new("truck", 0.7, True)
    b.box((1.10, 1.45, 0.42), "yellow", METAL, at(0, 0.02, 0.46), 0.10, 3)
    b.box((1.14, 0.55, 0.86), "yellow", METAL, at(0, -0.74, 0.68), 0.20, 4)          # the weight at the back
    b.box((1.16, 0.10, 0.12), "charcoal", MATTE, at(0, -1.00, 0.40), 0.03)
    for k in range(4):
        b.box((0.62, 0.03, 0.035), "charcoal", MATTE, at(0, -1.012, 0.62 + k * 0.085), 0.01, 1)
    b.box((1.12, 0.50, 0.10), "charcoal", MATTE, at(0, 0.36, 0.70), 0.03)             # floor of the cab
    b.box((0.62, 0.24, 0.44), "yellow2", METAL, at(0, 0.62, 0.88), 0.06, 3)           # dashboard
    b.tube([(0, 0.52, 1.06), (0, 0.38, 1.18)], 0.030, "charcoal", steps=8)
    b.tube([(0.17 * math.cos(a), 0.36 + 0.09 * math.sin(a), 1.20 + 0.14 * math.sin(a)) for a in (k * math.pi / 8 for k in range(17))], 0.024, "charcoal", steps=6, caps=False)
    b.box((0.58, 0.46, 0.14), "charcoal", CLOTH, at(0, -0.28, 0.98), 0.05, 3)
    b.box((0.56, 0.13, 0.46), "charcoal", CLOTH, at(0, -0.52, 1.20) @ turn("X", 8), 0.05, 3)
    for x in (-0.50, 0.50):                                                           # the roof guard
        b.tube(bezier((x, 0.72, 0.72), (x, 0.66, 1.30), (x, 0.52, 1.80), (x, 0.42, 1.98), 10), 0.036, "charcoal", METAL, 8)
        b.tube(bezier((x, -0.70, 1.02), (x, -0.70, 1.40), (x, -0.66, 1.85), (x, -0.56, 1.98), 10), 0.036, "charcoal", METAL, 8)
        b.tube([(x, 0.44, 1.98), (x, -0.58, 1.98)], 0.036, "charcoal", METAL, 8)
        b.ball(0.085, "bulb", GLOW, at(x * 0.86, 0.79, 1.02), 10, 6, (1, 0.6, 1))
        b.lathe([(0.08, -0.05), (0.105, 0.0), (0.105, 0.05), (0.085, 0.06)], "charcoal", METAL, at(x * 0.86, 0.75, 1.02) @ turn("X", -90), 12)
        b.box((0.09, 0.07, 1.86), "steel2", METAL, at(x * 0.62, 0.93, 1.06), 0.02)     # the mast
        b.tube([(x * 0.40, 0.90, 0.25), (x * 0.40, 0.90, 1.55)], 0.032, "steel", METAL, 8)
    for k in range(6):
        b.tube([(-0.50, 0.38 - k * 0.18, 1.985), (0.50, 0.38 - k * 0.18, 1.985)], 0.022, "charcoal", METAL, 6)
    for z in (0.30, 1.05, 1.96):
        b.box((0.72, 0.06, 0.09), "steel2", METAL, at(0, 0.93, z), 0.02)
    b.lathe([(0.001, 0.19), (0.05, 0.18), (0.075, 0.12), (0.080, 0.0)], "red", GLOW, at(0, -0.62, 2.0), 12)
    # the driver
    b.box((0.40, 0.27, 0.46), "overall", CLOTH, at(0, -0.34, 1.30), 0.11, 4)
    for x in (-1, 1):
        b.box((0.055, 0.29, 0.36), "red", CLOTH, at(x * 0.11, -0.33, 1.37), 0.02)
        b.tube(bezier((x * 0.20, -0.32, 1.45), (x * 0.33, -0.20, 1.30), (x * 0.26, 0.10, 1.20), (x * 0.14, 0.33, 1.24), 8), lambda u: 0.066 - 0.014 * u, "overall", CLOTH, 9)
        b.ball(0.066, "cream", CLOTH, at(x * 0.14, 0.34, 1.25), 9, 6)
        b.tube(bezier((x * 0.12, -0.22, 1.08), (x * 0.14, 0.02, 1.12), (x * 0.15, 0.14, 1.05), (x * 0.15, 0.20, 0.80), 8), lambda u: 0.086 - 0.016 * u, "overall", CLOTH, 9)
        b.box((0.13, 0.24, 0.10), "charcoal", MATTE, at(x * 0.15, 0.27, 0.79), 0.04, 3)
    head = new("driver", 0.3, joint=(0, -0.33, 1.52))
    head.ball(0.165, "skin", MATTE, at(0, -0.32, 1.66), 18, 12, (0.94, 0.98, 1.05))
    head.ball(0.036, "skin", MATTE, at(0, -0.155, 1.645), 8, 6)
    head.lathe([(0.225, 1.70), (0.232, 1.715), (0.186, 1.74), (0.180, 1.80)] + dome(0.180, 1.80, 0.105, 6)[1:], "helmet", METAL, at(0, -0.32, 0) @ scaled(1, 1.08, 1), 24)
    head.box((0.050, 0.34, 0.03), "red", METAL, at(0, -0.34, 1.895), 0.012)
    for x in (-1, 1):
        head.ball(0.021, "tire", MATTE, at(x * 0.062, -0.168, 1.685), 8, 6)
        head.tube([(x * 0.02, -0.150, 1.615), (x * 0.055, -0.150, 1.606), (x * 0.085, -0.168, 1.618)], 0.018, "chest2", MATTE, 6)   # a mustache
    forks = new("forks", 0.5, joint=(0, 0.98, 0))
    forks.box((0.92, 0.055, 0.10), "charcoal", METAL, at(0, 1.00, 0.20), 0.02)
    forks.box((0.92, 0.055, 0.10), "charcoal", METAL, at(0, 1.00, 0.52), 0.02)
    for k in range(5):
        forks.box((0.045, 0.045, 0.62), "charcoal", METAL, at(-0.40 + k * 0.20, 1.00, 0.70), 0.012, 1)
    forks.box((0.90, 0.045, 0.06), "charcoal", METAL, at(0, 1.00, 1.02), 0.015)
    for x in (-0.27, 0.27):
        forks.box((0.13, 0.05, 0.50), "steel", METAL, at(x, 1.05, 0.30), 0.015)
        forks.box((0.13, 0.92, 0.045), "steel", METAL, at(x, 1.50, 0.065), 0.015)
    wheel = new("wheel", 0.3)
    side = turn("Y", 90)
    wheel.lathe([(0.13, -0.12), (0.24, -0.12), (0.275, -0.09), (0.275, 0.09), (0.24, 0.12), (0.13, 0.12)], "tire", MATTE, side, 28)
    wheel.lathe([(0.001, 0.105), (0.05, 0.105), (0.07, 0.085), (0.135, 0.095), (0.15, 0.12)], "cream", METAL, side, 20)
    wheel.lathe([(0.15, -0.12), (0.135, -0.095), (0.07, -0.085), (0.05, -0.105), (0.001, -0.105)], "cream", METAL, side, 20)
    for k in range(14):
        a = 2 * math.pi * k / 14
        wheel.box((0.21, 0.052, 0.03), "charcoal", MATTE, turn("X", math.degrees(a)) @ at(0, 0, 0.276), 0.01, 1)


def dragon(new):
    b = new("dragon", 0.7, True)
    b.ball(1, "green", MATTE, at(0, -0.10, 0.80), 30, 18, (0.56, 0.78, 0.50))
    b.ball(1, "green", MATTE, at(0, 0.38, 0.98), 26, 16, (0.44, 0.44, 0.46))
    b.ball(1, "belly", MATTE, at(0, 0.10, 0.665), 28, 16, (0.46, 0.80, 0.39))
    for k in range(5):                                                                 # folds across the belly
        b.tube([(0.40 * math.sin(a) * (1 - 0.05 * k), 0.72 - k * 0.09 + 0.05 * math.cos(a), 0.92 - k * 0.105 - 0.05 * math.cos(a)) for a in (j * math.pi / 10 - math.pi / 2 for j in range(11))], 0.018, "belly", MATTE, 5)
    for k in range(7):                                                                 # plates along the back
        u = k / 6
        y, z = 0.55 - 1.25 * u, 1.38 - 0.08 * abs(u - 0.4) - 0.34 * max(0, u - 0.6)
        b.lathe([(0.115, -0.06), (0.10, 0.02), (0.05, 0.12), (0.001, 0.19)], "wing", MATTE, at(0, y, z) @ turn("X", 14) @ scaled(0.42, 1.2, 1.0 - 0.25 * abs(u - 0.35)), 10)
    rng = random.Random(3)
    for k in range(26):                                                                # spots
        a, u = rng.uniform(-1.1, 1.1), rng.uniform(-0.75, 0.55)
        n = Vector((math.sin(a), 0, math.cos(a)))
        r = math.sqrt(max(0.05, 1 - (u / 0.9) ** 2))
        b.ball(rng.uniform(0.03, 0.06), "green2", MATTE, at(n.x * 0.55 * r, -0.10 + u * 0.86, 0.80 + n.z * 0.49 * r), 7, 5, (1, 1, 0.5))
    tail = new("tail", 0.5, joint=(0, -0.72, 0.72))
    line = bezier((0, -0.60, 0.80), (0, -1.15, 0.62), (0, -1.55, 0.20), (0, -2.10, 0.46), 18)
    tail.tube(line, lambda u: 0.36 * (1 - u) ** 0.85 + 0.035, "green", steps=16, extra=lambda u: 0.55 * u * u)
    for k in range(6):
        p = line[2 + k * 2]
        u = (2 + k * 2) / 18
        start = len(tail.v)
        tail.lathe([(0.085 * (1 - u * 0.5), -0.03), (0.05, 0.07), (0.001, 0.15 * (1 - 0.4 * u))], "wing", MATTE, at(0, p.y, p.z + 0.33 * (1 - u) ** 0.85 + 0.02) @ scaled(0.45, 1.2, 1), 8)
        for j in range(start, len(tail.v)):
            tail.extra[j] = 0.55 * u * u
    start = len(tail.v)
    tail.lathe([(0.001, -0.10), (0.17, 0.0), (0.12, 0.10), (0.001, 0.36)], "wing", MATTE, at(0, -2.08, 0.45) @ turn("X", 62) @ scaled(1.1, 0.35, 1), 12)
    for j in range(start, len(tail.v)):
        tail.extra[j] = 0.55
    head = new("dhead", 0.5, joint=(0, 0.52, 1.10))
    head.tube(bezier((0, 0.42, 1.00), (0, 0.62, 1.20), (0, 0.58, 1.42), (0, 0.70, 1.66), 10), lambda u: 0.29 - 0.07 * math.sin(math.pi * min(1, u * 1.1)), "green", steps=18)
    head.ball(1, "green", MATTE, at(0, 0.76, 1.74), 24, 16, (0.33, 0.36, 0.30))
    head.ball(1, "green", MATTE, at(0, 1.05, 1.66), 22, 14, (0.25, 0.30, 0.165))
    for x in (-1, 1):
        head.ball(0.085, "green", MATTE, at(x * 0.12, 1.26, 1.76), 12, 8)
        head.ball(0.030, "maw", MATTE, at(x * 0.125, 1.325, 1.785), 8, 5)
        head.ball(0.135, "horn", METAL, at(x * 0.185, 0.93, 1.93), 16, 10, (0.85, 0.9, 1.05))
        head.ball(0.070, "tire", METAL, at(x * 0.205, 1.030, 1.945), 12, 8, (0.75, 0.55, 1.1))
        head.ball(0.020, "bulb", GLOW, at(x * 0.190, 1.070, 1.985), 6, 4)
        head.tube(bezier((x * 0.16, 0.62, 1.96), (x * 0.24, 0.50, 2.12), (x * 0.30, 0.36, 2.20), (x * 0.27, 0.24, 2.36), 8), lambda u: 0.062 * (1 - u) + 0.010, "horn", MATTE, 9)
        head.tube(bezier((x * 0.28, 0.66, 1.72), (x * 0.42, 0.58, 1.76), (x * 0.52, 0.50, 1.80), (x * 0.56, 0.38, 1.90), 6), lambda u: 0.055 * math.sin(math.pi * (0.25 + 0.75 * u)) + 0.008, "wing", MATTE, 7)
        for k in range(3):
            head.lathe([(0.001, -0.075), (0.026, 0.01)], "horn", MATTE, at(x * (0.10 + k * 0.05), 1.29 - k * 0.10, 1.555 + k * 0.01), 6)
    head.lathe([(0.075, -0.02), (0.05, 0.07), (0.001, 0.16)], "wing", MATTE, at(0, 0.66, 2.02) @ scaled(0.45, 1.3, 1), 8)
    jaw = new("jaw", 0.3, joint=(0, 0.82, 1.56))
    jaw.ball(1, "green", MATTE, at(0, 1.03, 1.515), 20, 10, (0.215, 0.265, 0.075))
    jaw.ball(1, "maw", MATTE, at(0, 1.03, 1.560), 18, 8, (0.180, 0.225, 0.045))
    jaw.ball(1, "flag", MATTE, at(0, 1.09, 1.590), 12, 8, (0.085, 0.180, 0.030))
    wing = new("dwing", 0.4, joint=(0.30, 0.18, 1.22))
    bones = [Vector((0.30, 0.18, 1.22)), Vector((0.78, 0.22, 1.86)), Vector((1.95, 0.05, 1.98)), Vector((1.78, -0.55, 1.50)), Vector((1.28, -0.85, 1.22)), Vector((0.72, -0.72, 1.06))]
    wing.tube([bones[0], (bones[0] + bones[1]) / 2 + Vector((0.05, 0.03, -0.02)), bones[1]], lambda u: 0.085 - 0.03 * u, "green", steps=10)
    for tip in bones[2:]:
        wing.tube([bones[1], (bones[1] + tip) / 2 + Vector((0, 0, 0.10)), tip], lambda u: 0.045 - 0.030 * u, "green", steps=8)
    wing.ball(0.065, "green", MATTE, at(*bones[1]), 10, 7)
    ring = bones[2:] + [Vector((0.30, -0.42, 1.10))]
    for a, c in zip(ring, ring[1:]):
        n, m = 6, 5
        rows = []
        for i in range(n + 1):
            s = i / n
            rim = a.lerp(c, s) + (bones[1] - a.lerp(c, s)) * 0.20 * math.sin(math.pi * s)
            rows += [bones[1].lerp(rim, j / m) + Vector((0, 0, 0.10 * math.sin(math.pi * j / m) * (1 - 0.5 * math.sin(math.pi * s)))) for j in range(m + 1)]
        wing.add(rows, [(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j) for i in range(n) for j in range(m)], "wing", CLOTH)
    leg = new("dleg", 0.3, joint=(0, 0, 0.62))
    leg.ball(1, "green", MATTE, at(0, 0, 0.56), 16, 10, (0.20, 0.25, 0.27))
    leg.tube([(0, 0, 0.55), (0, -0.03, 0.30), (0, 0.02, 0.10)], lambda u: 0.175 - 0.035 * u, "green", steps=14)
    leg.ball(1, "green", MATTE, at(0, 0.06, 0.085), 16, 8, (0.185, 0.235, 0.095))
    for x in (-0.105, 0, 0.105):
        leg.lathe([(0.042, 0), (0.034, 0.06), (0.001, 0.13)], "claw", MATTE, at(x, 0.22, 0.055) @ turn("X", -78), 8)


def boxes(new):
    crate = new("crate", 0.25)
    h = 0.45
    for axis, a in (("Z", 0), ("Z", 90), ("Z", 180), ("Z", 270), ("X", 90), ("X", -90)):
        m = turn(axis, a)
        for k in range(4):
            crate.box((0.74, 0.03, 0.172), "plank" if k % 2 else "plank2", WOOD, m @ at(0, h - 0.045, -0.27 + k * 0.18), 0.008, 1)
        for s in (-1, 1):
            crate.box((0.9, 0.045, 0.115), "plank", WOOD, m @ at(0, h - 0.0225, s * (h - 0.058)), 0.012, 1)
            crate.box((0.115, 0.045, 0.69), "plank", WOOD, m @ at(s * (h - 0.058), h - 0.0225, 0), 0.012, 1)
            for t in (-1, 1):
                crate.ball(0.014, "nail", METAL, m @ at(s * (h - 0.058), h, t * (h - 0.058)), 5, 3)
        crate.box((0.10, 0.028, 0.90), "plank2", WOOD, m @ at(0, h - 0.026, 0) @ turn("Y", 45), 0.008, 1)
    crate.box((0.80, 0.80, 0.80), "nail", MATTE, bevel=0)
    chest = new("chest", 0.25)
    chest.box((0.88, 0.80, 0.52), "chest", WOOD, at(0, 0, -0.18), 0.03, 2)
    rows = [(0.40 * math.cos(a), 0.36 * math.sin(a) + 0.08) for a in (math.pi * k / 10 for k in range(11))]
    verts = [(x, y, z) for x in (-0.44, 0.44) for y, z in rows]
    chest.add(verts, [(k, k + 1, 11 + k + 1, 11 + k) for k in range(10)] + [tuple(range(10, -1, -1)), tuple(range(11, 22))], "chest", WOOD)
    for x in (-0.36, 0, 0.36):
        chest.tube([(x, 0.415 * math.cos(a), 0.375 * math.sin(a) + 0.08) for a in (math.pi * k / 12 for k in range(13))], 0.045, "gold", METAL, 6)
        for y in (-0.405, 0.405):
            chest.box((0.085, 0.03, 0.52), "gold", METAL, at(x, y, -0.18), 0.01, 1)
    for z in (0.07, -0.41):
        chest.box((0.92, 0.84, 0.06), "gold", METAL, at(0, 0, z), 0.018, 2)
    for s in (-1, 1):
        chest.box((0.17, 0.05, 0.20), "gold", METAL, at(0, s * 0.43, 0.02), 0.03, 2)
        chest.box((0.035, 0.02, 0.075), "tire", MATTE, at(0, s * 0.457, 0.0), 0.008, 1)


# ---------------------------------------------------------------- two places to put them
def depot_set(new):
    d = new("hall", 1.6, True)
    w = 11.0
    for k in range(44):
        d.box((0.30, 0.12 if k % 2 else 0.06, 5.6), "wall" if k % 2 else "wall2", METAL, at(-w + 0.25 + k * 0.5, 5.2, 2.8), 0.02, 1)
    d.box((22, 0.16, 5.6), "wall2", MATTE, at(0, 5.32, 2.8), 0)
    d.box((22, 0.34, 0.34), "charcoal", METAL, at(0, 5.06, 0.17), 0.04)
    for k in range(5):                                                                 # windows high up
        x = -8 + k * 4
        d.box((2.5, 0.30, 1.35), "charcoal", METAL, at(x, 5.12, 4.35), 0.05)
        for i in range(4):
            for j in range(2):
                d.box((0.52, 0.06, 0.55), "pane", GLOW, at(x - 0.87 + i * 0.58, 4.95, 4.05 + j * 0.60), 0.02, 1)
    d.box((4.0, 0.22, 3.1), "charcoal", METAL, at(0, 5.05, 1.55), 0.05)                # a roller door
    for k in range(11):
        d.box((3.6, 0.10, 0.23), "door", METAL, at(0, 4.92, 0.18 + k * 0.262), 0.05, 2)
    for s in (-1, 1):
        d.box((0.24, 0.30, 3.2), "yellow", METAL, at(s * 2.02, 4.94, 1.6), 0.04)
    rng = random.Random(8)
    for side in (-1, 1):                                                               # shelves
        cx = side * 5.7
        for x in (-2.35, 0, 2.35):
            for y in (3.55, 4.55):
                d.box((0.12, 0.10, 3.5), "shelf", METAL, at(cx + x, y, 1.75), 0.02, 1)
        for z in (0.35, 1.45, 2.55):
            for y in (3.55, 4.55):
                d.box((4.8, 0.09, 0.14), "shelf", METAL, at(cx, y, z), 0.02, 1)
            d.box((4.7, 1.0, 0.05), "plank2", WOOD, at(cx, 4.05, z + 0.09), 0.01, 1)
            x = -2.1
            while x < 1.9:
                size = (rng.uniform(0.45, 0.95), rng.uniform(0.6, 0.85), rng.uniform(0.35, 0.80))
                if rng.random() < 0.86:
                    d.box(size, rng.choice(["box1", "box1", "box2", "box3", "red", "yellow"]), MATTE, at(cx + x + size[0] / 2, 4.02, z + 0.115 + size[2] / 2) @ turn("Z", rng.uniform(-6, 6)), 0.03, 2)
                x += size[0] + rng.uniform(0.04, 0.22)
    d.tube(bezier((-9.6, 4.9, 0.2), (-9.6, 4.9, 3), (-9.6, 4.9, 3.4), (-9.2, 4.9, 3.42), 8), 0.10, "copper", METAL, 10)
    d.tube([(-9.2, 4.9, 3.42), (9.2, 4.9, 3.42)], 0.10, "copper", METAL, 10)
    lamp = new("lamp", 0.4)
    lamp.tube([(0, 0, 0.35), (0, 0, 3.0)], 0.02, "charcoal", MATTE, 6)
    lamp.lathe([(0.50, -0.02), (0.52, 0.0), (0.42, 0.10), (0.16, 0.22), (0.09, 0.36), (0.001, 0.38)], "lampshade", METAL, steps=24)
    lamp.lathe([(0.001, 0.17), (0.20, 0.14), (0.44, 0.02)], "cream", MATTE, scaled(1, -1, 1), 24)
    lamp.ball(0.12, "bulb", GLOW, at(0, 0, 0.05), 12, 8)


def yard_set(new):
    y = new("yard", 1.6, True)
    n = 0
    for row in range(8):
        x = -11 + (0.7 if row % 2 else 0)
        while x < 11:
            w = 1.38
            if not (abs(x + w / 2) < 1.75 and row < 6):
                worn((w, 0.9, 0.58), "castle" if (n * 7) % 5 else "castle2", 100 + n, chip=0.02, cuts=2, faces=52, matrix=at(x + w / 2, 5.4, 0.3 + row * 0.6), part=y)
            x += 1.4
            n += 1
    for k in range(12):                                                                # battlements
        if k % 2 == 0:
            worn((1.15, 0.9, 0.75), "castle", 300 + k, chip=0.02, cuts=2, faces=60, matrix=at(-10.2 + k * 1.86, 5.4, 5.15), part=y)
    for s in (-1, 1):                                                                  # two round towers
        for row in range(11):
            for k in range(9):
                a = math.pi * (k + 0.5 * (row % 2)) / 9 + math.pi
                worn((0.80, 0.5, 0.56), "castle" if (k + row * 3) % 4 else "castle2", 400 + row * 20 + k, chip=0.018, cuts=1, faces=36, matrix=at(s * 7.7 + 1.75 * math.cos(a), 5.4 + 1.75 * math.sin(a), 0.3 + row * 0.58) @ turn("Z", math.degrees(a) + 90), part=y)
        y.lathe([(2.35, 6.35), (2.40, 6.45), (0.02, 9.4)], "roof", STONE, at(s * 7.7, 5.4, 0), 20)
        y.box((0.62, 0.10, 1.15), "pane", GLOW, at(s * 7.7, 3.62, 4.3), 0.05, 2)
    for k in range(9):                                                                 # the arch and the gate
        a = math.pi * k / 8
        worn((0.62, 1.1, 0.72), "castle2", 700 + k, chip=0.02, cuts=2, faces=60, matrix=at(1.75 * math.cos(a), 5.25, 2.1 + 1.55 * math.sin(a)) @ turn("Y", 90 - math.degrees(a)), part=y)
    y.box((3.5, 0.2, 3.8), "tire", MATTE, at(0, 5.8, 1.9), 0)
    for k in range(6):
        y.box((0.11, 0.11, 3.6), "nail", METAL, at(-1.35 + k * 0.54, 5.5, 1.8), 0.02, 1)
    for k in range(5):
        y.box((3.2, 0.09, 0.10), "nail", METAL, at(0, 5.45, 0.5 + k * 0.7), 0.02, 1)
    ivy = Bush(y, 5)
    for x, z, s in ((-4.6, 4.3, 0.9), (-5.1, 3.4, 0.7), (-4.2, 2.8, 0.5), (4.9, 4.6, 0.8), (4.4, 3.9, 0.6), (5.4, 3.7, 0.5), (-2.5, 0.2, 0.5), (9.6, 0.25, 0.7), (-9.6, 0.25, 0.7)):
        ivy.puff((x, 4.86, z), (s, 0.22, s * 0.75), int(70 * s), 0.17, ["#4f8f45", "#6aa84f", "#3b7440"])
    banner = new("banner", 0.4, joint=(0, 0, 0))
    banner.tube([(-0.62, 0, 0), (0.62, 0, 0)], 0.045, "gold", METAL, 8)
    m = 8
    for color, wide, off in (("flag", 0.54, 0.0), ("flag2", 0.30, -0.035)):
        rows = [(x * wide * (1 if color == "flag" else 1), off, -0.03 - 2.0 * (j / m) * (wide / 0.54) ** 0.3 - (0.24 * (1 - abs(x)) if j == m else 0)) for j in range(m + 1) for x in (-1, 0, 1)]
        banner.add(rows, [(j * 3 + k, j * 3 + k + 1, (j + 1) * 3 + k + 1, (j + 1) * 3 + k) for j in range(m) for k in range(2)], color, CLOTH, extra=[0.10 * j / m for j in range(m + 1) for _ in range(3)])
    torch = new("torch", 0.4)
    torch.tube([(0, 0.35, -0.35), (0, 0.05, -0.05), (0, 0, 0.30)], 0.05, "nail", METAL, 8)
    torch.lathe([(0.06, 0.18), (0.14, 0.26), (0.17, 0.42), (0.13, 0.42), (0.08, 0.30)], "nail", METAL, steps=12)


# ---------------------------------------------------------------- the machine under the picture
def machine(new):
    r = new("rack", 0.6)
    r.box((14.6, 1.9, 1.55), "enamel", METAL, at(0, 0, -0.80), 0.16, 4)
    r.box((14.7, 2.0, 0.10), "brass", METAL, at(0, 0, -0.10), 0.04, 2)
    r.box((14.7, 2.0, 0.08), "brass", METAL, at(0, 0, -1.40), 0.03, 2)
    for k in range(7):
        x = -6 + 2 * k
        r.box((1.72, 0.06, 0.62), "enamel2", MATTE, at(x, -0.945, -0.74), 0.03, 2)
        if k not in (1, 2):
            r.lathe([(0.80, -0.06), (0.80, 0.05), (0.74, 0.10), (0.66, 0.10), (0.62, 0.02), (0.001, 0.02)], "brass", METAL, at(x, 0, 0), 28)
        else:
            r.box((1.66, 0.86, 0.16), "bakelite", MATTE, at(x, 0, 0.0), 0.05, 3)
            r.box((1.40, 0.52, 0.02), "tire", MATTE, at(x, 0, 0.085), 0)
    t = new("tube", 0.4)
    t.lathe([(0.001, -0.02), (0.56, -0.02), (0.60, 0.02), (0.60, 0.24), (0.54, 0.30), (0.50, 0.34), (0.001, 0.36)], "bakelite", METAL, steps=26)
    for z in (0.08, 0.17):
        t.lathe([(0.60, z - 0.03), (0.625, z - 0.015), (0.625, z + 0.015), (0.60, z + 0.03)], "copper", METAL, steps=26)
    for s in (-1, 1):
        t.tube([(s * 0.34, 0.12, 0.34), (s * 0.36, 0.12, 0.90), (s * 0.30, 0.12, 1.38)], 0.018, "copper", METAL, 6)
    t.lathe([(0.10, 1.66), (0.12, 1.70), (0.10, 1.80), (0.03, 1.86), (0.001, 1.87)], "brass", METAL, steps=14)
    c = new("cart", 0.3)
    c.box((1.36, 0.40, 1.60), "cart", MATTE, at(0, 0, 0.86), 0.07, 3)
    c.box((1.10, 0.30, 0.20), "cart2", MATTE, at(0, 0, 0.02), 0.03, 2)
    for k in range(5):
        c.box((1.38, 0.44, 0.026), "cart2", MATTE, at(0, 0, 1.40 + k * 0.052), 0.008, 1)
    c.box((1.14, 0.03, 0.98), "cart2", MATTE, at(0, -0.195, 0.80), 0.02, 2)
    for k in range(7):
        c.box((0.09, 0.32, 0.12), "gold", METAL, at(-0.42 + k * 0.14, 0, -0.03), 0.01, 1)


def depot():
    parts = []
    new = maker(parts)
    for build in (forklift, dragon, boxes, depot_set, yard_set, machine):
        build(new)
    return parts


# ---------------------------------------------------------------- one basement, one lamp and one caretaker, built four times with more and more triangles
TILE, PLASTER = 9, 10
C.update(robot="#e07a34", robot2="#b4541f", shell="#efe6d2", visor="#15181f", eyes="#ffd98a", slate="#8b8d92", slate2="#74767c", grout="#5b5d63", render="#a6a08f", render2="#8e8878", iron="#4a4e57", iron2="#33363d", door2="#5f7d78",
         crate="#a9743f", crate2="#7d5128", drum="#3f7f86", drum2="#2f5f66", pipe="#b06a3c", rung="#c9b48a", porthole="#a8dcff", hat="#2d6f8f")
DETAIL = [(0.30, False), (0.50, False), (1.0, True), (1.5, True)]


class Rough(Part):
    """A part whose round shapes and edges follow the detail of its time."""

    def __init__(self, name, joint, detail):
        super().__init__(name, joint)
        self.round, self.edges = detail

    def n(self, steps, least=5):
        return max(least, round(steps * self.round))

    def lathe(self, profile, color, kind=MATTE, matrix=None, steps=20, arc=1.0):
        return super().lathe(profile, color, kind, matrix, self.n(steps, 6), arc)

    def ball(self, r, color, kind=MATTE, matrix=None, steps=16, rings=10, squash=(1, 1, 1)):
        return super().ball(r, color, kind, matrix, steps, self.n(rings, 4), squash)

    def box(self, size, color, kind=MATTE, matrix=None, bevel=0.02, segments=2):
        return super().box(size, color, kind, matrix, bevel if self.edges else 0, segments)

    def tube(self, points, radius, color, kind=MATTE, steps=10, matrix=None, ridges=0, caps=True, extra=None):
        return super().tube(points, radius, color, kind, self.n(steps, 4), matrix, ridges if self.edges else 0, caps, extra)

    def sheet(self, a, u, v, cells, color, kind):
        """A flat rectangle in small cells, so that baked light has corners to live in."""
        a, u, v, (m, n) = Vector(a), Vector(u), Vector(v), cells
        return self.add([a + u * (i / m) + v * (j / n) for j in range(n + 1) for i in range(m + 1)], [(j * (m + 1) + i, j * (m + 1) + i + 1, (j + 1) * (m + 1) + i + 1, (j + 1) * (m + 1) + i) for j in range(n) for i in range(m)], color, kind)


def basement(room, k):
    r, back = room, 1.9
    r.sheet((-4, -2.6, 0), (8, 0, 0), (0, 4.5, 0), (20, 12), "slate", TILE)
    r.sheet((-4, back, 0), (8, 0, 0), (0, 0, 3.9), (24, 12), "render", PLASTER)
    r.box((8, 0.12, 0.26), "slate2", STONE, at(0, back - 0.05, 0.13), 0.03)
    for s in (-1, 1):                                                                  # pillars and beams
        r.box((0.46, 0.46, 3.4), "render2", STONE, at(s * 1.75, back - 0.16, 1.7), 0.05)
        r.box((0.62, 0.62, 0.30), "slate2", STONE, at(s * 1.75, back - 0.16, 0.15), 0.05)
        r.box((0.60, 0.60, 0.18), "slate2", STONE, at(s * 1.75, back - 0.16, 3.30), 0.05)
    for y in (back - 0.2, 0.2):
        r.box((8, 0.30, 0.34), "crate2", WOOD, at(0, y, 3.60), 0.03)
    wedges = 11 if k > 1 else 7                                                        # an iron door under an arch
    for i in range(wedges):
        a = math.pi * (i + 0.5) / wedges
        r.box((0.98 * math.pi / wedges * 0.93, 0.34, 0.30), "slate2", STONE, at(0.95 * math.cos(a), back - 0.06, 1.42 + 0.95 * math.sin(a)) @ turn("Y", 90 - math.degrees(a)), 0.04)
    for s in (-1, 1):
        for j in range(3):
            r.box((0.30 + 0.05 * (j % 2), 0.34, 0.44), "slate2", STONE, at(s * 0.95, back - 0.06, 0.26 + j * 0.46), 0.04)
    n = r.n(24, 6)
    shape = [(-0.80, 0.0), (0.80, 0.0)] + [(0.80 * math.cos(math.pi * i / n), 1.42 + 0.80 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    r.add([(x, back - 0.07, z) for x, z in shape], [tuple(range(len(shape)))], "door2", METAL)
    for z in (0.42, 1.12):
        r.box((1.60, 0.05, 0.13), "iron", METAL, at(0, back - 0.10, z), 0.02)
        for j in range(5):
            r.ball(0.028, "rung", METAL, at(-0.64 + j * 0.32, back - 0.13, z), 8, 5)
    face = at(0, back - 0.09, 1.86) @ turn("X", 90) @ scaled(0.82, 0.82, 1)
    r.lathe([(0.19, 0.0), (0.19, 0.07), (0.25, 0.09), (0.30, 0.06), (0.30, 0.0)], "iron", METAL, face, 26)
    r.lathe([(0.19, 0.02), (0.001, 0.03)], "porthole", GLOW, face, 26)
    r.tube([(0.56, back - 0.17, 0.86), (0.56, back - 0.17, 1.02)], 0.03, "rung", METAL, 10)
    for x, z, rad in ((0, 2.96, 0.075), (0, 3.16, 0.05)):                              # pipes and a valve
        r.tube([(-4, back - 0.52 - x, z), (4, back - 0.52 - x, z)], rad, "pipe" if rad > 0.06 else "iron", METAL, 14)
    r.tube(bezier((2.55, back - 0.52, 2.96), (2.55, back - 0.52, 2.6), (2.55, back - 0.52, 1.4), (2.55, back - 0.52, 0), 6), 0.075, "pipe", METAL, 14)
    r.lathe([(0.075, -0.05), (0.11, -0.04), (0.11, 0.04), (0.075, 0.05)], "rung", METAL, at(2.55, back - 0.52, 1.9), 14)
    wheel = at(2.55, back - 0.72, 1.45) @ turn("X", 90)
    ring = [(0.17 * math.cos(2 * math.pi * i / r.n(20, 6)), 0.17 * math.sin(2 * math.pi * i / r.n(20, 6)), 0) for i in range(r.n(20, 6) + 1)]
    r.tube(ring, 0.022, "red", METAL, 8, wheel)
    for a in (0, 60, 120):
        r.tube([(-0.17, 0, 0), (0.17, 0, 0)], 0.014, "red", METAL, 6, wheel @ turn("Z", a))
    r.tube([(2.55, back - 0.72, 1.45), (2.55, back - 0.50, 1.45)], 0.03, "iron", METAL, 8)

    def crate(x, y, z, size, angle):
        m = at(x, y, z + size / 2) @ turn("Z", angle)
        r.box((size * 0.94,) * 3, "crate", WOOD, m, 0.01)
        for a in (-1, 1):
            for b in (-1, 1):
                e = size / 2 - 0.045
                r.box((0.10, 0.10, size), "crate2", WOOD, m @ at(a * e, b * e, 0), 0.015)
                r.box((size, 0.10, 0.10), "crate2", WOOD, m @ at(0, a * e, b * e), 0.015)
                r.box((0.10, size, 0.10), "crate2", WOOD, m @ at(a * e, 0, b * e), 0.015)
        r.box((size * 1.22, 0.03, 0.10), "crate2", WOOD, m @ at(0, -size * 0.48, 0) @ turn("Y", 45), 0.01)
    crate(-2.72, 1.05, 0, 0.92, 8)
    crate(-2.62, 1.12, 0.92, 0.66, -14)
    crate(-1.42, 0.98, 0, 0.62, 22)
    for x, y, a in ((1.50, 0.85, 0), (2.9, 0.55, 40)):                                 # drums
        m = at(x, y, 0) @ turn("Z", a)
        r.lathe([(0.30, 0.0), (0.30, 0.30), (0.325, 0.32), (0.30, 0.34), (0.30, 0.60), (0.325, 0.62), (0.30, 0.64), (0.30, 0.90), (0.32, 0.91), (0.32, 0.94), (0.28, 0.94), (0.27, 0.91), (0.001, 0.91)], "drum", METAL, m, 26)
    if k:                                                                              # a stepladder, from the second build on
        for s in (-1, 1):
            r.tube([(0.98 + s * 0.24, 0.20, 0.0), (0.98 + s * 0.17, 0.62, 1.62)], 0.030, "rung", WOOD, 8)
            r.tube([(0.98 + s * 0.24, 1.12, 0.0), (0.98 + s * 0.17, 0.72, 1.60)], 0.024, "rung", WOOD, 8)
        for j in range(5):
            u = (j + 1) / 5.6
            r.box((0.46 - 0.12 * u, 0.13, 0.035), "crate2", WOOD, at(0.98, 0.20 + 0.42 * u, 1.62 * u), 0.008)
        r.box((0.42, 0.24, 0.05), "crate2", WOOD, at(0.98, 0.66, 1.64), 0.01)
    if k > 1:                                                                          # loose things only the late builds can afford
        r.lathe([(0.001, 0.02), (0.13, 0.02), (0.17, 0.27), (0.18, 0.28), (0.165, 0.28), (0.13, 0.05), (0.001, 0.05)], "steel", METAL, at(-0.98, -0.35, 0), 22)
        r.tube([(-0.98 + 0.17 * math.cos(a), -0.35 + 0.05 * math.sin(a), 0.28 - 0.10 * math.sin(a)) for a in (math.pi * i / 10 for i in range(11))], 0.008, "iron", METAL, 6)
        r.tube([(-0.93, -0.38, 0.05), (-1.02, 0.95, 1.55)], 0.018, "rung", WOOD, 8)
        r.tube(bezier((1.55, -0.6, 0.015), (1.0, -1.0, 0.015), (0.5, -0.4, 0.015), (0.2, -0.9, 0.015), 26), 0.016, "iron2", RUBBER, 6)


def caretaker(new, k, paddle=None):
    b, head, right, left, eyes = new(f"body{k}", (0, 0, 0)), new(f"head{k}", (0, 0, 0.98)), new(f"right{k}", (0.285, 0, 0.84)), new(f"left{k}", (-0.285, 0, 0.84)), new(f"eyes{k}", (0, 0, 0.98))
    b.lathe([(0.001, 0.26), (0.18, 0.27), (0.27, 0.36), (0.295, 0.50), (0.285, 0.68), (0.235, 0.84), (0.15, 0.92), (0.09, 0.94), (0.09, 0.98)], "robot", METAL, scaled(1, 0.82, 1), 30)
    b.lathe([(0.293, 0.465), (0.312, 0.475), (0.312, 0.535), (0.293, 0.545)], "iron2", RUBBER, scaled(1, 0.82, 1), 30)
    b.box((0.10, 0.04, 0.085), "rung", METAL, at(0, -0.262, 0.505), 0.012)
    b.box((0.24, 0.05, 0.17), "shell", METAL, at(0, -0.215, 0.70) @ turn("X", 14), 0.025)
    for j, c in enumerate(("red", "gold", "green")):
        b.ball(0.022, c, METAL, at(-0.065 + j * 0.065, -0.245, 0.715), 10, 6)
    for s in (-1, 1):
        b.tube([(s * 0.12, 0, 0.30), (s * 0.13, 0, 0.12)], 0.062, "iron", RUBBER, 12, ridges=3)
        b.box((0.20, 0.32, 0.13), "robot2", METAL, at(s * 0.135, -0.045, 0.066), 0.05, 3)
        b.ball(0.095, "robot2", METAL, at(s * 0.275, 0, 0.84), 14, 8)
    head.ball(0.29, "shell", METAL, at(0, 0, 1.235), 26, 16, (1.06, 0.92, 0.84))
    head.ball(0.245, "visor", METAL, at(0, -0.085, 1.225), 24, 14, (0.98, 0.80, 0.66))
    for s in (-1, 1):
        head.lathe([(0.001, 0.05), (0.075, 0.045), (0.085, 0.0), (0.085, -0.03)], "robot", METAL, at(s * 0.300, 0, 1.225) @ turn("Y", s * 90), 16)
    head.lathe([(0.262, 1.355), (0.275, 1.365), (0.268, 1.40), (0.225, 1.49), (0.12, 1.545), (0.001, 1.555)], "hat", MATTE, scaled(1.04, 0.92, 1), 26)
    head.box((0.36, 0.20, 0.030), "hat", MATTE, at(0, -0.265, 1.372) @ turn("X", 8), 0.014)
    head.box((0.10, 0.02, 0.07), "gold", METAL, at(0, -0.238, 1.425) @ turn("X", -14), 0.012)
    for s in (-1, 1):
        eyes.ball(0.052, "eyes", GLOW, at(s * 0.092, -0.262 if paddle or k > 1 else -0.292, 1.232), 14, 8, (1, 0.45, 1.25))

    def arm(p, s, hand):
        p.tube(bezier((s * 0.285, 0, 0.84), (s * 0.40, 0, 0.78), (s * 0.43, -0.04, 0.66), (s * 0.40, -0.10, 0.56), 9), 0.046, "iron", RUBBER, 12, ridges=6)
        p.lathe([(0.055, -0.03), (0.070, -0.02), (0.075, 0.05), (0.060, 0.06)], "robot", METAL, at(s * 0.40, -0.095, 0.565) @ turn("X", 25), 14)
        p.ball(0.072, "shell", METAL, at(s * 0.40, -0.125, 0.50), 14, 8, (0.85, 1, 1))
        if hand and paddle:
            grip = at(s * 0.40, -0.16, 0.47) @ turn("X", 62)
            p.tube([(0, 0, -0.02), (0, 0, 0.10)], 0.017, "rung", WOOD, 8, grip)
            for side, tone in ((-1, paddle), (1, "iron2")):
                p.lathe([(0.001, side * 0.011), (0.088, side * 0.011), (0.092, 0)], tone, RUBBER, grip @ at(0, 0, 0.18) @ turn("X", 90) @ scaled(1, 1, side), 22)
        elif hand:                                                                       # the spare bulb
            p.lathe([(0.001, -0.03), (0.030, -0.03), (0.030, 0.035)], "rung", METAL, at(s * 0.40, -0.18, 0.56), 12)
            p.lathe([(0.030, 0.035), (0.045, 0.065), (0.072, 0.11), (0.074, 0.15), (0.05, 0.19), (0.001, 0.205)], "porthole", METAL, at(s * 0.40, -0.18, 0.56), 16)
    arm(right, 1, True)
    arm(left, -1, False)


def lamp_of(new, k):
    p = new(f"lamp{k}", (0, 0, 3.45))
    p.tube([(0, 0, 3.45), (0, 0, 2.70)], 0.014, "iron2", RUBBER, 6)
    p.lathe([(0.35, 2.36), (0.36, 2.375), (0.28, 2.47), (0.10, 2.58), (0.07, 2.70), (0.001, 2.72)], "door2", METAL, steps=30)
    p.lathe([(0.001, 2.56), (0.10, 2.55), (0.27, 2.46), (0.345, 2.37)], "shell", GLOW, scaled(1, -1, 1), 30)
    p.ball(0.085, "bulb", GLOW, at(0, 0, 2.42), 18, 10, (1, 1, 1.2))


def family():
    parts = []
    for k, detail in enumerate(DETAIL):
        def new(name, joint=(0, 0, 0), distance=0.7, floor=False):
            p = Rough(name, joint, detail)
            parts.append((p, distance, floor))
            return p
        basement(new(f"room{k}", distance=1.3), k)
        caretaker(new, k)
        lamp_of(new, k)
    return parts


# ---------------------------------------------------------------- a small container port, seen from behind the ship
PAINTED = 11
C.update(navy="#1d3a56", navy2="#142a40", keel="#b5382c", stripe="#f3ead6", deckgreen="#4f7a6b", deckline="#e9c46a", white="#f2efe6", white2="#d9d6cc", funnel="#e8662c", life="#ff7a2e", craneyellow="#f0a81f", craneyellow2="#b87812",
         quaystone="#8e8a82", quaystone2="#6d6a66", iron3="#2c3037", glasswarm="#ffcf86", rocky="#4a4650", lightred="#d8432f", paintable="#ffffff", rubber2="#1a1b1f")


def ship(new):
    h = new("ship", 1.2)
    stations = [(-1.55, 3.30), (-1.45, 3.42), (0.0, 3.50), (3.0, 3.50), (6.0, 3.20), (8.5, 2.30), (10.5, 0.90), (11.4, 0.06)]
    bands = [("navy", [(1.00, 1.16), (1.005, 0.95), (0.995, 0.50)]), ("stripe", [(0.995, 0.50), (0.985, 0.36)]), ("keel", [(0.985, 0.36), (0.95, -0.10), (0.80, -0.60), (0.40, -0.95), (0.0, -1.0)])]
    for color, ring in bands:
        for s in (-1, 1):
            verts = [(s * w * f, y, z + max(0, y - 5) ** 2 * 0.022) for y, w in stations for f, z in ring]
            m = len(ring)
            faces = [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(len(stations) - 1) for j in range(m - 1)]
            h.add(verts, [tuple(reversed(f)) for f in faces] if s > 0 else faces, color, METAL)
        w, y = stations[0][1], stations[0][0]                                          # the transom, in strips so that baked light has corners
        n = 10
        verts = [(w * f * (2 * i / n - 1), y, z) for f, z in ring for i in range(n + 1)]
        h.add(verts, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(len(ring) - 1) for i in range(n)], color, METAL)
    n, m = 14, 10
    verts = [(-3.42 + 6.84 * i / n, -1.5 + 3.6 * j / m, 1.10) for j in range(m + 1) for i in range(n + 1)]
    h.add(verts, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)], "deckgreen", METAL)
    for k in range(6):                                                                 # lines and lashing eyes on the deck
        x = -3.0 + k * 1.2
        h.box((0.05, 2.3, 0.012), "deckline", MATTE, at(x, -0.1, 1.108), 0)
        for y in (-1.25, 1.05):
            h.lathe([(0.05, 0), (0.07, 0.02), (0.05, 0.05), (0.02, 0.05)], "iron3", METAL, at(x, y, 1.10), 10)
    h.tube([(-3.36, -1.5, 1.15), (3.36, -1.5, 1.15)], 0.045, "stripe", METAL, 8)
    for x in (-2.75, 2.75):                                                           # tires on the stern
        h.lathe([(0.17, -0.09), (0.28, -0.10), (0.34, 0.0), (0.28, 0.10), (0.17, 0.09), (0.17, -0.09)], "rubber2", RUBBER, at(x, -1.66, 0.62) @ turn("X", 90), 18)
        h.tube([(x, -1.62, 0.95), (x, -1.52, 1.18)], 0.02, "iron3", METAL, 6)
    # the house
    for z, w, d, y in ((1.10, 6.1, 3.0, 3.75), (2.40, 5.4, 2.7, 3.80), (3.60, 4.4, 2.4, 3.80)):
        tall = 1.30 if z < 2 else 1.20
        h.box((w, d, tall), "white", METAL, at(0, y, z + tall / 2), 0.06)
        h.box((w + 0.30, d + 0.34, 0.09), "white2", METAL, at(0, y - 0.05, z + tall), 0.03)
        k = int(w / 0.72)
        for i in range(k):
            x = (i - (k - 1) / 2) * 0.70
            lit = (i * 7 + int(z * 3)) % 4 != 0
            h.box((0.40, 0.05, 0.42), "iron3", METAL, at(x, y - d / 2 - 0.005, z + tall * 0.55), 0.03)
            h.box((0.31, 0.05, 0.33), "glasswarm" if lit else "iron3", GLOW if lit else METAL, at(x, y - d / 2 - 0.02, z + tall * 0.55), 0.02)
        for s in (-1, 1):
            for j in range(8):
                x = s * (w / 2 + 0.12)
                h.tube([(x * (j - 3.5) / 4 * (1 if s > 0 else -1), y - d / 2 - 0.16, z + tall), (x * (j - 3.5) / 4 * (1 if s > 0 else -1), y - d / 2 - 0.16, z + tall + 0.32)], 0.014, "stripe", METAL, 5) if s > 0 else None
        h.tube([(-w / 2 - 0.12, y - d / 2 - 0.16, z + tall + 0.32), (w / 2 + 0.12, y - d / 2 - 0.16, z + tall + 0.32)], 0.018, "stripe", METAL, 6)
    h.box((6.9, 1.2, 0.10), "white2", METAL, at(0, 3.4, 4.86), 0.03)                   # wings and wheelhouse
    h.box((3.9, 1.9, 1.05), "white", METAL, at(0, 3.7, 5.42), 0.08)
    h.box((3.6, 0.06, 0.52), "iron3", METAL, at(0, 2.74, 5.52), 0.03)
    for i in range(6):
        h.box((0.50, 0.05, 0.42), "glasswarm", GLOW, at(-1.45 + i * 0.58, 2.715, 5.52), 0.02)
    h.box((4.3, 2.3, 0.12), "funnel", METAL, at(0, 3.7, 6.0), 0.04)
    h.lathe([(0.62, 5.2), (0.62, 7.05), (0.52, 7.05), (0.50, 6.9), (0.001, 6.9)], "funnel", METAL, at(0, 5.3, 0) @ scaled(1.0, 1.35, 1), 26)
    h.lathe([(0.63, 6.25), (0.632, 6.27), (0.632, 6.62), (0.63, 6.64)], "stripe", METAL, at(0, 5.3, 0) @ scaled(1.0, 1.35, 1), 26)
    h.tube([(1.35, 3.6, 6.0), (1.35, 3.6, 7.7)], 0.045, "stripe", METAL, 8)
    h.tube([(0.75, 3.6, 7.15), (1.95, 3.6, 7.15)], 0.03, "stripe", METAL, 6)
    h.ball(0.09, "lightred", GLOW, at(1.35, 3.6, 7.76), 10, 6)
    h.box((0.95, 0.10, 0.12), "white2", METAL, at(-1.1, 3.4, 6.42) @ turn("Z", 24), 0.03)
    h.tube([(-1.1, 3.4, 6.0), (-1.1, 3.4, 6.4)], 0.05, "stripe", METAL, 8)
    for s in (-1, 1):                                                                  # lifeboats and rings
        h.ball(0.40, "life", MATTE, at(s * 3.05, 3.7, 3.0), 18, 10, (0.72, 2.0, 0.72))
        h.tube([(s * 2.75, 2.95, 2.5), (s * 2.85, 2.95, 3.5), (s * 3.10, 2.95, 3.52)], 0.04, "stripe", METAL, 8)
        ring = [(0.19 * math.cos(2 * math.pi * i / 20), 0.19 * math.sin(2 * math.pi * i / 20), 0) for i in range(21)]
        h.tube(ring, 0.055, "life", MATTE, 8, at(s * 2.85, 2.18, 1.72) @ turn("X", 90))


def container(new):
    c = new("box", 0.5)
    w, d, t = 1.20, 2.00, 0.96
    c.box((w - 0.06, d - 0.06, t - 0.06), "paintable", PAINTED, at(0, 0, 0), 0)
    for k in range(17):                                                                # folded steel on the long sides and the roof
        y = -d / 2 + 0.14 + k * (d - 0.28) / 16
        for s in (-1, 1):
            c.box((0.035, 0.062, t - 0.16), "paintable", PAINTED, at(s * (w / 2 - 0.022), y, 0), 0)
        c.box((w - 0.16, 0.062, 0.03), "paintable", PAINTED, at(0, y, t / 2 - 0.02), 0)
    for x in (-1, 1):
        for y in (-1, 1):
            c.box((0.09, 0.09, t - 0.02), "paintable", PAINTED, at(x * (w / 2 - 0.045), y * (d / 2 - 0.045), 0), 0.012)
            for z in (-1, 1):
                c.box((0.125, 0.125, 0.10), "iron3", METAL, at(x * (w / 2 - 0.0625), y * (d / 2 - 0.0625), z * (t / 2 - 0.05)), 0.018)
    for z in (-1, 1):
        for x in (-1, 1):
            c.box((0.08, d - 0.1, 0.09), "paintable", PAINTED, at(x * (w / 2 - 0.04), 0, z * (t / 2 - 0.045)), 0.012)
        for y in (-1, 1):
            c.box((w - 0.1, 0.08, 0.09), "paintable", PAINTED, at(0, y * (d / 2 - 0.04), z * (t / 2 - 0.045)), 0.012)
    for y in (-1, 1):                                                                  # doors, bars and handles
        c.box((0.018, 0.02, t - 0.18), "iron3", METAL, at(0, y * (d / 2 - 0.022), 0), 0)
        for x in (-0.40, -0.16, 0.16, 0.40):
            c.tube([(x, y * (d / 2 - 0.005), -t / 2 + 0.06), (x, y * (d / 2 - 0.005), t / 2 - 0.06)], 0.014, "white2", METAL, 6)
            c.box((0.13, 0.02, 0.03), "white2", METAL, at(x + 0.05, y * (d / 2 + 0.008), -0.06), 0.006, 1)
        c.box((0.26, 0.012, 0.14), "white", MATTE, at(0.28 * y, y * (d / 2 - 0.018), 0.26), 0)


def crane(new):
    s = new("grab", 0.4)
    s.box((1.22, 0.16, 0.14), "craneyellow", METAL, at(0, 0.88, 0.62), 0.03)
    s.box((1.22, 0.16, 0.14), "craneyellow", METAL, at(0, -0.88, 0.62), 0.03)
    s.box((0.42, 1.90, 0.18), "craneyellow", METAL, at(0, 0, 0.66), 0.04)
    s.box((0.66, 0.70, 0.26), "iron3", METAL, at(0, 0, 0.84), 0.05)
    for x in (-0.55, 0.55):
        for y in (-0.92, 0.92):
            s.box((0.11, 0.11, 0.24), "iron3", METAL, at(x, y, 0.55), 0.02)
    for x in (-0.24, 0.24):
        s.lathe([(0.11, -0.05), (0.15, -0.04), (0.15, 0.04), (0.11, 0.05)], "craneyellow2", METAL, at(x, 0, 1.02) @ turn("X", 90), 18)
    t = new("trolley", 0.4)
    t.box((1.5, 1.7, 0.34), "iron3", METAL, at(0, 0, -0.16), 0.06)
    t.box((0.95, 0.90, 0.80), "white", METAL, at(1.15, -0.42, -0.62), 0.10, 3)         # the cabin of the crane driver
    t.box((0.80, 0.06, 0.44), "glasswarm", GLOW, at(1.15, -0.88, -0.62), 0.03)
    t.box((0.06, 0.70, 0.44), "glasswarm", GLOW, at(0.665, -0.42, -0.62), 0.03)
    for x in (-0.5, 0.5):
        t.lathe([(0.10, -0.95), (0.16, -0.93), (0.16, 0.93), (0.10, 0.95)], "craneyellow2", METAL, at(x, 0, 0.05) @ turn("X", 90), 16)
    b = new("boom", 1.0)
    for y in (-0.75, 0.75):
        b.box((24, 0.20, 0.24), "craneyellow", METAL, at(4.5, y, 0.24), 0.03)
        b.box((24, 0.10, 0.10), "craneyellow", METAL, at(4.5, y * 0.6, 1.34), 0.02)
        for k in range(20):
            x = -7.3 + k * 1.2
            b.tube([(x, y, 0.3), (x + 0.6, y * 0.6, 1.32)], 0.045, "craneyellow2", METAL, 6)
            b.tube([(x + 0.6, y * 0.6, 1.32), (x + 1.2, y, 0.3)], 0.045, "craneyellow2", METAL, 6)
    for y in (-2.1, 2.1):                                                              # legs on the quay
        for x in (8.0, 12.6):
            b.box((0.46, 0.46, 7.4), "craneyellow", METAL, at(x, y, -2.8), 0.06)
            b.box((0.9, 0.7, 0.5), "iron3", METAL, at(x, y, -6.2), 0.08)
        b.tube([(8.0, y, -5.6), (12.6, y, -1.6)], 0.10, "craneyellow2", METAL, 8)
        b.box((5.2, 0.36, 0.36), "craneyellow", METAL, at(10.3, y, 0.6), 0.05)
        b.box((5.0, 0.30, 0.30), "craneyellow", METAL, at(10.3, y, -3.4), 0.05)
    for x in (8.0, 12.6):
        b.box((0.36, 4.4, 0.40), "craneyellow", METAL, at(x, 0, 0.62), 0.05)


def quay(new):
    q = new("quay", 1.4)
    rng = random.Random(4)
    for row in range(3):
        for k in range(12):
            worn((1.94, 0.9, 0.62), "quaystone" if rng.random() < 0.6 else "quaystone2", 900 + row * 20 + k, chip=0.02, cuts=1, faces=40, matrix=at(6.9, -6 + k * 1.96 + (0.9 if row % 2 else 0), 1.0 - row * 0.62 - 0.1) @ turn("Z", 90), part=q)
    q.box((16, 24, 0.30), "quaystone", STONE, at(15.0, 5, 1.33), 0.04)
    q.box((0.5, 24, 0.12), "deckline", MATTE, at(7.35, 5, 1.50), 0.02)
    for k in range(6):
        q.lathe([(0.20, 0), (0.14, 0.08), (0.14, 0.30), (0.24, 0.36), (0.24, 0.44), (0.001, 0.47)], "iron3", METAL, at(6.95, -4 + k * 3.2, 1.46), 16)
        q.lathe([(0.24, -0.11), (0.38, -0.12), (0.46, 0.0), (0.38, 0.12), (0.24, 0.11), (0.24, -0.11)], "rubber2", RUBBER, at(6.32, -3 + k * 3.2, 0.62) @ turn("Y", 90), 16)
    lamp = [(9.4, 0.5), (9.4, 9.5)]
    for x, y in lamp:
        q.tube([(x, y, 1.4), (x, y, 5.4), (x - 0.5, y, 5.7), (x - 1.1, y, 5.7)], 0.06, "iron3", METAL, 8)
        q.box((0.6, 0.22, 0.10), "glasswarm", GLOW, at(x - 1.2, y, 5.66), 0.03)
    rock = new("rock", 1.0)                                                            # a lighthouse on a rock, far away
    for k in range(9):
        a = k * 2.4
        worn((2.4, 2.0, 1.3), "rocky", 1200 + k, chip=0.10, cuts=2, faces=90, matrix=at(1.6 * math.cos(a) * (k / 9), 1.6 * math.sin(a) * (k / 9), 0.25 - 0.05 * k) @ turn("Z", k * 40), part=rock)
    for i, c in enumerate(("white", "lightred", "white", "lightred", "white")):
        rock.lathe([(0.78 - i * 0.075, 0.8 + i * 0.95), (0.78 - (i + 1) * 0.075, 0.8 + (i + 1) * 0.95)], c, MATTE, steps=22)
    rock.lathe([(0.62, 5.55), (0.64, 5.60), (0.64, 5.72), (0.40, 5.74)], "iron3", METAL, steps=22)
    rock.lathe([(0.30, 5.74), (0.30, 6.25)], "glasswarm", GLOW, steps=18)
    rock.lathe([(0.46, 6.25), (0.42, 6.35), (0.05, 6.75), (0.001, 6.95)], "lightred", METAL, steps=18)
    b = new("buoy", 0.6)
    b.lathe([(0.001, -0.35), (0.42, -0.30), (0.50, 0.0), (0.44, 0.16), (0.12, 0.22), (0.001, 0.22)], "lightred", METAL, steps=22)
    for k in range(4):
        a = math.pi / 2 * k + 0.4
        b.tube([(0.30 * math.cos(a), 0.30 * math.sin(a), 0.18), (0.10 * math.cos(a), 0.10 * math.sin(a), 1.05)], 0.028, "lightred", METAL, 6)
    b.lathe([(0.15, 1.02), (0.16, 1.06), (0.12, 1.10), (0.001, 1.11)], "lightred", METAL, steps=14)
    b.ball(0.10, "glasswarm", GLOW, at(0, 0, 1.18), 10, 6)


def harbor():
    parts = []
    new = maker(parts)
    for build in (ship, container, crane, quay):
        build(new)
    return parts


# ---------------------------------------------------------------- a rooftop with a table on it, and the island around it
FACADE, GLASS = 12, 13
C.update(tabletop="#1f6f8f", tableline="#f6f1e2", netting="#e9e4d4", roofing="#a5644a", roofing2="#8c5440", brick="#a9543c", brick2="#7f3d2e", cornice="#e3d4b4", glassy="#7fb0bd", glassy2="#5f8794", pastel="#f2b8a0", pastel2="#f6e6c8", mint="#a9d8c0", deco="#ead9b0", deco2="#c9a86a",
         awning="#d8432f", awning2="#2f8f8a", awning3="#e9a52b", foliage="#4f8f45", foliage2="#6fae52", palmleaf="#5f9f4a", trunk="#8a6a4a", carpaint="#ffffff", chrome="#cfd6da", seat="#6a3d2a", tail="#ff3b30", head="#fff3d0", bulbs="#ffd58a", tank="#8a6240", hut="#d9c7a4")


def court(new):
    HIGH = 22.0
    r = new("roof", 1.6, joint=(0, 0, HIGH))
    b = new("home", 3.0, True)
    b.box((17, 17, HIGH - 3.4), "brick", FACADE, at(0, 0, 3.4 + (HIGH - 3.4) / 2), 0)
    b.box((17.3, 17.3, 3.3), "cornice", MATTE, at(0, 0, 1.65), 0.08)
    b.box((17.8, 17.8, 0.35), "cornice", MATTE, at(0, 0, 3.45), 0.08)
    b.box((17.9, 17.9, 0.7), "cornice", MATTE, at(0, 0, HIGH - 0.35), 0.12)
    n = 17
    r.add([(-8.5 + 17 * i / n, -8.5 + 17 * j / n, HIGH + 0.02) for j in range(n + 1) for i in range(n + 1)], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], "roofing", TILE)
    for x, y, w, d in ((0, 8.6, 17.6, 0.45), (0, -8.6, 17.6, 0.45), (8.6, 0, 0.45, 17.6), (-8.6, 0, 0.45, 17.6)):
        r.box((w, d, 0.95), "brick", STONE, at(x, y, HIGH + 0.45), 0.03)
        r.box((w + 0.16, d + 0.16, 0.12), "cornice", MATTE, at(x, y, HIGH + 0.96), 0.03)
    r.box((3.2, 2.6, 2.7), "hut", MATTE, at(-5.6, 5.9, HIGH + 1.35), 0.05)
    r.box((3.5, 2.9, 0.18), "cornice", MATTE, at(-5.6, 5.9, HIGH + 2.75), 0.04)
    r.box((1.0, 0.08, 2.05), "awning2", METAL, at(-5.2, 4.58, HIGH + 1.05), 0.03)
    r.lathe([(1.15, 2.2), (1.2, 2.3), (1.2, 4.3), (1.28, 4.35), (0.1, 5.2), (0.001, 5.25)], "tank", WOOD, at(5.7, 6.0, HIGH), 22)
    for z in (2.6, 3.3, 4.0):
        r.lathe([(1.2, z - 0.04), (1.24, z), (1.2, z + 0.04)], "iron3", METAL, at(5.7, 6.0, HIGH), 22)
    for sx in (-1, 1):
        for sy in (-1, 1):
            r.tube([(5.7 + sx * 0.9, 6.0 + sy * 0.9, HIGH), (5.7 + sx * 0.75, 6.0 + sy * 0.75, HIGH + 2.3)], 0.07, "iron3", METAL, 6)
    for x, y in ((1.6, 6.9), (-1.2, 7.1)):
        r.box((1.5, 1.1, 1.0), "chrome", METAL, at(x, y, HIGH + 0.55), 0.06)
        r.lathe([(0.40, 0), (0.40, 0.08), (0.34, 0.10), (0.30, 0.02), (0.001, 0.02)], "iron3", METAL, at(x, y, HIGH + 1.05), 18)
    poles = [(-4.2, 3.9), (4.2, 3.9), (4.2, -4.6), (-4.2, -4.6)]                        # strings of bulbs around the court
    for x, y in poles:
        r.tube([(x, y, HIGH), (x, y, HIGH + 3.3)], 0.05, "iron3", METAL, 8)
        r.box((0.5, 0.5, 0.2), "iron3", METAL, at(x, y, HIGH + 0.1), 0.05)
    for i in range(3):
        a, c = Vector((*poles[i], HIGH + 3.25)), Vector((*poles[(i + 1) % 4], HIGH + 3.25))
        line = [a.lerp(c, t / 12) - Vector((0, 0, 0.55 * math.sin(math.pi * t / 12))) for t in range(13)]
        r.tube(line, 0.012, "iron3", RUBBER, 5)
        for p in line[1:-1]:
            r.ball(0.075, "bulbs", GLOW, at(p.x, p.y, p.z - 0.10), 8, 6)
    for x, c in ((-3.4, "awning"), (-2.6, "awning3")):                                 # two folding chairs
        r.box((0.52, 0.50, 0.05), c, CLOTH, at(x, 4.4, HIGH + 0.46), 0.02)
        r.box((0.52, 0.05, 0.50), c, CLOTH, at(x, 4.66, HIGH + 0.78) @ turn("X", -12), 0.02)
        for sx in (-0.23, 0.23):
            r.tube([(x + sx, 4.18, HIGH), (x + sx, 4.72, HIGH + 1.0)], 0.018, "chrome", METAL, 6)
            r.tube([(x + sx, 4.66, HIGH), (x + sx, 4.18, HIGH + 0.46)], 0.018, "chrome", METAL, 6)
    t = new("table", 0.6, joint=(0, 0, HIGH))
    top = HIGH + 0.76
    t.box((1.525, 2.74, 0.04), "tabletop", PAINTED, at(0, 0, top - 0.02), 0.006, 1)
    for x in (-0.752, 0.752):
        t.box((0.02, 2.74, 0.004), "tableline", MATTE, at(x, 0, top + 0.001), 0)
    for y in (-1.36, 1.36):
        t.box((1.525, 0.02, 0.004), "tableline", MATTE, at(0, y, top + 0.001), 0)
    t.box((0.008, 2.74, 0.004), "tableline", MATTE, at(0, 0, top + 0.001), 0)
    t.box((1.42, 2.6, 0.07), "iron3", METAL, at(0, 0, top - 0.08), 0.01)
    for x in (-0.6, 0.6):
        for y in (-1.1, 1.1):
            t.box((0.06, 0.06, 0.70), "iron3", METAL, at(x, y, HIGH + 0.35), 0.01)
    for k in range(37):
        t.box((0.004, 0.004, 0.145), "netting", MATTE, at(-0.90 + k * 0.05, 0, top + 0.075), 0)
    for k in range(4):
        t.box((1.82, 0.004, 0.004), "netting", MATTE, at(0, 0, top + 0.02 + k * 0.035), 0)
    t.box((1.83, 0.012, 0.018), "tableline", MATTE, at(0, 0, top + 0.148), 0)
    for s in (-1, 1):
        t.box((0.025, 0.04, 0.20), "iron3", METAL, at(s * 0.915, 0, top + 0.06), 0.006)


def town(new):
    d = new("deco", 4.0, True)                                                         # a stepped tower
    for w, z0, z1 in ((16, 0, 4.2), (15, 4.2, 22), (11.5, 22, 34), (8, 34, 43)):
        d.box((w, w, z1 - z0), "deco", FACADE if z0 else MATTE, at(0, 0, (z0 + z1) / 2), 0)
        d.box((w + 0.5, w + 0.5, 0.6), "deco2", MATTE, at(0, 0, z1), 0.1, 1)
        for k in range(5 if z0 else 0):
            for a in range(4):
                d.box((0.5, 0.45, z1 - z0), "deco2", MATTE, turn("Z", a * 90) @ at(-w / 2 + (k + 0.5) * w / 5, -w / 2 - 0.12, (z0 + z1) / 2), 0)
    d.lathe([(3.2, 43), (2.6, 46), (1.2, 49), (0.35, 51), (0.12, 58), (0.001, 58.2)], "deco2", METAL, steps=12)
    b = new("walkup", 3.0, True)                                                       # brick with a fire escape and a water tank
    b.box((16, 15, 15.5), "brick", FACADE, at(0, 0, 3.4 + 7.75), 0)
    b.box((16.2, 15.2, 3.4), "brick2", MATTE, at(0, 0, 1.7), 0)
    b.box((17, 16, 0.8), "cornice", MATTE, at(0, 0, 18.9), 0.15, 1)
    for k, c in enumerate(("awning", "awning3", "awning2")):
        b.box((4.4, 1.5, 0.15), c, CLOTH, at(-5.2 + k * 5.2, -8.1, 3.0) @ turn("X", 20), 0.03, 1)
        b.box((4.0, 0.12, 2.1), "glassy", GLASS, at(-5.2 + k * 5.2, -7.62, 1.45), 0)
    for k in range(4):
        b.box((4.2, 1.2, 0.10), "iron3", METAL, at(3.0, -8.1, 6.0 + k * 3.2), 0)
        b.tube([(1.2, -8.6, 6.0 + k * 3.2), (4.8, -8.6, 9.2 + k * 3.2)], 0.06, "iron3", METAL, 4)
        b.tube([(0.9, -8.7, 6.9 + k * 3.2), (5.1, -8.7, 6.9 + k * 3.2)], 0.04, "iron3", METAL, 4)
    b.lathe([(1.5, 21), (1.55, 23.5), (0.1, 24.8)], "tank", WOOD, at(-4, 2, 0), 14)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.tube([(-4 + sx, 2 + sy, 19), (-4 + sx, 2 + sy, 21.2)], 0.10, "iron3", METAL, 4)
    g = new("office", 4.0, True)                                                       # glass
    g.box((14.5, 14.5, 30), "glassy", GLASS, at(0, 0, 4.5 + 15), 0)
    g.box((12, 12, 4.5), "glassy2", GLASS, at(0, 0, 2.25), 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            g.box((0.9, 0.9, 4.6), "white2", MATTE, at(sx * 6.6, sy * 6.6, 2.3), 0.05, 1)
            g.box((0.5, 0.5, 30.5), "white2", MATTE, at(sx * 7.2, sy * 7.2, 19.6), 0)
    g.box((15.2, 15.2, 0.7), "white2", MATTE, at(0, 0, 34.8), 0.1, 1)
    g.box((6, 5, 2.4), "chrome", METAL, at(1.5, 1, 36), 0.1, 1)
    g.lathe([(3.2, 35.15), (3.4, 35.3), (3.2, 35.4), (0.001, 35.4)], "awning3", MATTE, at(-3, -3, 0), 20)
    s = new("shops", 2.0, True)                                                        # a low corner of shops
    s.box((16, 13, 5.2), "pastel2", MATTE, at(0, 1, 2.6), 0.08, 1)
    s.box((16.5, 13.5, 0.5), "pastel", MATTE, at(0, 1, 5.3), 0.1, 1)
    for k, c in enumerate(("awning2", "awning", "awning3")):
        s.box((4.6, 0.12, 2.5), "glassy", GLASS, at(-5.2 + k * 5.2, -5.55, 1.6), 0)
        for j in range(6):
            s.box((0.78, 1.7, 0.10), c if j % 2 else "white", CLOTH, at(-5.2 + k * 5.2 - 1.95 + j * 0.78, -6.3, 3.25) @ turn("X", 24), 0)
        s.box((3.4, 0.25, 0.9), c, MATTE, at(-5.2 + k * 5.2, -5.6, 4.55), 0.06, 1)
    for x, y in ((-4, 3), (3, 2)):
        s.box((2.2, 1.6, 1.2), "chrome", METAL, at(x, y, 6.1), 0.08, 1)
    h = new("hotel", 2.5, True)                                                        # pastel, with balconies and a sign
    h.box((15.5, 14, 13.5), "pastel", FACADE, at(0, 0, 3.6 + 6.75), 0)
    h.box((15.8, 14.3, 3.6), "pastel2", MATTE, at(0, 0, 1.8), 0.1, 1)
    h.box((9, 0.12, 2.6), "glassy", GLASS, at(0, -7.2, 1.6), 0)
    for k in range(4):
        h.box((16.4, 1.6, 0.30), "pastel2", MATTE, at(0, -7.4, 3.7 + k * 3.35), 0.08, 1)
        h.box((16.2, 0.08, 0.7), "awning2" if k % 2 else "mint", METAL, at(0, -8.1, 4.25 + k * 3.35), 0)
    h.box((1.5, 2.6, 21), "mint", MATTE, at(0, -7.2, 10.5), 0.3, 2)
    h.lathe([(1.1, 21), (0.9, 21.6), (0.2, 22.6), (0.08, 25)], "awning", METAL, at(0, -7.2, 0), 14)
    h.box((16.1, 14.6, 0.5), "pastel2", MATTE, at(0, 0, 17.4), 0.1, 1)
    p = new("park", 2.0, True)                                                         # a small square with a fountain
    p.lathe([(3.4, 0.1), (3.6, 0.55), (3.2, 0.6), (3.0, 0.25), (0.6, 0.25), (0.45, 1.6), (1.4, 1.9), (1.3, 2.0), (0.001, 1.9)], "cornice", STONE, steps=26)
    p.lathe([(3.05, 0.42), (0.55, 0.42)], "glassy", GLASS, scaled(1, -1, 1), 26)
    bush = Bush(p, 9)
    for a in range(8):
        x, y = 6.8 * math.cos(a * math.pi / 4 + 0.39), 6.8 * math.sin(a * math.pi / 4 + 0.39)
        bush.puff((x, y, 0.7), (1.3, 1.3, 0.8), 34, 0.55, ["foliage", "foliage2"])
    t = new("tree", 2.0, True)
    t.tube(bezier((0, 0, 0), (0.1, 0, 1), (-0.1, 0.1, 2), (0, 0, 3.4), 4), lambda u: 0.24 - 0.10 * u, "trunk", WOOD, 7)
    leaves = Bush(t, 3)
    for x, y, z, k in ((0, 0, 4.9, 1.0), (1.0, 0.4, 4.2, 0.8), (-0.9, -0.5, 4.3, 0.8)):
        leaves.puff((x, y, z), (1.7 * k, 1.7 * k, 1.4 * k), 46, 0.62, ["foliage", "foliage2", "foliage"])
    q = new("palm", 2.0, True)
    q.tube(bezier((0, 0, 0), (0.2, 0, 2.5), (0.5, 0, 5), (0.9, 0, 7.2), 7), lambda u: 0.26 - 0.10 * u, "trunk", WOOD, 7)
    for k in range(9):
        a = 2 * math.pi * k / 9
        c, sn = math.cos(a), math.sin(a)
        mid = [(0.9 + c * r, sn * r, 7.2 + z) for r, z in ((0, 0.05), (0.9, 0.65), (1.9, 0.55), (2.8, -0.25), (3.3, -1.1))]
        w = (0.10, 0.45, 0.50, 0.34, 0.03)
        verts = [(x - sn * w[i] * s, y + c * w[i] * s, z - 0.12 * abs(s)) for i, (x, y, z) in enumerate(mid) for s in (-1, 0, 1)]
        q.add(verts, [(i * 3 + j, i * 3 + j + 1, (i + 1) * 3 + j + 1, (i + 1) * 3 + j) for i in range(4) for j in range(2)], "palmleaf", LEAF)
    l = new("lamppost", 1.0, True)
    l.tube([(0, 0, 0), (0, 0, 5.6), (0, -0.4, 6.0), (0, -1.6, 6.1)], 0.07, "iron3", METAL, 6)
    l.box((0.3, 0.8, 0.12), "bulbs", GLOW, at(0, -1.7, 6.02), 0)


def cars(new):
    def wheels(p, r, x, ys, w):
        for y in ys:
            for s in (-1, 1):
                m = at(s * x, y, r) @ turn("Y", 90)
                p.lathe([(r * 0.62, -w / 2), (r, -w / 2 + 0.02), (r, w / 2 - 0.02), (r * 0.62, w / 2), (0.001, w / 2)] if s > 0 else [(0.001, -w / 2), (r * 0.62, -w / 2), (r, -w / 2 + 0.02), (r, w / 2 - 0.02), (r * 0.62, w / 2)], "rubber2", RUBBER, m, 18)
                p.lathe([(r * 0.58, 0.0), (r * 0.50, 0.03), (0.001, 0.02)] if s > 0 else [(0.001, -0.02), (r * 0.50, -0.03), (r * 0.58, 0.0)], "chrome", METAL, m @ at(0, 0, s * w / 2), 12)

    def body(p, stations, color, kind, m=14):
        """A shell through stations of (y, half width, low, high, roundness)."""
        verts = []
        for y, w, low, high, e in stations:
            for k in range(m):
                a = 2 * math.pi * k / m
                c, sn = math.cos(a), math.sin(a)
                verts.append((w * math.copysign(abs(c) ** e, c), y, (low + high) / 2 + (high - low) / 2 * math.copysign(abs(sn) ** e, sn)))
        n = len(stations)
        faces = [(i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k) for i in range(n - 1) for k in range(m)]
        faces += [tuple(range(m - 1, -1, -1))[::-1], tuple(range((n - 1) * m, n * m))[::-1]]
        p.add(verts, [tuple(reversed(f)) for f in faces], color, kind)
    h = new("hero", 0.8, True)                                                         # an open two-seater, nose to +y
    body(h, [(-2.12, 0.62, 0.42, 0.74, 0.6), (-2.02, 0.80, 0.34, 0.86, 0.5), (-1.4, 0.90, 0.26, 0.94, 0.45), (-0.5, 0.90, 0.24, 0.90, 0.45), (0.5, 0.90, 0.24, 0.90, 0.45), (1.3, 0.88, 0.26, 0.84, 0.45), (1.9, 0.76, 0.32, 0.70, 0.5), (2.10, 0.56, 0.38, 0.60, 0.6)], "carpaint", PAINTED, 24)
    h.box((1.36, 1.35, 0.10), "seat", MATTE, at(0, -0.35, 0.875), 0.04)
    for s in (-1, 1):
        h.box((0.52, 0.18, 0.46), "seat", MATTE, at(s * 0.35, -0.86, 1.05) @ turn("X", 12), 0.08, 3)
        h.box((0.30, 0.06, 0.13), "head", GLOW, at(s * 0.52, 2.0, 0.62) @ turn("Z", -s * 18), 0.03)
        h.box((0.42, 0.05, 0.10), "tail", GLOW, at(s * 0.46, -2.09, 0.68), 0.02)
        h.box((0.20, 0.10, 0.12), "carpaint", PAINTED, at(s * 1.0, 0.32, 1.0), 0.04)
    h.box((1.42, 0.04, 0.40), "glassy2", METAL, at(0, 0.42, 1.08) @ turn("X", 28), 0.015)
    h.box((0.55, 0.03, 0.14), "white", MATTE, at(0, -2.13, 0.52), 0.01)
    h.box((1.5, 0.30, 0.05), "iron3", METAL, at(0, -1.98, 1.02), 0.02)
    wheels(h, 0.34, 0.80, (-1.32, 1.30), 0.24)
    c = new("sedan", 0.8, True)
    body(c, [(-2.15, 0.74, 0.40, 0.86, 0.5), (-1.95, 0.84, 0.30, 0.98, 0.42), (0, 0.88, 0.28, 0.96, 0.42), (1.9, 0.82, 0.30, 0.84, 0.42), (2.12, 0.70, 0.38, 0.72, 0.5)], "carpaint", PAINTED, 14)
    body(c, [(-1.55, 0.66, 0.90, 0.98, 0.5), (-1.0, 0.68, 0.90, 1.42, 0.45), (0.2, 0.68, 0.90, 1.44, 0.45), (0.95, 0.70, 0.88, 0.96, 0.5)], "iron2", METAL, 14)
    c.box((1.18, 1.05, 0.05), "carpaint", PAINTED, at(0, -0.40, 1.44), 0.02, 1)
    for s in (-1, 1):
        c.box((0.30, 0.05, 0.12), "head", GLOW, at(s * 0.52, 2.10, 0.64), 0)
        c.box((0.34, 0.05, 0.12), "tail", GLOW, at(s * 0.50, -2.14, 0.74), 0)
    wheels(c, 0.34, 0.78, (-1.32, 1.32), 0.22)
    v = new("van", 0.8, True)
    v.box((1.9, 3.3, 1.75), "carpaint", PAINTED, at(0, -0.75, 1.35), 0.12, 2)
    v.box((1.84, 1.5, 1.25), "white", METAL, at(0, 1.55, 1.05), 0.16, 2)
    v.box((1.62, 0.10, 0.55), "iron2", METAL, at(0, 2.29, 1.35) @ turn("X", 8), 0.02)
    v.box((1.86, 0.70, 0.5), "iron2", METAL, at(0, 1.70, 1.38), 0.02)
    for s in (-1, 1):
        v.box((0.28, 0.05, 0.16), "head", GLOW, at(s * 0.68, 2.31, 0.78), 0)
        v.box((0.16, 0.05, 0.34), "tail", GLOW, at(s * 0.82, -2.42, 0.95), 0)
    wheels(v, 0.38, 0.84, (-1.55, 1.50), 0.24)


def island():
    parts = []
    new = maker(parts)

    def player(name, joint=(0, 0, 0), distance=0.5, floor=False):
        p = Rough(name, joint, (0.9, True))
        parts.append((p, distance, floor))
        return p
    caretaker(player, "A", "red")
    caretaker(player, "B", "hat")
    for build in (court, town, cars):
        build(new)
    return parts


levels.SETS.clear()
levels.SETS.update(depot=depot, caretaker=family, harbor=harbor, island=island)

if __name__ == "__main__":
    levels.main()
