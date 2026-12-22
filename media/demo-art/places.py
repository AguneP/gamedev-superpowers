"""More sets for the level design and story demos, written by levels.py in the same file layout.

blender -b --factory-startup -P media/demo-art/places.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is house (principles of good level design).
"""
import math
import random
import sys
from pathlib import Path

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import levels  # noqa: E402
from levels import C, CLOTH, GLOW, LEAF, MATTE, METAL, STONE, Bush, Part, at, bezier, limb, scaled, turn, worn  # noqa: E402

PAPER, COAT, WOOD, CREAM = 11, 10, 12, 13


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


levels.SETS = {"house": house}
if __name__ == "__main__":
    levels.main()
