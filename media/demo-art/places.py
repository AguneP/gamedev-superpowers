"""More sets for the level design and story demos, written by levels.py in the same file layout.

blender -b --factory-startup -P media/demo-art/places.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is house (principles of good level design), fort (combat encounters), town (multiplayer maps) or parlor (environmental storytelling).
"""
import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import levels  # noqa: E402
from levels import C, CLOTH, GLOW, LEAF, MATTE, METAL, STONE, Bush, Part, at, bezier, limb, scaled, turn, worn  # noqa: E402

PAPER, COAT, WOOD, CREAM = 11, 10, 12, 13
TAU = 2 * math.pi


def sheet(part, origin, u, v, size, color, kind=MATTE, step=0.32, holes=()):
    """A flat wall or floor cut into small squares, so that baked light has corners to live on. holes = (u0, v0, u1, v1)."""
    origin, u, v = Vector(origin), Vector(u), Vector(v)

    def cuts(length, marks):
        line = sorted({0.0, length, *[m for m in marks if 0 < m < length]})
        out = []
        for a, b in zip(line, line[1:]):
            n = max(1, round((b - a) / step))
            out += [a + (b - a) * k / n for k in range(n)]
        return out + [length]
    us, vs = cuts(size[0], [h[k] for h in holes for k in (0, 2)]), cuts(size[1], [h[k] for h in holes for k in (1, 3)])
    n, faces = len(us), []
    for j in range(len(vs) - 1):
        for i in range(n - 1):
            a, b = (us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2
            if not any(h[0] < a < h[2] and h[1] < b < h[3] for h in holes):
                faces.append((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i))
    used = sorted({i for f in faces for i in f})
    index = {k: i for i, k in enumerate(used)}
    points = [origin + u * a + v * b for b in vs for a in us]
    part.add([points[k] for k in used], [tuple(index[i] for i in f) for f in faces], color, kind)


def house():
    """A house without a front wall, 15 m wide. x is along it, the open side looks along -y. Floors at 0, 3.1 and 6.2 m."""
    parts = []

    def new(name, distance=0.9, floor=False, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    C.update(brick="#a5503f", brick2="#8d4335", trim="#f1e3c4", floorw="#b9794a", floorw2="#8a5a3c", oak="#9a623c", oak2="#74462c", hall="#e0a53c", living="#d9604c", kitchen="#7fc4a4", bed="#7d5a9c", study="#2f5f8c", bath="#8fcfdc",
             attic="#a9744a", white="#f6f1e6", navy="#27406b", plum="#5b3a72", mint="#4f9f86", rose="#f08fa0", sofa="#2f8f86", sofa2="#256f69", mustard="#f0b93a", soot="#3a3338", fur="#8b8a94", fur2="#b9b7bd", mask="#2a2730", chest="#e9e4da",
             gown="#b9a4e6", gown2="#e9e0fb", hair="#e6e6ee", dog="#c98a4e", dog2="#f0dcc0", dog3="#8a5630", icing="#ffb3c8", sponge="#f3c98a", cherry="#e8283c", cheese="#ffc62e", green="#5f9a4a", green2="#457a3c", pot="#c8653e", lawn="#4f7f4a", lawn2="#3f6a45", copper="#d08a56")
    H, HALF, BACK, FRONT, T = 3.1, 7.5, 1.7, -1.5, 0.24
    s = new("house", 1.1)
    # walls at the back, one paper for each room; WALLS[k] is where two rooms meet
    papers = [["hall", "living", "kitchen"], ["bed", "study", "bath"]]
    for f in range(2):
        for r in range(3):
            x0 = -HALF + 5 * r
            sheet(s, (x0, BACK, H * f), (1, 0, 0), (0, 0, 1), (5, H - T), papers[f][r], PAPER)
            sheet(s, (x0, FRONT, H * f), (1, 0, 0), (0, 1, 0), (5, BACK - FRONT), "floorw" if r != 2 else ("white" if f else "floorw2"), WOOD if r != 2 else CREAM, 0.36)
            holes = {(0, 0): (0.5, 1.2, 2.9, 2.35), (0, 2): (1.7, 1.2, 4.1, 2.35), (1, 1): (3.65, 1.2, 4.75, 2.35)}.get((f, r), None)
            cut = [holes] if holes else []
            sheet(s, (x0, BACK, H * (f + 1) - T), (1, 0, 0), (0, -1, 0), (5, BACK - FRONT), "trim", MATTE, 0.45, cut)
            s.box((5.0, 0.07, 0.20), "trim", MATTE, at(x0 + 2.5, BACK - 0.03, H * f + 0.10), 0.02, 1)
            s.box((5.0, 0.06, 0.10), "trim", MATTE, at(x0 + 2.5, BACK - 0.03, H * (f + 1) - T - 0.06), 0.02, 1)
    gable = 9.25
    top = lambda x: gable - abs(x) * 0.42
    for k in range(30):   # boards of the attic wall
        x = -HALF + 0.25 + k * 0.5
        s.box((0.485, 0.05, top(x) - 2 * H - 0.05), "attic", WOOD, at(x, BACK, H * 2 + (top(x) - 2 * H) / 2), 0.012, 1)
    sheet(s, (-HALF, FRONT, H * 2), (1, 0, 0), (0, 1, 0), (15, BACK - FRONT), "floorw2", WOOD, 0.4, [(8.65, 1.2, 9.75, 2.35)])
    # the cut edge of the floors and walls, in white, like a doll's house
    for f, gaps in ((0, []), (1, [(-7.0, -4.6), (4.2, 6.6)]), (2, [(1.15, 2.25)])):
        s.box((15.3, 0.12, T), "trim", MATTE, at(0, FRONT - 0.03, H * f - T / 2), 0.02, 1)
    for x in (-2.5, 2.5):
        for f in range(2):   # partition with a doorway: a post at the back, a beam above
            s.box((0.20, 1.35, H - T), "trim", MATTE, at(x, 1.03, H * f + (H - T) / 2), 0.03, 1)
            s.box((0.20, 3.2, 0.62), "trim", MATTE, at(x, 0.1, H * f + H - T - 0.31), 0.03, 1)
            s.box((0.26, 0.14, 2.25), "oak", WOOD, at(x, 0.32, H * f + 1.12), 0.03, 1)
    for side, door in ((-1, 2.15), (1, 1.15)):
        x = side * (HALF + 0.12)
        for f in range(2):
            z0 = H * f + (door if f == 0 else 0)
            s.box((0.24, 3.2, H * (f + 1) - z0), "brick", STONE, at(x, 0.1, (z0 + H * (f + 1)) / 2), 0.02, 1)
            for k in range(int((H * (f + 1) - z0) / 0.31)):
                s.box((0.27, 0.42 + 0.2 * (k % 2), 0.28), "brick2" if k % 3 else "brick", STONE, at(x, FRONT + 0.22 + 0.1 * (k % 2), z0 + 0.17 + k * 0.31), 0.025, 1)
        s.box((0.24, 1.3, door), "brick", STONE, at(x, 1.05, door / 2), 0.02, 1)
        s.box((0.34, 0.16, door), "trim", MATTE, at(x, 0.38, door / 2), 0.03, 1)
        s.box((0.34, 2.0, 0.14), "trim", MATTE, at(x, -0.6, door + 0.06), 0.03, 1)
    # roof: two slopes with tiles that end in a row of round noses
    for side in (-1, 1):
        a = Vector((0, 0, gable + 0.12))
        d = Vector((side * 8.25, 0, -8.25 * 0.42))
        L = d.length
        tilt = turn("Y", side * math.degrees(math.atan(0.42)))
        s.box((L, 3.7, 0.16), "oak2", WOOD, at(*(a + d / 2)) @ tilt, 0.02, 1)
        for i in range(17):
            m = a + d * ((i + 0.5) / 17)
            for j in range(9):
                s.box((L / 17 * 1.25, 0.40, 0.07), random.Random(i * 31 + j).choice(("brick", "brick2", "copper")), 6, at(m.x, -1.72 + j * 0.42, m.z + 0.13) @ tilt @ turn("Y", 5 * side), 0.03, 1)
        s.box((L, 0.10, 0.30), "trim", MATTE, at(*(a + d / 2)) @ at(0, -1.90, -0.02) @ tilt, 0.03, 1)
    s.box((0.4, 3.9, 0.2), "brick2", 6, at(0, 0, gable + 0.30), 0.06, 1)
    # chimney: a shaft with an open side at the bottom
    for k in range(8):
        z = 6.2 + 1.35 + k * 0.29
        if z > 6.5:
            for dx, dy, sx, sy in ((-0.50, 0.5, 0.24, 1.3), (0.50, 0.5, 0.24, 1.3), (0, 1.1, 0.8, 0.24)):
                s.box((sx, sy, 0.27), "brick" if (k + int(dx * 2)) % 2 else "brick2", STONE, at(4.2 + dx, dy, z), 0.03, 1)
    s.box((1.5, 1.6, 0.16), "trim", STONE, at(4.2, 0.5, 9.85), 0.04, 1)
    s.box((0.24, 1.3, 1.25), "brick2", STONE, at(3.70, 0.5, 6.85), 0.03, 1)
    s.box((0.24, 1.3, 1.25), "brick2", STONE, at(4.70, 0.5, 6.85), 0.03, 1)

    def stairs(x0, x1, z0, steps=11, y=-0.35):
        for k in range(steps):
            u = (k + 0.5) / steps
            x, z = x0 + (x1 - x0) * u, z0 + H * (k + 1) / steps
            s.box((abs(x1 - x0) / steps * 1.25, 1.0, 0.09), "oak", WOOD, at(x, y, z - 0.045), 0.02, 1)
            s.box((0.05, 0.92, H / steps), "trim", MATTE, at(x - math.copysign(abs(x1 - x0) / steps * 0.5, x1 - x0), y, z - 0.09 - H / steps / 2 + 0.04), 0.0)
        for k in range(0, steps + 1, 2):
            u = k / steps
            s.tube([(x0 + (x1 - x0) * u, y + 0.52, z0 + H * u), (x0 + (x1 - x0) * u, y + 0.52, z0 + H * u + 0.85)], 0.025, "trim", MATTE, 6)
        s.tube([(x0, y + 0.52, z0 + 0.9), (x1, y + 0.52, z0 + H + 0.9)], 0.04, "oak2", WOOD, 8)
    stairs(-4.0, -6.5, 0)
    stairs(3.9, 6.4, 0)
    for x in (1.38, 2.02):   # ladder to the attic
        s.tube([(x, -0.15, H), (x, 0.05, 2 * H + 0.75)], 0.045, "oak2", WOOD, 7)
    for k in range(10):
        s.tube([(1.38, -0.13 + k * 0.018, H + 0.3 + k * 0.33), (2.02, -0.13 + k * 0.018, H + 0.3 + k * 0.33)], 0.032, "oak", WOOD, 6)

    def window(x, z, w=1.2, h=1.3, curtain="living"):
        s.box((w + 0.22, 0.10, h + 0.22), "trim", MATTE, at(x, BACK - 0.05, z), 0.03, 1)
        s.box((w, 0.06, h), "navy", 14, at(x, BACK - 0.10, z), 0.0)
        s.box((0.06, 0.06, h), "trim", MATTE, at(x, BACK - 0.13, z), 0.01, 1)
        s.box((w, 0.06, 0.06), "trim", MATTE, at(x, BACK - 0.13, z + 0.1), 0.01, 1)
        for k in (-1, 1):
            for i in range(4):
                X = x + k * (w / 2 + 0.16 - i * 0.10)
                s.tube([(X, BACK - 0.18, z + h / 2 + 0.16), (X + k * 0.02, BACK - 0.20, z), (X + k * 0.07, BACK - 0.18, z - h / 2 - 0.22)], 0.062, curtain, CLOTH, 7)
        s.tube([(x - w / 2 - 0.4, BACK - 0.18, z + h / 2 + 0.2), (x + w / 2 + 0.4, BACK - 0.18, z + h / 2 + 0.2)], 0.03, "gold", METAL, 7)

    def picture(x, z, w, h, color, seed):
        rng = random.Random(seed)
        s.box((w + 0.12, 0.07, h + 0.12), "gold", METAL, at(x, BACK - 0.05, z), 0.03, 1)
        s.box((w, 0.05, h), color, MATTE, at(x, BACK - 0.08, z), 0.0)
        for k in range(3):
            s.ball(rng.uniform(0.06, 0.13), rng.choice(("mustard", "white", "rose", "mint")), MATTE, at(x + rng.uniform(-0.3, 0.3) * w, BACK - 0.105, z + rng.uniform(-0.3, 0.3) * h), 10, 6, (1, 0.15, 1))

    def lamp(x, z, drop=0.6, color="mustard", r=0.30):
        s.tube([(x, 0.4, z), (x, 0.4, z - drop)], 0.015, "soot", MATTE, 5)
        s.lathe([(r * 1.05, 0), (r * 0.75, 0.16), (0.07, 0.30), (0.05, 0.36)], color, CLOTH, at(x, 0.4, z - drop - 0.32), 18)
        s.ball(0.10, "paper", GLOW, at(x, 0.4, z - drop - 0.28), 10, 8)

    def plant(p, x, y, z, r, seed, tall=0.5):
        p.lathe([(0.001, 0), (r * 0.62, 0), (r * 0.80, tall * 0.8), (r * 0.92, tall * 0.8), (r * 0.92, tall), (r * 0.7, tall), (r * 0.66, tall * 0.9), (0.001, tall * 0.9)], "pot", STONE, at(x, y, z), 16)
        rng = random.Random(seed)
        for k in range(11):
            a, reach, up = k * 2.4, rng.uniform(0.6, 1.25) * r * 1.5, rng.uniform(0.5, 1.15)
            d = Vector((math.cos(a), math.sin(a) * 0.6, 0))
            side = Vector((-d.y, d.x, 0)).normalized()
            base, line = Vector((x, y, z + tall * 0.9)), []
            for i in range(6):
                u = i / 5
                line.append((base + d * reach * u + Vector((0, 0, up * (1.5 * u - 0.75 * u * u))), 0.13 * math.sin(math.pi * min(1, u * 0.9 + 0.12)) + 0.012))
            verts = [q for c, w in line for q in (c - side * w, c + Vector((0, 0, -0.03)), c + side * w)]
            faces = [f for i in range(5) for f in ((i * 3, i * 3 + 1, i * 3 + 4, i * 3 + 3), (i * 3 + 1, i * 3 + 2, i * 3 + 5, i * 3 + 4))]
            p.add(verts, faces, rng.choice(("green", "green2")), LEAF, extra=[0.02 * (i // 3) for i in range(18)])

    # ---- what is in the rooms
    window(-3.4, 1.65, 0.9, 1.3, "white")                                                     # hall
    picture(-5.9, 2.0, 0.5, 0.65, "navy", 1)
    s.box((1.0, 0.42, 0.10), "oak", WOOD, at(-6.3, 1.35, 0.95), 0.03)
    for dx in (-0.42, 0.42):
        s.box((0.08, 0.34, 0.92), "oak2", WOOD, at(-6.3 + dx, 1.35, 0.46), 0.02, 1)
    s.lathe([(0.001, 0), (0.09, 0), (0.13, 0.16), (0.07, 0.32), (0.10, 0.40)], "bath", STONE, at(-6.3, 1.35, 1.0), 14)
    s.box((3.0, 1.5, 0.03), "living", CLOTH, at(-5.6, -0.35, 0.015), 0.01, 1)
    window(-1.3, 1.65, 1.1, 1.3, "mustard")                                                   # living room
    s.box((2.3, 0.85, 0.42), "sofa", CLOTH, at(0.9, 1.05, 0.38), 0.12, 3)
    s.box((2.3, 0.30, 0.80), "sofa", CLOTH, at(0.9, 1.42, 0.80), 0.13, 3)
    for dx in (-1.15, 1.15):
        s.box((0.30, 0.95, 0.66), "sofa2", CLOTH, at(0.9 + dx, 1.05, 0.45), 0.13, 3)
    for dx, c in ((-0.6, "mustard"), (0.65, "rose")):
        s.box((0.48, 0.16, 0.46), c, CLOTH, at(0.9 + dx, 1.10, 0.80) @ turn("X", -18) @ turn("Y", 12 * dx), 0.10, 3)
    picture(0.35, 2.1, 0.75, 0.6, "mint", 2)
    picture(1.45, 2.15, 0.5, 0.7, "plum", 3)
    s.lathe([(0.001, 0), (1.35, 0), (1.35, 0.025), (0.001, 0.03)], "mustard", CLOTH, at(0.2, -0.45, 0.0) @ scaled(1.25, 0.68, 1), 32)
    s.lathe([(1.12, 0.031), (1.22, 0.031)][::-1], "living", CLOTH, at(0.2, -0.45, 0.0) @ scaled(1.25, 0.68, 1), 32)
    s.box((1.05, 0.75, 0.95), "white", MATTE, at(3.25, 1.25, 0.47), 0.05)                     # kitchen
    s.box((0.72, 0.05, 0.50), "soot", METAL, at(3.25, 0.86, 0.45), 0.04)
    s.lathe([(0.001, 0), (0.21, 0), (0.23, 0.05), (0.22, 0.26), (0.24, 0.27)], "cherry", METAL, at(3.05, 1.2, 0.95), 18)
    s.box((1.9, 0.70, 0.08), "oak", WOOD, at(6.3, 1.30, 1.72), 0.02, 1)
    for k, c in enumerate(("cherry", "mustard", "white", "navy", "mint")):
        s.lathe([(0.001, 0), (0.10, 0), (0.12, 0.10), (0.11, 0.26), (0.07, 0.30), (0.001, 0.31)], c, STONE, at(5.55 + k * 0.37, 1.30, 1.76), 12)
    window(4.6, 1.95, 0.9, 0.9, "white")
    s.box((1.7, 1.3, 0.34), "oak", WOOD, at(-4.0, 0.85, H + 0.30), 0.05)                      # bedroom
    s.box((1.66, 1.24, 0.26), "gown2", CLOTH, at(-4.0, 0.85, H + 0.55), 0.11, 3)
    s.box((1.05, 1.32, 0.20), "mint", CLOTH, at(-4.32, 0.83, H + 0.66), 0.09, 3)
    s.box((0.42, 0.75, 0.20), "white", CLOTH, at(-3.42, 0.9, H + 0.74) @ turn("Y", -14), 0.09, 3)
    s.box((0.12, 1.4, 1.35), "oak2", WOOD, at(-3.10, 0.85, H + 0.67), 0.05)
    window(-5.1, H + 1.75, 0.9, 1.1, "rose")
    s.box((2.6, 1.3, 0.03), "rose", CLOTH, at(-4.1, -0.5, H + 0.015), 0.01, 1)
    for k in range(4):                                                                        # study
        s.box((1.7, 0.42, 0.06), "oak", WOOD, at(-1.35, 1.42, H + 0.35 + k * 0.60), 0.01, 1)
        rng, x = random.Random(40 + k), -2.12
        while k < 3 + 1 and x < -0.62 and k < 4:
            w, h = rng.uniform(0.07, 0.15), rng.uniform(0.32, 0.46)
            if rng.random() < 0.9:
                s.box((w * 0.92, 0.28, h), rng.choice(("cherry", "mustard", "mint", "white", "rose", "copper", "plum")), MATTE, at(x + w / 2, 1.38, H + 0.38 + k * 0.60 + h / 2) @ turn("Y", 0 if rng.random() < 0.8 else 9), 0.012, 1)
            x += w
    for dx in (-0.86, 0.86):
        s.box((0.07, 0.44, 2.45), "oak2", WOOD, at(-1.35 + dx, 1.42, H + 1.22), 0.02, 1)
    s.box((1.2, 0.65, 0.07), "oak2", WOOD, at(0.45, 1.15, H + 0.82), 0.02, 1)
    for dx in (-0.52, 0.52):
        s.box((0.08, 0.55, 0.80), "oak2", WOOD, at(0.45 + dx, 1.15, H + 0.40), 0.02, 1)
    s.ball(0.21, "bath", MATTE, at(0.30, 1.1, H + 1.18), 16, 12)
    s.lathe([(0.001, 0), (0.13, 0), (0.05, 0.05), (0.03, 0.13)], "gold", METAL, at(0.30, 1.1, H + 0.855), 12)
    s.lathe([(0.001, 0), (1.0, 0), (1.0, 0.025), (0.001, 0.03)], "cherry", CLOTH, at(-0.3, -0.45, H) @ scaled(1.3, 0.65, 1), 30)
    s.lathe([(0.20, 0.16), (0.55, 0.20), (0.66, 0.72), (0.72, 0.74), (0.70, 0.79), (0.62, 0.77), (0.52, 0.30), (0.001, 0.26)], "white", STONE, at(4.0, 0.95, H) @ scaled(1.45, 0.85, 1), 26)   # bathroom
    rng = random.Random(9)
    for k in range(24):
        s.ball(rng.uniform(0.07, 0.15), "white", CREAM, at(4.0 + rng.uniform(-0.7, 0.7), 0.95 + rng.uniform(-0.35, 0.35), H + 0.74 + rng.uniform(0, 0.10)), 8, 6)
    s.ball(0.11, "mustard", MATTE, at(3.7, 0.65, H + 0.92), 10, 8, (1.3, 1, 0.9))
    s.ball(0.07, "mustard", MATTE, at(3.60, 0.62, H + 1.04), 10, 8)
    s.ball(0.025, "cherry", MATTE, at(3.53, 0.58, H + 1.03), 6, 5, (1.6, 1, 0.6))
    window(4.0, H + 1.85, 0.8, 0.9, "white")
    s.lathe([(0.30, 0), (0.30, 0.03), (0.27, 0.03)], "gold", METAL, at(5.6, BACK - 0.02, H + 1.75) @ turn("X", 90) @ scaled(1, 1.25, 1), 22)
    s.lathe([(0.001, 0.02), (0.28, 0.02)][::-1], "bath", METAL, at(5.6, BACK - 0.02, H + 1.75) @ turn("X", 90) @ scaled(1, 1.25, 1), 22)
    s.lathe([(0.001, 0), (0.20, 0), (0.08, 0.10), (0.08, 0.72), (0.32, 0.86), (0.34, 0.92), (0.22, 0.88), (0.001, 0.84)], "white", STONE, at(5.6, 1.3, H), 18)
    for x, y, w, h, c, a in ((-5.2, 1.0, 0.85, 0.55, "oak", 8), (-4.35, 1.15, 0.65, 0.45, "oak2", -6), (-4.9, 1.0, 0.55, 0.42, "copper", 14), (5.9, 0.9, 0.8, 0.45, "oak2", -10)):   # attic
        z = 6.2 + h / 2 + (0.55 if c == "copper" else 0)
        s.box((w, 0.6, h), c, WOOD, at(x, y, z) @ turn("Z", a), 0.04)
        s.box((w + 0.03, 0.08, h + 0.03), "gold", METAL, at(x, y, z) @ turn("Z", a), 0.02, 1)
    s.lathe([(0.55, 0), (0.55, 0.07), (0.46, 0.07)], "trim", MATTE, at(-1.2, BACK - 0.02, 7.85) @ turn("X", 90), 26)
    s.lathe([(0.001, 0.03), (0.47, 0.03)][::-1], "navy", 14, at(-1.2, BACK - 0.02, 7.85) @ turn("X", 90), 26)
    s.box((1.0, 0.8, 0.10), "oak", WOOD, at(-1.2, 0.35, 6.2 + 0.72), 0.03)
    for dx in (-0.4, 0.4):
        for dy in (-0.3, 0.3):
            s.box((0.08, 0.08, 0.68), "oak2", WOOD, at(-1.2 + dx, 0.35 + dy, 6.2 + 0.34), 0.02, 1)
    s.box((1.12, 0.92, 0.03), "white", CLOTH, at(-1.2, 0.35, 6.2 + 0.785), 0.01, 1)
    for x0, z0, x1, z1 in ((-6.2, 6.72, 0.0, 9.0), (0.0, 9.0, 3.4, 7.7)):   # flags under the roof
        for k in range(9):
            u = (k + 0.5) / 9
            x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * u - 0.35 * math.sin(math.pi * u) - 0.18
            s.add([(x - 0.12, 0.9, z), (x + 0.12, 0.9, z + (z1 - z0) / (x1 - x0) * 0.24), (x, 0.9, z - 0.26)], [(0, 1, 2)], ("mustard", "rose", "mint", "cherry")[k % 4], CLOTH, extra=[0, 0, 0.06])
    lamp(-5.0, H - T, 0.35, "cherry")
    lamp(-0.4, H - T, 0.35, "mustard", 0.36)
    lamp(3.2, H - T, 0.35, "white")
    lamp(-5.7, 2 * H - T, 0.35, "rose")
    lamp(-0.2, 2 * H - T, 0.35, "copper", 0.34)
    lamp(3.4, 2 * H - T, 0.35, "white")
    lamp(-2.6, 8.1, 0.25, "mustard", 0.28)
    # places to hide: in front, so that who stands behind is covered
    plant(s, -3.1, -1.12, 0, 0.42, 3, 0.62)
    s.lathe([(0.001, 0), (0.36, 0), (0.44, 0.35), (0.42, 0.78), (0.36, 0.80), (0.001, 0.80)], "oak", WOOD, at(5.3, -1.1, 0), 18)
    for z in (0.12, 0.62):
        s.lathe([(0.405 + 0.05 * (z < 0.5), z), (0.44, z), (0.44, z + 0.07), (0.41, z + 0.07)], "soot", METAL, at(5.3, -1.1, 0), 18)
    s.box((0.95, 0.38, 0.95), "plum", CLOTH, at(-3.3, -1.12, H + 0.50), 0.16, 3)
    s.box((0.95, 0.55, 0.40), "plum", CLOTH, at(-3.3, -1.0, H + 0.24), 0.12, 3)
    plant(s, 0.75, -1.14, H, 0.40, 8, 0.60)
    s.lathe([(0.001, 0), (0.34, 0), (0.40, 0.75), (0.43, 0.78), (0.36, 0.80), (0.001, 0.80)], "sponge", CLOTH, at(3.1, -1.12, H), 16)
    s.ball(0.30, "white", CLOTH, at(3.1, -1.12, H + 0.80), 10, 7, (1.1, 1, 0.55))
    s.box((0.95, 0.5, 0.70), "copper", WOOD, at(0.55, -1.1, 6.2 + 0.35), 0.04)
    for dx in (-0.3, 0.3):
        s.box((0.08, 0.54, 0.73), "soot", METAL, at(0.55 + dx, -1.1, 6.2 + 0.35), 0.02, 1)

    # ---- outside
    g = new("yard", 0.8)
    sheet(g, (-16, -4.6, -0.02), (1, 0, 0), (0, 1, 0), (32, 10), "lawn", 15, 0.8, [(8.4, 3.2, 23.6, 6.2)])
    for k in range(20):
        x = -9.7 + k * 1.02
        g.box((0.85, 0.75, 0.07), "stone" if k % 3 else "stone2", STONE, at(x, -3.0 + 0.12 * math.sin(k * 2.1), 0.0) @ turn("Z", 13 * math.sin(k * 3.7)), 0.03, 1)
    g.box((15.6, 3.5, 0.5), "stone2", STONE, at(0, 0.1, -0.50), 0.05, 1)
    rng = random.Random(6)
    for x, y, r in ((-9.6, 2.0, 0.9), (-11.0, 3.0, 1.2), (9.5, 2.2, 0.9), (11.0, 3.0, 1.25), (-12.6, 1.2, 0.9), (12.6, 1.0, 0.8)):
        g.ball(r * 0.72, "green2", LEAF, at(x, y, r * 0.55), 10, 7)
        Bush(g, int(x * 10)).puff((x, y, r * 0.62), (r, r * 0.9, r * 0.85), 230, 0.13, ("green", "green2", "lawn2"), 0.05)
    for x in (-9.0, 9.2):
        for k in range(5):
            X = x + math.copysign(k * 0.55, x)
            g.box((0.13, 0.05, 0.95), "white", MATTE, at(X, 1.0, 0.46), 0.03, 1)
        for z in (0.3, 0.7):
            g.box((2.9, 0.04, 0.08), "white", MATTE, at(x + math.copysign(1.15, x), 1.04, z), 0.01, 1)
    door = new("door", 0.5)
    door.box((1.25, 0.09, 2.08), "mint", WOOD, at(-8.3, 0.40, 1.05), 0.03, 1)
    for z in (0.55, 1.45):
        door.box((0.85, 0.12, 0.65), "green2", WOOD, at(-8.3, 0.40, z), 0.03, 1)
    door.ball(0.06, "gold", METAL, at(-8.75, 0.30, 1.05), 8, 6)
    # two more ways in: a flap with a light above it, and ivy that carries a raccoon
    ways = new("ways", 0.5)
    ways.box((0.07, 1.6, 0.80), "cherry", WOOD, at(7.85, -0.6, 1.42) @ turn("Y", -58), 0.03, 1)
    ways.lathe([(0.24, 0), (0.18, 0.14), (0.04, 0.20)], "soot", METAL, at(8.0, -1.2, 1.75), 12)
    ways.ball(0.09, "paper", GLOW, at(8.0, -1.2, 1.74), 8, 6)
    for y in (-1.45, -0.95, -0.45):
        ways.tube([(7.86, y, 1.9), (7.86, y, 6.1)], 0.03, "oak2", WOOD, 5)
    for k in range(9):
        ways.tube([(7.87, -1.55, 2.1 + k * 0.48), (7.87, -0.35, 2.1 + k * 0.48)], 0.03, "oak2", WOOD, 5)
    for k, y in enumerate((-1.4, -0.9, -0.5)):
        limb(ways, (8.0, y, 0), (7.92, y + 0.2, 6.2), 0.05, 0.02, k, "bark", 0.05, 6, 10)
    for k in range(20):
        Bush(ways, 70 + k).puff((7.98, -0.95 + 0.45 * math.sin(k * 2.2), 0.3 + k * 0.31), (0.17, 0.42, 0.26), 20, 0.12, ("green", "green2", "mint"), 0.05)
    boards = new("boards", 0.4)
    for k, z in enumerate((0.25, 0.60, 0.95)):
        boards.box((0.10, 1.75, 0.26), "oak", WOOD, at(7.88, -0.62, z) @ turn("X", (-7, 5, -3)[k]), 0.02, 1)
    boards.box((1.55, 1.75, 0.14), "oak2", WOOD, at(4.2, 0.4, 10.0) @ turn("Z", 6), 0.03, 1)

    # ---- who lives here, and who does not
    r = new("raccoon", 0.35, True)
    r.lathe([(0.001, 0.17), (0.16, 0.18), (0.25, 0.28), (0.265, 0.42), (0.22, 0.58), (0.15, 0.70), (0.10, 0.75)], "fur", CLOTH, scaled(1, 0.92, 1), 18)
    r.ball(0.19, "chest", CLOTH, at(0, 0.10, 0.42), 14, 10, (0.95, 0.90, 1.25))
    r.lathe([(0.12, 0.655), (0.185, 0.67), (0.20, 0.715), (0.165, 0.76), (0.11, 0.77)], "white", COAT, steps=16)
    r.box((0.10, 0.05, 0.26), "white", COAT, at(0.12, 0.17, 0.58) @ turn("Y", -14), 0.02, 1)
    r.ball(0.235, "fur", CLOTH, at(0, 0.02, 0.93), 20, 14, (1.16, 0.94, 0.86))
    for k in (-1, 1):
        r.ball(0.115, "mask", CLOTH, at(k * 0.105, 0.165, 0.925) @ turn("Y", k * 28), 12, 9, (1.15, 0.72, 0.78))
        r.ball(0.05, "white", MATTE, at(k * 0.095, 0.243, 0.945), 10, 8)
        r.ball(0.029, "black", METAL, at(k * 0.090, 0.286, 0.945), 8, 6)
        r.ball(0.085, "fur", CLOTH, at(k * 0.185, -0.01, 1.105), 10, 8, (1, 0.6, 1.15))
        r.ball(0.050, "rose", CLOTH, at(k * 0.185, 0.035, 1.105), 8, 6, (1, 0.5, 1.15))
        r.ball(0.085, "chest", CLOTH, at(k * 0.10, 0.165, 1.02) @ turn("Y", k * 25), 10, 8, (1.2, 0.6, 0.45))
    r.ball(0.095, "chest", CLOTH, at(0, 0.225, 0.855), 12, 8, (1.1, 1.05, 0.75))
    r.ball(0.035, "black", METAL, at(0, 0.325, 0.880), 8, 6, (1.2, 0.9, 0.9))
    arm = new("arm", 0.3, joint=(0.20, 0, 0.60))
    arm.tube(bezier((0.18, 0, 0.62), (0.27, 0.03, 0.56), (0.28, 0.10, 0.48), (0.24, 0.17, 0.42), 6), lambda u: 0.062 - 0.012 * u, "fur", CLOTH, 9)
    arm.ball(0.058, "mask", CLOTH, at(0.235, 0.19, 0.405), 9, 7)
    leg = new("leg", 0.3, joint=(0.115, 0, 0.24))
    leg.tube([(0.115, 0, 0.28), (0.12, 0, 0.08)], lambda u: 0.085 - 0.03 * u, "fur", CLOTH, 9)
    leg.ball(0.085, "mask", CLOTH, at(0.12, 0.045, 0.05), 10, 7, (0.85, 1.45, 0.62))
    tail = new("tail", 0.3, joint=(0, -0.20, 0.30))
    line = bezier((0, -0.17, 0.28), (0, -0.42, 0.16), (0, -0.68, 0.30), (0, -0.66, 0.72), 14)
    for k in range(7):
        seg = line[k * 2:k * 2 + 3]
        w = lambda u, k=k: 0.055 + 0.075 * math.sin(math.pi * min(1, (k + u) / 7.6 + 0.10))
        tail.tube(seg, w, "mask" if k % 2 else "fur2", CLOTH, 12)

    n = new("granny", 0.45, True)
    n.lathe([(0.001, 0.10), (0.42, 0.08), (0.45, 0.12), (0.36, 0.50), (0.29, 0.90), (0.27, 1.12), (0.20, 1.30), (0.09, 1.38)], "gown", CLOTH, scaled(1, 0.86, 1), 22)
    n.lathe([(0.43, 0.06), (0.47, 0.08), (0.46, 0.17), (0.41, 0.20)], "gown2", CLOTH, scaled(1, 0.86, 1), 22)
    n.lathe([(0.10, 1.30), (0.22, 1.28), (0.24, 1.33), (0.12, 1.40)], "gown2", CLOTH, scaled(1, 0.9, 1), 18)
    n.ball(0.215, "skin", MATTE, at(0, 0.03, 1.55), 18, 12, (1, 0.96, 1.05))
    n.ball(0.235, "hair", CLOTH, at(0, -0.045, 1.62), 16, 11, (1.04, 0.96, 0.95))
    n.ball(0.12, "hair", CLOTH, at(0, -0.10, 1.87), 12, 9)
    n.ball(0.055, "skin", MATTE, at(0, 0.24, 1.53), 8, 6)
    for k in (-1, 1):
        n.lathe([(0.066, -0.008), (0.080, 0), (0.066, 0.008)], "gold", METAL, at(k * 0.090, 0.222, 1.585) @ turn("X", 90), 14)
        n.ball(0.022, "black", METAL, at(k * 0.088, 0.212, 1.585), 7, 5)
        n.ball(0.10, "rose", CLOTH, at(k * 0.14, 0.12, 0.055), 10, 7, (0.9, 1.6, 0.6))
        n.ball(0.045, "rose", MATTE, at(k * 0.145, 0.175, 1.49), 8, 6, (1, 0.5, 0.8))
    n.tube(bezier((0.22, 0, 1.24), (0.36, 0.06, 1.12), (0.32, 0.26, 1.08), (0.20, 0.44, 1.16), 7), lambda u: 0.080 - 0.025 * u, "gown", CLOTH, 10)
    n.tube(bezier((-0.22, 0, 1.24), (-0.38, 0, 1.08), (-0.38, 0.05, 0.92), (-0.28, 0.17, 0.86), 7), lambda u: 0.080 - 0.025 * u, "gown", CLOTH, 10)
    for p in ((0.19, 0.46, 1.17), (-0.27, 0.19, 0.86)):
        n.ball(0.055, "skin", MATTE, at(*p), 9, 7)
    n.box((0.17, 0.17, 0.22), "paper", GLOW, at(0.19, 0.50, 0.93), 0.02, 1)
    for z in (0.81, 1.05):
        n.lathe([(0.001, z - 0.015), (0.135, z - 0.015), (0.11, z + 0.02), (0.001, z + 0.045)], "soot", METAL, at(0.19, 0.50, 0), 10)

    d = new("dog", 0.45, True)   # lies along x, its nose to the right
    d.ball(0.42, "dog", CLOTH, at(-0.15, 0, 0.33), 20, 14, (1.55, 0.95, 0.80))
    d.ball(0.30, "dog2", CLOTH, at(0.10, 0.10, 0.24), 16, 10, (1.4, 0.95, 0.75))
    d.ball(0.24, "dog3", CLOTH, at(-0.45, -0.12, 0.45), 14, 10, (1.1, 0.95, 0.75))
    for y in (-0.22, 0.22):
        d.tube([(0.25, y, 0.13), (0.62, y * 1.1, 0.09), (0.80, y * 1.1, 0.085)], lambda u: 0.11 - 0.02 * u, "dog", CLOTH, 10)
        d.ball(0.11, "dog2", CLOTH, at(0.84, y * 1.1, 0.085), 10, 7, (1.2, 1, 0.75))
        d.ball(0.17, "dog", CLOTH, at(-0.62, y * 1.35, 0.15), 12, 8, (1.4, 0.8, 0.85))
    d.tube(bezier((-0.75, 0, 0.30), (-1.0, 0.02, 0.22), (-1.10, 0.20, 0.10), (-0.95, 0.38, 0.08), 7), lambda u: 0.075 - 0.04 * u, "dog3", CLOTH, 8)
    h = new("doghead", 0.4, joint=(0.42, 0, 0.42))
    h.ball(0.25, "dog", CLOTH, at(0.55, 0, 0.46), 18, 12, (1.0, 0.98, 0.92))
    h.ball(0.17, "dog2", CLOTH, at(0.76, 0, 0.38), 14, 10, (1.15, 1.05, 0.80))
    h.ball(0.06, "black", METAL, at(0.93, 0, 0.44), 10, 7, (0.9, 1.3, 0.9))
    for y in (-1, 1):
        h.tube(bezier((0.46, y * 0.20, 0.62), (0.44, y * 0.32, 0.58), (0.46, y * 0.33, 0.42), (0.50, y * 0.28, 0.30), 6), lambda u: 0.055 + 0.045 * math.sin(math.pi * u), "dog3", CLOTH, 9)
    eyes = new("dogeyes", 0.3, joint=(0.42, 0, 0.42))
    for y in (-1, 1):
        eyes.ball(0.050, "white", GLOW, at(0.755, y * 0.105, 0.545), 10, 8)
        eyes.ball(0.026, "black", METAL, at(0.795, y * 0.112, 0.550), 8, 6)
    k = new("cake", 0.35, True)
    k.lathe([(0.001, 0), (0.42, 0), (0.44, 0.02), (0.001, 0.03)], "gold", METAL, steps=26)
    k.lathe([(0.001, 0.03), (0.33, 0.03), (0.345, 0.07), (0.34, 0.24), (0.31, 0.27), (0.001, 0.27)], "sponge", CLOTH, steps=26)
    k.lathe([(0.355, 0.15), (0.365, 0.22), (0.33, 0.285), (0.001, 0.29)], "icing", CREAM, steps=26)
    for i in range(13):
        a = i * 2 * math.pi / 13
        k.ball(0.045, "icing", CREAM, at(0.345 * math.cos(a), 0.345 * math.sin(a), 0.135 + 0.02 * math.sin(i * 2.6)), 8, 6, (0.8, 0.8, 1.5))
        k.ball(0.038, "white", CREAM, at(0.36 * math.cos(a), 0.36 * math.sin(a), 0.05), 7, 5)
    k.lathe([(0.001, 0.29), (0.20, 0.29), (0.215, 0.32), (0.21, 0.44), (0.18, 0.47), (0.001, 0.47)], "icing", CREAM, steps=22)
    for i in range(6):
        a = i * 2 * math.pi / 6
        k.ball(0.040, "cherry", METAL, at(0.265 * math.cos(a + 0.5), 0.265 * math.sin(a + 0.5), 0.325), 9, 7)
        k.tube([(0.13 * math.cos(a), 0.13 * math.sin(a), 0.46), (0.13 * math.cos(a), 0.13 * math.sin(a), 0.62)], 0.016, ("white", "bath", "mustard")[i % 3], CREAM, 6)
        k.ball(0.026, "paper", GLOW, at(0.13 * math.cos(a), 0.13 * math.sin(a), 0.655), 7, 6, (1, 1, 1.7))
    c = new("cheese", 0.35, True)
    wedge = [(0.34, 0), (-0.26, 0.24), (-0.26, -0.24)]
    c.add([(x, y, z) for z in (0.0, 0.30) for x, y in wedge], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], "cheese", METAL)
    for x, y, z, q in ((-0.05, 0.02, 0.30, 0.05), (-0.17, -0.10, 0.30, 0.035), (0.12, -0.10, 0.16, 0.045), (-0.10, -0.18, 0.13, 0.055)):
        c.ball(q, "copper", MATTE, at(x, y, z), 9, 7)
    return parts


def fort():
    """A children's room, 14 m wide in toy metres. x runs from the door to the tent, the front edge looks along -y."""
    parts = []

    def new(name, distance=0.8, floor=True, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    C.update(plank="#d9a877", wall="#f3e2cf", dado="#8fbfb4", white="#fbf6ec", rug="#2f6f86", blue="#5b8fd6", coral="#ef6f5e", sun="#f6c04a", mint="#7fc9a6", pink="#f4a7b9", lilac="#a895dc", oak="#b07a4e", oak2="#8a5a38", card="#c9965f", card2="#a87843", navy="#2c3f6b", cream="#f7ead0",
             bunny="#f6efe6", inner="#f2a5b0", metal="#b9c3cc", red="#e0473c", bear="#ffffff", snout="#f0dcc0", ink="#2b2430", green="#5f9a4a", green2="#457a3c", pot="#e88a5a", straw="#e8cf96")
    s = new("room", 1.2, False)
    sheet(s, (-10.6, -4.4, 0), (1, 0, 0), (0, 1, 0), (18.2, 8.8), "plank", WOOD, 0.4)
    s.box((18.3, 0.16, 0.34), "white", MATTE, at(-1.5, -4.46, -0.18), 0.03, 1)
    sheet(s, (-7.3, 4.4, 0), (1, 0, 0), (0, 0, 1), (14.9, 4.6), "wall", PAPER, 0.4)
    s.box((14.9, 0.10, 1.05), "dado", MATTE, at(0.15, 4.36, 0.52), 0.02, 1)
    for k in range(25):
        s.box((0.05, 0.14, 1.0), "white", MATTE, at(-7.1 + k * 0.6, 4.34, 0.52), 0.01, 1)
    s.box((14.9, 0.2, 0.10), "white", MATTE, at(0.15, 4.32, 1.08), 0.03, 1)
    s.box((14.9, 0.2, 0.16), "white", MATTE, at(0.15, 4.32, 0.08), 0.03, 1)
    # the wall with the door, cut low in front so that one can look into the hall
    for y0, y1, h in ((0.95, 4.4, 3.0), (-4.4, -0.95, 1.0)):
        s.box((0.30, y1 - y0, h), "wall", MATTE, at(-7.15, (y0 + y1) / 2, h / 2), 0.03, 1)
        s.box((0.36, y1 - y0, 0.10), "white", MATTE, at(-7.15, (y0 + y1) / 2, h + 0.03), 0.03, 1)
        s.box((0.36, y1 - y0 + 0.02, 0.18), "white", MATTE, at(-7.15, (y0 + y1) / 2, 0.09), 0.02, 1)
    s.box((0.42, 0.22, 2.7), "coral", WOOD, at(-7.15, 1.02, 1.35), 0.03, 1)
    s.box((0.42, 0.22, 1.25), "coral", WOOD, at(-7.15, -1.02, 0.62), 0.03, 1)
    s.box((0.10, 1.55, 2.55), "coral", WOOD, at(-7.75, 1.75, 1.28) @ turn("Z", 68), 0.04, 1)
    s.box((2.9, 0.10, 3.0), "dado", MATTE, at(-8.8, 4.3, 1.5), 0.02, 1)
    s.box((2.4, 1.5, 0.03), "dado", CLOTH, at(-8.9, 0, 0.015), 0.01, 1)
    # rug
    s.lathe([(0.001, 0), (4.6, 0), (4.6, 0.03), (0.001, 0.035)], "rug", CLOTH, at(0.0, 0, 0) @ scaled(1.24, 0.72, 1), 60)
    for r, c in ((4.25, "cream"), (3.2, "coral"), (2.1, "sun")):
        s.lathe([(r - 0.10, 0.0365), (r + 0.10, 0.0365)][::-1], c, CLOTH, at(0, 0, 0) @ scaled(1.24, 0.72, 1), 60)
    # along the back wall: shelf, bed, desk with a globe
    for z in (0.12, 0.92, 1.72, 2.5):
        s.box((2.5, 0.55, 0.08), "oak", WOOD, at(-4.9, 4.02, z), 0.02, 1)
    for x in (-6.15, -3.65):
        s.box((0.09, 0.58, 2.55), "oak2", WOOD, at(x, 4.02, 1.28), 0.02, 1)
    rng = random.Random(3)
    for k in range(3):
        x = -6.0
        while x < -3.95:
            w, h = rng.uniform(0.09, 0.2), rng.uniform(0.4, 0.62)
            if rng.random() < 0.84:
                s.box((w * 0.92, 0.38, h), rng.choice(("coral", "sun", "mint", "blue", "lilac", "cream", "pink")), MATTE, at(x + w / 2, 3.98, 0.17 + k * 0.80 + h / 2) @ turn("Y", 0 if rng.random() < 0.8 else 9), 0.012, 1)
            x += w
    s.ball(0.30, "sun", MATTE, at(-5.4, 4.0, 2.84), 14, 10)
    s.box((0.55, 0.4, 0.4), "blue", MATTE, at(-4.4, 4.0, 2.74) @ turn("Z", 12), 0.05)
    s.box((4.0, 1.5, 0.42), "oak", WOOD, at(-0.6, 3.55, 0.30), 0.06)
    s.box((3.9, 1.42, 0.34), "white", CLOTH, at(-0.6, 3.55, 0.62), 0.14, 3)
    s.box((2.7, 1.52, 0.26), "lilac", CLOTH, at(-1.2, 3.50, 0.76), 0.12, 3)
    s.box((0.55, 1.52, 0.30), "cream", CLOTH, at(0.15, 3.50, 0.78), 0.13, 3)
    s.box((0.85, 1.0, 0.32), "sun", CLOTH, at(0.95, 3.55, 0.94) @ turn("Y", -16), 0.14, 3)
    for x in (-2.65, 1.45):
        s.box((0.14, 1.55, 1.25 if x > 0 else 0.95), "oak2", WOOD, at(x, 3.55, 0.6 if x > 0 else 0.48), 0.06)
        for y in (2.85, 4.25):
            s.ball(0.11, "coral", MATTE, at(x, y, 1.3 if x > 0 else 1.02), 10, 8)
    # window: the sun comes in from the front, so this one shows the sky
    s.box((2.5, 0.12, 2.0), "white", MATTE, at(-0.6, 4.33, 2.75), 0.04, 1)
    s.box((2.24, 0.10, 1.76), "blue", 14, at(-0.6, 4.29, 2.75), 0.0)
    s.box((0.07, 0.14, 1.76), "white", MATTE, at(-0.6, 4.25, 2.75), 0.01, 1)
    s.box((2.24, 0.14, 0.07), "white", MATTE, at(-0.6, 4.25, 2.85), 0.01, 1)
    for k in (-1, 1):
        for i in range(6):
            X = -0.6 + k * (1.45 - i * 0.10)
            s.tube([(X, 4.18, 3.95), (X + k * 0.02, 4.14, 2.9), (X + k * 0.12, 4.18, 1.65)], 0.075, "sun" if i % 2 else "cream", CLOTH, 7)
    s.tube([(-2.4, 4.16, 3.98), (1.2, 4.16, 3.98)], 0.035, "oak2", WOOD, 7)
    for x, z, w, h, c in ((2.35, 2.9, 0.75, 0.95, "coral"), (3.2, 2.45, 0.6, 0.6, "mint")):
        s.box((w + 0.14, 0.08, h + 0.14), "oak", WOOD, at(x, 4.33, z), 0.03, 1)
        s.box((w, 0.06, h), "cream", MATTE, at(x, 4.29, z), 0.0)
        s.ball(0.22, c, MATTE, at(x, 4.27, z - 0.05), 14, 8, (1, 0.12, 1.1))
        for e in (-1, 1):
            s.ball(0.09, c, MATTE, at(x + e * 0.15, 4.265, z + 0.2), 10, 6, (1, 0.12, 1))
    # a tent of blankets over two chairs
    for y0, y1, c in ((-1.3, 0.3, "coral"), (0.3, 1.9, "cream")):
        rows, faces, n, m = [], [], 14, 8
        for j in range(m + 1):
            for i in range(n + 1):
                u, v = i / n, j / m
                y = y0 + (y1 - y0) * v
                sag = -0.22 * math.sin(math.pi * ((y + 1.3) / 3.2)) ** 2
                x = 4.4 + 3.1 * u
                z = 0.10 + 2.35 * min(1, u * 2.1) ** 0.7 + sag * min(1, u * 2) + 0.05 * math.sin(y * 9 + u * 3) * (1 - u * 0.6)
                rows.append((x, y + 0.8, z))
        for j in range(m):
            for i in range(n):
                faces.append((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i))
        s.add(rows, faces, c, CLOTH)
    for i in range(14):
        s.ball(0.06, "paper", GLOW, at(4.0 + i * 0.27, 4.20, 3.55 - 0.45 * math.sin(math.pi * i / 13)), 7, 6)
    s.tube([(4.0 + i * 0.27, 4.22, 3.60 - 0.45 * math.sin(math.pi * i / 13)) for i in range(14)], 0.012, "green2", MATTE, 5)
    # toys that nobody hides behind, near the walls
    s.lathe([(0.001, 0), (0.5, 0), (0.62, 0.7), (0.66, 0.76), (0.56, 0.78), (0.001, 0.70)], "straw", CLOTH, at(3.4, 3.7, 0), 20)
    for k, c in enumerate(("coral", "blue", "sun", "mint")):
        s.ball(0.24, c, MATTE, at(3.4 + 0.27 * math.cos(k * 1.6), 3.7 + 0.24 * math.sin(k * 1.6), 0.88), 12, 9)
    for k in range(5):
        s.box((0.55, 0.34, 0.30), ("coral", "blue", "sun", "mint", "lilac")[k], WOOD, at(-6.2 + k * 0.58, -4.05, 0.17), 0.05, 1)
        s.ball(0.10, "ink", METAL, at(-6.35 + k * 0.58, -4.23, 0.08), 8, 6, (1, 0.4, 1))
        s.ball(0.10, "ink", METAL, at(-6.05 + k * 0.58, -4.23, 0.08), 8, 6, (1, 0.4, 1))
    s.box((0.22, 0.24, 0.30), "coral", WOOD, at(-6.25, -4.05, 0.45), 0.04, 1)

    # ---- cover that can be moved. Each lies round its own middle.
    c = new("cushion", 0.5)
    c.box((0.66, 1.86, 1.42), "coral", CLOTH, at(0, 0, 0.76), 0.26, 4)
    for z in (0.12, 1.40):
        c.tube([(0.02, -0.82, z), (0.02, 0.82, z)], 0.045, "cream", CLOTH, 6)
    c.ball(0.08, "sun", CLOTH, at(-0.33, 0, 0.76), 10, 7, (0.6, 1, 1))
    b = new("box", 0.6)
    b.box((1.36, 1.36, 1.30), "card", MATTE, at(0, 0, 0.66), 0.03, 1)
    b.box((1.38, 0.16, 1.31), "straw", MATTE, at(0, 0, 0.665), 0.01, 1)
    for x, a in ((-0.82, 28), (0.82, -28)):
        b.box((0.55, 1.30, 0.035), "card2", MATTE, at(x, 0, 1.42) @ turn("Y", a), 0.01, 1)
    b.box((0.02, 0.42, 0.42), "card2", MATTE, at(-0.69, -0.32, 0.62), 0.0)
    k = new("books", 0.45)
    z, rng = 0.0, random.Random(5)
    for i, col in enumerate(("blue", "sun", "coral", "mint", "lilac")):
        h = (0.17, 0.13, 0.18, 0.12, 0.15)[i]
        m = at(rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), z + h / 2) @ turn("Z", rng.uniform(-9, 9))
        k.box((0.84 - 0.05 * i, 1.42 - 0.08 * i, h), col, MATTE, m, 0.02, 1)
        k.box((0.80 - 0.05 * i, 1.38 - 0.08 * i, h * 0.72), "white", MATTE, m @ at(0.04, -0.03, 0), 0.005, 1)
        z += h
    k = new("blocks", 0.45)
    letters = ("coral", "blue", "sun", "mint", "pink")
    for i, (y, z, a) in enumerate(((-0.55, 0.22, 6), (0.0, 0.22, -4), (0.56, 0.22, 9), (-0.28, 0.64, -8), (0.30, 0.64, 4))):
        k.box((0.50, 0.50, 0.42), letters[i], WOOD, at(0, y, z) @ turn("Z", a), 0.05)
        for d in (-1, 1):
            k.box((0.02, 0.32, 0.26), "white", MATTE, at(0, y, z) @ turn("Z", a) @ at(d * 0.25, 0, 0), 0.0)
    k = new("pouf", 0.5)
    k.lathe([(0.001, 0), (0.55, 0.02), (0.66, 0.16), (0.68, 0.36), (0.62, 0.58), (0.42, 0.69), (0.10, 0.70), (0.001, 0.68)], "mint", CLOTH, steps=28)
    for i in range(10):
        a = i * TAU / 10
        k.tube([(0.10 * math.cos(a), 0.10 * math.sin(a), 0.705), (0.45 * math.cos(a), 0.45 * math.sin(a), 0.685), (0.665 * math.cos(a), 0.665 * math.sin(a), 0.50), (0.69 * math.cos(a), 0.69 * math.sin(a), 0.30), (0.57 * math.cos(a), 0.57 * math.sin(a), 0.04)], 0.022, "cream", CLOTH, 5)
    k.ball(0.09, "sun", CLOTH, at(0, 0, 0.70), 10, 7, (1, 1, 0.5))

    # ---- the rabbit, with a colander for a helmet and a towel for a cape
    r = new("rabbit", 0.35)
    r.lathe([(0.001, 0.20), (0.19, 0.21), (0.28, 0.33), (0.27, 0.50), (0.20, 0.68), (0.13, 0.78)], "bunny", CLOTH, scaled(1, 0.9, 1), 20)
    r.ball(0.17, "white", CLOTH, at(0, 0.12, 0.46), 14, 10, (1, 0.85, 1.2))
    r.ball(0.255, "bunny", CLOTH, at(0, 0.02, 0.96), 20, 14, (1.05, 0.95, 0.95))
    r.ball(0.11, "white", CLOTH, at(0, 0.22, 0.89), 12, 9, (1.3, 0.8, 0.8))
    r.ball(0.035, "inner", CLOTH, at(0, 0.315, 0.93), 8, 6, (1.4, 0.8, 0.9))
    for e in (-1, 1):
        r.ball(0.036, "ink", METAL, at(e * 0.105, 0.235, 1.0), 9, 7, (1, 0.7, 1.35))
        r.ball(0.05, "inner", CLOTH, at(e * 0.175, 0.185, 0.90), 9, 7, (1, 0.5, 0.8))
        line = bezier((e * 0.10, -0.02, 1.16), (e * 0.13, -0.05, 1.38), (e * 0.19, -0.07, 1.55), (e * 0.25, -0.10, 1.70), 8)
        r.tube(line, lambda u: 0.055 + 0.035 * math.sin(math.pi * min(1, u * 0.9 + 0.1)), "bunny", CLOTH, 10)
        r.tube([p + Vector((0, 0.055, 0)) for p in line[2:8]], lambda u: 0.030 + 0.018 * math.sin(math.pi * u), "inner", CLOTH, 8)
    r.lathe([(0.29, 1.035), (0.305, 1.05), (0.285, 1.09), (0.235, 1.19), (0.14, 1.265), (0.001, 1.29)], "metal", METAL, steps=24)
    r.lathe([(0.36, 1.03), (0.36, 1.045), (0.28, 1.06), (0.28, 1.04)], "metal", METAL, steps=24)
    for i in range(12):
        a = i * TAU / 12
        r.ball(0.020, "ink", MATTE, at(0.262 * math.cos(a), 0.262 * math.sin(a), 1.14), 6, 5)
    cape, faces = [], []
    for j in range(7):
        for i in range(9):
            u, v = i / 8 - 0.5, j / 6
            cape.append((u * (0.34 + 0.62 * v), -0.20 - 0.24 * v - 0.05 * math.cos(u * 9), 0.80 - 0.62 * v))
    for j in range(6):
        for i in range(8):
            faces.append((j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i))
    r.add(cape, faces, "red", CLOTH, extra=[0.10 * (j / 6) ** 1.5 for j in range(7) for _ in range(9)])
    r.lathe([(0.13, 0.76), (0.18, 0.775), (0.17, 0.82), (0.12, 0.825)], "red", CLOTH, steps=16)
    a = new("paw", 0.3, joint=(0.20, 0, 0.66))
    a.tube(bezier((0.18, 0, 0.68), (0.28, 0.02, 0.62), (0.31, 0.08, 0.52), (0.28, 0.15, 0.44), 6), lambda u: 0.066 - 0.008 * u, "bunny", CLOTH, 9)
    a.ball(0.075, "white", CLOTH, at(0.275, 0.17, 0.425), 10, 8)
    f = new("foot", 0.3, joint=(0.13, 0, 0.26))
    f.tube([(0.13, 0, 0.30), (0.135, 0, 0.10)], 0.09, "bunny", CLOTH, 9)
    f.ball(0.10, "white", CLOTH, at(0.135, 0.09, 0.065), 11, 8, (0.9, 1.85, 0.65))

    # ---- a bear. Its fur takes the color given to the copy.
    r = new("bear", 0.35)
    r.lathe([(0.001, 0.18), (0.24, 0.19), (0.37, 0.34), (0.38, 0.54), (0.29, 0.76), (0.17, 0.88)], "bear", COAT, scaled(1, 0.9, 1), 20)
    r.ball(0.25, "snout", CLOTH, at(0, 0.15, 0.50), 16, 11, (1, 0.85, 1.15))
    r.ball(0.29, "bear", COAT, at(0, 0.02, 1.08), 20, 14, (1.10, 0.95, 0.95))
    r.ball(0.125, "snout", CLOTH, at(0, 0.25, 1.01), 14, 10, (1.2, 0.9, 0.85))
    r.ball(0.048, "ink", METAL, at(0, 0.355, 1.055), 9, 7, (1.3, 0.8, 0.9))
    for e in (-1, 1):
        r.ball(0.034, "ink", METAL, at(e * 0.115, 0.265, 1.135), 8, 6)
        r.ball(0.105, "bear", COAT, at(e * 0.235, 0.0, 1.30), 12, 9, (1, 0.6, 1))
        r.ball(0.065, "snout", CLOTH, at(e * 0.235, 0.045, 1.30), 10, 7, (1, 0.5, 1))
    # a folded paper hat
    r.add([(x, y + d, z) for d in (-0.17, 0.17) for x, y, z in ((-0.33, 0, 1.27), (0.33, 0, 1.27))] + [(-0.02, 0, 1.70), (0.02, 0, 1.70)], [(0, 1, 5, 4), (3, 2, 4, 5), (2, 0, 4), (1, 3, 5)], "sun", MATTE)
    r.add([(x, y + d, z) for d in (-0.19, 0.19) for x, y, z in ((-0.36, 0, 1.25), (0.36, 0, 1.25), (0.33, 0, 1.38), (-0.33, 0, 1.38))], [(0, 1, 2, 3), (5, 4, 7, 6)], "cream", MATTE)
    a = new("bearpaw", 0.3, joint=(0.28, 0, 0.74))
    a.tube(bezier((0.25, 0, 0.76), (0.37, 0.02, 0.70), (0.41, 0.09, 0.58), (0.36, 0.18, 0.48), 6), lambda u: 0.092 - 0.008 * u, "bear", COAT, 9)
    a.ball(0.10, "snout", CLOTH, at(0.355, 0.20, 0.465), 10, 8)
    f = new("bearfoot", 0.3, joint=(0.17, 0, 0.26))
    f.tube([(0.17, 0, 0.30), (0.18, 0, 0.10)], 0.12, "bear", COAT, 9)
    f.ball(0.125, "snout", CLOTH, at(0.18, 0.08, 0.08), 11, 8, (0.95, 1.45, 0.68))
    p = new("pillow", 0.3, False)
    p.box((0.46, 0.34, 0.15), "white", COAT, None, 0.07, 3)
    return parts


def town():
    """A town of white plaster, 64 by 40 m. What can be moved is wood. x runs from one camp to the other, y away from the camera."""
    parts = []

    def new(name, distance=3.0, floor=True, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    C.update(plaster="#f4f1ea", plaster2="#ece8df", shade="#cfcac0", glass="#a9a8a6", beech="#d9a566", beech2="#b98246", coral="#ff5a4e", teal="#2fb8a0", white="#ffffff", linen="#f3e6cf", rope="#8a5f38")
    half = [(-18, -7.4, 5.4, 3.0), (-17.6, 7.2, 5.0, 3.2), (-4.2, -8.8, 3.6, 3.4), (-6.8, 8.4, 3.0, 3.0), (-27.5, -14.6, 4.5, 5.4), (-14, -18.8, 9, 1.2), (6, -18.8, 11, 1.2), (-9.6, -4.1, 1.1, 1.3), (-9.6, 4.1, 1.1, 1.3)]
    s = new("town", 3.4, False)
    rng = random.Random(12)

    def windows(x, y, z, w, side, n, tall=0.75):
        for k in range(n):
            u = (k + 0.5) / n - 0.5
            p = at(x + u * w, y, z) if side == "y" else at(x, y + u * w, z)
            size = (0.52, 0.16, tall) if side == "y" else (0.16, 0.52, tall)
            s.box(size, "glass", MATTE, p, 0.0)
            sill = (0.72, 0.26, 0.10) if side == "y" else (0.26, 0.72, 0.10)
            s.box(sill, "plaster", MATTE, p @ at(0, 0, -tall / 2 - 0.05), 0.02, 1)

    def gable(x, y, z, hx, hy, rise):
        long = hx >= hy
        a, b = (hx, hy) if long else (hy, hx)
        m = at(x, y, z) @ (turn("Z", 0) if long else turn("Z", 90))
        s.add([(-a, -b - 0.2, 0), (a, -b - 0.2, 0), (a, b + 0.2, 0), (-a, b + 0.2, 0), (-a, 0, rise), (a, 0, rise)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], "plaster2", MATTE, m)
        n = int(a * 2 / 0.55)
        for k in range(n + 1):
            X = -a + 2 * a * k / n
            for q in (-1, 1):
                s.tube([(X, q * (b + 0.24), 0.05), (X, 0, rise + 0.05)], 0.06, "plaster", MATTE, 4, m)
        s.tube([(-a, 0, rise + 0.05), (a, 0, rise + 0.05)], 0.12, "plaster", MATTE, 6, m)

    def house(x, y, hx, hy, h, roof):
        s.box((hx * 2, hy * 2, h), "plaster", MATTE, at(x, y, h / 2), 0.06, 1)
        s.box((hx * 2 + 0.24, hy * 2 + 0.24, 0.18), "plaster", MATTE, at(x, y, h), 0.04, 1)
        s.box((hx * 2 + 0.16, hy * 2 + 0.16, 0.40), "plaster2", MATTE, at(x, y, 0.20), 0.04, 1)
        for level in range(max(1, int(h / 1.7))):
            z = 1.15 + level * 1.6
            if z + 0.5 < h:
                for side in (-1, 1):
                    windows(x, y + side * hy, z, hx * 2 - 0.5, "y", max(1, int(hx * 2 / 1.5)))
                    windows(x + side * hx, y, z, hy * 2 - 0.5, "x", max(1, int(hy * 2 / 1.5)))
        if roof == "gable":
            gable(x, y, h + 0.08, hx, hy, min(hx, hy) * 0.62)
        elif roof == "flat":
            for sx, sy, w, d in ((0, 1, hx * 2, 0.2), (0, -1, hx * 2, 0.2), (1, 0, 0.2, hy * 2), (-1, 0, 0.2, hy * 2)):
                s.box((w + 0.1, d + 0.1, 0.45), "plaster", MATTE, at(x + sx * (hx - 0.05), y + sy * (hy - 0.05), h + 0.28), 0.04, 1)
            if min(hx, hy) > 1.5:
                s.box((1.2, 1.0, 0.9), "plaster2", MATTE, at(x - hx * 0.4, y + hy * 0.2, h + 0.45), 0.05, 1)
                s.lathe([(0.45, 0), (0.45, 0.7), (0.001, 0.95)], "plaster", MATTE, at(x + hx * 0.45, y - hy * 0.15, h + 0.08), 14)
        elif roof == "dome":
            r = min(hx, hy) * 0.78
            s.lathe([(r * 1.08, 0), (r * 1.08, 0.5), (r, 0.55)] + [(r * math.cos(k * math.pi / 16), 0.55 + r * 0.95 * math.sin(k * math.pi / 16)) for k in range(1, 8)] + [(0.10, 0.6 + r * 0.95), (0.10, 1.2 + r * 0.95), (0.001, 1.25 + r * 0.95)], "plaster", MATTE, at(x, y, h + 0.05), 28)
        elif roof == "tower":
            s.box((min(hx, hy) * 2 + 0.4, min(hx, hy) * 2 + 0.4, 0.25), "plaster", MATTE, at(x, y, h + 0.1), 0.05, 1)
            s.lathe([(min(hx, hy) * 1.25, 0), (0.001, 2.0)], "plaster2", MATTE, at(x, y, h + 0.2) @ turn("Z", 45), 4)

    for x, z, hx, hz in half:
        for q in (1, -1):
            X, Y = x * q, -z * q
            if hx < 1.2:
                house(X, Y, hx - 0.05, hz - 0.05, 4.6, "tower")
            elif hz < 1.5:   # low rows along the edge
                n, w = max(2, round(hx * 2 / 4.6)), hx * 2
                for k in range(n):
                    front = Y < 0
                    house(X - hx + w * (k + 0.5) / n, Y, w / n / 2 - 0.03, hz - 0.05, (1.5 if front else 3.4) + 0.5 * ((k * 7) % 3) / 2, "flat" if (k + (q > 0)) % 2 or front else "gable")
            elif hx > 4.6 and hz < 3.5:   # three houses that share walls
                cut = [0, 0.36 + 0.06 * q, 0.70, 1]
                for k in range(3):
                    a, b = X - hx + 2 * hx * cut[k], X - hx + 2 * hx * cut[k + 1]
                    house((a + b) / 2, Y, (b - a) / 2 - 0.02, hz - (0.0 if k != 1 else 0.25), (3.2, 2.5, 3.7)[(k + (q > 0)) % 3], ("gable", "flat", "gable")[k])
            elif hz > 5:
                house(X, Y + 2.6, hx, hz - 2.7, 3.0, "gable")
                house(X, Y - 2.8, hx, hz - 2.9, 2.4, "dome" if q > 0 else "flat")
            else:
                house(X, Y, hx, hz, 2.9 if q > 0 else 2.6, "dome" if hz > 3.2 else "gable")
    # arches over the two gates in the middle, on the towers beside them
    for x in (-9.6, 9.6):
        for k in range(11):
            a = math.pi * (k + 0.5) / 11
            s.box((1.5, 0.92, 0.62), "plaster" if k % 2 else "plaster2", MATTE, at(x, -2.75 * math.cos(a), 2.5 + 1.25 * math.sin(a)) @ turn("X", math.degrees(math.atan2(1.25 * math.cos(a), 2.75 * math.sin(a)))), 0.04, 1)
    # the well
    s.lathe([(1.5, 0), (1.5, 0.55), (1.62, 0.60), (1.62, 0.72), (1.30, 0.72), (1.30, 0.35), (0.35, 0.35), (0.25, 1.5), (0.75, 1.75), (0.80, 1.85), (0.30, 1.85), (0.16, 2.5), (0.001, 2.6)], "plaster", MATTE, steps=30)
    # stalls for the market, and one big tree
    for k in range(4):
        x = -1.2 + k * 2.2
        s.box((1.7, 0.9, 0.7), "plaster2", MATTE, at(x, 17.0, 0.35), 0.04, 1)
        for e in (-0.75, 0.75):
            s.tube([(x + e, 16.5, 0), (x + e, 16.5, 1.7)], 0.05, "plaster", MATTE, 5)
        for j in range(6):
            s.box((0.30, 1.5, 0.05), "plaster" if j % 2 else "shade", MATTE, at(x - 0.75 + j * 0.30, 16.8, 1.85) @ turn("X", 16), 0.0)
    s.tube(bezier((2.6, -15.6, 0), (2.5, -15.6, 1.0), (2.8, -15.6, 1.8), (2.6, -15.6, 2.8), 6), lambda u: 0.42 - 0.16 * u, "plaster2", MATTE, 9)
    for dx, dy, z, r in ((0, 0, 3.6, 1.35), (-1.1, 0.2, 3.0, 0.95), (1.1, 0.0, 3.1, 1.0), (0.1, 0.6, 4.4, 0.95)):
        s.mesh(worn_ball(r, int(z * 10)), "plaster", MATTE, at(2.6 + dx, -15.5 + dy, z))
    spots = [(-30, 6), (-29.5, 12), (-25, 15.6), (-22, 17.4), (-30.3, 17.2), (30, -6.6), (29.5, -12), (25, -15.6), (22.4, -17.6), (30.4, -17.2), (-30.2, -5.6), (30.2, 5.4), (-23.5, 11.8), (23.5, -11.8), (-19.5, 17.4)]
    for k, (x, z) in enumerate(spots):   # small trees; one can run past them
        r = 0.75 + 0.25 * rng.random()
        s.tube([(x, -z, 0), (x, -z, 1.0)], 0.10, "plaster2", MATTE, 6)
        s.mesh(worn_ball(r, k), "plaster", MATTE, at(x, -z, 1.0 + r * 0.8))
    b = new("board", 3.0, False)   # the board the model stands on
    b.box((66.4, 42.4, 1.2), "beech", WOOD, at(0, 0, -0.66), 0.12, 2)

    g = new("gate", 0.8)   # 1 m wide and long, stretched to fit
    g.box((1.0, 0.36, 2.1), "beech", WOOD, at(0, 0, 1.05), 0.04, 1)
    for z in (0.45, 1.65):
        g.box((1.01, 0.52, 0.22), "beech2", WOOD, at(0, 0, z), 0.03, 1)
    k = new("crate", 0.8)
    k.box((2.0, 2.0, 1.9), "beech", WOOD, at(0, 0, 0.96), 0.05, 1)
    for x in (-1, 1):
        for y in (-1, 1):
            k.box((0.26, 0.26, 2.02), "beech2", WOOD, at(x * 0.93, y * 0.93, 1.01), 0.03, 1)
    for z in (0.12, 1.88):
        for a in (0, 90):
            for e in (-0.95, 0.95):
                k.box((2.0, 0.22, 0.24), "beech2", WOOD, turn("Z", a) @ at(0, e, z), 0.03, 1)
    t = new("camp", 1.2)   # a tent and a flag; the cloth takes the color of the team
    for q in (-1, 1):
        t.add([(-1.7, 0, 2.2), (1.7, 0, 2.2), (1.7, q * 1.7, 0.02), (-1.7, q * 1.7, 0.02)], [(0, 1, 2, 3) if q < 0 else (3, 2, 1, 0)], "white", COAT)
        t.tube([(-1.75, q * 1.75, 0), (-1.75, -q * 0.12, 2.35)], 0.07, "beech2", WOOD, 6)
        t.tube([(1.75, q * 1.75, 0), (1.75, -q * 0.12, 2.35)], 0.07, "beech2", WOOD, 6)
    t.add([(-1.65, -1.6, 0.02), (-1.65, 1.6, 0.02), (-1.65, 0, 2.1)], [(0, 1, 2)], "linen", CLOTH)
    t.tube([(-1.9, 0, 2.2), (1.9, 0, 2.2)], 0.08, "beech2", WOOD, 6)
    t.tube([(0, 0, 2.2), (0, 0, 6.2)], 0.09, "beech", WOOD, 7)
    t.ball(0.18, "beech2", WOOD, at(0, 0, 6.25), 10, 7)
    rows = [(0.05 + 2.6 * i / 8, 0, 6.0 - 1.5 * j / 4 + (0.0)) for j in range(5) for i in range(9)]
    t.add(rows, [(j * 9 + i, j * 9 + i + 1, (j + 1) * 9 + i + 1, (j + 1) * 9 + i) for j in range(4) for i in range(8)], "white", COAT, extra=[0.32 * (i / 8) ** 1.3 for j in range(5) for i in range(9)])
    m = new("man", 0.7)   # a pawn from a board game
    m.lathe([(0.001, 0), (0.62, 0), (0.66, 0.10), (0.62, 0.22), (0.50, 0.32), (0.30, 0.62), (0.22, 1.10), (0.24, 1.30), (0.40, 1.38), (0.40, 1.46), (0.24, 1.52)], "white", COAT, steps=24)
    m.ball(0.42, "white", COAT, at(0, 0, 1.86), 20, 14)
    return parts


def melted(part, shapes, voxel, faces, color="white", kind=COAT, matrix=None):
    """Joins the shapes of another part into one smooth skin and adds it."""
    me = bpy.data.meshes.new("melt")
    me.from_pydata([v[:] for v in shapes.v], [], shapes.f)
    ob = bpy.data.objects.new("melt", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.modifiers.new("r", "REMESH").voxel_size = voxel
    m = ob.modifiers.new("s", "SMOOTH")
    m.factor, m.iterations = 0.5, 6
    now = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    ob.modifiers.new("d", "DECIMATE").ratio = min(1, faces / max(1, len(now.polygons) * 2))
    done = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    part.add([v.co[:] for v in done.vertices], [list(f.vertices) for f in done.polygons], color, kind, matrix)
    bpy.data.objects.remove(ob)


def parlor():
    """A room at night, seen from its door. x to the right, the wall with the window at y = 2.4, the door at the front. What can change is a part of its own."""
    parts = []

    def new(name, distance=0.7, floor=False, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    C.update(wall="#2f6a5c", oak="#8a5232", oak2="#6a3c26", floorw="#a8703f", trim="#d9cba8", rug="#b8402f", rug2="#e8b45a", cloth="#f1e6d2", cloth2="#d8583f", velvet="#a83244", brass="#d9a441", cream="#f3ead8", blue="#2d5fa8", porcelain="#f4f2ec", leaf="#5a9a55",
             bloom="#ff7a5c", bloom2="#ffc04a", bird="#ffd23a", bird2="#ff9a2e", ink="#2a2a33", green="#3f7a52", navy="#29406e", plum="#6a3a6e", mustard="#dba23a", paper="#fff6df", radio="#7a4526", cardboard="#b98a58", white="#ffffff", pot="#c8653e")
    BACK, L, R, FRONT, H = 2.4, -3.9, 3.9, -2.8, 3.7
    s = new("room", 1.2)
    wx, w0, w1, wz0, wz1 = -2.3, -2.95, -1.65, 0.95, 2.55   # the window
    sheet(s, (L, BACK, 0), (1, 0, 0), (0, 0, 1), (R - L, H), "wall", PAPER, 0.16, [(w0 - L, wz0, w1 - L, wz1)])
    sheet(s, (L, FRONT, 0), (0, 1, 0), (0, 0, 1), (BACK - FRONT, H), "wall", PAPER, 0.2)
    sheet(s, (R, BACK, 0), (0, -1, 0), (0, 0, 1), (BACK - FRONT, H), "wall", PAPER, 0.2)
    sheet(s, (L, FRONT, 0), (1, 0, 0), (0, 1, 0), (R - L, BACK - FRONT), "floorw", WOOD, 0.10)
    for a, b, y0 in ((L, w0 - 0.02, 0), (w0 - 0.02, w1 + 0.02, 0), (w1 + 0.02, R, 0)):   # panels under the paper
        n = max(1, round((b - a) / 0.55))
        for k in range(n):
            x = a + (b - a) * (k + 0.5) / n
            s.box(((b - a) / n - 0.06, 0.05, 0.62), "oak", WOOD, at(x, BACK - 0.02, 0.45), 0.02, 1)
    s.box((R - L, 0.07, 0.10), "oak2", WOOD, at(0, BACK - 0.03, 0.82), 0.02, 1)
    s.box((R - L, 0.08, 0.13), "oak2", WOOD, at(0, BACK - 0.03, 0.065), 0.02, 1)
    for x in (L, R):
        s.box((0.08, BACK - FRONT, 0.13), "oak2", WOOD, at(x, (BACK + FRONT) / 2, 0.065), 0.02, 1)
        s.box((0.07, BACK - FRONT, 0.10), "oak2", WOOD, at(x, (BACK + FRONT) / 2, 0.82), 0.02, 1)
    # window frame and sill
    for x in (w0, w1):
        s.box((0.12, 0.16, wz1 - wz0 + 0.2), "trim", MATTE, at(x, BACK - 0.02, (wz0 + wz1) / 2), 0.02, 1)
    s.box((w1 - w0 + 0.24, 0.16, 0.12), "trim", MATTE, at(wx, BACK - 0.02, wz1), 0.02, 1)
    s.box((w1 - w0 + 0.36, 0.34, 0.07), "trim", MATTE, at(wx, BACK - 0.10, wz0), 0.02, 1)
    s.tube([(w0 - 0.35, BACK - 0.20, wz1 + 0.22), (w1 + 0.35, BACK - 0.20, wz1 + 0.22)], 0.028, "brass", METAL, 8)
    for x in (w0 - 0.35, w1 + 0.35):
        s.ball(0.055, "brass", METAL, at(x, BACK - 0.20, wz1 + 0.22), 10, 8)
    # rug
    s.lathe([(1.45, 0.0), (1.45, 0.012), (1.32, 0.014)], "rug2", CLOTH, at(0.55, 0.15, 0), 48)
    s.lathe([(1.32, 0.014), (1.05, 0.016), (1.02, 0.016)], "rug", CLOTH, at(0.55, 0.15, 0), 48)
    s.lathe([(1.02, 0.016), (0.92, 0.016)], "rug2", CLOTH, at(0.55, 0.15, 0), 48)
    s.lathe([(0.92, 0.016), (0.5, 0.017), (0.001, 0.017)], "rug", CLOTH, at(0.55, 0.15, 0), 48)
    # round table with a cloth
    s.lathe([(0.30, 0), (0.30, 0.05), (0.07, 0.10), (0.06, 0.40), (0.10, 0.66), (0.60, 0.70)], "oak2", WOOD, at(0.55, 0.15, 0), 20)
    n = 64
    rows = [(0.001, 0.755, 0), (0.35, 0.755, 0), (0.62, 0.755, 0), (0.685, 0.745, 0.0), (0.70, 0.70, 0.12), (0.71, 0.60, 0.5), (0.72, 0.50, 0.8), (0.725, 0.45, 1)]
    verts = [((r + 0.028 * f * math.cos(k / n * TAU * 14)) * math.cos(k / n * TAU), (r + 0.028 * f * math.cos(k / n * TAU * 14)) * math.sin(k / n * TAU), z) for r, z, f in rows for k in range(n)]
    for j in range(len(rows) - 1):
        s.add(verts[j * n:(j + 2) * n], [(k + n, (k + 1) % n + n, (k + 1) % n, k) for k in range(n)], "cloth2" if j == len(rows) - 2 else "cloth", CLOTH, at(0.55, 0.15, 0))
    # plate and cup
    s.lathe([(0.001, 0), (0.09, 0.004), (0.14, 0.018), (0.142, 0.022), (0.09, 0.010), (0.001, 0.007)], "porcelain", MATTE, at(0.82, -0.12, 0.756), 24)
    s.lathe([(0.03, 0), (0.05, 0.03), (0.052, 0.075), (0.046, 0.075), (0.042, 0.03), (0.001, 0.02)], "blue", MATTE, at(0.95, 0.24, 0.756), 18)
    # cabinet under the cage
    s.box((0.72, 0.52, 0.56), "oak", WOOD, at(1.85, 0.65, 0.32), 0.02, 1)
    s.box((0.80, 0.60, 0.05), "oak2", WOOD, at(1.85, 0.65, 0.625), 0.02, 1)
    for k in (-1, 1):
        s.box((0.31, 0.03, 0.42), "oak2", WOOD, at(1.85 + k * 0.17, 0.385, 0.33), 0.015, 1)
        s.ball(0.02, "brass", METAL, at(1.85 + k * 0.04, 0.36, 0.33), 8, 6)
        for y in (0.45, 0.85):
            s.box((0.06, 0.06, 0.08), "oak2", WOOD, at(1.85 + k * 0.30, y, 0.04), 0.01, 1)
    # bookcase
    s.box((1.10, 0.40, 2.30), "oak2", WOOD, at(3.20, 2.16, 1.15), 0.02, 1)
    rng = random.Random(8)
    for j in range(5):
        z = 0.18 + j * 0.43
        s.box((0.98, 0.05, 0.38), "ink", MATTE, at(3.20, 1.955, z + 0.19), 0.0)
        s.box((1.04, 0.10, 0.04), "oak", WOOD, at(3.20, 1.93, z), 0.01, 1)
        x = 2.74
        while x < 3.60:
            w, h = rng.uniform(0.035, 0.075), rng.uniform(0.22, 0.33)
            if rng.random() < 0.9:
                s.box((w * 0.92, 0.10, h), rng.choice(("velvet", "blue", "green", "mustard", "cream", "plum", "navy", "pot")), CLOTH, at(x + w / 2, 1.92, z + 0.02 + h / 2) @ turn("Y", rng.choice((0, 0, 0, 7))), 0.008, 1)
            x += w
    # radio on a side table under the left wall
    s.box((0.55, 0.42, 0.05), "oak2", WOOD, at(-3.50, 0.55, 0.62), 0.02, 1)
    for dx in (-0.22, 0.22):
        for dy in (-0.15, 0.15):
            s.box((0.05, 0.05, 0.60), "oak2", WOOD, at(-3.50 + dx, 0.55 + dy, 0.30), 0.01, 1)
    s.box((0.30, 0.44, 0.34), "radio", WOOD, at(-3.52, 0.55, 0.82), 0.06, 3)
    s.box((0.02, 0.32, 0.16), "mustard", CLOTH, at(-3.365, 0.55, 0.87), 0.01, 1)
    for dy in (-0.10, 0.10):
        s.ball(0.03, "brass", METAL, at(-3.36, 0.55 + dy, 0.73), 10, 8)
    # pictures and a clock
    for x, z, w, h, c in ((-0.55, 2.02, 0.62, 0.78, "navy"), (0.42, 2.22, 0.50, 0.42, "mustard"), (2.02, 2.10, 0.70, 0.52, "plum")):
        s.box((w + 0.12, 0.05, h + 0.12), "brass", METAL, at(x, BACK - 0.03, z), 0.02, 1)
        s.box((w, 0.05, h), c, MATTE, at(x, BACK - 0.045, z), 0.0)
    s.lathe([(0.001, 0), (0.15, 0.0), (0.17, 0.02)], "cream", MATTE, at(-0.55, BACK - 0.075, 2.08) @ turn("X", 90), 20)   # a face in the first
    s.lathe([(0.001, 0), (0.24, 0.0), (0.25, 0.02)], "bird2", MATTE, at(-0.55, BACK - 0.072, 1.72) @ turn("X", 90), 20)
    s.ball(0.07, "cream", MATTE, at(0.50, BACK - 0.075, 2.28), 14, 8, (1, 0.1, 1))
    for k in range(3):   # hills in the third
        s.ball(0.15, ("green", "leaf", "navy")[k], MATTE, at(1.84 + k * 0.17, BACK - 0.075, 1.94), 16, 8, (1, 0.06, 0.8 - 0.15 * k))
    s.lathe([(0.001, 0.04), (0.16, 0.04), (0.165, 0.07), (0.20, 0.07), (0.21, 0.0)], "brass", METAL, at(0.42, BACK - 0.0, 1.62) @ turn("X", 90), 28)
    s.lathe([(0.001, 0.0), (0.16, 0.0)], "cream", MATTE, at(0.42, BACK - 0.05, 1.62) @ turn("X", 90), 28)
    s.box((0.012, 0.01, 0.12), "ink", MATTE, at(0.42, BACK - 0.06, 1.67), 0.0)
    s.box((0.08, 0.01, 0.012), "ink", MATTE, at(0.455, BACK - 0.06, 1.62), 0.0)
    # armchair in the right corner, plant in the left one
    s.box((0.95, 0.85, 0.32), "velvet", CLOTH, at(3.05, -0.55, 0.32), 0.08, 3)
    s.box((0.72, 0.66, 0.16), "velvet", CLOTH, at(2.98, -0.60, 0.52), 0.07, 3)
    s.box((0.26, 0.90, 0.95), "velvet", CLOTH, at(3.46, -0.55, 0.62) @ turn("Y", 8), 0.11, 3)
    for dy in (-0.42, 0.42):
        s.box((0.85, 0.20, 0.30), "velvet", CLOTH, at(3.05, -0.55 + dy, 0.60), 0.09, 3)
    s.lathe([(0.15, 0), (0.21, 0.30), (0.23, 0.32), (0.19, 0.32), (0.17, 0.27), (0.001, 0.26)], "pot", MATTE, at(-3.42, 1.85, 0), 22)
    for k in range(13):
        a, r = k * 2.4, 0.28 + 0.20 * rng.random()
        tip = (-3.42 + r * math.cos(a), 1.85 + min(0.42, r * math.sin(a)), 0.75 + 0.65 * rng.random())
        s.tube(bezier((-3.42, 1.85, 0.26), (-3.42 + 0.03 * math.cos(a), 1.85, 0.7), (-3.42 + r * 0.7 * math.cos(a), 1.85 + r * 0.5 * math.sin(a), tip[2] + 0.12), tip, 8), lambda u: 0.006 + 0.045 * math.sin(math.pi * u) ** 0.8, "leaf", MATTE, 6)
    # the cage, without its door: bars leave a gap toward the table
    cage = new("cage", 0.5)
    r, gap = 0.27, math.radians(212)
    cage.lathe([(0.001, 0), (r + 0.03, 0), (r + 0.03, 0.05), (r, 0.05), (r - 0.02, 0.02), (0.001, 0.02)], "brass", METAL, steps=30)
    for z in (0.22, 0.44):
        cage.tube([(r * math.cos(gap + 0.42 + t / 24 * (TAU - 0.84)), r * math.sin(gap + 0.42 + t / 24 * (TAU - 0.84)), z) for t in range(25)], 0.008, "brass", METAL, 5)
    for k in range(20):
        a = gap + (k + 0.5) / 20 * TAU
        low = 0.44 if abs((a - gap + math.pi) % TAU - math.pi) < 0.40 else 0.04
        cage.tube([(r * math.cos(a), r * math.sin(a), low), (r * math.cos(a), r * math.sin(a), 0.46)] + [(r * math.cos(a) * math.cos(t), r * math.sin(a) * math.cos(t), 0.46 + 0.22 * math.sin(t)) for t in (0.4, 0.8, 1.2, 1.5)], 0.0065, "brass", METAL, 5)
    cage.ball(0.025, "brass", METAL, at(0, 0, 0.69), 10, 8)
    cage.tube([(0.0 + 0.05 * math.cos(t), 0, 0.75 + 0.05 * math.sin(t)) for t in [k / 14 * TAU for k in range(15)]], 0.008, "brass", METAL, 6)
    cage.tube([(-0.2, 0.12, 0.20), (0.2, -0.12, 0.20)], 0.012, "oak", WOOD, 6)
    door = new("cagedoor", 0.3)   # hangs on its own origin, reaches along x
    w = 2 * r * math.sin(0.40)
    for x in (0, w):
        door.tube([(x, 0, 0.05), (x, 0, 0.44)], 0.009, "brass", METAL, 6)
    for z in (0.05, 0.24, 0.44):
        door.tube([(0, 0, z), (w, 0, z)], 0.008, "brass", METAL, 6)
    for k in (1, 2, 3):
        door.tube([(w * k / 4, 0, 0.05), (w * k / 4, 0, 0.44)], 0.0065, "brass", METAL, 5)
    b = new("bird", 0.2)   # sits on the perch
    b.ball(0.062, "bird", CLOTH, at(0, 0, 0.075) @ turn("Y", -28), 16, 12, (1.35, 0.95, 1.0))
    b.ball(0.044, "bird", CLOTH, at(0.062, 0, 0.145), 14, 10)
    b.lathe([(0.016, 0), (0.001, 0.035)], "bird2", MATTE, at(0.10, 0, 0.143) @ turn("Y", 96), 8)
    b.box((0.10, 0.03, 0.012), "bird2", CLOTH, at(-0.10, 0, 0.03) @ turn("Y", -28), 0.004, 1)
    for q in (-1, 1):
        b.ball(0.006, "ink", MATTE, at(0.086, q * 0.032, 0.158), 6, 5)
        b.ball(0.046, "bird2", CLOTH, at(-0.012, q * 0.045, 0.078) @ turn("Y", -28), 12, 8, (1.3, 0.35, 0.75))
        b.tube([(0.0, q * 0.02, 0.03), (0.005, q * 0.02, -0.004)], 0.005, "bird2", MATTE, 5)
    # chair, its front toward x, standing on its origin
    c = new("chair", 0.5)
    for x in (-0.20, 0.20):
        for y in (-0.19, 0.19):
            top = 1.02 if x < 0 else 0.45
            c.tube([(x * 1.08, y * 1.05, 0), (x, y, 0.45)] + ([(x - 0.05, y, top)] if x < 0 else []), 0.022, "oak", WOOD, 8)
    c.box((0.46, 0.46, 0.05), "oak", WOOD, at(0, 0, 0.45), 0.02, 2)
    c.box((0.40, 0.40, 0.05), "velvet", CLOTH, at(0, 0, 0.485), 0.02, 2)
    for z in (0.68, 0.84, 0.99):
        c.box((0.03, 0.42, 0.075), "oak", WOOD, at(-0.225 - (z - 0.45) * 0.08, 0, z), 0.01, 1)
    for y in (-0.19, 0.19):
        c.tube([(-0.2, y, 0.2), (0.2, y, 0.2)], 0.012, "oak", WOOD, 6)
    # the vase in twelve pieces, each with its own middle as joint
    profile = [(0.045, 0), (0.075, 0.03), (0.105, 0.09), (0.112, 0.14), (0.095, 0.20), (0.055, 0.25), (0.045, 0.28), (0.062, 0.32)]
    n, rng = 24, random.Random(5)
    for k in range(12):
        band, side = k // 4, k % 4
        j0, j1 = ((0, 3), (3, 5), (5, 7))[band]
        spin = band * 3
        cells = [(j, (side * 6 + spin + i + (1 if (j + band) % 2 else 0)) % n) for j in range(j0, j1) for i in range(6)]
        pts, faces, colors = [], [], []
        for j, i in cells:
            q = []
            for jj, ii in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)):
                a = ii / n * TAU
                q.append(Vector((profile[jj][0] * math.cos(a), profile[jj][0] * math.sin(a), profile[jj][1])))
            faces.append((len(pts), len(pts) + 1, len(pts) + 2, len(pts) + 3))
            pts += q
            colors.append("blue" if j in (2, 6) or (j == 3 and i % 4 < 2) else "porcelain")
        mid = sum(pts, Vector()) / len(pts)
        piece = new(f"shard{k}", 0.15, joint=tuple(mid))
        for f, col in zip(faces, colors):
            piece.add([pts[i] for i in f], [(0, 1, 2, 3)], col, MATTE)
    fl = new("flowers", 0.3)   # stems start at the origin
    for k in range(7):
        a, r = k * 2.4, 0.05 + 0.13 * (k % 3) / 2
        tip = Vector((r * math.cos(a), r * math.sin(a), 0.50 - 0.05 * (k % 3)))
        fl.tube(bezier((0, 0, 0.02), (0, 0, 0.25), tip * 0.9, tip, 6), 0.007, "leaf", MATTE, 5)
        for q in range(6):
            t = q / 6 * TAU
            fl.ball(0.036, "bloom" if k % 2 else "bloom2", CLOTH, at(*(tip + Vector((0.036 * math.cos(t), 0.036 * math.sin(t), 0)))), 8, 6, (1, 1, 0.55))
        fl.ball(0.024, "bird2" if k % 2 else "velvet", CLOTH, at(tip.x, tip.y, tip.z + 0.012), 8, 6)
    sash = new("sash", 0.4)   # one wing of the window, hinged on its origin, reaching along x
    w, h = (w1 - w0) / 2 - 0.05, wz1 - wz0 - 0.10
    for x in (0.03, w - 0.03):
        sash.box((0.06, 0.05, h), "trim", MATTE, at(x, 0, h / 2), 0.01, 1)
    for z in (0.03, h * 0.36, h * 0.68, h - 0.03):
        sash.box((w, 0.045, 0.05), "trim", MATTE, at(w / 2, 0, z), 0.01, 1)
    sash.box((0.02, 0.05, 0.10), "brass", METAL, at(w - 0.03, -0.05, h * 0.45), 0.005, 1)
    cur = new("curtain", 0.5)   # hangs from its origin, 1.95 long
    nx, nz = 28, 14
    pts, move = [], []
    for j in range(nz + 1):
        v = j / nz
        for i in range(nx + 1):
            u = i / nx
            pts.append((u * 0.46, 0.045 * math.sin(u * TAU * 4.5) * (0.7 + 0.5 * v), -1.95 * v))
            move.append(v * v)
    cur.add(pts, [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)], "velvet", CLOTH, extra=move)
    lamp = new("lamp", 0.5)   # hangs from its origin
    lamp.tube([(0, 0, 0), (0, 0, -1.02)], 0.012, "ink", MATTE, 6)
    lamp.lathe([(0.03, -1.0), (0.05, -1.04), (0.10, -1.07), (0.34, -1.24), (0.40, -1.33), (0.40, -1.35)], "green", MATTE, steps=32)
    lamp.lathe([(0.385, -1.345), (0.33, -1.25), (0.09, -1.09)], "cream", GLOW, steps=32)
    lamp.ball(0.085, "paper", GLOW, at(0, 0, -1.22), 16, 10)
    note = new("note", 0.3)   # a card that stands on the table
    note.box((0.26, 0.012, 0.20), "paper", MATTE, at(0, 0, 0.10) @ turn("X", -14), 0.003, 1)
    for k in range(4):
        note.box((0.19 - 0.05 * (k == 3), 0.004, 0.010), "ink", MATTE, at(-0.025 * (k == 3), -0.008, 0.10) @ turn("X", -14) @ at(0, 0, 0.055 - k * 0.035), 0.0)
    junk = new("junk", 0.5, True)   # things that point at nothing
    rng = random.Random(21)
    for x, y, a, size in ((-1.9, -0.75, 18, 0.42), (1.35, -1.15, -24, 0.36), (2.45, 1.75, 8, 0.50)):
        junk.box((size, size * 0.8, size * 0.7), "cardboard", CREAM, at(x, y, size * 0.35) @ turn("Z", a), 0.01, 1)
        junk.box((0.07, size * 0.82, size * 0.72), "cream", MATTE, at(x, y, size * 0.35) @ turn("Z", a), 0.005, 1)
    for x, y, c1 in ((-0.35, -1.25, "blue"), (0.70, -0.95, "green"), (-2.75, 0.10, "mustard"), (2.2, -1.5, "plum"), (-1.2, 1.7, "velvet")):
        for k in range(3):
            junk.box((0.24, 0.17, 0.045), (c1, "cream", "navy")[k], CLOTH, at(x, y, 0.025 + k * 0.047) @ turn("Z", rng.uniform(0, 180)), 0.008, 1)
    for x, y in ((-1.35, -1.35), (0.05, 1.55), (1.75, -0.55), (-2.95, -0.9), (2.55, -1.75), (0.95, 1.85)):
        lying = rng.random() < 0.6
        junk.lathe([(0.001, 0), (0.045, 0), (0.045, 0.17), (0.018, 0.23), (0.018, 0.29), (0.001, 0.29)], rng.choice(("green", "blue", "pot")), METAL, at(x, y, 0.045) @ turn("Z", rng.uniform(0, 360)) @ turn("Y", 90) if lying else at(x, y, 0), 14)
    for k in range(16):
        junk.box((0.21, 0.15, 0.004), "paper", MATTE, at(rng.uniform(-3.0, 2.6), rng.uniform(-2.2, 1.9), 0.006 + k * 0.001) @ turn("Z", rng.uniform(0, 180)), 0.0)
    junk.ball(0.13, "bird2", MATTE, at(-2.2, -1.55, 0.13), 20, 14)
    junk.tube([(1.2, 1.9, 0.02), (1.0, 2.28, 0.95)], lambda u: 0.055 - 0.04 * abs(u - 0.4), "navy", CLOTH, 10)

    # the figures of light: single moments of somebody who was here
    def cat(name, hip, chest, head, look, paws, tail, arch=0.05):
        q, up = Part("q"), Vector((0, 0, 1))
        hip, chest, head, look = Vector(hip), Vector(chest), Vector(head), Vector(look).normalized()
        mid = (hip + chest) / 2 + up * arch
        q.tube(bezier(hip, mid, mid, chest, 8), lambda u: 0.086 - 0.012 * math.sin(math.pi * u), "white", MATTE, 12)
        q.ball(0.098, "white", MATTE, at(*hip), 14, 10)
        q.ball(0.094, "white", MATTE, at(*chest), 14, 10)
        q.tube([chest, head], 0.060, "white", MATTE, 10)
        q.ball(0.080, "white", MATTE, at(*head), 14, 10, (1.0, 1.0, 0.92))
        q.ball(0.040, "white", MATTE, at(*(head + look * 0.070 - up * 0.018)), 10, 8)
        for e in (-1, 1):
            q.lathe([(0.034, 0), (0.026, 0.045), (0.004, 0.085)], "white", MATTE, at(head.x - 0.01, e * 0.046, head.z + 0.045) @ turn("X", -e * 14), 8)
        for k, paw in enumerate(paws):
            paw, front = Vector(paw), k < 2
            root = (chest if front else hip) + Vector((0, 0.055 if k % 2 else -0.055, -0.02))
            knee = (root + paw) / 2 + Vector((0.05 if not front else -0.03, 0, 0.02))
            q.tube(bezier(root, knee, knee, paw, 6), lambda u, f=front: (0.046 if f else 0.058) * (1 - u) + 0.022 * u, "white", MATTE, 8)
            q.ball(0.031, "white", MATTE, at(paw.x + 0.012, paw.y, paw.z + 0.012), 8, 6, (1.3, 1, 0.8))
        q.tube(bezier(*[Vector(t) for t in tail], 12), lambda u: 0.027 - 0.009 * u, "white", MATTE, 8)
        melted(new(name, 0.3), q, 0.013, 1500)

    cat("cat_crouch", (-0.20, 0, 0.17), (0.12, 0, 0.18), (0.27, 0, 0.27), (1, 0, -0.2), [(0.20, -0.07, 0), (0.24, 0.07, 0), (-0.12, -0.11, 0), (-0.12, 0.11, 0)], [(-0.27, 0, 0.16), (-0.45, 0, 0.05), (-0.62, 0.1, 0.10), (-0.70, 0.1, 0.30)])
    cat("cat_leap", (-0.26, 0, 0.32), (0.17, 0, 0.36), (0.36, 0, 0.44), (1, 0, 0.1), [(0.50, -0.06, 0.30), (0.54, 0.06, 0.36), (-0.58, -0.07, 0.17), (-0.54, 0.07, 0.24)], [(-0.33, 0, 0.36), (-0.55, 0, 0.50), (-0.72, 0, 0.46), (-0.88, 0, 0.60)], 0.02)
    cat("cat_run", (-0.17, 0, 0.27), (0.14, 0, 0.27), (0.31, 0, 0.36), (1, 0, 0), [(-0.02, -0.06, 0.0), (0.05, 0.06, 0.06), (0.10, -0.08, 0.0), (0.02, 0.08, 0.05)], [(-0.25, 0, 0.30), (-0.42, 0, 0.42), (-0.46, 0, 0.62), (-0.60, 0, 0.70)], 0.10)
    cat("cat_reach", (-0.13, 0, 0.17), (0.07, 0, 0.47), (0.17, 0, 0.63), (1, 0, 0.2), [(0.43, -0.05, 0.66), (0.33, 0.06, 0.50), (-0.06, -0.10, 0), (-0.10, 0.10, 0)], [(-0.22, 0, 0.10), (-0.42, 0, 0.0), (-0.62, 0.08, 0.05), (-0.66, 0.10, 0.28)], 0.03)

    def flying(name, lift):
        q = Part("q")
        q.ball(0.060, "white", MATTE, at(0, 0, 0), 14, 10, (1.7, 0.95, 0.95))
        q.ball(0.046, "white", MATTE, at(0.105, 0, 0.035), 12, 8)
        q.lathe([(0.018, 0), (0.002, 0.045)], "white", MATTE, at(0.142, 0, 0.034) @ turn("Y", 95), 8)
        for k in (-1, 0, 1):
            q.tube([(-0.07, 0, 0), (-0.21, k * 0.035, 0.005)], 0.013, "white", MATTE, 6)
        for e in (-1, 1):
            for k in range(6):
                u = k / 5
                q.tube(bezier((0.045 - 0.10 * u, e * 0.03, 0.02), (0.03 - 0.10 * u, e * 0.12, 0.02 + lift * 0.10), (-0.02 - 0.08 * u, e * (0.24 - 0.09 * u), 0.02 + lift * (0.24 - 0.10 * u)), (-0.07 - 0.07 * u, e * (0.31 - 0.14 * u), 0.02 + lift * (0.27 - 0.12 * u)), 6), 0.013, "white", MATTE, 6)
        melted(new(name, 0.3), q, 0.0075, 1100)

    flying("bird_up", 1.0)
    flying("bird_down", -0.55)

    def person(name, hips, chest, head, hands, feet):
        q, hips, chest, head = Part("q"), Vector(hips), Vector(chest), Vector(head)
        q.tube(bezier(hips, hips.lerp(chest, 0.4), hips.lerp(chest, 0.7), chest, 6), lambda u: 0.135 + 0.03 * u, "white", MATTE, 14)
        q.ball(0.150, "white", MATTE, at(*hips), 14, 10, (0.95, 1.1, 0.9))
        q.ball(0.165, "white", MATTE, at(*chest), 14, 10, (0.85, 1.25, 0.95))
        q.tube([chest, head], 0.058, "white", MATTE, 10)
        q.ball(0.118, "white", MATTE, at(*head), 16, 12, (1.0, 0.86, 1.15))
        q.lathe([(0.175, 0), (0.18, 0.012), (0.115, 0.02), (0.108, 0.11), (0.06, 0.125), (0.001, 0.12)], "white", MATTE, at(head.x, head.y, head.z + 0.065) @ turn("Y", 6), 18)
        for e, hand in zip((-1, 1), hands):
            root, hand = chest + Vector((0, e * 0.19, 0.06)), Vector(hand)
            elbow = (root + hand) / 2 + Vector((-0.03, e * 0.05, -0.09))
            q.tube(bezier(root, elbow, elbow, hand, 8), lambda u: 0.058 - 0.020 * u, "white", MATTE, 9)
            q.ball(0.046, "white", MATTE, at(*hand), 10, 8)
        for e, foot in zip((-1, 1), feet):
            root, foot = hips + Vector((0, e * 0.085, -0.04)), Vector(foot)
            knee = (root + foot) / 2 + Vector((0.09, 0, 0.03))
            q.tube(bezier(root, knee, knee, foot + Vector((0, 0, 0.05)), 8), lambda u: 0.090 - 0.042 * u, "white", MATTE, 10)
            q.ball(0.058, "white", MATTE, at(foot.x + 0.05, foot.y, foot.z + 0.045), 10, 8, (1.8, 0.9, 0.75))
        melted(new(name, 0.4), q, 0.022, 1900)

    person("man_shout", (0, 0, 0.92), (0.07, 0, 1.34), (0.17, 0, 1.63), [(0.66, -0.10, 1.42), (0.10, 0.36, 0.98)], [(0.16, -0.10, 0), (-0.18, 0.12, 0)])
    person("man_push", (-0.06, 0, 0.84), (0.16, 0, 1.22), (0.30, 0, 1.49), [(0.70, -0.15, 1.30), (0.66, 0.18, 1.20)], [(0.34, -0.10, 0), (-0.52, 0.12, 0.02)])
    person("man_back", (0, 0, 0.86), (-0.17, 0, 1.24), (-0.24, 0, 1.53), [(0.26, -0.40, 1.62), (-0.52, 0.42, 1.44)], [(0.40, -0.10, 0.10), (-0.20, 0.12, 0)])
    return parts


def worn_ball(r, seed):
    """A ball of plaster with a hand-made surface, used as a tree top."""
    import bmesh
    from mathutils import noise
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)
    for v in bm.verts:
        v.co *= 1 + 0.16 * noise.noise(v.co * 1.9 / r + Vector((seed * 3.1, 0, 0))) + 0.05 * noise.noise(v.co * 5 / r + Vector((0, seed, 0)))
    return bm


levels.SETS = {"house": house, "fort": fort, "town": town, "parlor": parlor}
if __name__ == "__main__":
    levels.main()
