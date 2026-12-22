"""The sets of the picture-making demos (composition, areas of rest, scale, light), as small mesh files.

blender -b --factory-startup -t 4 -P media/demo-art/studies.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is alley (composition), yard (areas of rest), cottage (scale) or den (light). Shapes, baked light and the file layout are those of levels.py. Nothing here comes from outside.
"""
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector, noise

sys.path.insert(0, str(Path(__file__).parent))
import levels  # noqa: E402
from dive import C, Part, at, bezier, few, rgb, turn  # noqa: E402
from levels import CLOTH, GLOW, MATTE, METAL, STONE, worn  # noqa: E402

GLASS, BRICK = 8, 7
C.update(plaster="#7d7f94", plaster2="#6a6d86", brick="#86604f", trim="#4a4c60", iron="#3c404e", steel="#8b93a3", pale="#b9bccb", glass="#20283a", shutter="#7c8496", red="#c2362c",
         red2="#8c241f", brass="#e2ac4c", timber="#6b4732", timber2="#4f3426", cloth1="#c9d4e6", cloth2="#d9775c", cloth3="#5e93a8", crate="#93683f", leafy="#5f8f5a", clay="#a8603f", bulb="#ffd9a0", rubber2="#23252f")


def maker(parts):
    def new(name, distance=0.6, floor=False, joint=(0, 0, 0)):
        part = Part(name, joint)
        parts.append((part, distance, floor))
        return part
    return new


# ---------------------------------------------------------------- a back yard between tall houses. The front of each part faces -y.
DOORS = (-5.6, -2.8, 0.0, 2.8, 5.6)


def window(part, x, y, z, w=1.15, h=1.45, seed=0, m=None):
    m = (m or Matrix()) @ at(x, y, z)
    part.box((w, 0.05, h), "glass", GLASS, m @ at(0, -0.02, 0), 0)
    for s in (-1, 1):
        part.box((0.10, 0.20, h + 0.2), "trim", MATTE, m @ at(s * (w / 2 + 0.04), -0.06, 0), 0.015)
        part.box((w + 0.26, 0.24 if s < 0 else 0.20, 0.11), "trim", MATTE, m @ at(0, -0.09, s * (h / 2 + 0.05)), 0.015)
    part.box((0.045, 0.08, h), "trim", MATTE, m @ at(0, -0.05, 0), 0)
    part.box((w, 0.08, 0.045), "trim", MATTE, m @ at(0, -0.05, h * 0.18), 0)


def cooler(part, x, y, z, m=None):
    m = (m or Matrix()) @ at(x, y, z)
    part.box((0.92, 0.36, 0.66), "pale", MATTE, m @ at(0, -0.24, 0), 0.04)
    part.lathe([(0.001, 0.02), (0.05, 0.025), (0.06, 0.0), (0.22, 0.0), (0.245, 0.03), (0.27, 0.0)], "iron", METAL, m @ at(-0.14, -0.42, 0) @ turn("X", 90), 16)
    for k in range(3):
        part.box((0.50, 0.02, 0.018), "iron", METAL, m @ at(-0.14, -0.44, -0.13 + k * 0.13), 0)
    for s in (-1, 1):
        part.box((0.05, 0.40, 0.05), "iron", METAL, m @ at(s * 0.34, -0.20, -0.37), 0)
    part.tube([(0.36, -0.2, -0.3), (0.42, -0.12, -0.6), (0.42, -0.08, -1.6)], 0.025, "pale", MATTE, 6, m)


def balcony(part, x, y, z, w, m=None):
    m = (m or Matrix()) @ at(x, y, z)
    part.box((w, 0.95, 0.14), "trim", MATTE, m @ at(0, -0.47, 0), 0.02)
    for k in range(int(w / 0.16) + 1):
        part.tube([(-w / 2 + 0.04 + k * 0.16, -0.90, 0.05), (-w / 2 + 0.04 + k * 0.16, -0.90, 0.95)], 0.014, "iron", METAL, 4, m, caps=False)
    part.tube([(-w / 2 + 0.03, 0, 0.95), (-w / 2 + 0.03, -0.90, 0.95), (w / 2 - 0.03, -0.90, 0.95), (w / 2 - 0.03, 0, 0.95)], 0.028, "iron", METAL, 6, m)
    for s in (-1, 1):
        part.tube([(s * w * 0.42, 0, -0.65), (s * w * 0.42, -0.75, -0.08)], 0.03, "iron", METAL, 5, m)


def plant(part, x, y, z, s, seed, m=None):
    rng, m = random.Random(seed), (m or Matrix()) @ at(x, y, z)
    part.lathe([(0.001, 0), (0.12 * s, 0), (0.17 * s, 0.26 * s), (0.19 * s, 0.27 * s), (0.19 * s, 0.31 * s), (0.001, 0.28 * s)], "clay", MATTE, m, 10)
    for k in range(9):
        a, r, h = rng.uniform(0, 6.28), rng.uniform(0.15, 0.42) * s, rng.uniform(0.3, 0.75) * s
        tip = Vector((math.cos(a) * r, math.sin(a) * r, 0.28 * s + h))
        line = bezier((0, 0, 0.26 * s), (tip.x * 0.2, tip.y * 0.2, tip.z * 0.8), (tip.x * 0.7, tip.y * 0.7, tip.z * 1.1), tip, 5)
        part.tube(line, lambda u: 0.045 * s * math.sin(math.pi * (0.12 + 0.86 * u)), "leafy", MATTE, 4, m)


def line_of_clothes(part, a, b, seed):
    rng, a, b = random.Random(seed), Vector(a), Vector(b)
    where = lambda t: a.lerp(b, t) - Vector((0, 0, 1.2 * t * (1 - t)))  # noqa: E731
    part.tube([where(k / 12) for k in range(13)], 0.012, "iron", MATTE, 4)
    t = 0.10
    while t < 0.88:
        w, h, color = rng.uniform(0.45, 0.9), rng.uniform(0.5, 1.0), rng.choice(["cloth1", "cloth2", "cloth3", "pale"])
        ahead, n = (b - a).normalized(), 4
        verts, more = [], []
        for j in range(n + 1):
            for i in range(n + 1):
                verts.append(where(t) + ahead * (w * i / n) - Vector((0, 0, h * j / n)) + Vector((-ahead.y, ahead.x, 0)) * 0.05 * math.sin(i * 1.9 + j))
                more.append(0.10 * j / n)
        part.add(verts, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], color, CLOTH, extra=more)
        t += (w + rng.uniform(0.12, 0.4)) / (b - a).length


def alley():
    parts = []
    new = maker(parts)
    rng = random.Random(4)
    face = new("face", 1.0, True)
    edges = [-7.6] + [e for x in DOORS for e in (x - 0.95, x + 0.95)] + [7.6]
    for a, b in zip(edges[::2], edges[1::2]):
        face.box((b - a, 0.6, 2.75), "brick", BRICK, at((a + b) / 2, 0.3, 1.375), 0.02)
        face.box((b - a + 0.08, 0.7, 0.35), "trim", STONE, at((a + b) / 2, 0.28, 0.17), 0.03)
    face.box((15.2, 0.7, 0.62), "trim", MATTE, at(0, 0.27, 3.02), 0.03)
    face.box((15.2, 0.9, 0.12), "plaster2", MATTE, at(0, 0.24, 3.40), 0.03)
    face.box((15.2, 0.5, 7.4), "plaster", BRICK, at(0, 0.33, 7.1), 0.02)
    for row, z in enumerate((4.75, 7.6)):
        face.box((15.2, 0.62, 0.14), "trim", MATTE, at(0, 0.27, z + 1.45), 0.02)
        for k in range(6):
            x = -6.25 + k * 2.5
            window(face, x, 0.06, z, seed=k)
            if (k + row) % 3 == 0:
                balcony(face, x, 0.06, z - 1.05, 1.9)
                plant(face, x + 0.55, -0.55, z - 0.98, 0.75, k + row * 7)
            elif (k * 5 + row) % 4 == 1:
                cooler(face, x, 0.06, z - 1.22)
    for x, r in ((-7.2, 0.07), (-4.2, 0.055), (4.25, 0.055), (7.25, 0.07), (1.45, 0.045)):
        face.tube([(x, -0.10, 0.1), (x, -0.10, 10.6)], r, "steel", METAL, 8)
        for z in (1.4, 3.8, 6.2, 8.6):
            face.lathe([(r, -0.05), (r + 0.03, -0.045), (r + 0.03, 0.045), (r, 0.05)], "iron", METAL, at(x, -0.10, z), 8)
    for k in range(7):   # cables that sag along the wall
        a, z = rng.uniform(-7.4, 1), rng.uniform(3.5, 9.5)
        b = a + rng.uniform(3, 7)
        face.tube(bezier((a, -0.1, z), (a + 1, -0.22, z - rng.uniform(0.4, 1)), (b - 1, -0.22, z - rng.uniform(0.3, 0.8)), (b, -0.1, z + rng.uniform(-0.3, 0.4)), 12), 0.018, "rubber2", MATTE, 5)

    side = new("side", 1.0, True)   # the wall on the left. Its far end is at y = 0.
    m = turn("Z", 90)
    # the wall in its own frame: x along the yard, front towards -y
    side.box((13.0, 0.6, 10.8), "brick", BRICK, m @ at(-6.5, 0.3, 5.4) @ Matrix(), 0.02)
    side.box((13.0, 0.74, 0.5), "trim", STONE, m @ at(-6.5, 0.28, 0.25), 0.03)
    side.box((13.0, 0.74, 0.16), "trim", MATTE, m @ at(-6.5, 0.26, 3.4), 0.03)
    for row, z in enumerate((1.75, 4.75, 7.6)):
        for k in range(4):
            x = -1.8 - k * 2.9
            window(side, x, 0.0, z, 1.25, 1.5, k, m)
            if (k + row) % 3 == 1 and row:
                balcony(side, x, 0.0, z - 1.05, 1.9, m)
            elif (k + row) % 2 == 0 and row:
                cooler(side, x, 0.0, z - 1.22, m)
    for x in (-0.5, -6.2):
        side.tube([(x, -0.12, 0.1), (x, -0.12, 10.6)], 0.07, "steel", METAL, 8, m)

    moon = new("moon", 0.7, True)   # the door that matters: round, red, with a crescent of brass
    moon.box((1.9, 0.30, 2.75), "trim", STONE, at(0, 0.42, 1.375), 0)
    moon.lathe([(0.90, 0.0), (0.90, 0.10), (0.96, 0.15), (1.06, 0.15), (1.12, 0.08), (1.12, -0.1)], "timber2", MATTE, at(0, 0.24, 1.32) @ turn("X", 90), 40)
    for k in range(6):
        x = -0.75 + k * 0.30
        h = 2 * math.sqrt(max(0.05, 0.92 ** 2 - (abs(x) + 0.05) ** 2))
        moon.box((0.29, 0.08, h), "red" if k % 2 else "red2", MATTE, at(x, 0.20, 1.32), 0.012)
    n, r = 22, 0.50
    outer = [(math.cos(a) * r, math.sin(a) * r) for a in (math.radians(55 + 250 * k / n) for k in range(n + 1))]
    inner = [(0.17 + math.cos(a) * 0.40, math.sin(a) * 0.40) for a in (math.radians(78 + 204 * k / n) for k in range(n + 1))]
    verts = [(x, 0.13, 1.32 + z) for x, z in outer + inner] + [(x, 0.17, 1.32 + z) for x, z in outer + inner]
    q = n + 1
    faces = [(k, k + 1, q + k + 1, q + k) for k in range(n)] + [(k + 1, k, 2 * q + k, 2 * q + k + 1) for k in range(n)] + [(q + k, q + k + 1, 3 * q + k + 1, 3 * q + k) for k in range(n)]
    moon.add(verts, faces, "brass", METAL)
    moon.lathe([(0.05, 0), (0.05, 0.03), (0.075, 0.035), (0.075, 0.0)], "brass", METAL, at(0.62, 0.15, 1.25) @ turn("X", 90), 12)
    worn((1.7, 0.7, 0.18), "pale", 3, part=moon, matrix=at(0, -0.12, 0.09), faces=60, chip=0.01)
    for s in (-1, 1):
        plant(moon, s * 0.93, -0.18, 0, 0.8, 30 + s)

    lamp = new("lamp", 0.3)
    lamp.tube(bezier((0, 0.05, 0.25), (0, -0.35, 0.62), (0, -0.62, 0.45), (0, -0.62, 0.12), 10), 0.022, "iron", METAL, 6)
    lamp.lathe([(0.03, 0.14), (0.06, 0.10), (0.10, 0.04), (0.27, -0.06), (0.28, -0.08), (0.25, -0.07), (0.05, 0.03)], "iron", METAL, at(0, -0.62, 0), 18)
    lamp.ball(0.075, "bulb", GLOW, at(0, -0.62, -0.045), 10, 7)

    shutter = new("shutter", 0.6, True)
    for k in range(17):
        shutter.box((1.78, 0.06, 0.135), "shutter", METAL, at(0, 0.22, 0.26 + k * 0.14), 0.028, 2)
    for s in (-1, 1):
        shutter.box((0.12, 0.22, 2.75), "iron", METAL, at(s * 0.89, 0.18, 1.375), 0.015)
    shutter.box((1.9, 0.30, 0.34), "iron", METAL, at(0, 0.14, 2.58), 0.03)
    shutter.box((1.8, 0.14, 0.14), "iron", METAL, at(0, 0.18, 0.13), 0.02)

    gate = new("gate", 0.6, True)   # a timber frame to look through. Its opening is 2.3 m wide.
    for s in (-1, 1):
        gate.box((0.26, 0.26, 3.3), "timber", MATTE, at(s * 1.30, 0, 1.65), 0.03)
        worn((0.42, 0.42, 0.34), "trim", 9 + s, part=gate, matrix=at(s * 1.30, 0, 0.17), faces=40, chip=0.012)
        gate.box((0.16, 0.16, 1.0), "timber2", MATTE, at(s * 0.98, 0, 2.72) @ turn("Y", s * 45), 0.02)
    gate.box((3.7, 0.30, 0.28), "timber", MATTE, at(0, 0, 3.36), 0.03)
    gate.box((3.1, 0.20, 0.20), "timber2", MATTE, at(0, 0, 2.92), 0.03)
    for k in range(5):   # a cloth in five strips
        x, verts, more = -0.94 + k * 0.47, [], []
        for j in range(6):
            for i in range(4):
                verts.append((x - 0.215 + 0.43 * i / 3, -0.02 + 0.03 * math.sin(i * 2.1 + k), 2.84 - 0.30 * j / 5))
                more.append(0.07 * j / 5)
        gate.add(verts, [(j * 4 + i, j * 4 + i + 1, j * 4 + i + 5, j * 4 + i + 4) for j in range(5) for i in range(3)], "cloth3", CLOTH, extra=more)

    bulb = new("bulb", 0.2)
    bulb.lathe([(0.001, 0.05), (0.022, 0.045), (0.024, 0.0), (0.001, 0.0)], "iron", METAL, steps=6)
    bulb.ball(0.055, "bulb", GLOW, at(0, 0, -0.045), 8, 6, (1, 1, 1.25))

    heap = new("heap", 0.6, True)
    for x, y, z, s, a in ((0, 0, 0, 0.62, 8), (0.72, 0.1, 0, 0.55, -14), (0.2, 0.05, 0.62, 0.48, 24)):
        c = at(x, y, z + s * 0.45) @ turn("Z", a)
        heap.box((s, s, s * 0.88), "timber2", MATTE, c, 0)
        for j in range(4):
            for g in range(4):
                heap.box((s * 1.04, 0.025, s * 0.19), "crate", MATTE, c @ turn("Z", 90 * g) @ at(0, -s / 2 - 0.012, -s * 0.33 + j * s * 0.22), 0.006, 1)
            heap.box((s * 0.22, s * 1.04, 0.025), "crate", MATTE, c @ at(-s * 0.39 + j * s * 0.26, 0, s * 0.45), 0.006, 1)
    can = new("can", 0.6, True)
    can.lathe([(0.001, 0.02), (0.24, 0.02), (0.29, 0.75), (0.31, 0.76), (0.31, 0.80), (0.001, 0.80)], "steel", METAL, steps=18)
    can.lathe([(0.33, 0.79), (0.33, 0.83), (0.26, 0.90), (0.05, 0.94), (0.001, 0.94)], "steel", METAL, at(0.02, 0, 0) @ turn("Y", 4), 18)
    for k in range(9):
        a = k * 0.698
        can.box((0.02, 0.02, 0.66), "iron", METAL, at(0.275 * math.cos(a), 0.275 * math.sin(a), 0.40), 0)
    washing = new("washing", 0.4)
    line_of_clothes(washing, (-7.5, -3.6, 7.6), (7.5, -2.4, 8.1), 5)
    line_of_clothes(washing, (-7.5, -6.6, 8.8), (7.5, -6.0, 8.3), 9)
    return parts

# ---------------------------------------------------------------- a temple yard in autumn, seen from above
def boulder(part, size, seed, color="granite", z=0.0, faces=700, matrix=None, squash=0.75):
    bm, off = bmesh.new(), Vector((seed * 3.7, seed * 1.9, seed * 7.3))
    bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
    for v in bm.verts:
        d = v.co.normalized()
        r = 1 + 0.30 * noise.noise(d * 1.1 + off) + 0.12 * noise.noise(d * 2.6 + off) + 0.035 * noise.noise(d * 7 + off)
        for k in range(7):   # flat faces, as if split
            rng = random.Random(seed * 31 + k)
            n = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0.2, 0.8))).normalized()
            r = min(r, rng.uniform(0.74, 0.98) / max(0.05, d.dot(n))) if d.dot(n) > 0.3 else r
        p = d * r
        v.co = Vector((p.x * size[0], p.y * size[1], max(p.z, -0.35) * size[2]))
    part.mesh(few(bm, faces), color, STONE, (matrix or Matrix()) @ at(0, 0, z))


def garden_yard():
    parts = []
    new = maker(parts)
    C.update(granite="#8b8f92", granite2="#767b80", moss="#6f8f3c", moss2="#557a34", lantern="#a3a59e", wren="#a5562a", wren2="#6f3a20", breast="#e8843a", beak="#2b2320", bamboo="#c9a55a", bamboo2="#8f6d34",
             leaf="#ffffff", vein="#d8d8d8", wall="#e9dfcc", wood="#5b4232", rooftile="#4d565f")
    for k, (size, seed) in enumerate((((0.95, 0.75, 0.95), 3), ((0.62, 0.52, 0.55), 8), ((0.42, 0.36, 0.30), 12), ((0.80, 0.60, 0.42), 21))):
        boulder(new(f"rock{k}", 0.8, True), size, seed, "granite" if k % 2 == 0 else "granite2")
    lantern = new("lantern", 0.5, True)
    lathe = lambda profile, steps=6, m=None: lantern.lathe(profile, "lantern", STONE, m, steps)  # noqa: E731
    lathe([(0.001, 0), (0.46, 0), (0.46, 0.10), (0.40, 0.18), (0.24, 0.24)])
    lathe([(0.17, 0.2), (0.155, 0.55), (0.19, 0.60), (0.19, 0.66), (0.155, 0.70), (0.17, 1.02)], 14)
    lathe([(0.17, 1.0), (0.38, 1.14), (0.41, 1.24), (0.001, 1.26)])
    for k in range(6):
        a = math.radians(60 * k + 30)
        lantern.box((0.09, 0.09, 0.36), "lantern", STONE, at(0.25 * math.cos(a), 0.25 * math.sin(a), 1.43) @ turn("Z", 60 * k + 30), 0.01)
    lantern.ball(0.13, "bulb", GLOW, at(0, 0, 1.42), 10, 7, (1, 1, 1.2))
    lathe([(0.001, 1.60), (0.36, 1.60), (0.66, 1.62), (0.70, 1.69), (0.50, 1.76), (0.24, 1.92), (0.13, 2.02), (0.001, 2.03)])
    lathe([(0.10, 2.0), (0.15, 2.06), (0.10, 2.10), (0.14, 2.19), (0.10, 2.30), (0.001, 2.40)], 12)

    leaf = new("leaf", 0.1)   # a maple leaf, one unit from stem to tip
    tips = [(-90, 0.16), (-62, 0.10), (-38, 0.30), (-22, 0.16), (2, 0.50), (22, 0.20), (44, 0.52), (62, 0.20), (90, 0.60), (118, 0.20), (136, 0.52), (158, 0.20), (178, 0.50), (202, 0.16), (218, 0.30), (242, 0.10)]
    verts = [(0, 0, 0.02)] + [(math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r, 0.30 * r * r - 0.02 * (k % 2)) for k, (a, r) in enumerate(tips)]
    leaf.add(verts, [(0, k + 1, (k + 1) % len(tips) + 1) for k in range(len(tips))], "leaf", levels.LEAF)
    leaf.add([(-0.012, 0, 0.03), (0.012, 0, 0.03), (0.02, -0.46, 0.09), (-0.01, -0.46, 0.09)], [(0, 1, 2, 3)], "vein", levels.LEAF)

    bird = new("bird", 0.3)   # a wren, one unit long, looking along -y
    bird.ball(0.27, "wren", MATTE, at(0, 0.02, 0.36) @ turn("X", 14), 16, 10, (0.92, 1.22, 0.92))
    bird.ball(0.225, "breast", MATTE, at(0, -0.10, 0.33), 14, 9, (0.92, 1.0, 0.95))
    bird.ball(0.17, "wren", MATTE, at(0, -0.24, 0.60), 14, 9)
    bird.ball(0.12, "breast", MATTE, at(0, -0.305, 0.55), 12, 8)
    bird.lathe([(0.045, 0), (0.03, 0.05), (0.001, 0.17)], "beak", MATTE, at(0, -0.39, 0.60) @ turn("X", 94), 6)
    for s in (-1, 1):
        bird.ball(0.026, "beak", METAL, at(s * 0.105, -0.345, 0.645), 8, 5)
        bird.ball(0.20, "wren2", MATTE, at(s * 0.20, 0.09, 0.39) @ turn("X", 18), 12, 8, (0.36, 1.35, 0.72))
        bird.tube([(s * 0.09, 0.0, 0.16), (s * 0.09, -0.03, 0.02), (s * 0.09, -0.13, 0.01)], 0.014, "beak", MATTE, 5)
    bird.box((0.13, 0.36, 0.035), "wren2", MATTE, at(0, 0.40, 0.55) @ turn("X", 48), 0.012)

    rake = new("rake", 0.3)   # its teeth touch the ground at the joint, the handle leans to +y
    rake.tube([(0, 0.02, 0.16), (0, 1.1, 1.25), (0, 2.6, 2.75)], 0.032, "bamboo", MATTE, 8)
    rake.box((1.25, 0.05, 0.07), "bamboo2", MATTE, at(0, 0.02, 0.17), 0.015)
    for k in range(9):
        x = -0.56 + k * 0.14
        rake.tube([(x, 0.02, 0.17), (x, -0.07, 0.12), (x, -0.09, 0.0)], 0.017, "bamboo", MATTE, 5)
    for s in (-1, 1):
        rake.tube([(s * 0.45, 0.02, 0.19), (0, 0.42, 0.56)], 0.018, "bamboo2", MATTE, 5)

    maple = new("maple", 0.8)   # the tree behind the wall that the leaves come from
    C.update(maple1="#c23a20", maple2="#e0691f", maple3="#a52a1c", maple4="#eda03a")
    crown = levels.Bush(maple, 5)
    fork = Vector((0, 0, 1.9))
    levels.limb(maple, (0.2, 0.3, -0.4), fork, 0.30, 0.20, 1, "bark", 0.1, 9)
    rng = random.Random(6)
    for k in range(9):
        a, r = k * 0.7 + 0.2, 1.5 + rng.random() * 2.2
        tip = Vector((math.cos(a) * r * 1.5, math.sin(a) * r * 0.75 - 0.5, 2.7 + rng.random() * 1.3))
        levels.limb(maple, fork, tip, 0.12, 0.03, k + 2, "bark", 0.15, 6)
        crown.puff(tip, (1.35, 1.0, 0.42), 190, 0.17, ["maple1", "maple2", "maple3", "maple4"] if k % 3 else ["maple2", "maple4"], 0.05)
    wall = new("wall", 0.8, True)
    wall.box((18, 0.4, 1.5), "wall", MATTE, at(0, 0, 0.75), 0.02)
    wall.box((18, 0.5, 0.34), "granite2", STONE, at(0, 0, 0.17), 0.03)
    for k in range(9):
        wall.box((0.16, 0.46, 1.4), "wood", MATTE, at(-8 + k * 2, 0, 0.8), 0.015)
    for k in range(60):
        x = -8.85 + k * 0.30
        for s in (-1, 1):
            wall.tube([(x, s * 0.05, 1.82), (x, s * 0.55, 1.52)], 0.085, "rooftile", STONE, 7)
    wall.box((18.1, 0.95, 0.10), "wood", MATTE, at(0, 0, 1.50), 0.02)
    wall.tube([(-9, 0, 1.86), (9, 0, 1.86)], 0.13, "rooftile", STONE, 10)
    return parts


# ---------------------------------------------------------------- a cottage and the bear who lives in it. All furniture is modeled at its real size.
def cottage():
    parts = []
    new = maker(parts)
    C.update(fur="#8a5a3a", fur2="#6f452c", muzzle="#d9b48a", nose="#2a1d1a", vest="#2f7f78", vest2="#e2b04a", oak="#b98350", oak2="#9a6a3e", pine1="#3f6b4a", pine2="#35603f", quilt1="#d8574a", quilt2="#efe2c8", quilt3="#3f8f8a",
             quilt4="#e6b04c", linen="#f4ecdc", bowl="#4f8fb0", oats="#f0dcae", stonework="#a29a90", ember="#ff9a3c", copper2="#cf7a44", paper2="#f1e6cf", straw2="#d9b56a", trunk2="#6b4a35", green="#5f8f4f")
    torso = new("torso", 0.5, joint=(0, 0, 0.58))
    torso.lathe([(0.001, 0.44), (0.20, 0.46), (0.33, 0.56), (0.375, 0.72), (0.36, 0.90), (0.30, 1.08), (0.22, 1.20), (0.12, 1.27), (0.001, 1.29)], "fur", MATTE, Matrix.Diagonal((1, 0.86, 1, 1)), 28)
    torso.ball(0.235, "muzzle", MATTE, at(0, -0.135, 0.72), 20, 12, (1.0, 0.86, 1.15))
    vest = [(0.352, 0.62), (0.392, 0.72), (0.378, 0.90), (0.318, 1.08), (0.24, 1.19)]
    n = 26
    verts = [(r * math.cos(a), 0.86 * r * math.sin(a), z) for r, z in vest for a in (math.radians(-62 + 304 * k / n) for k in range(n + 1))]
    torso.add(verts, [(j * (n + 1) + k, j * (n + 1) + k + 1, (j + 1) * (n + 1) + k + 1, (j + 1) * (n + 1) + k) for j in range(4) for k in range(n)], "vest", CLOTH)
    for z in (0.74, 0.88, 1.01):
        torso.ball(0.022, "vest2", METAL, at(0.17 - (z - 0.74) * 0.10, -0.300 + (z - 0.74) * 0.20, z), 8, 5)
    torso.ball(0.085, "fur2", MATTE, at(0, 0.34, 0.58), 10, 7)
    head = new("head", 0.4, joint=(0, 0, 1.22))
    head.ball(0.285, "fur", MATTE, at(0, 0, 1.47), 26, 16, (1.05, 0.95, 0.95))
    head.ball(0.145, "muzzle", MATTE, at(0, -0.225, 1.405), 18, 12, (1.12, 0.95, 0.82))
    head.ball(0.052, "nose", METAL, at(0, -0.355, 1.455), 12, 8, (1.25, 0.8, 0.85))
    head.tube([(-0.055, -0.350, 1.362), (0, -0.362, 1.375), (0.055, -0.350, 1.362)], 0.008, "nose", MATTE, 5)
    for x in (-1, 1):
        head.ball(0.034, "nose", METAL, at(x * 0.115, -0.243, 1.530), 12, 8)
        head.ball(0.011, "linen", GLOW, at(x * 0.115 - 0.010, -0.272, 1.544), 6, 4)
        head.ball(0.098, "fur", MATTE, at(x * 0.215, 0.02, 1.700), 14, 9, (1, 0.55, 1))
        head.ball(0.060, "muzzle", MATTE, at(x * 0.212, -0.032, 1.700), 12, 8, (1, 0.5, 1))
        head.tube([(x * 0.165, -0.232, 1.592), (x * 0.115, -0.250, 1.606), (x * 0.070, -0.250, 1.596)], 0.011, "fur2", MATTE, 5)
    arm = new("arm", 0.4, joint=(0.30, 0, 1.10))
    arm.tube(bezier((0.27, 0, 1.12), (0.42, 0, 1.02), (0.47, -0.02, 0.86), (0.46, -0.06, 0.68), 12), lambda u: 0.115 + 0.012 * math.sin(u * 3), "fur", MATTE, 14)
    arm.ball(0.120, "fur2", MATTE, at(0.46, -0.075, 0.665), 14, 9)
    leg = new("leg", 0.4, joint=(0.17, 0, 0.56))
    leg.tube([(0.17, 0, 0.60), (0.18, 0, 0.44), (0.185, 0, 0.26), (0.185, -0.01, 0.10)], lambda u: 0.165 - 0.025 * u, "fur", MATTE, 16)
    leg.ball(0.15, "fur2", MATTE, at(0.185, -0.075, 0.095), 16, 10, (0.95, 1.35, 0.68))
    leg.ball(0.075, "muzzle", MATTE, at(0.185, -0.250, 0.095), 12, 8, (0.9, 0.45, 0.72))

    chair = new("chair", 0.4, True)   # seat at 45 cm
    for x in (-0.19, 0.19):
        chair.box((0.05, 0.05, 0.43), "oak2", MATTE, at(x, -0.18, 0.215), 0.012)
        chair.box((0.05, 0.05, 0.98), "oak2", MATTE, at(x, 0.19, 0.49), 0.012)
        chair.box((0.03, 0.34, 0.035), "oak", MATTE, at(x, 0, 0.16), 0.008)
        chair.ball(0.032, "oak2", MATTE, at(x, 0.19, 1.0), 10, 7)
    chair.box((0.47, 0.46, 0.045), "oak", MATTE, at(0, 0, 0.43), 0.018, 3)
    chair.box((0.42, 0.42, 0.030), "quilt1", CLOTH, at(0, -0.01, 0.463), 0.014, 3)
    for z in (0.66, 0.80, 0.93):
        chair.box((0.38, 0.028, 0.075), "oak", MATTE, at(0, 0.19, z), 0.012)
    table = new("table", 0.5, True)   # top at 75 cm
    table.box((1.20, 0.80, 0.05), "oak", MATTE, at(0, 0, 0.725), 0.018, 3)
    table.box((1.06, 0.66, 0.09), "oak2", MATTE, at(0, 0, 0.66), 0.01)
    for x in (-0.50, 0.50):
        for y in (-0.30, 0.30):
            table.lathe([(0.030, 0), (0.036, 0.03), (0.026, 0.09), (0.044, 0.30), (0.030, 0.42), (0.046, 0.46), (0.046, 0.68)], "oak2", MATTE, at(x, y, 0), 12)
    table.lathe([(0.001, 0.752), (0.055, 0.752), (0.10, 0.80), (0.122, 0.850), (0.112, 0.852), (0.09, 0.81), (0.001, 0.80)], "bowl", METAL, at(0.0, 0.17, 0), 22)
    table.ball(0.10, "oats", MATTE, at(0.0, 0.17, 0.822), 16, 6, (1, 1, 0.18))
    table.tube([(0.04, 0.20, 0.825), (0.13, 0.25, 0.90), (0.19, 0.28, 0.935)], 0.010, "oak2", MATTE, 6)
    table.lathe([(0.001, 0.752), (0.050, 0.752), (0.075, 0.82), (0.055, 0.90), (0.060, 0.93), (0.052, 0.93), (0.045, 0.90), (0.001, 0.88)], "quilt2", METAL, at(0.40, -0.06, 0), 16)
    for k in range(6):
        a = k * 1.05
        table.tube(bezier((0.40, -0.06, 0.88), (0.40, -0.06, 1.0), (0.40 + 0.06 * math.cos(a), -0.06 + 0.06 * math.sin(a), 1.05), (0.40 + 0.10 * math.cos(a), -0.06 + 0.10 * math.sin(a), 1.08), 5), 0.006, "green", MATTE, 4)
        table.ball(0.030, "vest2" if k % 2 else "quilt1", MATTE, at(0.40 + 0.10 * math.cos(a), -0.06 + 0.10 * math.sin(a), 1.085), 8, 5, (1, 1, 0.7))
    bed = new("bed", 0.5, True)   # 200 by 100 cm, its head at +y
    bed.box((1.04, 0.07, 1.05), "oak", MATTE, at(0, 1.02, 0.525), 0.03, 3)
    bed.box((1.04, 0.07, 0.66), "oak", MATTE, at(0, -1.02, 0.33), 0.03, 3)
    for x in (-0.50, 0.50):
        bed.box((0.05, 2.0, 0.20), "oak2", MATTE, at(x, 0, 0.27), 0.012)
        for y, z in ((1.02, 1.09), (-1.02, 0.70)):
            bed.ball(0.055, "oak2", MATTE, at(x, y, z), 12, 8)
    bed.box((0.94, 1.96, 0.20), "linen", CLOTH, at(0, 0, 0.42), 0.07, 4)
    bed.box((0.66, 0.36, 0.14), "linen", CLOTH, at(0, 0.76, 0.57) @ turn("X", 10), 0.065, 4)
    colors, rng = ["quilt1", "quilt2", "quilt3", "quilt4"], random.Random(3)
    for i in range(5):
        for j in range(7):
            bed.box((0.212, 0.206, 0.05), colors[(i * 2 + j + (rng.random() < 0.2)) % 4], CLOTH, at(-0.424 + i * 0.212, -0.90 + j * 0.206, 0.535 - (0.02 if i in (0, 4) else 0)), 0.022, 3)
    for s in (-1, 1):
        for j in range(7):
            bed.box((0.03, 0.206, 0.20), colors[(j + (s > 0)) % 4], CLOTH, at(s * 0.515, -0.90 + j * 0.206, 0.44), 0.012, 2)

    door = new("door", 0.5, True, (-0.40, 0, 0))   # the leaf, 80 by 200 cm, hinged on the left
    for k in range(4):
        door.box((0.196, 0.05, 1.98), "vest" if k % 2 else "quilt3", MATTE, at(-0.30 + k * 0.20, 0, 1.0), 0.010)
    for z in (0.35, 1.65):
        door.box((0.74, 0.03, 0.12), "vest", MATTE, at(0, -0.035, z), 0.01)
        door.box((0.36, 0.015, 0.045), "nose", METAL, at(-0.21, -0.055, z), 0.005)
    door.ball(0.035, "vest2", METAL, at(0.32, -0.06, 1.0), 10, 7)
    frame = new("frame", 0.4, True)
    for s in (-1, 1):
        frame.box((0.12, 0.26, 2.06), "oak2", MATTE, at(s * 0.46, 0, 1.03), 0.02)
    frame.box((1.10, 0.28, 0.13), "oak2", MATTE, at(0, 0, 2.065), 0.02)
    pane = new("pane", 0.4)   # a window, 90 by 90 cm around its middle
    pane.box((0.90, 0.03, 0.90), "linen", GLASS, at(0, 0.02, 0), 0)
    for s in (-1, 1):
        pane.box((0.09, 0.16, 1.06), "oak2", MATTE, at(s * 0.48, 0, 0), 0.015)
        pane.box((1.06, 0.18, 0.09), "oak2", MATTE, at(0, -0.01, s * 0.48), 0.015)
        verts = [(s * (0.60 - 0.30 * i / 6 * (1 - 0.35 * (j / 7) ** 2)), -0.10 - 0.03 * math.sin(i * 2.2), 0.54 - 1.0 * j / 7) for j in range(8) for i in range(7)]
        pane.add(verts, [(j * 7 + i, j * 7 + i + 1, j * 7 + i + 8, j * 7 + i + 7) for j in range(7) for i in range(6)], "quilt1", CLOTH)
    pane.box((0.04, 0.05, 0.9), "oak2", MATTE, bevel=0.005)
    pane.box((0.9, 0.05, 0.04), "oak2", MATTE, bevel=0.005)
    pane.tube([(-0.68, -0.10, 0.56), (0.68, -0.10, 0.56)], 0.014, "nose", METAL, 6)
    hearth = new("hearth", 0.6, True)   # 150 cm wide, against a wall behind it at y = 0
    for s in (-1, 1):
        for k in range(5):
            worn((0.34, 0.50, 0.23), "stonework", 40 + k + 9 * s, part=hearth, matrix=at(s * 0.58, -0.24, 0.12 + k * 0.23), faces=70, chip=0.018)
    worn((1.70, 0.58, 0.16), "stonework", 61, part=hearth, matrix=at(0, -0.27, 1.23), faces=110, chip=0.012)
    hearth.box((0.86, 0.04, 1.14), "nose", MATTE, at(0, -0.03, 0.57), 0)
    hearth.box((1.10, 0.36, 1.8), "stonework", STONE, at(0, -0.18, 2.2), 0.03)
    for k, (x, a) in enumerate(((-0.12, 14), (0.10, -12), (0.0, 80))):
        hearth.tube([(x - 0.22 * math.cos(math.radians(a)), -0.24 - 0.10 * (k == 2), 0.08 + 0.06 * k), (x + 0.22 * math.cos(math.radians(a)), -0.26, 0.09 + 0.06 * k)], 0.05, "trunk2", MATTE, 8)
    for k in range(5):
        hearth.lathe([(0.001, 0), (0.055, 0.05), (0.045, 0.12), (0.001, 0.26 - 0.03 * (k % 3))], "ember", GLOW, at(-0.18 + k * 0.09, -0.26, 0.15), 7)
    shelf = new("shelf", 0.4)   # on a wall behind it at y = 0
    shelf.box((1.10, 0.24, 0.035), "oak", MATTE, at(0, -0.12, 0), 0.01)
    for x in (-0.42, 0.42):
        shelf.box((0.035, 0.20, 0.16), "oak2", MATTE, at(x, -0.10, -0.09), 0.008)
    for x, r, h, c in ((-0.40, 0.075, 0.20, "bowl"), (-0.20, 0.06, 0.15, "copper2"), (0.02, 0.085, 0.12, "quilt2"), (0.24, 0.055, 0.22, "quilt4"), (0.42, 0.07, 0.16, "quilt3")):
        shelf.lathe([(0.001, 0.02), (r * 0.8, 0.02), (r, h * 0.5), (r * 0.75, h * 0.85), (r * 0.85, h), (0.001, h)], c, METAL, at(x, -0.12, 0), 14)
    rug = new("rug", 0.3, True)
    for k, (r, c) in enumerate(((0.95, "quilt3"), (0.78, "quilt2"), (0.60, "quilt1"), (0.42, "quilt4"), (0.22, "quilt3"))):
        rug.lathe([(r, 0), (r, 0.012 + k * 0.004), (0.001, 0.014 + k * 0.004)], c, CLOTH, steps=36)
    pine = new("pine", 0.8, True)
    pine.tube([(0, 0, 0), (0, 0, 0.9)], 0.13, "trunk2", MATTE, 8)
    for k in range(5):
        z, r = 0.55 + k * 0.62, 1.15 - k * 0.20
        m = 14
        ring = [(math.cos(6.2832 * i / m) * r * (1.0 if i % 2 else 0.80), math.sin(6.2832 * i / m) * r * (1.0 if i % 2 else 0.80), z - (0.10 if i % 2 else 0.0)) for i in range(m)]
        pine.add([(0, 0, z + 1.05)] + ring + [(0, 0, z + 0.12)], [(0, i + 1, (i + 1) % m + 1) for i in range(m)] + [(m + 1, (i + 1) % m + 1, i + 1) for i in range(m)], "pine1" if k % 2 else "pine2")
    return parts



# ---------------------------------------------------------------- a dragon on its gold, a knight, and pieces of the hall around them
HEAD = Vector((0, -0.95, 3.30))
BIG = 1.38


def fuse(part, shapes, color, voxel=0.05, faces=6000, smooth=6, kind=MATTE, matrix=None, sculpt=None):
    """Melts overlapping shapes into one skin. color may be a function of the place and the normal of a face."""
    mesh = bpy.data.meshes.new("fuse")
    mesh.from_pydata([tuple(v) for v in shapes.v], [], shapes.f)
    ob = bpy.data.objects.new("fuse", mesh)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("r", "REMESH")
    mod.mode, mod.voxel_size = "VOXEL", voxel
    mod = ob.modifiers.new("s", "SMOOTH")
    mod.factor, mod.iterations = 0.5, smooth
    bm = bmesh.new()
    bm.from_mesh(bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bpy.data.objects.remove(ob)
    if sculpt:
        bm.normal_update()
        for v, p in [(v, sculpt(v.co.copy(), v.normal.copy())) for v in bm.verts]:
            v.co = p
    bm = few(bm, faces)
    bm.normal_update()
    tones = [color(f.calc_center_median(), f.normal) if callable(color) else color for f in bm.faces]
    start = len(part.paint)
    part.mesh(bm, tones[0], kind, matrix)
    for i, tone in enumerate(tones):
        part.paint[start + i] = (*rgb(C.get(tone, tone)), kind)


def den():
    parts = []
    new = maker(parts)
    M = at(*HEAD) @ turn("X", 6) @ Matrix.Scale(BIG, 4)
    place = lambda x, y, z: M @ Vector((x, y, z))

    # the upper head
    s = Part("s")
    s.ball(0.42, "skin", 0, at(0, 0.12, 0.08), 20, 14, (1.02, 1.05, 0.86))
    s.ball(0.34, "skin", 0, at(0, -0.30, 0.00), 20, 14, (0.86, 1.15, 0.62))
    s.ball(0.27, "skin", 0, at(0, -0.66, -0.03), 20, 14, (0.98, 0.95, 0.60))
    s.tube(bezier((0, 0.1, 0.40), (0, -0.2, 0.32), (0, -0.4, 0.20), (0, -0.78, 0.13)), lambda u: 0.10 - 0.035 * u, "skin", 0, 10)
    for x in (-1, 1):
        s.ball(0.085, "skin", 0, at(x * 0.13, -0.84, 0.07), 12, 8, (1, 1.1, 0.8))
        s.tube(bezier((x * 0.12, -0.38, 0.27), (x * 0.24, -0.35, 0.385), (x * 0.42, -0.18, 0.36), (x * 0.45, 0.16, 0.20)), lambda u: 0.062 + 0.03 * math.sin(math.pi * u), "skin", 0, 10)
        s.ball(0.21, "skin", 0, at(x * 0.31, 0.06, -0.10), 14, 10, (0.8, 1.2, 0.8))
        s.tube(bezier((x * 0.36, 0.0, -0.10), (x * 0.33, -0.3, -0.10), (x * 0.26, -0.5, -0.13), (x * 0.16, -0.86, -0.12)), 0.055, "skin", 0, 8)
        s.tube(bezier((x * 0.20, 0.26, 0.32), (x * 0.24, 0.36, 0.42), (x * 0.26, 0.42, 0.46), (x * 0.28, 0.48, 0.50)), 0.125, "skin", 0, 10)
    s.tube([(0, 0.2, 0.0), (0, 0.55, -0.12), (0, 0.8, -0.3)], 0.33, "skin", 0, 14)

    def hollow(p, n):   # sockets and nostrils
        for x in (-1, 1):
            for c, r, k in ((Vector((x * 0.335, -0.235, 0.135)), 0.17, 0.75), (Vector((x * 0.125, -0.945, 0.085)), 0.06, 0.9)):
                d = (p - c).length
                if d < r:
                    p = p - n * (r - d) * k
        return p + n * 0.012 * noise.noise(p * 9)
    head = new("head", 0.9, False, HEAD)
    fuse(head, s, lambda p, n: "skin2" if n.z > 0.45 or p.y > 0.4 else "skin3" if n.z < -0.4 else "skin", 0.021, 7600, 5, MATTE, M, hollow)
    # the lower jaw, a little open
    s = Part("s")
    s.ball(0.26, "skin", 0, at(0, -0.22, -0.23), 16, 12, (1.05, 1.5, 0.42))
    s.ball(0.20, "skin", 0, at(0, -0.60, -0.22), 16, 12, (1.0, 1.15, 0.45))
    s.tube(bezier((0, -0.78, -0.24), (0, -0.84, -0.30), (0, -0.84, -0.36), (0, -0.80, -0.43)), lambda u: 0.055 * (1.1 - u), "skin", 0, 8)
    fuse(head, s, lambda p, n: "belly2" if n.z < 0.1 else "gum", 0.024, 2200, 4, MATTE, M)
    for x in (-1, 1):
        for k, (y, w, h) in enumerate(((-0.86, 0.13, 0.12), (-0.77, 0.205, 0.075), (-0.66, 0.235, 0.09), (-0.54, 0.255, 0.065), (-0.42, 0.275, 0.075))):
            head.tube([(x * w, y, -0.135), (x * w * 1.01, y - 0.006, -0.135 - h * 0.6), (x * w * 0.98, y, -0.135 - h)], lambda u: 0.030 * (1.02 - u), "bone", MATTE, 7, M)
        horn = bezier((x * 0.24, 0.36, 0.42), (x * 0.40, 0.85, 0.72), (x * 0.74, 1.10, 0.86), (x * 0.86, 0.98, 1.42), 26)
        head.tube(horn, lambda u: 0.118 * (1 - u) ** 0.75 + 0.008, "horn", MATTE, 12, M, ridges=15)
        for (a, b, r) in (((0.40, 0.16, -0.04), (0.74, 0.50, -0.02), 0.065), ((0.36, 0.22, -0.20), (0.60, 0.52, -0.30), 0.05)):
            mid = ((a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2, a[2] - 0.03)
            head.tube(bezier((x * a[0], a[1], a[2]), (x * mid[0], mid[1], mid[2]), (x * mid[0], mid[1], mid[2]), (x * b[0], b[1], b[2]), 8), lambda u: r * (1.03 - u), "horn", MATTE, 9, M)
        # the ear: skin between thin ribs, which light shines through
        root = [Vector((x * (0.36 + 0.02 * i), 0.20 + 0.05 * i, 0.26 - 0.09 * i)) for i in range(5)]
        tips = [Vector((x * a, b, c)) for a, b, c in ((0.70, 0.52, 0.72), (0.98, 0.58, 0.56), (1.10, 0.62, 0.30), (0.98, 0.62, 0.08), (0.70, 0.58, -0.04))]
        web(head, root, tips, M, 0.022)
    for k in range(5):
        y = 0.18 + k * 0.11
        head.tube([(0, y, 0.40 - k * 0.05), (0, y + 0.07, 0.52 - k * 0.045), (0, y + 0.17, 0.60 - k * 0.045)], lambda u: 0.05 * (1.03 - u), "horn", MATTE, 8, M)
    # eyes turn, lids close
    for name, x in (("eyeL", -1), ("eyeR", 1)):
        c = place(x * 0.300, -0.205, 0.135)
        new(name, 0.05, False, c).ball(0.128 * BIG, "eye", GLASS, at(*c), 24, 16)
    for name, x in (("lidL", -1), ("lidR", 1)):
        c = place(x * 0.300, -0.205, 0.135)
        lid = new(name, 0.5, False, c)
        n, m, r, grid = 16, 8, 0.140 * BIG, []
        for j in range(m + 1):
            a = math.pi * 0.5 * j / m + 0.0
            grid += [(r * math.cos(math.pi * i / n), -r * math.sin(math.pi * i / n) * math.cos(a), r * math.sin(math.pi * i / n) * math.sin(a)) for i in range(n + 1)]
        lid.add(grid, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(m) for i in range(n)], "skin2", MATTE, at(*c))

    # neck, body, legs and tail
    neck = bezier(HEAD + Vector((0, 0.75, -0.25)), (0, 1.25, 3.0), (0, -0.35, 1.9), (0, 1.35, 1.25), 26)
    thick = lambda u: 0.42 + 0.40 * u ** 1.5
    tail = bezier((0, 3.6, 0.75), (1.4, 5.0, 0.5), (4.1, 3.4, 0.55), (3.15, 0.9, 0.55), 26) + bezier((3.15, 0.9, 0.55), (2.8, -0.1, 0.55), (2.3, -0.9, 0.42), (1.35, -1.35, 0.40), 14)[1:]
    s = Part("s")
    s.tube(neck, thick, "skin", 0, 18)
    s.ball(0.95, "skin", 0, at(0, 1.45, 1.15), 22, 16, (1.02, 1.0, 0.95))
    s.ball(1.12, "skin", 0, at(0, 2.45, 1.05), 22, 16, (1.05, 1.15, 0.86))
    s.tube(tail, lambda u: 0.70 * (1 - u) ** 1.25 + 0.07, "skin", 0, 14)
    for x in (-1, 1):
        s.ball(0.80, "skin", 0, at(x * 0.80, 2.95, 0.80), 18, 12, (0.75, 1.1, 1.0))
        s.tube([(x * 0.95, 2.7, 0.40), (x * 1.20, 2.0, 0.34), (x * 1.22, 1.4, 0.32)], 0.26, "skin", 0, 12)
        s.ball(0.46, "skin", 0, at(x * 0.82, 1.25, 1.05), 16, 12, (0.85, 1.0, 1.25))
        s.tube(bezier((x * 0.88, 1.35, 0.9), (x * 1.12, 1.75, 0.45), (x * 1.0, 1.0, 0.32), (x * 0.74, -0.30, 0.36)), lambda u: 0.31 - 0.08 * u, "skin", 0, 14)
        for (px, py) in ((0.72, -0.42), (1.22, 1.20)):
            s.ball(0.30, "skin", 0, at(x * px, py, 0.36), 16, 10, (1.0, 1.05, 0.72))
            for k in (-1, 0, 1):
                s.ball(0.135, "skin", 0, at(x * px + k * 0.175, py - 0.27 + abs(k) * 0.05, 0.30), 12, 8, (0.85, 1.35, 0.95))
    body = new("body", 1.6, True)
    fuse(body, s, lambda p, n: "skin2" if n.z > 0.55 else "skin3" if n.z < -0.25 else "skin", 0.055, 11500, 5)
    for x in (-1, 1):
        for (px, py) in ((0.72, -0.42), (1.22, 1.20)):
            for k in (-1, 0, 1):
                cx, cy = x * px + k * 0.18, py - 0.42 + abs(k) * 0.05
                body.tube([(cx, cy, 0.32), (cx, cy - 0.13, 0.30), (cx, cy - 0.23, 0.18)], lambda u: 0.062 * (1.04 - u), "horn", MATTE, 8)
    for i in range(1, 25):   # plates down the throat, thorns down the back
        u, p = i / 26, neck[i]
        ahead = (neck[i + 1] - neck[i - 1]).normalized()
        front = Vector((1, 0, 0)).cross(ahead).normalized()
        if front.y > 0:
            front = -front
        r = thick(u)
        turned = Matrix((Vector((1, 0, 0)), ahead, ahead.cross(Vector((1, 0, 0))) * -1)).transposed().to_4x4()
        body.ball(1, "belly" if i % 2 else "belly2", MATTE, at(*(p + front * r * 0.66)) @ turned, 16, 10, (r * 0.70, 0.13, r * 0.44))
        if i % 2:
            q = p - front * r * 0.9
            body.tube([q, q - front * 0.20 + ahead * 0.05, q - front * 0.36 + ahead * 0.20], lambda v: 0.10 * (1.03 - v), "horn", MATTE, 8)
    for i in range(1, 36, 2):
        p, r = tail[i], 0.70 * (1 - i / 40) ** 1.25 + 0.07
        ahead = (tail[i + 1] - tail[i - 1]).normalized()
        q, h = p + Vector((0, 0, r * 0.88)), 0.12 + r * 0.38
        body.tube([q, q + Vector((0, 0, h * 0.6)) + ahead * 0.03, q + Vector((0, 0, h)) + ahead * 0.16], lambda v: (0.035 + r * 0.13) * (1.03 - v), "horn", MATTE, 8)
    tip, ahead = tail[-1], (tail[-1] - tail[-3]).normalized()
    side = ahead.cross(Vector((0, 0, 1)))
    leaf = [tip - ahead * 0.1, tip + side * 0.26 + ahead * 0.12, tip + ahead * 0.62, tip - side * 0.26 + ahead * 0.12, tip + Vector((0, 0, 0.09)) + ahead * 0.15, tip - Vector((0, 0, 0.09)) + ahead * 0.15]
    body.add(leaf, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], "horn")

    # wings, half open
    wings = new("wings", 1.6, False)
    for x in (-1, 1):
        shoulder, elbow, wrist = Vector((x * 0.62, 1.75, 1.75)), Vector((x * 1.35, 2.55, 2.55)), Vector((x * 1.75, 1.75, 4.15))
        s = Part("s")
        s.tube(bezier(shoulder, shoulder.lerp(elbow, 0.5) + Vector((0, 0.1, 0.1)), elbow + Vector((0, 0.05, -0.1)), elbow, 8), lambda u: 0.20 - 0.07 * u, "skin", 0, 10)
        s.tube(bezier(elbow, elbow + Vector((x * 0.15, 0, 0.5)), wrist - Vector((0, 0, 0.5)), wrist, 10), lambda u: 0.14 - 0.03 * u, "skin", 0, 10)
        s.ball(0.15, "skin", 0, at(*wrist), 10, 8)
        fuse(wings, s, "skin", 0.05, 1200, 3)
        wings.tube([wrist, wrist + Vector((x * 0.02, -0.14, 0.24)), wrist + Vector((x * -0.04, -0.34, 0.36))], lambda u: 0.07 * (1.03 - u), "horn", MATTE, 8)
        tips = [Vector((x * a, b, c)) for a, b, c in ((4.05, 2.75, 4.55), (4.35, 3.35, 3.05), (3.75, 3.75, 1.75), (2.55, 3.85, 0.95), (1.15, 3.35, 1.25))]
        web(wings, [wrist.lerp(elbow, k * 0.06) for k in range(4)] + [elbow.lerp(shoulder, 0.75)], tips, None, 0.055, 12, 0.42)

    # gold
    gold = new("gold", 0.35, True)
    lift = lambda x, y: 0.62 * max(0.0, 1 - ((x / 4.9) ** 2 + ((y - 1.4) / 4.2) ** 2)) ** 0.8 * (1 + 0.35 * noise.noise(Vector((x * 0.8, y * 0.8, 3)))) - 0.03
    n = 40
    grid = [(-5.2 + 10.4 * i / n, -3.0 + 8.8 * j / n) for j in range(n + 1) for i in range(n + 1)]
    gold.add([(x, y, lift(x, y)) for x, y in grid], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n) if any(lift(*grid[q]) > 0 for q in (j * (n + 1) + i, (j + 1) * (n + 1) + i + 1))], "gold2", METAL)
    rng = random.Random(5)
    for k in range(820):
        a, r = rng.uniform(0, 6.2832), rng.uniform(0.15, 1.05) ** 0.6
        x, y = math.cos(a) * r * 5.1, 1.4 + math.sin(a) * r * 4.5
        z = max(0.0, lift(x, y)) + 0.025
        lean = 14 if z > 0.05 else 3
        gold.lathe([(0, 0.022), (0.10, 0.018), (0.10, -0.03)], "gold" if k % 3 else "gold3", METAL, at(x, y, z) @ turn("X", rng.gauss(0, lean)) @ turn("Y", rng.gauss(0, lean)), 8)
    cup = lambda m: gold.lathe([(0.0, 0.0), (0.16, 0.0), (0.15, 0.03), (0.04, 0.07), (0.035, 0.22), (0.10, 0.27), (0.17, 0.38), (0.18, 0.52), (0.16, 0.52), (0.14, 0.38), (0, 0.30)], "gold", METAL, m, 18)
    cup(at(-1.75, -0.95, 0.30) @ turn("Y", 12))
    cup(at(2.75, -0.75, 0.18) @ turn("X", 78) @ turn("Y", 30))
    gold.lathe([(0.24, 0.0), (0.26, 0.10), (0.25, 0.14), (0.22, 0.14), (0.22, 0.0)], "gold", METAL, at(-2.6, -0.2, 0.36) @ turn("X", -16), 20)
    for k in range(5):
        a = 6.2832 * k / 5
        gold.tube([(0.24 * math.cos(a), 0.24 * math.sin(a), 0.12), (0.27 * math.cos(a), 0.27 * math.sin(a), 0.30)], lambda u: 0.055 * (1.1 - u), "gold", METAL, 6, at(-2.6, -0.2, 0.36) @ turn("X", -16))

    # a small knight who came to look
    knight = new("knight", 0.5, True)
    knight.lathe([(0.0, 0.34), (0.15, 0.34), (0.17, 0.42), (0.14, 0.58), (0.17, 0.74), (0.13, 0.82), (0, 0.83)], "steel2", METAL, None, 16)
    knight.lathe([(0.21, 0.24), (0.17, 0.42), (0.145, 0.56)], "tunic", CLOTH, None, 16)
    for x in (-1, 1):
        knight.tube([(x * 0.08, 0, 0.36), (x * 0.09, -0.02, 0.18), (x * 0.09, 0.0, 0.05)], 0.06, "steel2", METAL, 10)
        knight.ball(0.075, "steel2", METAL, at(x * 0.09, -0.035, 0.045), 12, 8, (0.9, 1.5, 0.65))
        knight.ball(0.085, "steel2", METAL, at(x * 0.19, 0, 0.75), 12, 8)
        knight.tube([(x * 0.19, 0, 0.74), (x * 0.25, -0.03, 0.60), (x * 0.23, -0.15, 0.50)], 0.05, "steel2", METAL, 9)
    knight.lathe([(0.0, 0.80), (0.125, 0.81), (0.15, 0.90), (0.15, 1.00), (0.115, 1.10), (0.05, 1.145), (0, 1.15)], "steel2", METAL, None, 18)
    knight.box((0.21, 0.03, 0.028), "dark", MATTE, at(0, -0.142, 0.98), 0.005)
    knight.tube(bezier((0, 0.0, 1.13), (0, 0.02, 1.32), (0, 0.18, 1.34), (0, 0.30, 1.12), 10), lambda u: 0.035 + 0.045 * math.sin(math.pi * min(1, u * 1.1)), "plume", CLOTH, 9)
    knight.lathe([(0.0, 0.03), (0.16, 0.02), (0.19, 0.0), (0.16, -0.01)], "tunic", MATTE, at(-0.30, -0.12, 0.50) @ turn("Y", -70), 18)
    knight.box((0.028, 0.012, 0.52), "steel2", METAL, at(0.24, -0.20, 0.24), 0.004)
    knight.box((0.14, 0.03, 0.03), "gold", METAL, at(0.24, -0.19, 0.50), 0.008)

    # the hall
    pillar = new("pillar", 1.0, True)
    pillar.box((1.35, 1.35, 0.35), "stone1", STONE, at(0, 0, 0.17), 0.05)
    drum = [(0.60, 0.35), (0.62, 0.46), (0.52, 0.55)]
    for k in range(5):
        z = 0.55 + k * 1.15
        drum += [(0.47, z + 0.02), (0.49, z + 0.06), (0.485, z + 1.08), (0.465, z + 1.13)]
    pillar.lathe(drum + [(0.50, 6.32), (0.66, 6.62), (0.66, 6.72)], "stone1", STONE, None, 20)
    pillar.box((1.45, 1.45, 0.32), "stone1", STONE, at(0, 0, 6.88), 0.05)
    door = new("door", 1.2, True)
    for x in (-1, 1):
        for k in range(5):
            door.box((0.62 + 0.06 * (k % 2), 0.9, 0.62), "stone1", STONE, at(x * 1.42, 0, 0.32 + k * 0.63), 0.05)
    for k in range(9):
        a = math.pi * (k + 0.5) / 9
        door.box((0.62, 0.92 + 0.06 * (k % 2), 0.50), "stone1", STONE, at(1.42 * math.cos(a), 0, 3.18 + 1.42 * math.sin(a)) @ turn("Y", -math.degrees(a)), 0.05)
    for k in range(6):
        door.box((2.3, 0.6, 0.30 + k * 0.30), "stone1", STONE, at(0, 0.45 + k * 0.55, 0.15 + k * 0.15), 0.03)
    rubble = new("rubble", 0.6, True)
    for k in range(9):
        a, r = rng.uniform(0, 6.28), rng.uniform(0.1, 1.5)
        size = rng.uniform(0.18, 0.5)
        boulder(rubble, (size, size * 0.9, size * 0.8), 40 + k, "stone1", 0.1, 160, at(math.cos(a) * r, math.sin(a) * r, 0))
    lantern = new("lantern", 0.3, False)
    lantern.lathe([(0.0, 0.30), (0.05, 0.29), (0.16, 0.19), (0.17, 0.16), (0.0, 0.16)], "iron2", METAL, None, 6)
    lantern.lathe([(0.0, -0.20), (0.15, -0.20), (0.16, -0.16), (0.0, -0.15)], "iron2", METAL, None, 6)
    lantern.lathe([(0.11, -0.15), (0.12, 0.0), (0.11, 0.16)], "flame", GLOW, None, 12)
    for k in range(6):
        a = 6.2832 * k / 6
        lantern.tube([(0.145 * math.cos(a), 0.145 * math.sin(a), -0.17), (0.145 * math.cos(a), 0.145 * math.sin(a), 0.17)], 0.012, "iron2", METAL, 6)
    lantern.tube([(0.09 * math.cos(math.pi * k / 10), 0, 0.29 + 0.13 * math.sin(math.pi * k / 10)) for k in range(11)], 0.012, "iron2", METAL, 6)
    return parts


def web(part, roots, tips, matrix, rib, n=8, sag=0.20):
    """Ribs from roots to tips, and thin skin between them that hangs a little and is cut round at the rim."""
    rows = []
    for a, b in zip(roots, tips):
        bow = (b - a).length * 0.10
        rows.append([a.lerp(b, k / n) + Vector((0, 0, bow * math.sin(math.pi * k / n))) for k in range(n + 1)])
        part.tube(rows[-1], lambda u: rib * (1.05 - 0.8 * u), "skin", MATTE, 7, matrix)
    for one, two in zip(rows, rows[1:]):
        m = 5
        grid = []
        for k in range(n + 1):
            for i in range(m + 1):
                v = i / m
                pull = 1 - sag * 4 * v * (1 - v) * (k / n) ** 2 * 0.6
                a = one[0].lerp(two[0], v)
                p = one[k].lerp(two[k], v)
                grid.append(a + (p - a) * pull - Vector((0, 0, 0.05 * 4 * v * (1 - v) * (p - a).length)))
        part.add(grid, [(k * (m + 1) + i, k * (m + 1) + i + 1, (k + 1) * (m + 1) + i + 1, (k + 1) * (m + 1) + i) for k in range(n) for i in range(m)], "wing", CLOTH, matrix)


C.update(skin="#4f8f86", skin2="#35706f", skin3="#8fae93", belly="#d8c79a", belly2="#c9b283", gum="#8d4a4a", bone="#efe6cf", horn="#d9c8a4", eye="#f2b632", wing="#b2583f", gold="#f0b840", gold2="#b57d22", gold3="#ffd466",
         steel2="#a8b0bd", tunic="#b8352f", plume="#d8433a", dark="#15161b", stone1="#7f7a76", iron2="#33343c", flame="#ffc470")

levels.SETS.clear()
levels.SETS.update(alley=alley, yard=garden_yard, cottage=cottage, den=den)
if __name__ == "__main__":
    levels.main()
