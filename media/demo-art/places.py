"""The backgrounds of the demo kit beyond the night forest and the castle: meadow, city, cavern, desert, space and lab.

Each place has layers from far (0) to near and a ground. Every sheet is 20 m wide and repeats after that.
"""
import math
import random

import cabin
from cabin import C, mixc
from kit import Kit, R, T, hexc
from mathutils import Matrix, Vector, noise

PERIOD = 20.0
GLOW = (0, 0, 1)


def around(x, scale, z=0.0):
    a = 2 * math.pi * x / PERIOD
    return noise.noise((math.cos(a) * scale, math.sin(a) * scale, z))


def every(x, reach=2.5):
    return [x - PERIOD, x, x + PERIOD] if x < reach or x > PERIOD - reach else [x]


def land(k, height, near, far, color, nx=160, ny=16):
    """A hilly surface. height(x, y) and color(x, y, z, up) describe it."""
    grid = [[Vector((-1 + 22 * i / nx, near + (far - near) * j / ny, 0)) for i in range(nx + 1)] for j in range(ny + 1)]
    for row in grid:
        for p in row:
            p.z = height(p.x, p.y)
    for p in grid[0]:  # The front edge goes under the floor, so no gap shows below the hills.
        p.z = min(p.z, -0.4)
    for j in range(ny):
        for i in range(nx):
            for tri in ((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1]), (grid[j][i], grid[j + 1][i + 1], grid[j + 1][i])):
                n = (tri[1] - tri[0]).cross(tri[2] - tri[0]).normalized()
                k.add(tri, [(0, 1, 2)], color(tri[0].x, tri[0].y, sum(p.z for p in tri) / 3, n.z), vary=0.05)


def grass(k, count, seed, spot, color, tall=(0.06, 0.15)):
    """Blades on a surface. spot(x, u) gives the root of a blade."""
    rng = random.Random(seed)
    for _ in range(count):
        x, s = rng.uniform(-0.5, PERIOD + 0.5), rng.uniform(*tall)
        same = random.Random(int((x % PERIOD) * 1000))
        p = spot(x, rng.random())
        k.add([p + Vector((-0.022, -0.02, 0)), p + Vector((0.022, -0.02, 0)), p + Vector((rng.uniform(-0.05, 0.05), -0.05, s))], [(0, 1, 2)], tuple(c * same.uniform(0.8, 1.4) for c in hexc(color)), normals=[(0, -0.3, 1)] * 3)


def leafy(k, center, r, count, color, seed):
    """A crown of leaves."""
    rng = random.Random(seed)
    k.ball(r * 0.9, T(*center), tuple(c * 0.45 for c in hexc(color)), 14, 9)
    for _ in range(count):
        z, a = rng.uniform(-0.8, 1), rng.uniform(math.pi * 0.95, math.pi * 2.05)
        q = math.sqrt(1 - z * z)
        n = Vector((q * math.cos(a), q * math.sin(a), z))
        p, s = Vector(center) + n * r * rng.uniform(0.88, 1.08), r * rng.uniform(0.16, 0.3)
        side = Vector((-math.sin(a), math.cos(a), 0)).normalized()
        down = Vector((n.x * 0.5, -0.2, -0.8)).normalized()
        tri = [p - side * s * 0.6, p + side * s * 0.6, p + down * s]
        if not cabin.facing(tri):
            tri.reverse()
        k.add(tri, [(0, 1, 2)], tuple(c * rng.uniform(0.7, 1.15) * (0.75 + 0.3 * z) for c in hexc(color)), normals=[(n + Vector((0, 0, 0.2))).normalized()] * 3)


def tree(k, x, y, z, h, color, seed):
    rng = random.Random(seed)
    k.rod((x, y, z - 0.2), (x + 0.05 * h, y, z + h * 0.62), 0.05 * h, C["bark"], 8)
    k.rod((x + 0.02 * h, y, z + h * 0.4), (x - 0.18 * h, y - 0.05, z + h * 0.66), 0.025 * h, C["bark"], 6)
    for dx, dz, r in ((0, 0.8, 0.26), (-0.22, 0.68, 0.19), (0.24, 0.7, 0.2), (0.08, 0.98, 0.17), (-0.12, 0.92, 0.15)):
        leafy(k, (x + dx * h, y + rng.uniform(-0.1, 0.1) * h, z + dz * h), r * h, int(60 + 130 * h * r), color, rng.random())


# --- meadow at sunset -----------------------------------------------------------


def dusk0(mat):
    k = Kit("ridges", 2)
    height = lambda x, y: 2.6 + 1.5 * around(x, 0.9, 1) + 0.8 * around(x, 2.1, 4) + 0.3 * around(x, 5, 7) - 0.45 * abs(y - 3) + 0.25 * around(x + y, 6, y)
    land(k, height, -2, 5, lambda x, y, z, up: mixc(hexc("#5f9a86"), hexc("#8fb98d"), min(1, max(0, z / 4 + 0.3 * around(x, 8, y)))))
    k.build(mat)


def dusk1(mat):
    k = Kit("hills", 3)
    height = lambda x, y: 1.0 + 0.7 * around(x, 1.0, 3) + 0.3 * around(x, 2.6, 6) - 0.13 * abs(y - 3) - 0.2
    stripe = lambda x, y: math.sin((y * 2.6 + around(x, 1.4, 9) * 3)) > 0.2
    land(k, height, -2, 4, lambda x, y, z, up: hexc("#7fa85c" if stripe(x, y) else "#93b767"), ny=24)
    rng = random.Random(6)
    for n in range(46):
        x, y = rng.uniform(0, PERIOD), rng.uniform(-1, 3.4)
        for q in every(x):
            leafy(k, (q, y, height(q, y) + 0.2), rng.uniform(0.18, 0.34), 60, rng.choice(["#4f8a55", "#5f9a52", "#c98d4a"]), n)
    k.build(mat)


def dusk2(mat):
    """A meadow with big trees, a fence and a windmill."""
    k = Kit("meadow", 4)
    top = lambda x: 0.32 + 0.15 * around(x, 1.3, 2) + 0.05 * around(x, 4, 7)
    land(k, lambda x, y: -0.3 + (top(x) + 0.3) * min(1, (y + 1.2) / 1.6), -1.2, 0.8, lambda x, y, z, up: hexc("#6d9a52"), 220, 8)
    grass(k, 5200, 4, lambda x, u: Vector((x, -1.2 + 1.6 * u, -0.3 + (top(x) + 0.3) * u)), "#7fae5a")
    rng = random.Random(8)
    for i in range(90):
        x, u = rng.uniform(0, PERIOD), rng.uniform(0.1, 0.9)
        k.ball(0.04, T(x, -1.2 + 1.6 * u, -0.22 + (top(x) + 0.3) * u + 0.08), rng.choice(["#fff3df", "#ffd15a", "#f08a7a"]), 6, 4)
    for i, (x, h, y, color) in enumerate(((1.2, 2.7, 0.6, "#5c9a55"), (3.0, 1.9, 1.0, "#d99a48"), (8.6, 2.3, 0.8, "#6aa557"), (10.2, 3.0, 0.9, "#4f8f58"), (15.9, 2.5, 0.7, "#5c9a55"), (17.6, 1.8, 0.9, "#cf7f45"))):
        for q in every(x):
            tree(k, q, y, top(x) - 0.05, h, color, i)
    m = T(6.0, 0.9, 0.3)  # windmill
    k.base = m
    k.cyl(0.62, 2.1, T(0, 0, 1.0), "#f3e6cc", 10, r2=0.4, vary=0.02); k.cyl(0.5, 0.55, T(0, 0, 2.3), "#b5483c", 10, r2=0.05)
    for z, w in ((0.35, 0.3), (1.35, 0.18)):
        k.box((w, 0.08, w * (2 if z < 1 else 1.2)), T(0, -0.6 + z * 0.1, z), "#7a4a34" if z < 1 else "#ffcf6a", 0, mask=(0, 0, 0) if z < 1 else GLOW)
    for i in range(4):
        k.base = m @ T(0, -0.62, 2.0) @ R("Y", 28 + 90 * i)
        k.box((0.06, 0.05, 1.5), T(0, 0, 0.75), C["wood"], 0.05); k.box((0.34, 0.03, 1.15), T(0.19, 0, 0.88), "#fbf3df", 0.03)
        for z in (0.45, 0.75, 1.05, 1.35):
            k.box((0.36, 0.04, 0.03), T(0.19, -0.01, z), C["wood"], 0)
    k.base = Matrix.Identity(4)
    for i in range(8):
        x = 11.6 + i * 0.44
        k.box((0.07, 0.05, 0.46), T(x, -0.35, 0.36), "#efe2c4", 0.06)
        if i < 7:
            for z in (0.32, 0.48):
                k.box((0.44, 0.03, 0.05), T(x + 0.22, -0.36, z), "#efe2c4", 0.06)
    k.build(mat)


# --- city at sunset -------------------------------------------------------------


def tower(k, x, y, w, h, color, rng, lit=0.4, pane=0.2):
    d = 0.8
    k.box((w, d, h), T(x, y, h / 2), color, 0.05)
    k.box((w + 0.08, d + 0.08, 0.09), T(x, y, h), tuple(c * 1.15 for c in hexc(color)), 0)
    across, up = max(2, int(w / (pane * 1.7))), int((h - 0.4) / (pane * 1.7))
    for i in range(across):
        for j in range(up):
            on = rng.random() < lit
            glass = rng.choice(["#ffd27a", "#ffbe63", "#ffe7a8", "#8fe0e6"]) if on else "#2b2546"
            k.box((pane, 0.03, pane), T(x - w / 2 + w * (i + 0.5) / across, y - d / 2 - 0.01, h - 0.35 - j * pane * 1.7), glass, 0.1, mask=GLOW if on else (0, 0, 0))


def city0(mat):
    k, rng, x = Kit("skyline", 3), random.Random(12), 0.0
    while x < PERIOD:
        w = rng.uniform(0.7, 1.3)
        h = rng.uniform(1.6, 4.4) + (1.0 if rng.random() < 0.2 else 0)
        for q in every(x + w / 2):
            same = random.Random(int(x * 100))
            tower(k, q, 3 + same.uniform(0, 1), w, h, same.choice(["#6b5386", "#7a5a88", "#5d4a7c"]), same, 0.3, 0.1)
            if h > 3.6:
                k.rod((q, 3, h), (q, 3, h + 0.8), 0.025, "#6b5386"); k.ball(0.05, T(q, 3, h + 0.82), "#ff6a55", 8, 6, mask=GLOW)
        x += w * rng.uniform(0.75, 1.0)
    k.build(mat)


def city1(mat):
    """Rooftops close by, with water tanks, signs and washing lines."""
    k, rng = Kit("blocks", 5), random.Random(21)
    blocks = [(1.0, 1.9, 2.3), (3.2, 2.2, 3.5), (5.5, 1.9, 1.8), (7.7, 2.1, 2.9), (10.0, 2.2, 2.1), (12.3, 2.0, 3.8), (14.4, 1.9, 2.0), (16.6, 2.2, 3.1), (18.8, 1.9, 1.7)]
    for n, (x, w, h) in enumerate(blocks):
        for q in every(x):
            same = random.Random(n)
            tower(k, q, 0.6, w, h, ["#4a3a66", "#573f6b", "#3f3560"][n % 3], same, 0.42, 0.22)
            if n % 3 == 0:  # water tank
                for s in (-0.22, 0.22):
                    k.rod((q + s, 0.5, h), (q + s, 0.5, h + 0.4), 0.03, "#2e2745")
                k.cyl(0.36, 0.6, T(q, 0.5, h + 0.68), "#a8693f", 14, vary=0.03); k.cyl(0.4, 0.28, T(q, 0.5, h + 1.1), "#6b3f3a", 14, r2=0.03, vary=0)
            if n % 3 == 1:  # sign
                color = ("#ff6fae", "#5fe3d6", "#ffc24d")[(n // 3) % 3]
                k.box((1.1, 0.08, 0.46), T(q, 0.3, h + 0.48), "#241d3a", 0)
                for i in range(5):
                    k.box((0.13, 0.05, (0.26, 0.18, 0.3, 0.22, 0.26)[i]), T(q - 0.4 + i * 0.2, 0.24, h + 0.48), color, 0, mask=GLOW)
                for s in (-0.4, 0.4):
                    k.rod((q + s, 0.4, h), (q + s, 0.4, h + 0.3), 0.03, "#241d3a")
            if n % 3 == 2:  # aerials and a dish
                k.rod((q - 0.4, 0.5, h), (q - 0.4, 0.5, h + 0.9), 0.022, "#2e2745")
                for z in (0.55, 0.7, 0.85):
                    k.rod((q - 0.6, 0.5, h + z), (q - 0.2, 0.5, h + z), 0.015, "#2e2745")
                k.cyl(0.26, 0.07, T(q + 0.4, 0.4, h + 0.36) @ R("X", 60) @ R("Y", 20), "#c9c2dc", 16, vary=0)
    k.build(mat)


def groundcity(mat):
    k, rng = Kit("roof", 5), random.Random(5)
    k.slab((-1, 0.1, -3), (PERIOD + 1, 0.4, -0.05), "#2c2446", 0)
    k.slab((-1, -0.4, -0.16), (PERIOD + 1, 0.3, 0), "#b6a7c9", 0)
    k.slab((-1, -0.36, -0.3), (PERIOD + 1, 0.3, -0.16), "#7d6d96", 0)
    for r in range(11):
        for c in range(50):
            for q in every(c * 0.4 + (0.2 if r % 2 else 0)):
                same = random.Random(r * 100 + c)
                k.box((0.375, 0.3, 0.2), T(q, 0.02 + same.uniform(0, 0.04), -0.42 - r * 0.225), tuple(v * same.uniform(0.7, 1.15) for v in hexc("#6b4a68")), 0)
    k.build(mat)


# --- cavern ---------------------------------------------------------------------


def cavern0(mat):
    k = Kit("wall", 3)
    def out(x, z):
        return 1.4 + 1.5 * around(x, 1.8, z * 0.35) + 0.8 * around(x, 4.5, z * 0.8 + 5)
    n, m = 170, 40
    for j in range(m):
        for i in range(n):
            pts = []
            for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)):
                x, z = -1 + 22 * a / n, -0.4 + 7.4 * b / m
                pts.append((x, out(x, z), z))
            shade = 0.5 + 0.5 * noise.noise((math.cos(pts[0][0] / 20 * 6.283) * 5, math.sin(pts[0][0] / 20 * 6.283) * 5, pts[0][2]))
            for tri in ((0, 1, 2), (0, 2, 3)):
                k.add([pts[t] for t in tri], [(0, 1, 2)], mixc(hexc("#24424c"), hexc("#3d626a"), shade), vary=0.07)
    k.build(mat)


def cavern1(mat):
    """Hanging and standing stone, glowing crystals and mushrooms."""
    k, rng = Kit("stones", 5), random.Random(14)
    def spike(x, y, z0, h, r, color):
        prev, n = Vector((x, y, z0)), 6
        for i in range(n):
            u0, u1 = i / n, (i + 1) / n
            nxt = Vector((x + rng.uniform(-0.04, 0.04), y, z0 + h * u1))
            d = nxt - prev
            k.cyl(r * (1 - u0) ** 0.8, d.length, T(*((prev + nxt) / 2)) @ (Matrix.Identity(4) if h > 0 else R("X", 180)), color, 9, r2=r * max(0.02, 1 - u1) ** 0.8, vary=0.1)
            prev = nxt
    for i in range(26):
        x, h, r, y = rng.uniform(0, PERIOD), rng.uniform(0.6, 2.4), rng.uniform(0.14, 0.4), rng.uniform(0, 1.4)
        state = rng.getstate()
        for q in every(x):
            rng.setstate(state); spike(q, y, 6.7, -h, r, "#2f4a54")
    for i in range(20):
        x, h, r, y = rng.uniform(0, PERIOD), rng.uniform(0.4, 1.5), rng.uniform(0.18, 0.42), rng.uniform(0, 1.4)
        state = rng.getstate()
        for q in every(x):
            rng.setstate(state); spike(q, y, -0.2, h, r, "#35525b")
    for n, x in enumerate((2.4, 7.1, 11.8, 16.6)):
        color = ("#4fe3c1", "#59c8ff", "#b48cff", "#4fe3c1")[n]
        for i in range(7):
            a = math.radians(-60 + i * 20)
            length = 0.5 + 0.55 * rng.random() - abs(i - 3) * 0.06
            for q in every(x):
                k.base = T(q + (i - 3) * 0.1, -0.3 + 0.05 * (i % 2), -0.05) @ R("Y", math.degrees(a) * 0.8)
                k.cyl(0.085, length, T(0, 0, length / 2), color, 6, vary=0.08, mask=(0, 0, 0.8)); k.cyl(0.085, 0.16, T(0, 0, length + 0.08), color, 6, r2=0.005, vary=0.08, mask=(0, 0, 0.9))
        k.base = Matrix.Identity(4)
    for i in range(16):
        x, h = rng.uniform(0, PERIOD), rng.uniform(0.16, 0.42)
        for q in every(x):
            k.rod((q, -0.4, -0.1), (q + 0.02, -0.4, h), 0.03, "#d9e6dc", 7); k.ball(0.15 * (0.6 + h), T(q + 0.02, -0.4, h), "#ff9d6a" if i % 3 else "#59e0c8", 12, 8, squash=(1, 1, 0.6), mask=(0, 0, 0.45))
    k.build(mat)


def groundcavern(mat):
    k, rng = Kit("rock", 6), random.Random(6)
    k.slab((-1, 0.1, -9), (PERIOD + 1, 0.3, -0.05), "#22343c", 0)
    for _ in range(420):
        x, z = rng.uniform(0, PERIOD), -0.1 - 2.6 * rng.random()
        r, color, turn = rng.uniform(0.16, 0.36), rng.choice(["#39525b", "#2f474f", "#446069"]), rng.uniform(0, 180)
        state = k.rng.getstate()
        for q in every(x):
            k.rng.setstate(state); k.rock(r, T(q, 0.05, z - r * 0.5) @ R("Y", turn), color, squash=(1, 0.5, 0.7))
    x = 0.0
    while x < PERIOD:
        w = rng.uniform(0.35, 0.8)
        for q in every(x + w / 2):
            k.box((w - 0.02, 0.6, 0.16), T(q, -0.1, -0.08) @ R("Y", rng.uniform(-1.5, 1.5)), "#7f9ba0", 0.08)
        x += w
    for _ in range(1500):
        x = rng.uniform(0, PERIOD); k.ball(rng.uniform(0.02, 0.05), T(x, -0.38, rng.uniform(-0.12, 0.01)), "#4f9a86", 5, 4, vary=0.25)
    k.build(mat)


# --- desert ---------------------------------------------------------------------


def desert0(mat):
    k, rng = Kit("mesas", 3), random.Random(9)
    for x, w, h in ((1.6, 2.2, 3.4), (4.6, 1.1, 2.3), (7.6, 2.9, 2.8), (11.4, 0.8, 3.9), (12.8, 1.7, 2.5), (16.6, 2.6, 3.2), (18.9, 0.9, 1.9)):
        layers = 9
        for q in every(x, 4):
            same = random.Random(int(x * 10))
            for i in range(layers):
                u = i / layers
                r = w / 2 * (1.0 if u > 0.42 else 1.55 - 1.3 * u) * same.uniform(0.95, 1.05)
                color = ("#c9704f", "#dd8a5c", "#b8604a", "#e09a68")[i % 4]
                k.cyl(r, h / layers + 0.01, T(q, 3, h * (u + 0.5 / layers)) @ R("Z", same.uniform(0, 40)) @ Matrix.Diagonal((1, 0.7, 1, 1)), color, 13, vary=0.05)
    k.build(mat)


def desert1(mat):
    """Dunes, cactuses and the bones of something big."""
    k, rng = Kit("dunes", 5), random.Random(4)
    height = lambda x, y: 0.62 + 0.4 * around(x, 1.2, 2 + y * 0.12) + 0.22 * around(x + y * 0.7, 2.4, 6) - 0.1 * abs(y - 2)
    land(k, height, -2, 4, lambda x, y, z, up: mixc(hexc("#e0a566"), hexc("#f3c886"), min(1, max(0, 0.5 + 0.5 * math.sin(z * 34 + around(x, 5, 3) * 5)))), 200, 26)
    def cactus(x, y, h):
        z = height(x, y) - 0.05
        def arm(a, b, r):
            k.rod(a, b, r, "#4f8f63", 10, vary=0.02); k.ball(r, T(*b), "#5fa06f", 10, 7, vary=0.02)
            d = (Vector(b) - Vector(a))
            for i in range(5):
                k.rod(Vector(a) + Vector((r * 0.92 * math.cos(-0.4 - i * 0.6), r * 0.92 * math.sin(-0.4 - i * 0.6), 0)), Vector(b) + Vector((r * 0.92 * math.cos(-0.4 - i * 0.6), r * 0.92 * math.sin(-0.4 - i * 0.6), 0)), 0.012, "#cfe0a0", 4)
        arm((x, y, z), (x, y, z + h), 0.13)
        for s, u, rise in ((-1, 0.4, 0.42), (1, 0.55, 0.32)):
            k.rod((x, y, z + h * u), (x + s * 0.34, y, z + h * u), 0.085, "#4f8f63", 9); arm((x + s * 0.34, y, z + h * u), (x + s * 0.34, y, z + h * (u + rise)), 0.09)
        k.ball(0.06, T(x, y - 0.02, z + h + 0.13), "#ff7fa0", 8, 6)
    for x, y, h in ((1.8, -0.6, 1.5), (5.1, 0.6, 1.0), (9.8, -0.4, 1.8), (13.0, 0.5, 1.1), (17.7, -0.5, 1.4)):
        for q in every(x):
            cactus(q, y, h)
    for i in range(6):  # ribs
        x = 14.6 + i * 0.3
        prev = Vector((x, -0.4, 0.2))
        for j in range(8):
            a = math.pi * j / 9
            nxt = Vector((x + 0.06 * j, -0.4 + 0.12 * j, 0.25 + 0.75 * math.sin(a) * (1 - abs(i - 2.5) * 0.12)))
            k.rod(prev, nxt, 0.045 - j * 0.003, "#fff3dc", 7); prev = nxt
    for _ in range(30):
        x, y = rng.uniform(0, PERIOD), rng.uniform(-1.4, 1)
        k.rock(rng.uniform(0.05, 0.16), T(x, y, height(x, y)), "#b8704f")
    k.build(mat)


def grounddesert(mat):
    k, rng = Kit("sand", 6), random.Random(6)
    height = lambda x: 0.02 * around(x, 6, 1)
    for i in range(400):
        x0, x1 = i * 0.05, i * 0.05 + 0.052
        for z0, z1, c in ((0, -0.13, "#f7d796"), (-0.13, -0.34, "#e2ab68"), (-0.34, -0.7, "#c98a58"), (-0.7, -1.2, "#b0714c"), (-1.2, -2.8, "#925a42")):
            wave = lambda x, z: z + (0.05 * around(x, 3, z * 3) if z < 0 else height(x))
            k.add([(x0, 0, wave(x0, z1)), (x1, 0, wave(x1, z1)), (x1, 0, wave(x1, z0)), (x0, 0, wave(x0, z0))], [(0, 1, 2, 3)], c, vary=0.02)
    for _ in range(170):
        x, z = rng.uniform(0, PERIOD), -0.25 - 2.2 * rng.random()
        k.rock(rng.uniform(0.03, 0.11), T(x, -0.03, z), rng.choice(["#8a5640", "#d9a878", "#7a4a3a"]), squash=(1, 0.5, 0.7))
    for _ in range(900):
        k.ball(rng.uniform(0.012, 0.03), T(rng.uniform(0, PERIOD), -0.05, rng.uniform(-0.1, 0.03)), "#fff0c0", 5, 3, vary=0.15)
    k.build(mat)


# --- on the moon ----------------------------------------------------------------


def space0(mat):
    k = Kit("rim", 3)
    height = lambda x, y: 1.1 + 0.9 * abs(around(x, 1.6, 2)) + 0.5 * around(x, 4, 5) - 0.4 * abs(y - 2) + 0.2 * around(x + y, 9, y)
    land(k, height, -1, 4, lambda x, y, z, up: mixc(hexc("#6a7196"), hexc("#a3a9c9"), min(1, max(0, z / 2))), 200, 18)
    k.build(mat)


def space1(mat):
    """A small base: domes, a rocket, a dish and craters."""
    k, rng = Kit("base", 5), random.Random(7)
    craters = [(2.0, -0.2, 0.7), (7.4, 0.3, 0.9), (12.7, -0.3, 0.6), (17.9, 0.2, 0.8)]
    def height(x, y):
        z = 0.32 + 0.12 * around(x, 1.5, 2) + 0.05 * around(x, 5, y)
        for cx, cy, r in craters:
            d = math.hypot(((x - cx + PERIOD / 2) % PERIOD) - PERIOD / 2, (y - cy) * 1.0) / r
            z += 0.16 * math.exp(-((d - 1) * 3.2) ** 2) - (0.16 * (1 - d * d) if d < 1 else 0)
        return z * min(1, (y + 1.6) / 0.9)
    land(k, height, -1.6, 2.4, lambda x, y, z, up: hexc("#9aa0c0" if up > 0.9 else "#7d84a8"), 260, 34)
    for x, r in ((4.4, 0.85), (5.7, 0.6)):
        k.ball(r, T(x, 1.0, 0.28), "#dfe4f2", 22, 12, vary=0.02); k.cyl(r * 1.05, 0.16, T(x, 1.0, 0.32), "#7d86a8", 22, vary=0)
        for i in range(3):
            a = math.radians(-125 + i * 35)
            k.ball(r * 0.17, T(x + r * 0.9 * math.cos(a), 1.0 + r * 0.9 * math.sin(a), 0.62 + r * 0.1), "#ffd27a", 10, 8, mask=GLOW)
    k.rod((4.9, 0.7, 0.5), (5.3, 0.7, 0.5), 0.2, "#aab1cc", 12)
    k.base = T(10.0, 0.9, 0.35)  # rocket
    body = [(0.0, 0.28), (0.5, 0.42), (1.3, 0.42), (1.9, 0.26), (2.35, 0.02)]
    for (z0, r0), (z1, r1) in zip(body, body[1:]):
        k.cyl(r0, z1 - z0, T(0, 0, 0.3 + (z0 + z1) / 2), "#f4f6fb" if z0 < 1.3 else "#e8574a", 20, r2=r1, vary=0)
    k.ball(0.17, T(0, -0.37, 1.35), "#6fd3ff", 14, 9, mask=(0, 0, 0.6)); k.cyl(0.2, 0.03, T(0, -0.41, 1.35) @ R("X", 90), "#aab1cc", 16, vary=0)
    for a in (-150, -30, 90):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        k.add([(c * 0.3, s * 0.3, 0.9), (c * 0.78, s * 0.78, 0.0), (c * 0.62, s * 0.62, 0.0), (c * 0.3, s * 0.3, 0.4)], [(0, 1, 2, 3), (3, 2, 1, 0)], "#e8574a")
    k.base = Matrix.Identity(4)
    k.rod((14.8, 0.8, 0.2), (14.8, 0.8, 1.1), 0.06, "#aab1cc")
    k.base = T(14.8, 0.7, 1.35) @ R("Y", 40) @ R("X", 35)
    k.cyl(0.62, 0.16, Matrix.Identity(4), "#dfe4f2", 22, r2=0.25, vary=0); k.rod((0, 0, 0.0), (0, 0, -0.5), 0.02, "#dfe4f2"); k.ball(0.06, T(0, 0, -0.52), "#ff6a55", 8, 6, mask=GLOW)
    k.base = Matrix.Identity(4)
    for _ in range(36):
        x, y = rng.uniform(0, PERIOD), rng.uniform(-1.2, 1)
        k.rock(rng.uniform(0.05, 0.17), T(x, y, height(x, y)), "#868db0")
    k.build(mat)


def groundspace(mat):
    k, rng = Kit("dust", 6), random.Random(6)
    k.slab((-1, 0.1, -9), (PERIOD + 1, 0.3, -0.05), "#363b58", 0)
    for _ in range(420):
        x, z = rng.uniform(0, PERIOD), -0.12 - 2.6 * rng.random()
        r, color, turn = rng.uniform(0.1, 0.3), rng.choice(["#4a5072", "#41476a", "#5a6186"]), rng.uniform(0, 180)
        state = k.rng.getstate()
        for q in every(x):
            k.rng.setstate(state); k.rock(r, T(q, 0.05, z - r * 0.4) @ R("Y", turn), color, squash=(1, 0.5, 0.7))
    k.slab((-1, -0.3, -0.1), (PERIOD + 1, 0.3, 0.0), "#b9bfd9", 0)
    for _ in range(700):
        x = rng.uniform(0, PERIOD); k.rock(rng.uniform(0.02, 0.06), T(x, -0.3, rng.uniform(-0.15, 0.0)), "#a4abc9")
    k.build(mat)


# --- lab ------------------------------------------------------------------------


def lab0(mat):
    """Wall panels, pipes, screens and round tanks with something green in them."""
    k, rng = Kit("panels", 5), random.Random(3)
    for c in range(10):
        for r in range(4):
            tone = rng.uniform(0.88, 1.1)
            for q in every(c * 2 + 1):
                k.box((1.94, 0.2, 1.72), T(q, 0.5 - rng.uniform(0, 0.02), r * 1.78 + 0.9), tuple(v * tone for v in hexc("#54807a")), 0)
                for sx in (-0.85, 0.85):
                    for sz in (-0.74, 0.74):
                        k.ball(0.035, T(q + sx, 0.39, r * 1.78 + 0.9 + sz), "#86b3a8", 7, 5)
    k.slab((-1, 0.6, -1), (PERIOD + 1, 0.7, 8), "#1f3532", 0)
    for z, color, r in ((6.15, "#a8c9bf", 0.13), (5.8, "#d98a4a", 0.09), (5.52, "#7fa39b", 0.07)):
        k.rod((-1, 0.2, z), (PERIOD + 1, 0.2, z), r, color, 12, vary=0)
        for c in range(11):
            k.cyl(r * 1.35, 0.12, T(c * 2, 0.2, z) @ R("Y", 90), "#3f5f59", 12, vary=0)
    for n, x in enumerate((2.0, 9.0, 15.0)):  # tanks
        k.cyl(0.62, 0.35, T(x, -0.2, 0.18), "#3f5f59", 24, vary=0); k.cyl(0.62, 0.28, T(x, -0.2, 3.1), "#3f5f59", 24, vary=0)
        k.cyl(0.52, 2.62, T(x, -0.2, 1.65), ("#5ff0b0", "#59c8ff", "#5ff0b0")[n], 24, vary=0, mask=(0, 0, 0.5))
        for i in range(12):
            k.ball(rng.uniform(0.03, 0.08), T(x + rng.uniform(-0.3, 0.3), -0.7, rng.uniform(0.5, 2.8)), "#eafff4", 8, 6, mask=(0, 0, 0.9))
        for a in (-140, -90, -40):
            k.rod((x + 0.56 * math.cos(math.radians(a)), -0.2 + 0.56 * math.sin(math.radians(a)), 0.3), (x + 0.56 * math.cos(math.radians(a)), -0.2 + 0.56 * math.sin(math.radians(a)), 3.0), 0.03, "#86b3a8", 6)
    for n, x in enumerate((5.4, 12.0, 18.2)):  # desks with screens
        k.box((2.3, 0.6, 0.12), T(x, -0.1, 1.0), "#d5e4de", 0); k.box((2.1, 0.5, 0.9), T(x, -0.05, 0.48), "#3f5f59", 0.02)
        for i in range(3):
            k.box((0.6, 0.03, 0.22), T(x - 0.68 + i * 0.68, -0.32, 0.6), "#54807a", 0); k.box((0.2, 0.03, 0.04), T(x - 0.68 + i * 0.68, -0.34, 0.62), "#d5e4de", 0)
        for i, w in enumerate((1.15, 0.75)):
            sx = x - 0.5 + i * 1.1
            k.box((w, 0.1, 0.72), T(sx, 0.0, 1.72 + i * 0.05), "#1d2b2a", 0); k.box((w - 0.1, 0.02, 0.62), T(sx, -0.055, 1.72 + i * 0.05), "#123f3f", 0, mask=(0, 0, 0.7)); k.box((0.1, 0.08, 0.3), T(sx, 0.05, 1.22), "#86b3a8", 0)
            for j in range(6):
                hgt = 0.08 + 0.36 * abs(around(x + j * 0.7 + i, 7, 2)) * 1.8
                k.box(((w - 0.3) / 7, 0.02, hgt), T(sx - (w - 0.25) / 2 + (j + 0.5) * (w - 0.25) / 6, -0.07, 1.47 + hgt / 2), ("#5ff0b0", "#ffc24d")[j % 5 == 3], 0, mask=GLOW)
        k.cyl(0.07, 0.16, T(x + 0.95, -0.25, 1.14), "#ff8a5a", 12, vary=0)
    for c in range(5):  # lamps
        k.box((1.5, 0.3, 0.1), T(c * 4 + 2.0, -0.2, 5.15), "#eafff4", 0, mask=GLOW); k.box((1.6, 0.34, 0.08), T(c * 4 + 2.0, -0.2, 5.24), "#3f5f59", 0)
    k.build(mat)


def groundlab(mat):
    k, rng = Kit("floor", 5), random.Random(5)
    k.slab((-1, 0.1, -3), (PERIOD + 1, 0.4, -0.05), "#14211f", 0)
    for c in range(20):
        for q in every(c + 0.5):
            k.box((0.97, 0.5, 0.14), T(q, -0.08, -0.07), "#a9c6be", 0.03); k.box((0.97, 0.03, 0.05), T(q, -0.34, -0.1), "#ffc24d" if c % 2 else "#24312f", 0)
    for r, z in ((0.17, -0.5), (0.1, -0.86), (0.22, -1.4)):
        k.rod((-1, 0.0, z), (PERIOD + 1, 0.0, z), r, ("#5f8a82", "#c9804a", "#4a6f69")[int(-z)], 14, vary=0)
        for c in range(8):
            k.cyl(r * 1.25, 0.14, T(c * 2.5, 0.0, z) @ R("Y", 90), "#2f4a46", 14, vary=0)
    for c in range(10):
        k.box((0.16, 0.3, 2.6), T(c * 2, 0.02, -1.45), "#2f4a46", 0)
    k.build(mat)
