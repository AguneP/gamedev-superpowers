"""The sets of the three level design demos, as small mesh files.

blender -b --factory-startup -P media/demo-art/levels.py -- SET web/public/handbook/assets/levels [--samples 64]

SET is shrine (blockouts), cistern (guiding with shape and light) or garden (level flow). Shapes, colors, baked light and the file layout are those of dive.py: three.js axes, 16 bytes a vertex.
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


def cistern():
    """A flooded hall under a city. Water is at 0. Bays are 5 m, columns 5.2 m to the spring of the vault, the way in looks along +y."""
    parts = []
    C.update(marble="#b9b2a2", marble2="#a39b8a", brick="#a5866a", plank="#6b4a33", plank2="#54382a", cloak="#7c3f35", bone="#e9e2cc", iron="#3a3a42")

    def new(name, distance=0.8, floor=False, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    column = new("column", 0.7)
    worn((1.25, 1.25, 0.9), "marble2", 1, part=column, matrix=at(0, 0, -0.10), faces=420)
    column.lathe([(0.60, 0.33), (0.63, 0.38), (0.63, 0.46), (0.56, 0.52), (0.50, 0.55), (0.50, 0.60), (0.55, 0.64), (0.55, 0.72), (0.46, 0.78)], "marble", STONE, steps=32)
    rings, steps = 26, 40
    rows = []
    for i in range(rings + 1):
        h = i / rings
        r = 0.43 - 0.055 * h ** 1.6
        flute = 0.022 * min(1, 8 * h) * min(1, 8 * (1 - h))
        rows += [((r - flute * abs(math.sin(k * math.pi * 10 / steps))) * math.cos(2 * math.pi * k / steps), (r - flute * abs(math.sin(k * math.pi * 10 / steps))) * math.sin(2 * math.pi * k / steps), 0.76 + 3.55 * h) for k in range(steps)]
    column.add(rows, [(i * steps + k, i * steps + (k + 1) % steps, (i + 1) * steps + (k + 1) % steps, (i + 1) * steps + k) for i in range(rings) for k in range(steps)], "marble", STONE)
    column.lathe([(0.37, 4.29), (0.43, 4.31), (0.43, 4.37), (0.375, 4.40), (0.38, 4.60), (0.44, 4.82), (0.56, 4.98)], "marble", STONE, steps=32)
    for tier, (count, z, tall, out) in enumerate(((8, 4.38, 0.34, 0.16), (8, 4.52, 0.46, 0.24))):
        for k in range(count):
            spin = turn("Z", 360 * (k + 0.5 * tier) / count)
            leaf = []
            for j in range(8):
                t = j / 7
                y = 0.385 + 0.03 * t + out * max(0, t - 0.45) ** 1.6 * 3.0
                leaf.append((y, z + tall * (t - 0.45 * max(0, t - 0.72) ** 1.3 * 3), 0.125 * math.sin(math.pi * (0.16 + 0.80 * t)) ** 0.7))
            verts = [(s * w, y + (0.0 if s else 0.028), h) for y, h, w in leaf for s in (-1, 0, 1)]
            faces = [f for j in range(7) for f in ((j * 3, j * 3 + 1, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5, j * 3 + 4))]
            column.add(verts, [f[::-1] for f in faces], "marble", STONE, spin)
    for k in range(4):
        ring = [(0.075 * (1 - a / 26) * math.cos(a * 0.62), 0, 0.075 * (1 - a / 26) * math.sin(a * 0.62)) for a in range(22)]
        column.tube(ring, 0.030, "marble", STONE, 6, turn("Z", 45 + 90 * k) @ at(0, 0.62, 4.92) @ turn("Z", 90))
    worn((1.18, 1.18, 0.18), "marble", 4, part=column, matrix=at(0, 0, 5.08), faces=260, chip=0.02)
    stump = new("stump", 0.8)
    worn((1.25, 1.25, 0.9), "marble2", 8, part=stump, matrix=at(0, 0, -0.16), faces=420)
    worn((0.80, 0.80, 0.55), "marble", 9, part=stump, matrix=at(0.04, 0, 0.42) @ turn("Z", 20) @ turn("X", 6), faces=320, chip=0.10)
    fallen = new("fallen", 0.8)
    fallen.lathe([(0.001, 0.0), (0.36, 0.02), (0.41, 0.08), (0.43, 2.4), (0.38, 2.5), (0.001, 2.44)], "marble", STONE, at(0, 0, 0.12) @ turn("Z", 24) @ turn("X", 82), 26)
    worn((0.9, 0.7, 0.6), "marble2", 14, part=fallen, matrix=at(1.05, 0.5, 0.02) @ turn("Y", 24) @ turn("Z", 40), faces=300, chip=0.09)
    worn((0.6, 0.5, 0.5), "marble2", 15, part=fallen, matrix=at(-0.95, 0.9, 0.0) @ turn("X", 24) @ turn("Z", 10), faces=260, chip=0.09)

    # one bay of the vault: two barrels crossing. The other one has lost its middle, and the day comes in.
    for name, broken in (("vault", False), ("hole", True)):
        vault, n = new(name, 3.0), 26
        high = lambda x, y: 5.17 + max(math.sqrt(max(0, 6.25 - x * x)), math.sqrt(max(0, 6.25 - y * y))) * 0.92
        spot = lambda i, j: (-2.5 * math.cos(math.pi * i / n), -2.5 * math.cos(math.pi * j / n))
        grid = [(*spot(i, j), high(*spot(i, j))) for j in range(n + 1) for i in range(n + 1)]
        faces = []
        for j in range(n):
            for i in range(n):
                q = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i]
                mid = sum((Vector(grid[k]) for k in q), Vector()) / 4
                if not broken or mid.xy.length > 1.35 + 0.45 * noise.noise(Vector((mid.x * 1.7, mid.y * 1.7, 3.1))):
                    faces.append(q[::-1])
        vault.add(grid, faces, "brick", 7)
        for side in range(4):   # the arch along each edge
            spin = turn("Z", 90 * side)
            line = [Vector((2.5 * math.cos(math.pi * k / 20), 2.5, 5.15 + 2.32 * math.sin(math.pi * k / 20))) for k in range(21)]
            for a, b in zip(line, line[1:]):
                mid, d = (a + b) / 2, b - a
                vault.box((d.length * 0.985, 0.62, 0.26), "marble2", STONE, spin @ at(*mid) @ Matrix.Rotation(math.atan2(d.x, d.z) - math.pi / 2, 4, "Y"), 0.02, 1)

    # a bay of wall with a way through it, and the same without
    r, spring, n = 1.30, 1.75, 16
    gate = new("gate", 1.6)
    inner = [(-r, -1.0), (-r, spring)] + [(-r * math.cos(math.pi * k / n), spring + r * math.sin(math.pi * k / n)) for k in range(1, n)] + [(r, spring), (r, -1.0)]
    outer = [(-2.5, -1.0), (-2.5, spring)] + [(max(-2.5, min(2.5, -7.5 * math.cos(math.pi * k / n) / max(0.45, abs(math.cos(math.pi * k / n)) + math.sin(math.pi * k / n)))), 7.6) if 3 <= k <= n - 3 else (-2.5 if k < 3 else 2.5, spring + (7.6 - spring) * min(k, n - k) / 3) for k in range(1, n)] + [(2.5, spring), (2.5, -1.0)]
    m = len(inner)
    gate.add([(x, 0, z) for x, z in outer] + [(x, 0, z) for x, z in inner], [(k, k + m, k + 1 + m, k + 1) for k in range(m - 1)], "brick", 7)
    deep = 5.0
    gate.add([(x, y, z) for y in (0, 0.8, 2.0, 3.5, deep) for x, z in inner], [(j * m + k, (j + 1) * m + k, (j + 1) * m + k + 1, j * m + k + 1) for j in range(4) for k in range(m - 1)], "brick", 7)
    for side in (-1, 1):
        for k in range(4):
            worn((0.52 if k % 2 else 0.40, 0.50, 0.66), "marble" if k % 2 else "marble2", 30 + k + side, part=gate, matrix=at(side * (r + (0.24 if k % 2 else 0.18)), -0.08, -0.55 + 0.67 * k), faces=200, chip=0.02)
        worn((0.80, 0.62, 0.17), "marble", 40 + side, part=gate, matrix=at(side * (r + 0.26), -0.10, spring + 0.20), faces=160, chip=0.015)
    for k in range(11):
        a = math.pi * (k + 0.5) / 11
        key = k == 5
        worn((0.50 if not key else 0.72, 0.50 if not key else 0.66, 0.415), "marble" if k % 2 else "marble2", 50 + k, part=gate, matrix=at(-(r + 0.26) * math.cos(a), -0.08, spring + 0.24 + (r + 0.26) * math.sin(a)) @ turn("Y", -(180 - math.degrees(a))), faces=180, chip=0.02)
    wall = new("wall", 1.6)
    wall.add([(-2.5, 0, -1), (2.5, 0, -1), (2.5, 0, 7.6), (-2.5, 0, 7.6)], [(0, 1, 2, 3)], "brick", 7)
    for k in range(5):
        worn((1.0, 0.30, 0.42), "marble2", 70 + k, part=wall, matrix=at(-2 + k, -0.06, 0.10), faces=160, chip=0.03)
    plug = new("plug", 1.2)   # what ends a false way
    rng = random.Random(3)
    for k in range(20):
        z = 0.1 + 2.7 * (k / 20) ** 1.1
        worn((rng.uniform(0.6, 1.1), 0.7, rng.uniform(0.5, 0.8)), rng.choice(("marble2", "brick", "marble")), 80 + k, part=plug, matrix=at(rng.uniform(-0.95, 0.95) * (1 - 0.5 * k / 20), rng.uniform(-0.5, 0.3) + 0.25 * z, z - 0.2) @ turn("Z", rng.uniform(0, 90)) @ turn("X", rng.uniform(-30, 30)), faces=130, chip=0.09)
    boards = new("boards", 0.6)
    for k, (z, tilt) in enumerate(((0.45, 4), (1.05, -7), (1.65, 5), (2.25, -4), (1.3, 38))):
        boards.box((3.1 if k < 4 else 3.5, 0.07, 0.30), "plank" if k % 2 else "plank2", MATTE, at(0, -0.40 - 0.08 * (k == 4), z) @ turn("Y", tilt), 0.015, 1)
        for x in (-1.38, 1.38):
            boards.ball(0.035, "iron", METAL, at(0, -0.45 - 0.08 * (k == 4), z) @ turn("Y", tilt) @ at(x, 0, 0.05), 6, 4)

    # ---- the boat and its traveller, looking along +y
    boat = new("boat", 0.6)
    hull, ribs, around = [], 18, 9
    for shell in (0.0, 0.045):
        for i in range(ribs + 1):
            t = i / ribs * 2 - 1
            half = 0.56 * (1 - abs(t) ** 2.6) + 0.015 - shell * 0.6
            keel, rim = -0.17 + 0.42 * abs(t) ** 3.2 + shell, 0.30 + 0.42 * abs(t) ** 2.8
            for k in range(around):
                a = math.pi * k / (around - 1)
                hull.append((-max(0.004, half) * math.cos(a) * (0.86 + 0.14 * math.sin(a)), t * 2.0, rim - (rim - keel) * math.sin(a) ** 0.8))
    layer = (ribs + 1) * around
    for s in (0, 1):
        q = [(s * layer + i * around + k, s * layer + (i + 1) * around + k, s * layer + (i + 1) * around + k + 1, s * layer + i * around + k + 1) for i in range(ribs) for k in range(around - 1)]
        boat.add(hull, q[::-1] if s == 0 else [f[::-1] for f in q], "plank" if s == 0 else "plank2", MATTE)
    for side in (-1, 1):
        line = [((0.56 * (1 - abs(t) ** 2.6) + 0.02) * side, t * 2.0, 0.31 + 0.42 * abs(t) ** 2.8) for t in (i / 18 * 2 - 1 for i in range(19))]
        boat.tube(line, 0.032, "lacquer", MATTE, 7)
    for y in (-0.55, 0.65):
        boat.box((0.98, 0.24, 0.05), "plank", MATTE, at(0, y, 0.20), 0.012)
    boat.tube(bezier((0, 1.92, 0.70), (0, 2.05, 0.95), (0, 2.0, 1.22), (0, 1.80, 1.24), 8), 0.026, "iron", METAL, 7)
    boat.box((0.17, 0.17, 0.21), "paper", GLOW, at(0, 1.80, 1.02), 0.02)
    for z in (0.90, 1.14):
        boat.lathe([(0.001, z - 0.018), (0.125, z - 0.018), (0.125, z + 0.018), (0.001, z + 0.03)], "iron", METAL, at(0, 1.80, 0), 10)
    boat.lathe([(0.27, 0.05), (0.30, 0.08), (0.25, 0.50), (0.20, 0.95), (0.215, 1.18), (0.15, 1.33), (0.07, 1.40)], "cloak", MATTE, at(0, -1.05, 0.02), 18)
    boat.ball(0.150, "cloak", MATTE, at(0, -1.05, 1.52), 16, 10, (0.92, 1.02, 1.12))
    boat.lathe([(0.001, 1.80), (0.05, 1.74), (0.14, 1.60)][::-1], "cloak", MATTE, at(0, -1.12, -0.04), 12)
    boat.ball(0.105, "skin", MATTE, at(0, -0.97, 1.51), 12, 8)
    boat.tube(bezier((0.18, -1.05, 1.24), (0.34, -1.00, 1.16), (0.42, -0.86, 1.12), (0.44, -0.72, 1.20), 7), lambda u: 0.075 - 0.02 * u, "cloak", MATTE, 9)
    boat.tube(bezier((-0.16, -1.05, 1.22), (-0.24, -0.86, 1.06), (0.10, -0.68, 0.98), (0.42, -0.70, 1.00), 7), lambda u: 0.072 - 0.02 * u, "cloak", MATTE, 9)
    for z in (1.0, 1.22):
        boat.ball(0.05, "skin", MATTE, at(0.45, -0.70, z), 8, 6)
    pole = new("pole", 0.3, joint=(0.47, -0.70, 1.1))
    pole.tube([(0.47, -0.70, -1.2), (0.47, -0.70, 2.7)], 0.024, "straw", MATTE, 7)

    # ---- things that pull the eye
    post = new("post", 0.5)
    post.tube([(0, 0, -0.8), (0.01, 0, 0.5), (0, 0, 1.02)], lambda u: 0.115 - 0.02 * u, "bone", MATTE, 12)
    post.lathe([(0.105, 1.00), (0.135, 1.02), (0.135, 1.10), (0.06, 1.17), (0.001, 1.18)], "bone", MATTE, steps=12)
    post.lathe([(0.11, 0.66), (0.128, 0.68), (0.128, 0.80), (0.11, 0.82)], "scarf", MATTE, steps=12)
    gold = new("gold", 0.6, True)
    worn((1.5, 1.1, 0.7), "marble2", 90, part=gold, matrix=at(0, 0, 0.10), faces=320)
    worn((1.1, 0.8, 0.3), "marble", 91, part=gold, matrix=at(0, 0.05, 0.60), faces=260)
    disc = at(0, 0.05, 1.62) @ turn("X", 90)
    gold.lathe([(0.001, 0.10), (0.22, 0.095), (0.34, 0.06), (0.36, 0.10), (0.44, 0.10), (0.46, 0.04), (0.46, -0.05), (0.001, -0.05)][::-1], "gold", METAL, disc, 30)
    for k in range(16):
        a, long = 2 * math.pi * k / 16, 0.36 if k % 2 else 0.24
        ray = disc @ turn("Z", 360 * k / 16)
        gold.add([(0.46, -0.07, 0.0), (0.46, 0.07, 0.0), (0.46 + long, 0, 0.0), (0.46, 0, 0.05), (0.46, 0, -0.05)], [(0, 2, 3), (2, 1, 3), (2, 0, 4), (1, 2, 4)], "gold", METAL, ray)
    for x in (-0.12, 0.12):
        gold.ball(0.05, "scarf", GLOW, disc @ at(x, 0.08, 0.09), 8, 6, (1.3, 0.7, 0.5))
    gold.tube([(-0.15, -0.13, 0.085), (0, -0.17, 0.095), (0.15, -0.13, 0.085)], 0.02, "wood", MATTE, 6, disc)
    gold.lathe([(0.16, 0.74), (0.18, 0.78), (0.10, 0.86), (0.07, 1.10), (0.10, 1.18)], "gold", METAL, at(0, 0.05, 0), 16)
    rng = random.Random(8)
    for k in range(60):
        a, d = rng.uniform(0, 6.28), rng.uniform(0.1, 0.62)
        gold.lathe([(0.001, 0.012), (0.055, 0.010), (0.055, -0.010), (0.001, -0.012)][::-1], "gold", METAL, at(d * math.cos(a) * 1.0, -0.12 + d * math.sin(a) * 0.55, 0.46 + 0.30 * (0.62 - d)) @ turn("X", rng.uniform(-40, 40)) @ turn("Y", rng.uniform(-40, 40)), 8)
    for k in range(9):
        x, y, tall = -0.62 + 0.155 * k, -0.40 - 0.08 * (k % 2), 0.16 + 0.10 * ((k * 7) % 4) / 3
        gold.lathe([(0.045, 0.44), (0.045, 0.44 + tall), (0.001, 0.45 + tall)], "bone", MATTE, at(x, y, 0), 8)
        gold.ball(0.030, "paper", GLOW, at(x, y, 0.50 + tall), 7, 6, (0.8, 0.8, 1.7))
    dove = new("dove", 0.3)
    dove.tube([(0, -0.17, 0), (0, -0.05, 0.01), (0, 0.08, 0.015), (0, 0.18, 0.03)], lambda u: 0.012 + 0.045 * math.sin(math.pi * min(1, u * 1.15)), "bone", MATTE, 8)
    for s in (-1, 1):
        for x0, x1, w0, w1 in ((0.02, 0.17, 0.075, 0.07), (0.17, 0.33, 0.07, 0.015)):
            q = [(s * x0, w0, 0.02), (s * x1, w1, 0.02), (s * x1, -w1 - 0.05, 0.02), (s * x0, -w0, 0.02)]
            dove.add(q, [(0, 1, 2, 3)[::s], (0, 1, 2, 3)[::-s]], "bone", CLOTH, extra=[x0, x1, x1, x0])
    mirror = new("mirror", 0.4)   # a disc that looks along +z
    mirror.lathe([(0.001, 0.02), (0.30, 0.012), (0.60, 0.02)][::-1], "bone", 8, steps=36)
    mirror.lathe([(0.60, 0.03), (0.63, 0.05), (0.70, 0.04), (0.71, 0.0), (0.68, -0.05), (0.40, -0.09), (0.001, -0.10)][::-1], "gold", METAL, steps=36)
    for x in (-0.74, 0.74):
        mirror.ball(0.06, "gold", METAL, at(x, 0, 0), 10, 8)
    yoke = new("yoke", 0.4)   # holds the mirror; the chain goes up from it
    yoke.tube([(0.80 * math.cos(a), 0, 0.80 * math.sin(a)) for a in (math.pi * k / 20 for k in range(21))], 0.035, "gold", METAL, 8)
    for k in range(24):
        ring = [(0.055 * math.cos(2 * math.pi * j / 8), 0, 0.10 * math.sin(2 * math.pi * j / 8)) for j in range(9)]
        yoke.tube(ring, 0.020, "iron", METAL, 4, at(0, 0, 0.90 + k * 0.155) @ turn("Z", 90 * (k % 2)), caps=False)
    return parts


def garden():
    """A walled garden in the snow, in rooms of 3.4 m. Hedges and walls lie along x, steps go up along +x, people look along +y."""
    parts = []
    SNOW, COAT = 9, 10
    C.update(yew="#33503a", yew2="#27402f", yew3="#466348", pine="#2b4a40", pine2="#213b35", snow="#eef3fa", granite="#8b8a92", granite2="#777780", iron="#33343c", plank="#7a5238", coal="#2a2224", coat="#ffffff", trunk="#4b382e", carrot="#f08a35")

    def new(name, distance=0.6, floor=True, joint=(0, 0, 0)):
        p = Part(name, joint)
        parts.append((p, distance, floor))
        return p

    def drift(part, size, z, seed, thick=0.13, matrix=None, n=(12, 5)):
        """Snow that lies on a flat top: thick in the middle, round at the rim."""
        off, (a, b) = Vector((seed * 3.7, seed * 1.9, 0)), n
        rows, faces = [], []
        for j in range(b + 1):
            for i in range(a + 1):
                u, v = i / a * 2 - 1, j / b * 2 - 1
                x, y = u * size[0] / 2, v * size[1] / 2
                rim = min(1, (1 - abs(u)) * size[0] / 0.30, (1 - abs(v)) * size[1] / 0.42)
                rows.append((x * (1 + 0.02 * noise.noise(Vector((y * 3, x, seed)))), y + 0.03 * noise.noise(Vector((x * 2.4, y, seed))), z - 0.03 + thick * math.sin(rim * math.pi / 2) ** 0.6 * (1 + 0.55 * noise.noise(Vector((x * 1.5, y * 1.5, 0)) + off))))
        for j in range(b):
            for i in range(a):
                faces.append((j * (a + 1) + i, j * (a + 1) + i + 1, (j + 1) * (a + 1) + i + 1, (j + 1) * (a + 1) + i))
        part.add(rows, faces, "snow", SNOW, matrix)

    greens = ("yew", "yew", "yew2", "yew3")

    def clipped(part, size, z, seed, count):
        """A clipped hedge: a dark core and leaves on its faces."""
        rng = random.Random(seed)
        part.box((size[0] - 0.10, size[1] - 0.10, z), "yew2", LEAF, at(0, 0, z / 2), 0.05, 1)
        part.puffs = getattr(part, "puffs", {})
        faces = [((0, -1, 0), size[0] * z), ((0, 1, 0), size[0] * z), ((-1, 0, 0), size[1] * z), ((1, 0, 0), size[1] * z), ((0, 0, 1), size[0] * size[1])]
        for _ in range(count):
            d = Vector(rng.choices([f[0] for f in faces], [f[1] for f in faces])[0])
            p = Vector((rng.uniform(-0.5, 0.5) * size[0], rng.uniform(-0.5, 0.5) * size[1], rng.uniform(0.04, 1) * z))
            for k in range(3):
                if d[k]:
                    p[k] = (size[k] / 2 if k < 2 else 0) * d[k] + (z if k == 2 else 0) + rng.uniform(-0.05, 0.025) * d[k]
            face = (d + Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.6, 1))) * 0.65).normalized()
            side = Matrix.Rotation(rng.uniform(0, 6.28), 4, face) @ face.orthogonal().normalized()
            up, s, start = face.cross(side), rng.uniform(0.045, 0.085), len(part.v)
            part.add([p - side * s, p - up * s * 0.7, p + side * s, p + up * s * 0.7], [(0, 1, 2, 3)], rng.choice(greens), LEAF, extra=[0.05] * 4)
            for k in range(4):
                part.puffs[start + k] = (d + Vector((0, 0, 0.3))).normalized()

    for name, seed in (("hedgea", 1), ("hedgeb", 2)):
        hedge = new(name)
        clipped(hedge, (2.62, 0.74), 1.16, seed, 620)
        drift(hedge, (2.60, 0.80), 1.17, seed, 0.15, n=(18, 6))
    knot = new("knot")
    clipped(knot, (0.88, 0.88), 1.42, 5, 300)
    drift(knot, (0.96, 0.96), 1.42, 5, 0.14, n=(7, 7))
    Bush(knot, 6).puff((0, 0, 1.86), (0.34, 0.34, 0.34), 170, 0.075, greens, 0.05)
    knot.ball(0.32, "yew2", LEAF, at(0, 0, 1.86), 10, 7)
    knot.lathe([(0.355, 1.90), (0.345, 2.02), (0.25, 2.18), (0.12, 2.27), (0.001, 2.29)], "snow", SNOW, steps=14)

    wall = new("wall")
    rng = random.Random(4)
    for row in range(3):
        x = -1.7
        while x < 1.65:
            w = min(rng.uniform(0.55, 0.95), 1.7 - x)
            w = 1.7 - x if 1.7 - x - w < 0.3 else w
            worn((w - 0.02, 0.50, 0.41), rng.choice(("granite", "granite2")), rng.randrange(99), part=wall, matrix=at(x + w / 2, 0, 0.20 + 0.42 * row), faces=70, chip=0.02, cuts=2)
            x += w
    worn((3.4, 0.66, 0.13), "granite", 12, part=wall, matrix=at(0, 0, 1.33), faces=160, chip=0.015)
    drift(wall, (3.44, 0.72), 1.40, 9, 0.16, n=(20, 6))
    pier = new("pier")
    for k in range(4):
        worn((0.86, 0.86, 0.46), "granite" if k % 2 else "granite2", 20 + k, part=pier, matrix=at(0, 0, 0.22 + 0.46 * k), faces=110, chip=0.02)
    worn((1.06, 1.06, 0.16), "granite", 26, part=pier, matrix=at(0, 0, 1.92), faces=110, chip=0.015)
    pier.ball(0.30, "granite", STONE, at(0, 0, 2.26), 16, 10)
    drift(pier, (1.06, 1.06), 1.99, 3, 0.12, n=(7, 7))
    pier.lathe([(0.315, 2.30), (0.30, 2.42), (0.20, 2.58), (0.10, 2.64), (0.001, 2.66)], "snow", SNOW, steps=14)

    # the gate people leave through, and the arch they come in by. The way through goes along y.
    gate = new("gate", 1.0)
    for x in (-1.25, 1.25):
        for k in range(6):
            worn((0.72 if k % 2 else 0.80, 0.86, 0.46), "granite" if k % 2 else "granite2", 30 + k, part=gate, matrix=at(x, 0, 0.22 + 0.46 * k), faces=120, chip=0.02)
    for k in range(9):
        a = math.pi * (k + 0.5) / 9
        worn((0.46, 0.80 if k != 4 else 0.92, 0.50 if k != 4 else 0.62), "granite" if k % 2 else "granite2", 40 + k, part=gate, matrix=at(-1.20 * math.cos(a), 0, 2.72 + 1.20 * math.sin(a)) @ turn("Y", 90 - math.degrees(a)), faces=110, chip=0.02)
    arc = [(-1.52 * math.cos(math.pi * k / 16), 2.76 + 1.52 * math.sin(math.pi * k / 16)) for k in range(3, 14)]
    for (x0, z0), (x1, z1) in zip(arc, arc[1:]):
        gate.add([(x0, -0.44, z0 - 0.10), (x1, -0.44, z1 - 0.10), (x1, -0.30, z1 + 0.10), (x0, -0.30, z0 + 0.10), (x1, 0.30, z1 + 0.10), (x0, 0.30, z0 + 0.10), (x1, 0.44, z1 - 0.10), (x0, 0.44, z0 - 0.10)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)], "snow", SNOW)
    for x in (-1.62, 1.62):
        drift(gate, (0.5, 0.9), 2.72, 7 + x, 0.14, at(x * 0.86, 0, 0), (5, 7))
    door = new("door", 0.5, joint=(-0.86, 0, 0))
    for k in range(4):
        door.box((0.205, 0.07, 2.62 + 0.26 * k), "plank", MATTE, at(-0.75 + 0.212 * k, 0, 1.36 + 0.13 * k), 0.015, 1)
    for z in (0.5, 1.5, 2.4):
        door.box((0.84, 0.10, 0.09), "iron", METAL, at(-0.43, 0, z), 0.012, 1)
    door.ball(0.055, "gold", METAL, at(-0.10, -0.08, 1.25), 8, 6)
    bower = new("bower", 0.8)
    for y in (-0.35, 0.35):
        line = [(-1.15, y, 0), (-1.15, y, 1.9)] + [(-1.15 * math.cos(math.pi * k / 14), y, 2.05 + 1.0 * math.sin(math.pi * k / 14)) for k in range(1, 14)] + [(1.15, y, 1.9), (1.15, y, 0)]
        bower.tube(line, 0.055, "plank", MATTE, 6)
    for k in range(9):
        a = math.pi * k / 8
        bower.tube([(-1.15 * math.cos(a), -0.42, 2.05 + 1.0 * math.sin(a)), (-1.15 * math.cos(a), 0.42, 2.05 + 1.0 * math.sin(a))], 0.035, "plank", MATTE, 5)
    arc = [(-1.17 * math.cos(math.pi * k / 16), 2.09 + 1.02 * math.sin(math.pi * k / 16)) for k in range(3, 14)]
    for (x0, z0), (x1, z1) in zip(arc, arc[1:]):
        bower.add([(x0, -0.45, z0), (x1, -0.45, z1), (x1, -0.30, z1 + 0.15), (x0, -0.30, z0 + 0.15), (x1, 0.30, z1 + 0.15), (x0, 0.30, z0 + 0.15), (x1, 0.45, z1), (x0, 0.45, z0)], [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)], "snow", SNOW)

    # steps up to a ledge: easy from one side, too high from the other
    steps = new("steps")
    for k in range(4):
        worn((0.44, 2.56, 0.27 * (k + 1)), "granite" if k % 2 else "granite2", 60 + k, part=steps, matrix=at(-1.02 + 0.43 * k, 0, 0.135 * (k + 1)), faces=170, chip=0.012)
        for y in (-0.96, 0.96):
            drift(steps, (0.42, 0.62), 0.27 * (k + 1), 60 + k + y, 0.07, at(-1.02 + 0.43 * k, y, 0), (4, 5))
    worn((0.50, 2.60, 1.10), "granite", 66, part=steps, matrix=at(0.70, 0, 0.55), faces=220, chip=0.015)
    for x in (-0.80, -0.10, 0.62):
        z = {-0.80: 0.40, -0.10: 0.83, 0.62: 1.115}[x]
        steps.add([(x - 0.13, -0.30, z), (x + 0.13, 0, z), (x - 0.13, 0.30, z), (x - 0.02, 0.30, z), (x + 0.26, 0, z), (x - 0.02, -0.30, z)], [(0, 5, 4, 1), (1, 4, 3, 2)], "gold", GLOW)

    # ---- people, 1.5 m tall. The coat takes the color given to the copy.
    person = new("person", 0.4)
    person.lathe([(0.10, 0.26), (0.31, 0.25), (0.335, 0.29), (0.27, 0.55), (0.205, 0.84), (0.17, 0.98), (0.10, 1.05)], "coat", COAT, scaled(1, 0.86, 1), 18)
    person.lathe([(0.10, 0.95), (0.175, 0.97), (0.195, 1.02), (0.165, 1.08), (0.10, 1.10)], "scarf", CLOTH, steps=14)
    person.box((0.11, 0.045, 0.34), "scarf", CLOTH, at(0.06, -0.20, 0.86) @ turn("X", -14), 0.02, 1)
    person.ball(0.165, "skin", MATTE, at(0, 0.02, 1.22), 14, 10)
    person.lathe([(0.172, 1.20), (0.196, 1.225), (0.196, 1.29), (0.172, 1.31)], "snow", CLOTH, at(0, 0, 0) @ turn("X", 4), 16)
    person.lathe([(0.176, 1.29), (0.165, 1.37), (0.11, 1.45), (0.05, 1.48), (0.001, 1.485)], "coat", COAT, steps=16)
    person.ball(0.062, "snow", CLOTH, at(0, -0.01, 1.53), 8, 6)
    for s in (-1, 1):
        person.ball(0.020, "black", METAL, at(s * 0.062, 0.176, 1.225), 6, 5)
    person.tube(bezier((0.17, 0, 0.94), (0.27, 0.04, 0.88), (0.27, 0.17, 0.86), (0.23, 0.28, 0.92), 6), lambda u: 0.068 - 0.014 * u, "coat", COAT, 8)
    person.tube(bezier((-0.17, 0, 0.94), (-0.27, 0, 0.86), (-0.28, 0.02, 0.76), (-0.27, 0.06, 0.66), 6), lambda u: 0.068 - 0.014 * u, "coat", COAT, 8)
    for x, y, z in ((0.23, 0.31, 0.93), (-0.27, 0.07, 0.62)):
        person.ball(0.055, "scarf", CLOTH, at(x, y, z), 8, 6)
    person.tube([(0.23, 0.24, 0.80), (0.23, 0.32, 0.96), (0.23, 0.56, 1.30)], 0.017, "plank", MATTE, 5)
    boot = new("boot", 0.3, joint=(0.10, 0, 0.36))
    boot.tube([(0.10, 0, 0.42), (0.10, 0, 0.10)], 0.062, "pants", MATTE, 8)
    boot.box((0.125, 0.24, 0.12), "boot", MATTE, at(0.10, 0.04, 0.06), 0.04, 2)
    lamp = new("lamp", 0.3, joint=(0.23, 0.56, 1.28))
    lamp.box((0.15, 0.15, 0.19), "paper", GLOW, at(0.23, 0.56, 1.10), 0.02, 1)
    for z, r in ((0.995, 0.115), (1.205, 0.13)):
        lamp.lathe([(0.001, z - 0.015), (r, z - 0.015), (r * 0.9, z + 0.02), (0.001, z + 0.035)], "iron", METAL, at(0.23, 0.56, 0), 8)

    fire = new("fire", 0.6)
    for k in range(10):
        worn((0.40, 0.30, 0.42), "granite" if k % 2 else "granite2", 70 + k, part=fire, matrix=turn("Z", 36 * k) @ at(0, 0.66, 0.20) @ turn("X", -8), faces=90, chip=0.03)
    fire.lathe([(0.60, 0.30), (0.40, 0.36), (0.001, 0.40)][::-1], "coal", MATTE, steps=16)
    for k in range(6):
        limb(fire, (0.42 * math.cos(k * 1.05), 0.42 * math.sin(k * 1.05), 0.34), (0.05 * math.cos(k * 1.05 + 2), 0.05 * math.sin(k * 1.05 + 2), 1.02), 0.075, 0.05, k, "coal", 0.05, 6, 4)
    rng = random.Random(2)
    for k in range(26):
        a, r = rng.uniform(0, 6.28), 0.48 * rng.random() ** 0.5
        fire.ball(0.055, "scarf", GLOW, at(r * math.cos(a), r * math.sin(a), 0.41 - 0.06 * r), 5, 4)

    # ---- what stands around
    pine = new("pine", 1.2)
    pine.tube([(0, 0, 0), (0, 0, 1.1)], 0.16, "trunk", MATTE, 8)
    rng = random.Random(7)
    for tier in range(6):
        z, r = 0.75 + tier * 0.62, 1.35 - tier * 0.215
        n = 22
        for shell, color, kind, lift, grow in ((0, "pine", LEAF, 0.0, 1.0), (1, "snow", SNOW, 0.075, 0.90)):
            ring = []
            for k in range(n):
                a, j = 2 * math.pi * k / n + tier, (1 if k % 2 else 0.80) * (1 + 0.12 * noise.noise(Vector((k * 1.7, tier * 3.1, shell))))
                ring.append((r * grow * j * math.cos(a), r * grow * j * math.sin(a), z - (0.17 if k % 2 else 0.05) + lift))
            mid = [(0.50 * r * math.cos(2 * math.pi * k / n + tier), 0.50 * r * math.sin(2 * math.pi * k / n + tier), z + 0.34 + lift * 1.5) for k in range(n)]
            verts = ring + mid + [(0, 0, z + 0.98 + lift)]
            faces = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [(n + k, n + (k + 1) % n, 2 * n) for k in range(n)]
            if shell == 0:
                verts.append((0, 0, z + 0.25))
                faces += [((k + 1) % n, k, 2 * n + 1) for k in range(n)]
            pine.add(verts, faces, color if tier % 2 or shell else "pine2", kind, extra=[0.03 + 0.03 * tier] * len(verts))
    snowman = new("snowman", 0.6)
    for r, z in ((0.52, 0.42), (0.38, 1.10), (0.27, 1.62)):
        snowman.ball(r, "snow", SNOW, at(0, 0, z), 18, 12, (1, 1, 0.92))
    snowman.lathe([(0.001, 0), (0.05, 0.0), (0.001, 0.30)][::-1], "carrot", CLOTH, at(0, 0.25, 1.62) @ turn("X", -90), 8)
    for x, y, z in ((-0.09, 0.245, 1.71), (0.09, 0.245, 1.71), (0, 0.37, 1.12), (0, 0.35, 1.28)):
        snowman.ball(0.032, "coal", MATTE, at(x, y, z), 6, 5)
    snowman.lathe([(0.24, 1.40), (0.30, 1.42), (0.30, 1.48), (0.22, 1.50)], "scarf", CLOTH, steps=16)
    snowman.lathe([(0.34, 1.82), (0.34, 1.85), (0.20, 1.86), (0.19, 2.12), (0.001, 2.13)], "iron", MATTE, steps=16)
    for s in (-1, 1):
        limb(snowman, (s * 0.34, 0, 1.16), (s * 0.82, 0.05, 1.46), 0.028, 0.014, 3 + s, "trunk", 0.1, 5, 4)
    bench = new("bench", 0.6)
    for x in (-0.62, 0.62):
        worn((0.20, 0.42, 0.42), "granite2", 80 + x, part=bench, matrix=at(x, 0, 0.21), faces=80, chip=0.015)
    worn((1.70, 0.50, 0.11), "granite", 82, part=bench, matrix=at(0, 0, 0.47), faces=120, chip=0.012)
    drift(bench, (1.66, 0.50), 0.52, 4, 0.12, n=(12, 5))
    urn = new("urn", 0.6)
    worn((0.60, 0.60, 0.60), "granite2", 85, part=urn, matrix=at(0, 0, 0.30), faces=110, chip=0.02)
    urn.lathe([(0.001, 0.60), (0.20, 0.61), (0.12, 0.70), (0.13, 0.78), (0.32, 0.98), (0.36, 1.18), (0.42, 1.22), (0.42, 1.27), (0.34, 1.28)], "granite", STONE, steps=20)
    urn.lathe([(0.38, 1.26), (0.30, 1.38), (0.14, 1.46), (0.001, 1.48)], "snow", SNOW, steps=16)
    return parts


SETS = {"shrine": shrine, "cistern": cistern, "garden": garden}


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


if __name__ == "__main__":
    main()
