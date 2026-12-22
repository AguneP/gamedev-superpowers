"""The sets of the three level design demos, as small mesh files.

blender -b --factory-startup -P media/demo-art/levels.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is shrine (blockouts). Shapes, colors, baked light and the file layout are those of dive.py: three.js axes, 16 bytes a vertex.
The fourth number of a place says how far that corner moves in the wind.
"""
import argparse
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

sys.path.insert(0, str(Path(__file__).parent))
from dive import C, Part, at, bake, bezier, dome, few, objectify, rows_of, turn  # noqa: E402

SCALE = 8.0
# How the web shader lights a face.
MATTE, METAL, GLOW, LEAF, CLOTH, STONE, ROOF = 0, 1, 2, 3, 4, 5, 6
C.update(stone="#a79f90", stone2="#8f887c", moss="#7d8f4a", lacquer="#c8372a", lacquer2="#8f2219", wood="#5a3a28", bark="#4d3a30", tile="#3f5f68", tile2="#34505a", gold="#e9b44c",
         bronze="#7c8a5a", paper="#ff9a3c", black="#26222a", skin="#e0a878", robe="#e6dcc6", scarf="#ff4a36", straw="#e3c47c", boot="#6a4632", pants="#3e5570", grass="#9aa84a")


def scaled(x, y, z):
    return Matrix.Diagonal((x, y, z, 1))


def worn(size, color, seed, chip=0.035, cuts=3, faces=500, matrix=None, part=None, name="stone", kind=STONE):
    """A block of stone with soft, chipped edges."""
    part, bm, off = part or Part(name), bmesh.new(), Vector((seed * 5.1, seed * 2.3, seed * 9.7))
    bmesh.ops.create_cube(bm, size=1, matrix=scaled(*size))
    bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(size) * 0.10, segments=2, profile=0.6, affect="EDGES")
    long = [e for e in bm.edges if e.calc_length() > 0.12]
    bmesh.ops.subdivide_edges(bm, edges=long, cuts=cuts, use_grid_fill=True)
    bm.normal_update()
    for v in bm.verts:
        p = v.co.copy()
        edge = sorted((abs(abs(p[i]) / (size[i] / 2)) for i in range(3)), reverse=True)[1]
        bite = max(0.0, noise.noise(p * 4.0 + off) + 0.10) * edge ** 3
        v.co = p - p.normalized() * bite * chip * 4 + v.normal * noise.noise(p * 2.2 + off) * chip * 0.6
    return part.mesh(few(bm, faces), color, kind, matrix)


class Bush:
    """Leaves as small quads. Their normals point away from the middle of the puff, so a puff is lit as one soft shape."""

    def __init__(self, part, seed):
        self.part, self.rng = part, random.Random(seed)

    def puff(self, middle, size, count, leaf, colors, sway=0.1, flat=0.35):
        part, rng, middle = self.part, self.rng, Vector(middle)
        part.puffs = getattr(part, "puffs", {})
        for _ in range(count):
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
            r = rng.uniform(0.62, 1.0) ** 0.6
            p = middle + Vector((d.x * size[0], d.y * size[1], d.z * size[2])) * r
            face = (d + Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1))) * 0.7).normalized()
            side = face.orthogonal().normalized()
            side = Matrix.Rotation(rng.uniform(0, 6.28), 4, face) @ side
            up, s = face.cross(side), leaf * rng.uniform(0.7, 1.3)
            start = len(part.v)
            quad = [p - side * s, p - up * s * 0.62 + face * s * 0.12, p + side * s, p + up * s * 0.62 + face * s * 0.12]
            part.add(quad, [(0, 1, 2, 3)], rng.choice(colors), LEAF, extra=[sway * (0.6 + 0.4 * rng.random())] * 4)
            soft = (Vector((d.x / size[0], d.y / size[1], d.z / size[2])).normalized() + Vector((0, 0, flat))).normalized()
            for k in range(4):
                part.puffs[start + k] = soft


def limb(part, a, b, r0, r1, seed, color="bark", bend=0.12, steps=7, n=8):
    a, b, rng = Vector(a), Vector(b), random.Random(seed)
    side = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.4, 0.4))) * (b - a).length * bend
    line = bezier(a, a.lerp(b, 0.35) + side, a.lerp(b, 0.7) - side * 0.6, b, n)
    part.tube(line, lambda u: r0 + (r1 - r0) * u, color, MATTE, steps, extra=lambda u: 0.03 * u)
    return line


def shrine():
    parts = []

    def new(name, distance=0.6, floor=False, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    # ---- the courier, 1.8 m with the hat. Same proportions as the grey figure, so what fits one fits the other.
    torso = new("torso", 0.4, joint=(0, 0, 0.88))
    torso.lathe([(0.001, 0.78), (0.13, 0.79), (0.185, 0.84), (0.165, 0.97), (0.175, 1.10), (0.205, 1.26), (0.185, 1.36), (0.10, 1.42), (0.07, 1.46)], "robe", matrix=scaled(1.0, 0.74, 1), steps=22)
    torso.lathe([(0.180, 0.62), (0.235, 0.63), (0.205, 0.78), (0.178, 0.93), (0.15, 0.95)], "robe", matrix=scaled(1.0, 0.80, 1), steps=22)
    torso.lathe([(0.172, 0.925), (0.192, 0.93), (0.190, 1.01), (0.170, 1.015)], "scarf", matrix=scaled(1.0, 0.78, 1), steps=22)
    torso.box((0.30, 0.19, 0.36), "wood", MATTE, at(0, -0.235, 1.20), 0.05, 3)
    torso.box((0.32, 0.11, 0.06), "gold", METAL, at(0, -0.255, 1.29), 0.02)
    for k in (-1, 1):
        torso.tube([(k * 0.10, -0.33, 1.05), (k * 0.10, -0.345, 1.36)], 0.012, "straw", MATTE, 6)
    torso.tube([(-0.17, -0.24, 1.44), (0.17, -0.24, 1.44)], 0.075, "scarf", MATTE, 10)
    head = new("head", 0.3, joint=(0, 0, 1.44))
    head.ball(0.128, "skin", matrix=at(0, 0.005, 1.565), steps=18, rings=12, squash=(0.92, 0.98, 1.08))
    head.lathe([(0.075, 1.40), (0.135, 1.42), (0.150, 1.455), (0.120, 1.495), (0.08, 1.50)], "scarf", steps=18)
    head.lathe([(0.001, 1.795), (0.03, 1.785), (0.12, 1.725), (0.25, 1.655), (0.315, 1.615), (0.318, 1.605), (0.24, 1.635), (0.10, 1.69), (0.001, 1.72)][::-1], "straw", steps=26)
    for k in range(4):
        r = 0.09 + k * 0.06
        head.lathe([(r, 1.744 - k * 0.0345), (r + 0.007, 1.750 - k * 0.0345), (r + 0.014, 1.735 - k * 0.0345)][::-1], "wood", steps=26)
    for k in (-1, 1):
        head.ball(0.017, "black", METAL, at(k * 0.046, 0.123, 1.575), 8, 6)
    upper = new("upper", 0.3, joint=(0.215, 0, 1.31))
    upper.ball(0.082, "robe", matrix=at(0.215, 0, 1.31), steps=12, rings=8)
    upper.tube(bezier((0.215, 0, 1.31), (0.235, 0, 1.24), (0.24, 0, 1.15), (0.24, 0, 1.05), 8), lambda u: 0.074 + 0.016 * u, "robe", steps=12)
    fore = new("fore", 0.3, joint=(0.24, 0, 1.06))
    fore.tube([(0.24, 0, 1.08), (0.24, 0.005, 0.98), (0.24, 0.01, 0.86)], lambda u: 0.050 - 0.012 * u, "skin", steps=10)
    fore.lathe([(0.047, 0.885), (0.053, 0.89), (0.053, 0.935), (0.047, 0.94)], "scarf", matrix=at(0.24, 0.008, 0), steps=12)
    fore.ball(0.052, "skin", matrix=at(0.24, 0.012, 0.815), steps=12, rings=8, squash=(0.8, 1, 1.15))
    thigh = new("thigh", 0.3, joint=(0.095, 0, 0.86))
    thigh.tube(bezier((0.095, 0, 0.90), (0.10, 0, 0.75), (0.10, 0.01, 0.6), (0.10, 0.005, 0.46), 8), lambda u: 0.108 - 0.022 * u, "pants", steps=14)
    shin = new("shin", 0.3, joint=(0.10, 0.005, 0.47))
    shin.ball(0.084, "pants", matrix=at(0.10, 0.005, 0.47), steps=12, rings=8)
    shin.tube(bezier((0.10, 0.005, 0.47), (0.10, 0, 0.36), (0.10, -0.01, 0.24), (0.10, -0.005, 0.10), 10), lambda u: 0.080 - 0.018 * u, "straw", steps=12, ridges=5)
    shin.box((0.125, 0.255, 0.095), "boot", MATTE, at(0.10, 0.045, 0.052), 0.038, 3)

    # ---- stone
    worn((1.0, 0.62, 0.26), "stone", 1, part=new("capa", 0.5), matrix=at(0, 0, -0.13))
    worn((1.0, 0.62, 0.26), "stone2", 2, part=new("capb", 0.5), matrix=at(0, 0, -0.13), chip=0.06)
    worn((0.56, 0.52, 0.50), "stone", 3, part=new("quoin", 0.5), matrix=at(0, 0, -0.25), faces=320)
    worn((0.5, 0.42, 0.40), "stone2", 5, part=new("rubble", 0.4), faces=170, chip=0.08)
    foot = new("foot", 0.5, True)
    worn((0.52, 0.52, 0.20), "stone", 7, part=foot, matrix=at(0, 0, 0.10), faces=220)
    foot.lathe([(0.20, 0.19), (0.215, 0.22), (0.19, 0.30), (0.15, 0.31)], "stone2", STONE, steps=18)

    lamp = new("lantern", 0.7, True)
    worn((0.62, 0.62, 0.16), "stone2", 11, part=lamp, matrix=at(0, 0, 0.08), faces=240)
    lamp.lathe([(0.24, 0.15), (0.22, 0.22), (0.13, 0.28), (0.115, 0.34), (0.105, 0.78), (0.14, 0.84), (0.26, 0.90), (0.27, 0.97)], "stone", STONE, steps=20)
    lamp.lathe([(0.001, 0.975), (0.27, 0.97)], "stone", STONE, scaled(1, -1, 1), 20)
    lamp.box((0.27, 0.27, 0.27), "paper", GLOW, at(0, 0, 1.105), 0.02)
    for x in (-1, 1):
        for y in (-1, 1):
            lamp.box((0.075, 0.075, 0.28), "stone", STONE, at(x * 0.150, y * 0.150, 1.105), 0.015)
        lamp.box((0.025, 0.31, 0.03), "stone", STONE, at(x * 0.150, 0, 1.105), 0.006, 1)
        lamp.box((0.31, 0.025, 0.03), "stone", STONE, at(0, x * 0.150, 1.105), 0.006, 1)
    hat = [(0.001, 1.60), (0.045, 1.59), (0.06, 1.55), (0.03, 1.50), (0.09, 1.46), (0.20, 1.37), (0.33, 1.295), (0.43, 1.285), (0.44, 1.255), (0.36, 1.235), (0.18, 1.235)]
    lamp.lathe([(r * 1.08, z) for r, z in hat][::-1], "stone2", STONE, turn("Z", 30), 6)

    # a guardian: balls melted into one body
    lion = new("lion", 0.7, True)
    bpy.ops.object.metaball_add(type="BALL")
    meta = bpy.context.object
    meta.data.resolution = meta.data.render_resolution = 0.05
    meta.data.threshold = 0.35
    blobs = [(0, -.02, .42, .42, .9), (0, .12, .72, .40, 1), (0, .20, 1.06, .44, 1), (0, .46, 1.02, .26, .9), (0, .02, 1.22, .30, .8), (.2, .02, 1.02, .27, .9), (-.2, .02, 1.02, .27, .9), (0, -.12, .98, .3, .9), (.15, .30, .50, .19, 1), (-.15, .30, .50, .19, 1),
             (.16, .36, .28, .18, 1), (-.16, .36, .28, .18, 1), (.16, .42, .16, .19, 1), (-.16, .42, .16, .19, 1), (.24, -.10, .30, .30, 1), (-.24, -.10, .30, .30, 1), (.25, .10, .15, .20, 1), (-.25, .10, .15, .20, 1), (0, -.42, .50, .24, 1), (0, -.50, .76, .24, 1), (0, -.44, 1.0, .20, 1),
             (.15, .16, 1.38, .14, 1), (-.15, .16, 1.38, .14, 1), (.10, .52, 1.13, .12, .9), (-.10, .52, 1.13, .12, .9)]
    meta.data.elements.remove(meta.data.elements[0])
    for x, y, z, r, s in blobs:
        e = meta.data.elements.new()
        e.co, e.radius, e.stiffness = (x, y, z), r, 2.0 * s
    bpy.context.view_layer.update()
    bm = bmesh.new()
    bm.from_mesh(bpy.data.meshes.new_from_object(meta.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bpy.data.objects.remove(meta)
    for v in bm.verts:   # curls in the mane, chips elsewhere
        p = v.co.copy()
        mane = max(0, 1 - ((p.y + 0.02) ** 2 / 0.09 + (p.z - 1.12) ** 2 / 0.14)) if p.y < 0.33 else 0
        v.co += v.normal * (mane * 0.05 * math.sin(p.x * 34) * math.sin(p.z * 34 + p.y * 20) + 0.012 * noise.noise(p * 5))
    lion.mesh(few(bm, 2600), "stone", STONE, at(0, 0, 0.42))
    for x in (-1, 1):
        lion.ball(0.036, "gold", METAL, at(x * 0.125, 0.665, 1.535), 8, 6)
    lion.ball(0.058, "stone2", STONE, at(0, 0.755, 1.44), 10, 6, (1.3, 0.8, 0.8))
    worn((0.78, 1.25, 0.30), "stone2", 17, part=lion, matrix=at(0, 0.02, 0.33), faces=300)
    worn((0.92, 1.42, 0.20), "stone", 18, part=lion, matrix=at(0, 0.02, 0.10), faces=300)

    # ---- wood and tiles. One metre of roof along x; the ridge is at 0 and the eaves hang below.
    def slope(t):   # from the ridge (0) to the eave (1): how far out, how high
        return 2.55 * t, 1.62 * (1 - t) ** 1.55 + 0.12 * max(0, t - 0.75) ** 2 * 16
    roof = new("roof", 0.7)
    for side in (-1, 1):
        flip = scaled(1, side, 1)
        rows = [slope(t / 12) for t in range(13)]
        for k in range(5):
            x = -0.4 + k * 0.2
            pipe = [Vector((x, y, z + 0.055)) for y, z in rows]
            roof.tube(pipe, 0.056, "tile", ROOF, 8, flip)
            roof.lathe([(0.001, 0.02), (0.05, 0.018), (0.066, 0.0), (0.066, -0.03)], "gold", METAL, flip @ at(x, rows[-1][0] + 0.01, rows[-1][1] + 0.055) @ turn("X", -90), 10)
        for i in range(12):
            (y0, z0), (y1, z1) = rows[i], rows[i + 1]
            for z, top in ((0.0, True), (-0.10, False)):
                quad = [(-0.5, y0, z0 + z), (0.5, y0, z0 + z), (0.5, y1, z1 + z), (-0.5, y1, z1 + z)]
                roof.add(quad, [(0, 1, 2, 3) if not top else (3, 2, 1, 0)], "tile2" if top else "lacquer2", ROOF if top else MATTE, flip)
            if i % 2:
                roof.box((1.0, 0.05, 0.03), "tile2", ROOF, flip @ at(0, y1 - 0.02, z1 + 0.015), 0.01, 1)
        y, z = rows[-1]
        roof.box((1.0, 0.07, 0.15), "lacquer", MATTE, flip @ at(0, y - 0.02, z - 0.06), 0.015)
        for k in range(3):   # rafters
            roof.box((0.09, 1.5, 0.10), "lacquer", MATTE, flip @ at(-0.33 + k * 0.33, y - 0.78, z + 0.00) @ turn("X", -8), 0.012, 1)
    roof.box((1.0, 0.26, 0.20), "tile2", ROOF, at(0, 0, 1.74), 0.03)
    roof.tube([(-0.5, 0, 1.88), (0.5, 0, 1.88)], 0.10, "tile", ROOF, 12)
    beam = new("beam", 0.7)   # under the eaves: what the head can hit
    for y in (-1.55, 1.55):
        beam.box((1.0, 0.24, 0.26), "lacquer", MATTE, at(0, y, 0.13), 0.02)
        beam.box((1.0, 0.30, 0.07), "gold", METAL, at(0, y, 0.29), 0.01)
    beam.box((0.22, 3.0, 0.20), "lacquer", MATTE, at(0, 0, 0.12), 0.02)
    beam.box((1.0, 3.0, 0.05), "wood", MATTE, at(0, 0, 0.28), 0.01)
    tip = new("tip", 0.8)   # the end of the roof, curling up. It looks along +x.
    for side in (-1, 1):
        flip = scaled(1, side, 1)
        rows = [slope(t / 12) for t in range(13)]
        up = lambda t: 0.34 * t ** 3
        for i in range(12):
            t0, t1 = i / 12, (i + 1) / 12
            (y0, z0), (y1, z1) = rows[i], rows[i + 1]
            a, b = 0.10 + 0.45 * t0 ** 2, 0.10 + 0.45 * t1 ** 2
            for z, top in ((0.0, True), (-0.10, False)):
                quad = [(0, y0, z0 + z), (a, y0, z0 + z + up(t0)), (b, y1, z1 + z + up(t1)), (0, y1, z1 + z)]
                tip.add(quad, [(0, 1, 2, 3) if not top else (3, 2, 1, 0)], "tile2" if top else "lacquer2", ROOF if top else MATTE, flip)
        edge = [Vector((0.10 + 0.45 * (i / 12) ** 2, rows[i][0], rows[i][1] + up(i / 12) + 0.03)) for i in range(13)] + [Vector((0.66, 2.70, rows[-1][1] + 0.52)), Vector((0.70, 2.74, rows[-1][1] + 0.70))]
        tip.tube(edge, lambda u: 0.095 - 0.045 * u, "tile", ROOF, 10, flip)
        tip.ball(0.06, "gold", METAL, flip @ at(0.70, 2.74, rows[-1][1] + 0.74), 10, 8)
        tip.add([(0.04, y, z - 0.10) for y, z in rows] + [(0.04, 0, -0.02)], [tuple(range(13, -1, -1))], "robe", MATTE, flip)
    tip.box((0.10, 0.12, 0.9), "lacquer", MATTE, at(0.07, 0, 1.15), 0.015)
    tip.box((0.10, 2.9, 0.12), "lacquer", MATTE, at(0.07, 0, 0.62), 0.015)
    tip.tube(bezier((0, 0, 1.84), (0.25, 0, 1.86), (0.42, 0, 2.02), (0.36, 0, 2.36), 10), lambda u: 0.13 - 0.07 * u, "gold", METAL, 10)
    post = new("post", 0.5)   # one metre, stretched to fit
    post.lathe([(0.125, 0.0), (0.125, 1.0)], "lacquer", MATTE, steps=18)
    ring = new("ring", 0.3)
    ring.lathe([(0.124, -0.07), (0.145, -0.06), (0.145, 0.06), (0.124, 0.07)], "gold", METAL, steps=18)
    hung = new("hung", 0.4)   # a paper lamp hanging from 0
    hung.tube([(0, 0, 0), (0, 0, -0.16)], 0.012, "black", MATTE, 6)
    ribs = [(0.10, -0.17)] + [((0.12 + 0.09 * math.sin(math.pi * k / 12)) * (1 + 0.05 * (k % 2)), -0.18 - 0.36 * k / 12) for k in range(13)] + [(0.10, -0.55)]
    hung.lathe(ribs[::-1], "scarf", GLOW, steps=18)
    for z in (-0.165, -0.565):
        hung.lathe([(0.001, z - 0.02), (0.105, z - 0.02), (0.105, z + 0.02), (0.001, z + 0.02)], "black", steps=14)
    hung.tube([(0, 0, -0.58), (0, 0, -0.80)], lambda u: 0.012 + 0.018 * u, "gold", CLOTH, 6, extra=lambda u: 0.06 * u)
    flag = new("banner", 0.3)   # a tall cloth on a pole
    flag.tube([(0, 0, -0.1), (0, 0, 3.5)], 0.035, "wood", MATTE, 8)
    flag.ball(0.065, "gold", METAL, at(0, 0, 3.55), 10, 8)
    flag.tube([(-0.05, 0, 3.36), (0.72, 0, 3.36)], 0.022, "wood", MATTE, 6)
    cols, rows = 5, 16
    cloth = [(0.05 + 0.60 * i / cols, 0.0, 3.34 - 2.55 * j / rows) for j in range(rows + 1) for i in range(cols + 1)]
    for shift, order in ((-0.006, 1), (0.006, -1)):
        for j in range(rows):
            for i in range(cols):
                q = [j * (cols + 1) + i, (j + 1) * (cols + 1) + i, (j + 1) * (cols + 1) + i + 1, j * (cols + 1) + i + 1][::order]
                stripe = "scarf" if not (j in (1, 14) or (4 <= j <= 9 and 1 <= i <= 3 and (j + i) % 2)) else "gold"
                flag.add([(cloth[n][0], shift, cloth[n][2]) for n in q], [(0, 1, 2, 3)], stripe, CLOTH, extra=[0.30 * (cloth[n][0] / 0.65) * (0.35 + 0.65 * (3.34 - cloth[n][2]) / 2.55) for n in q])

    # ---- the goal: a bell in its frame. The runner passes under the beam and strikes it.
    frame = new("frame", 0.9, True)
    for x in (-1.0, 1.0):
        for y in (-0.62, 0.62):
            frame.tube([(x * 1.12, y * 1.15, 0), (x, y, 2.9)], 0.125, "lacquer", MATTE, 16)
            frame.lathe([(0.20, -0.02), (0.22, 0.0), (0.22, 0.16), (0.15, 0.20)], "gold", METAL, at(x * 1.12, y * 1.15, 0), 16)
        frame.box((0.18, 1.9, 0.24), "lacquer", MATTE, at(x, 0, 2.62), 0.02)
        frame.box((0.12, 1.5, 0.16), "lacquer", MATTE, at(x * 1.07, 0, 1.0), 0.02)
    frame.box((2.9, 0.28, 0.30), "lacquer", MATTE, at(0, 0, 2.90), 0.03)
    frame.box((3.3, 1.9, 0.10), "wood", MATTE, at(0, 0, 3.10), 0.02)
    for side in (-1, 1):
        flip = scaled(1, side, 1)
        for i in range(8):
            y0, y1 = i / 8 * 1.25, (i + 1) / 8 * 1.25
            z0, z1 = (3.15 + 0.62 * (1 - v / 1.25) ** 1.5 for v in (y0, y1))
            lift = lambda x, y: 0.22 * abs(x / 1.85) ** 3 * (y / 1.25)
            for a in range(10):
                x0, x1 = -1.85 + 0.37 * a, -1.85 + 0.37 * (a + 1)
                frame.add([(x0, y0, z0 + lift(x0, y0)), (x0, y1, z1 + lift(x0, y1)), (x1, y1, z1 + lift(x1, y1)), (x1, y0, z0 + lift(x1, y0))], [(0, 1, 2, 3)], "tile2", ROOF, flip)
        for a in range(16):
            x = -1.78 + 3.56 * a / 15
            frame.tube([Vector((x, v * 1.25, 3.19 + 0.62 * (1 - v) ** 1.5 + 0.22 * abs(x / 1.85) ** 3 * v)) for v in (i / 8 for i in range(9))], 0.05, "tile", ROOF, 7, flip)
    frame.tube([(-1.95, 0, 3.95), (-1.6, 0, 3.86), (0, 0, 3.84), (1.6, 0, 3.86), (1.95, 0, 3.95)], 0.10, "tile", ROOF, 10)
    for x in (-1.98, 1.98):
        frame.ball(0.11, "gold", METAL, at(x, 0, 3.98), 12, 8)
    bell = new("bell", 0.6, joint=(0, 0, 2.74))
    bell.lathe([(0.52, 1.18), (0.60, 1.20), (0.60, 1.29), (0.555, 1.34), (0.535, 1.55), (0.51, 1.90), (0.47, 2.14), (0.36, 2.32), (0.20, 2.40), (0.001, 2.42)], "bronze", METAL, steps=32)
    bell.lathe([(0.001, 2.30), (0.30, 2.24), (0.42, 2.05), (0.50, 1.40), (0.52, 1.18)], "black", METAL, scaled(1, -1, 1), 24)
    for z in (1.60, 1.95):
        bell.lathe([(0.52, z - 0.03), (0.556, z - 0.02), (0.550, z + 0.02), (0.50, z + 0.03)], "gold", METAL, steps=32)
    for k in range(20):
        a = 2 * math.pi * k / 20
        for z in (2.03, 2.11):
            bell.ball(0.026, "gold", METAL, at((0.495 - (z - 2.03) * 0.35) * math.cos(a), (0.495 - (z - 2.03) * 0.35) * math.sin(a), z), 6, 4)
    bell.tube(bezier((-0.14, 0, 2.38), (-0.16, 0, 2.62), (0.16, 0, 2.62), (0.14, 0, 2.38), 10), 0.045, "gold", METAL, 8)
    bell.tube([(0, 0, 2.56), (0, 0, 2.80)], 0.03, "black", METAL, 6)

    # ---- what grows
    reds = ["#e2482c", "#f0672f", "#f58a34", "#d2352b", "#f7a63f"]
    maple = new("maple", 0.8, True)
    trunk = limb(maple, (0, 0, -0.2), (0.35, 0.05, 1.55), 0.20, 0.11, 2, bend=0.20)
    for k in range(5):
        a = 2 * math.pi * k / 5
        limb(maple, (0, 0, 0.12), (0.38 * math.cos(a), 0.38 * math.sin(a), -0.12), 0.10, 0.03, k, n=4)
    bush, rng, top = Bush(maple, 5), random.Random(12), trunk[-1]
    for k in range(9):
        a, r = 2.4 * k, 0.55 + 0.11 * k
        tip_at = top + Vector((math.cos(a) * r, math.sin(a) * r * 0.75, 0.45 + 0.17 * ((k * 5) % 9)))
        limb(maple, trunk[-3] if k % 2 else top, tip_at, 0.07, 0.02, k + 20, n=5, steps=6)
        bush.puff(tip_at + Vector((0, 0, 0.12)), (0.66, 0.58, 0.40), 150, 0.115, reds, 0.12)
    bush.puff(top + Vector((0.05, 0, 1.75)), (0.72, 0.62, 0.45), 190, 0.115, reds, 0.14)
    greens = ["#4f7a4a", "#5f8a4c", "#3f6a48", "#7a9a52"]
    pine = new("pine", 0.8)   # grows out of a wall at 0, towards +x and up
    stem = limb(pine, (-0.3, 0, -0.1), (1.35, 0.0, 0.75), 0.15, 0.07, 9, bend=0.25, n=9)
    bush = Bush(pine, 8)
    for k, (i, up, r) in enumerate(((4, 0.35, 0.50), (6, 0.45, 0.60), (8, 0.35, 0.66), (9, 0.85, 0.52), (5, 0.95, 0.42))):
        end = stem[i] + Vector((0.12 * k - 0.2, 0.32 * math.sin(k * 2.3), up))
        limb(pine, stem[i], end, 0.045, 0.02, k + 40, n=4, steps=5)
        bush.puff(end, (r, r * 0.8, 0.17), 130, 0.10, greens, 0.05, 0.8)
    vine = new("vine", 0.4)   # hangs from 0 against a wall, towards the viewer
    bush = Bush(vine, 3)
    for k in range(6):
        x, long = -0.45 + 0.18 * k, 0.5 + 0.9 * abs(math.sin(k * 2.1 + 1))
        vine.tube([(x, 0, 0.02), (x + 0.03, -0.07, -0.1), (x - 0.02, -0.05, -long)], 0.012, "moss", MATTE, 4, extra=lambda u: 0.05 * u)
        for j in range(int(long * 9)):
            bush.puff((x, -0.06, -0.02 - j / 9), (0.10, 0.05, 0.07), 5, 0.062, ["#4f7236", "#64863c", "#3f6034", "#84994a"], 0.02 + 0.05 * j / 9)
    tuft = new("tuft", 0.3, True)
    rng = random.Random(6)
    for k in range(26):
        a, d, h = rng.uniform(0, 6.28), rng.uniform(0, 0.24), rng.uniform(0.16, 0.42)
        foot_at, lean = Vector((math.cos(a) * d, math.sin(a) * d * 0.7, -0.02)), Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0.05, 0.20)
        side = Vector((-math.sin(a), math.cos(a), 0)) * 0.017
        tuft.add([foot_at - side, foot_at + side, foot_at + lean * 0.45 + side * 0.8 + Vector((0, 0, h * 0.6)), foot_at + lean * 0.45 - side * 0.8 + Vector((0, 0, h * 0.6)), foot_at + lean + Vector((0, 0, h))],
                 [(0, 1, 2, 3), (3, 2, 4)], rng.choice(["grass", "#b7b054", "#7f9440", "#d8b85a"]), LEAF, extra=[0, 0, 0.05, 0.05, 0.12])

    # ---- far away: towers of rock with trees on them, 10 m tall here and made larger on the page
    for n, (seed, wide) in enumerate(((4, 1.25), (9, 0.95), (15, 1.6))):
        crag, bm, off = new(f"crag{n}", 3.0), bmesh.new(), Vector((seed * 3.3, seed * 1.7, seed))
        rings, steps = 46, 40
        grid = []
        for i in range(rings + 1):
            h = i / rings
            row = []
            for k in range(steps):
                a = 2 * math.pi * k / steps
                d = Vector((math.cos(a), math.sin(a), 0))
                p = d * wide + Vector((0, 0, h * 10))
                gully = abs(noise.noise(Vector((d.x * 1.6, d.y * 1.6, h * 1.3)) + off))
                r = wide * (1.12 - 0.35 * h ** 2 - 0.5 * max(0, h - 0.86) * 5 * max(0, h - 0.86) * 5) * (0.62 + 0.75 * gully + 0.16 * noise.noise(p * 1.1 + off) + 0.05 * noise.noise(p * 3.7 + off))
                r *= 1 - 0.10 * ((h * 13 + 0.4 * noise.noise(p + off)) % 1) ** 3
                row.append(bm.verts.new(d * max(0.02, r) + Vector((0.4 * noise.noise(Vector((h * 2, seed, 0))), 0, h * 10 * (1 + 0.05 * noise.noise(d * 1.4 + off)) - 10))))
            grid.append(row)
        for i in range(rings):
            for k in range(steps):
                bm.faces.new((grid[i][k], grid[i][(k + 1) % steps], grid[i + 1][(k + 1) % steps], grid[i + 1][k]))
        bm.faces.new(grid[-1])
        bm.normal_update()
        bush = Bush(crag, seed)
        spots = [v.co.copy() for row in grid[14:] for v in row if v.normal.z > 0.35 or noise.noise(v.co * 0.9 + off) > 0.42]
        crag.mesh(few(bm, 2400), "#b5a08c", STONE)
        rng = random.Random(seed)
        for p in rng.sample(spots, min(46, len(spots))) + [Vector((0.3 * wide * math.cos(k), 0.3 * wide * math.sin(k * 1.7), 0.05)) for k in range(6)]:
            bush.puff(p, (0.22, 0.22, 0.16), 26, 0.055, ["#5b7a48", "#6d8a4a", "#c96a35", "#4b6a48", "#d98a3c"] if rng.random() < 0.3 else ["#4b6a48", "#5b7a48", "#6d8a4a"], 0.0)
    crane = new("crane", 0.3)   # wings along x, flying to +y. The fourth number lifts the wing.
    crane.tube([(0, -0.36, 0), (0, -0.1, 0.02), (0, 0.2, 0.02), (0, 0.55, 0.05)], lambda u: 0.012 + 0.07 * math.sin(math.pi * min(1, u * 1.25)) ** 1.2, "robe", MATTE, 8)
    for s in (-1, 1):
        for i, (x0, x1, w0, w1) in enumerate(((0.03, 0.42, 0.16, 0.15), (0.42, 0.80, 0.15, 0.11), (0.80, 1.12, 0.11, 0.02))):
            q = [(s * x0, w0, 0.03), (s * x1, w1 - 0.04 * i, 0.03), (s * x1, -w1 - 0.10 * i, 0.03), (s * x0, -w0, 0.03)]
            crane.add(q, [(0, 1, 2, 3)[::s], (0, 1, 2, 3)[::-s]], "robe" if i < 2 else "black", CLOTH, extra=[x0, x1, x1, x0])
    return parts


SETS = {"shrine": shrine}


def soften(ob, part):
    """Leaves keep the normal of the puff they belong to."""
    puffs = getattr(part, "puffs", None)
    if puffs:
        ob.data.normals_split_custom_set_from_vertices([puffs.get(i, (0, 0, 0)) for i in range(len(ob.data.vertices))])


def main():
    options = argparse.ArgumentParser()
    options.add_argument("set", choices=SETS)
    options.add_argument("out", type=Path)
    options.add_argument("--samples", type=int, default=64)
    options = options.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    groups, verts, tris, start, count = {}, [], [], 0, 0
    for part, distance, floor in SETS[options.set]():
        ob = objectify(part)
        soften(ob, part)
        bake([ob], options.samples, distance, floor)
        v, t = rows_of(part, ob)
        size = max(1.0, float(np.abs(v[:, :3]).max()) / SCALE)
        v[:, :3] /= size
        j = part.joint
        groups[part.name] = {"start": count, "count": int(t.size), "first": start, "vertices": len(v), "joint": [round(j.x, 4), round(j.z, 4), round(-j.y, 4)], "size": round(size, 5)}
        verts.append(v)
        tris.append(t)
        start, count = start + len(v), count + int(t.size)
    v, t = np.concatenate(verts), np.concatenate(tris)
    place = np.round(v[:, :4] / SCALE * 32767).astype("<i2")
    turned = np.round(np.concatenate([np.clip(v[:, 4:7], -1, 1), np.clip(v[:, 7:8], 0, 1)], 1) * 127).astype(np.int8)
    raw = place.tobytes() + turned.tobytes() + v[:, 8:12].astype(np.uint8).tobytes() + t.astype("<u2").tobytes()
    assert max(g["vertices"] for g in groups.values()) < 65536
    options.out.mkdir(parents=True, exist_ok=True)
    (options.out / f"{options.set}.bin").write_bytes(raw)
    (options.out / f"{options.set}.json").write_text(json.dumps({"vertices": len(v), "indices": int(t.size), "scale": SCALE, "parts": groups}) + "\n", encoding="utf-8", newline="\n")
    print("SET", options.set, len(v), "vertices", len(t), "triangles", len(raw) // 1024, "KB", {k: g["count"] // 3 for k, g in groups.items()})


main()
