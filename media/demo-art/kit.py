"""Small mesh kit: collects coloured primitives into one mesh with two attributes.

Col is the surface colour. Mask holds (low ground, sway, glow) for the web shader.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector


def hexc(h):
    h = h.lstrip("#")
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb)


def T(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def R(axis, deg):
    return Matrix.Rotation(math.radians(deg), 4, axis)


class Kit:
    def __init__(self, name, seed=1):
        self.name, self.rng = name, random.Random(seed)
        self.v, self.f, self.c, self.m, self.n = [], [], [], [], []
        self.base = Matrix.Identity(4)

    def tint(self, color, amount):
        k = 1 + self.rng.uniform(-amount, amount)
        w = self.rng.uniform(-amount, amount) * 0.35
        return (color[0] * k * (1 + w), color[1] * k, color[2] * k * (1 - w))

    def add(self, verts, faces, color, mask=(0, 0, 0), matrix=None, normals=None, vary=0.0, facevary=0.0):
        if isinstance(color, str):
            color = hexc(color)
        color = self.tint(color, vary) if vary else color
        m = self.base @ matrix if matrix else self.base
        start = len(self.v)
        self.v += [m @ Vector(p) for p in verts]
        rot = m.to_3x3()
        self.n += [(rot @ Vector(n)).normalized() for n in normals] if normals else [None] * len(verts)
        for face in faces:
            self.f.append([start + i for i in face])
            self.c.append(self.tint(color, facevary) if facevary else color)
            self.m.append(mask)

    def box(self, size, matrix, color, vary=0.08, **kw):
        x, y, z = (s / 2 for s in size)
        verts = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
        self.add(verts, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], color, matrix=matrix, vary=vary, **kw)

    def slab(self, a, b, color, vary=0.08, **kw):
        """A box given by two corners."""
        size = [abs(q - p) for p, q in zip(a, b)]
        self.box(size, T(*[(p + q) / 2 for p, q in zip(a, b)]), color, vary, **kw)

    def cyl(self, r, h, matrix, color, sides=10, r2=None, vary=0.06, **kw):
        r2 = r if r2 is None else r2
        verts = [(rr * math.cos(2 * math.pi * k / sides), rr * math.sin(2 * math.pi * k / sides), z) for rr, z in ((r, -h / 2), (r2, h / 2)) for k in range(sides)]
        faces = [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)] + [tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))]
        self.add(verts, faces, color, matrix=matrix, vary=vary, **kw)

    def rod(self, a, b, r, color, sides=6, **kw):
        a, b = Vector(a), Vector(b)
        d = b - a
        q = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        self.cyl(r, d.length, T(*((a + b) / 2)) @ q, color, sides, **kw)

    def ball(self, r, matrix, color, seg=10, rings=6, squash=(1, 1, 1), vary=0.05, **kw):
        verts, faces = [], []
        for j in range(rings + 1):
            t = math.pi * j / rings
            for i in range(seg):
                p = 2 * math.pi * i / seg
                verts.append((r * squash[0] * math.sin(t) * math.cos(p), r * squash[1] * math.sin(t) * math.sin(p), r * squash[2] * math.cos(t)))
        for j in range(rings):
            for i in range(seg):
                a, b = j * seg + i, j * seg + (i + 1) % seg
                faces.append((a, a + seg, b + seg, b))
        self.add(verts, faces, color, matrix=matrix, vary=vary, **kw)

    def rock(self, r, matrix, color, vary=0.12, squash=(1, 0.85, 0.65)):
        seg, rings = 7, 4
        verts, faces = [], []
        for j in range(rings + 1):
            t = math.pi * j / rings
            for i in range(seg):
                p = 2 * math.pi * i / seg
                k = r * self.rng.uniform(0.82, 1.15)
                verts.append((k * squash[0] * math.sin(t) * math.cos(p), k * squash[1] * math.sin(t) * math.sin(p), k * squash[2] * math.cos(t)))
        for j in range(rings):
            for i in range(seg):
                a, b = j * seg + i, j * seg + (i + 1) % seg
                faces.append((a, a + seg, b + seg, b))
        self.add(verts, faces, color, matrix=matrix, vary=vary, facevary=0.06)

    def build(self, material, smooth=False):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata([tuple(v) for v in self.v], [], self.f)
        mesh.materials.append(material)
        counts = [len(f) for f in self.f]
        for name, data in (("Col", self.c), ("Mask", self.m)):
            layer = mesh.attributes.new(name, "FLOAT_COLOR", "CORNER")
            values = np.repeat(np.array([(*d, 1.0) for d in data], dtype=np.float32), counts, axis=0)
            layer.data.foreach_set("color", values.ravel())
        if any(n is not None for n in self.n):
            mesh.polygons.foreach_set("use_smooth", [True] * len(self.f))
            mesh.normals_split_custom_set_from_vertices([tuple(n) if n is not None else (0, 0, 0) for n in self.n])
        elif smooth:
            mesh.polygons.foreach_set("use_smooth", [True] * len(self.f))
        mesh.validate()
        ob = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(ob)
        return ob
