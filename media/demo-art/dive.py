"""The diver, the bell, the eel and the sea floor of the diegetic-and-non-diegetic demo, as one small mesh file.

blender -b --factory-startup -P media/demo-art/dive.py -- web/public/handbook/assets/dive [--samples 96]

Every part is made of plain shapes with a color and a kind, then the light that reaches each corner is baked into it.
Blender faces +y with z up. The file is written for three.js: x right, y up, facing -z, each part around its own joint.
A vertex is 16 bytes: place int16 x3 (and the part along the eel or the sway in the fourth), normal int8 x3 and light, color uint8 x3 and kind.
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

SCALE = 8.0   # metres at the largest int16
# How the web shader lights a face. CELL + n is the n-th light of the tank, counted from the bottom.
MATTE, METAL, GLASS, WINDOW, LAMP, REFLECT, SPOT, EYE, CELL = 0, 1, 2, 3, 4, 5, 6, 7, 10
C = dict(suit="#e98a35", suit2="#c96a2a", rubber="#3d3a48", lead="#6b6a78", brass="#e6b04e", copper="#cf7a44", cream="#f2e6cc", coral="#ff5a4e", dark="#1b2030", steel="#8d99a6",
         enamel="#e8b23c", enamel2="#d9583f", window="#ffd58a", lamp="#fff3d0", rock="#6d7480", rock2="#59606e", eel="#39424f", belly="#8f9a94", eye="#eafcc0",
         pink="#ff6fa3", violet="#a77bff", teal="#3fd0b0", yellow="#ffd15c", kelp="#5f8f4a", bone="#efe8d6")


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def at(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def turn(axis, degrees):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


class Part:
    """Shapes that move together, around one joint."""

    def __init__(self, name, joint=(0, 0, 0)):
        self.name, self.joint = name, Vector(joint)
        self.v, self.f, self.paint, self.extra = [], [], [], []

    def add(self, verts, faces, color, kind=MATTE, matrix=None, extra=None):
        start = len(self.v)
        self.v += [matrix @ Vector(p) if matrix else Vector(p) for p in verts]
        self.extra += extra or [0.0] * len(verts)
        flip = matrix is not None and matrix.determinant() < 0
        for face in faces:
            self.f.append([start + i for i in (reversed(face) if flip else face)])
            self.paint.append((*rgb(C.get(color, color)), kind))
        return self

    def lathe(self, profile, color, kind=MATTE, matrix=None, steps=20, arc=1.0):
        """A profile of (radius, height) turned round z."""
        full = arc >= 1
        n = steps if full else steps + 1
        verts = [(r * math.cos(2 * math.pi * arc * k / steps), r * math.sin(2 * math.pi * arc * k / steps), z) for r, z in profile for k in range(n)]
        faces = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(len(profile) - 1) for k in range(steps)]
        return self.add(verts, faces, color, kind, matrix)

    def ball(self, r, color, kind=MATTE, matrix=None, steps=16, rings=10, squash=(1, 1, 1)):
        profile = [(r * math.sin(math.pi * j / rings), -r * math.cos(math.pi * j / rings)) for j in range(rings + 1)]
        return self.lathe(profile, color, kind, (matrix or Matrix()) @ Matrix.Diagonal((*squash, 1)), steps)

    def box(self, size, color, kind=MATTE, matrix=None, bevel=0.02, segments=2):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=min(bevel, min(size) * 0.45), segments=segments, profile=0.6, affect="EDGES")
        return self.mesh(bm, color, kind, matrix)

    def mesh(self, bm, color, kind=MATTE, matrix=None):
        bm.verts.index_update()
        self.add([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], color, kind, matrix)
        bm.free()
        return self

    def tube(self, points, radius, color, kind=MATTE, steps=10, matrix=None, ridges=0, caps=True, extra=None):
        """A pipe through points. radius is a number or a function of 0..1. ridges fold it like a hose."""
        points = [Vector(p) for p in points]
        verts, faces, more, side = [], [], [], None
        for i, p in enumerate(points):
            ahead = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
            side = (side - ahead * side.dot(ahead)).normalized() if side else ahead.orthogonal().normalized()
            up, u = ahead.cross(side), i / (len(points) - 1)
            r = radius(u) if callable(radius) else radius
            if ridges:
                r *= 1 + 0.09 * math.cos(u * ridges * 2 * math.pi)
            for k in range(steps):
                a = 2 * math.pi * k / steps
                verts.append(p + side * math.cos(a) * r + up * math.sin(a) * r)
                more.append(extra(u) if extra else 0.0)
        for i in range(len(points) - 1):
            faces += [(i * steps + k, i * steps + (k + 1) % steps, (i + 1) * steps + (k + 1) % steps, (i + 1) * steps + k) for k in range(steps)]
        if caps:
            faces += [tuple(reversed(range(steps))), tuple(range(len(verts) - steps, len(verts)))]
        return self.add(verts, faces, color, kind, matrix, more)


def bezier(a, b, c, d, n=12):
    a, b, c, d = map(Vector, (a, b, c, d))
    return [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (i / n for i in range(n + 1))]


def dome(r, z, height, n=5):
    return [(r * math.cos(math.pi / 2 * k / n), z + height * math.sin(math.pi / 2 * k / n)) for k in range(n + 1)]


# ---------------------------------------------------------------- the diver, 1.95 m tall
def diver():
    torso = Part("torso", (0, 0, 0.86))
    torso.lathe([(0.001, 0.74), (0.17, 0.75), (0.265, 0.82), (0.285, 0.90), (0.270, 0.94), (0.292, 0.99), (0.300, 1.07), (0.286, 1.11), (0.300, 1.16), (0.296, 1.25), (0.270, 1.33), (0.20, 1.40), (0.16, 1.44)], "suit", matrix=Matrix.Diagonal((1.0, 0.80, 1, 1)), steps=26)
    # breastplate and its bolts
    torso.lathe([(0.315, 1.245), (0.330, 1.255), (0.318, 1.30), (0.265, 1.375), (0.215, 1.42), (0.215, 1.47), (0.235, 1.475), (0.235, 1.505), (0.20, 1.51)], "brass", METAL, Matrix.Diagonal((1.0, 0.86, 1, 1)), steps=26)
    for k in range(10):
        a = 2 * math.pi * (k + 0.5) / 10
        torso.ball(0.020, "cream", METAL, at(0.300 * math.cos(a), 0.262 * math.sin(a), 1.315), 6, 4)
    # belt with lead weights
    torso.lathe([(0.292, 0.850), (0.310, 0.856), (0.310, 0.914), (0.292, 0.920)], "rubber", matrix=Matrix.Diagonal((1.0, 0.82, 1, 1)), steps=26)
    for x in (-0.19, 0.19):
        torso.box((0.13, 0.07, 0.11), "lead", METAL, at(x, 0.215, 0.885) @ turn("Z", -28 if x > 0 else 28), 0.018)
        torso.box((0.055, 0.05, 0.46), "rubber", MATTE, at(x * 0.95, 0.225, 1.13) @ turn("X", 5), 0.015)
    torso.box((0.11, 0.05, 0.085), "brass", METAL, at(0, 0.262, 0.885), 0.012)
    # the pack: two tanks, and the column of lights between them
    torso.box((0.50, 0.09, 0.50), "rubber", MATTE, at(0, -0.255, 1.12), 0.03)
    for x in (-0.185, 0.185):
        tank = [(0.001, 0.745), (0.055, 0.752), (0.100, 0.780), (0.118, 0.825)] + [(0.118, 1.30)] + dome(0.118, 1.30, 0.10)[1:]
        torso.lathe(tank, "cream", METAL, at(x, -0.36, 0), 18)
        for z in (0.88, 1.25):
            torso.lathe([(0.119, z - 0.024), (0.128, z - 0.020), (0.128, z + 0.020), (0.119, z + 0.024)], "brass", METAL, at(x, -0.36, 0), 18)
        torso.lathe([(0.119, 1.03), (0.1215, 1.032), (0.1215, 1.098), (0.119, 1.10)], "coral", METAL, at(x, -0.36, 0), 18)
        torso.lathe([(0.034, 1.39), (0.034, 1.445), (0.050, 1.45), (0.050, 1.475), (0.001, 1.48)], "brass", METAL, at(x, -0.36, 0), 10)
        torso.tube(bezier((x, -0.36, 1.46), (x * 1.05, -0.40, 1.62), (x * 1.35, -0.30, 1.66), (x * 1.12, -0.13, 1.56), 14), 0.030, "rubber", steps=8, ridges=14)
    torso.box((0.150, 0.055, 0.690), "dark", MATTE, at(0, -0.415, 1.10), 0.02)
    for x in (-0.082, 0.082):
        torso.tube([(x, -0.462, 0.760), (x, -0.462, 1.440)], 0.0125, "steel", METAL, 6)
    for k in range(6):
        torso.box((0.176, 0.026, 0.014), "steel", METAL, at(0, -0.462, 0.770 + k * 0.132), 0.005, 1)
    for k in range(5):
        torso.box((0.136, 0.050, 0.104), "cream", CELL + k, at(0, -0.450, 0.836 + k * 0.132), 0.020)

    head = Part("head", (0, 0, 1.50))
    shell = [(0.205, 1.495), (0.215, 1.505), (0.215, 1.535), (0.205, 1.545)] + [(0.262 * math.cos(math.radians(a)), 1.700 + 0.262 * math.sin(math.radians(a))) for a in range(-36, 91, 9)]
    head.lathe(shell, "copper", METAL, steps=28)
    head.lathe([(0.262, 1.690), (0.274, 1.694), (0.274, 1.720), (0.262, 1.724)], "brass", METAL, steps=28)
    head.lathe([(0.001, 1.985), (0.045, 1.980), (0.050, 1.955), (0.050, 1.940)], "brass", METAL, steps=12)

    def port(matrix, r, bars):
        ring = [(r * 0.80, 0.0), (r * 0.80, 0.055), (r * 0.98, 0.065), (r * 1.10, 0.050), (r * 1.10, -0.03)]
        head.lathe(ring, "brass", METAL, matrix, 18)
        head.lathe([(0.001, 0.034), (r * 0.55, 0.028), (r * 0.82, 0.010)], "dark", GLASS, matrix, 18)
        for k in range(6):
            a = 2 * math.pi * k / 6
            head.ball(0.013, "cream", METAL, matrix @ at(r * 0.97 * math.cos(a), r * 0.97 * math.sin(a), 0.060), 5, 3)
        for k in range(bars):
            x = (k - (bars - 1) / 2) * r * 0.55
            span = math.sqrt(max(0.01, (r * 0.86) ** 2 - x * x))
            head.tube([(x, -span, 0.066), (x, span, 0.066)], 0.0085, "brass", METAL, 5, matrix)

    middle = at(0, 0, 1.700)
    port(middle @ turn("X", -86) @ at(0, 0, 0.222), 0.148, 3)
    for side in (-1, 1):
        port(middle @ turn("Z", -side * 78) @ turn("X", -88) @ at(0, 0, 0.226), 0.098, 2)
    # lamp on the right of the crown, pointing ahead
    lamp = at(0.105, 0.085, 1.985) @ turn("X", -90)
    head.box((0.05, 0.10, 0.07), "brass", METAL, at(0.105, 0.03, 1.935), 0.012)
    head.lathe([(0.001, -0.115), (0.050, -0.110), (0.066, -0.080), (0.070, 0.020), (0.086, 0.070), (0.086, 0.088), (0.072, 0.088)], "brass", METAL, lamp, 16)
    head.lathe([(0.001, 0.082), (0.050, 0.078), (0.073, 0.066)], "lamp", LAMP, lamp, 16)

    upper = Part("upper", (0.315, 0, 1.285))
    upper.ball(0.118, "suit", matrix=at(0.318, 0, 1.285), steps=14, rings=8)
    upper.tube(bezier((0.330, 0, 1.285), (0.350, 0, 1.20), (0.358, 0, 1.10), (0.360, 0, 1.00), 16), lambda u: 0.108 - 0.018 * u, "suit", steps=14, ridges=4)
    fore = Part("fore", (0.360, 0, 1.00))
    fore.ball(0.092, "suit2", matrix=at(0.360, 0, 1.00), steps=12, rings=8)
    fore.tube(bezier((0.360, 0, 1.00), (0.360, 0.01, 0.92), (0.360, 0.03, 0.86), (0.360, 0.04, 0.80), 14), lambda u: 0.088 - 0.012 * u, "suit", steps=14, ridges=3)
    cuff = at(0.360, 0.040, 0.790) @ turn("X", 12)
    fore.lathe([(0.070, 0.045), (0.094, 0.040), (0.094, 0.000), (0.070, -0.008)], "brass", METAL, cuff, 14)
    fore.ball(0.078, "rubber", matrix=cuff @ at(0, 0.004, -0.070), steps=12, rings=8, squash=(0.82, 1, 1.18))
    for k in range(3):
        fore.tube([(-0.036 + k * 0.036, 0.024, -0.12), (-0.036 + k * 0.036, 0.040, -0.165), (-0.034 + k * 0.034, 0.030, -0.200)], 0.021, "rubber", steps=7, matrix=cuff)
    fore.tube([(-0.050, 0.040, -0.06), (-0.075, 0.075, -0.095), (-0.060, 0.090, -0.130)], 0.021, "rubber", steps=7, matrix=cuff)

    thigh = Part("thigh", (0.145, 0, 0.83))
    thigh.ball(0.150, "suit", matrix=at(0.145, 0, 0.825), steps=14, rings=8)
    thigh.tube(bezier((0.145, 0, 0.83), (0.155, 0.01, 0.72), (0.160, 0.02, 0.60), (0.160, 0.01, 0.48), 18), lambda u: 0.142 - 0.030 * u, "suit", steps=16, ridges=4)
    shin = Part("shin", (0.160, 0.01, 0.48))
    shin.ball(0.112, "suit2", matrix=at(0.160, 0.01, 0.48), steps=14, rings=8)
    shin.box((0.13, 0.05, 0.14), "rubber", MATTE, at(0.160, 0.115, 0.485) @ turn("X", 6), 0.03)
    shin.tube(bezier((0.160, 0.01, 0.48), (0.160, 0.00, 0.38), (0.160, -0.01, 0.28), (0.160, -0.01, 0.18), 16), lambda u: 0.112 - 0.006 * u, "suit", steps=16, ridges=3)
    shin.lathe([(0.100, 0.215), (0.126, 0.210), (0.126, 0.165), (0.100, 0.155)], "brass", METAL, at(0.160, -0.005, 0), 16)
    shin.box((0.200, 0.330, 0.125), "rubber", MATTE, at(0.160, 0.045, 0.100), 0.05, 3)
    shin.box((0.215, 0.360, 0.050), "lead", METAL, at(0.160, 0.050, 0.028), 0.015)
    shin.box((0.170, 0.110, 0.060), "brass", METAL, at(0.160, 0.175, 0.090), 0.025)
    return [torso, head, upper, fore, thigh, shin]


# ---------------------------------------------------------------- the diving bell, 5 m tall with its legs
def bell():
    b = Part("bell")
    low, top, r = 1.25, 3.2, 1.62
    side = [(r * 0.90, low), (r, low + 0.10), (r, top)] + dome(r, top, 1.15, 9)[1:]
    b.lathe(side, "enamel", METAL, steps=40)
    b.lathe([(r * 0.90, low), (r * 0.80, low + 0.04), (r * 0.80, low + 0.9)], "dark", steps=40)
    b.lathe([(0.001, low + 0.88), (r * 0.80, low + 0.88)], "window", WINDOW, Matrix.Diagonal((1, -1, 1, 1)), 40)
    for z, h, d in ((low + 0.06, 0.09, 0.075), (2.05, 0.05, 0.045), (top, 0.06, 0.05)):
        b.lathe([(r - 0.01, z - h), (r + d, z - h * 0.8), (r + d, z + h * 0.8), (r - 0.01, z + h)], "brass", METAL, steps=40)
        for k in range(16):
            a = 2 * math.pi * (k + 0.5) / 16
            b.ball(0.035, "cream", METAL, at((r + d) * math.cos(a), (r + d) * math.sin(a), z), 5, 3)
    b.lathe([(r + 0.004, 1.52), (r + 0.012, 1.53), (r + 0.012, 1.85), (r + 0.004, 1.86)], "enamel2", METAL, steps=40)
    for k in range(6):
        wall = turn("Z", 60 * k) @ at(0, r - 0.05, 2.62) @ turn("X", -90)
        b.lathe([(0.29, 0.02), (0.29, 0.13), (0.36, 0.16), (0.43, 0.13), (0.43, -0.02)], "brass", METAL, wall, 22)
        b.lathe([(0.001, 0.085), (0.18, 0.078), (0.30, 0.05)], "window", WINDOW, wall, 22)
        b.box((0.022, 0.60, 0.022), "brass", METAL, wall @ at(0, 0, 0.125), 0.004, 1)
        for j in range(8):
            a = 2 * math.pi * j / 8
            b.ball(0.024, "cream", METAL, wall @ at(0.39 * math.cos(a), 0.39 * math.sin(a), 0.150), 4, 2)
    for k in range(4):
        spin = turn("Z", 45 + 90 * k)
        b.tube([(1.45, 0, 1.55), (1.95, 0, 0.55), (2.15, 0, 0.05)], 0.075, "steel", METAL, 9, spin)
        b.lathe([(0.001, 0.10), (0.20, 0.09), (0.30, 0.02), (0.30, -0.15)], "lead", METAL, spin @ at(2.15, 0, 0.0), 14)
        b.tube([(1.93, 0, 0.60), (1.93 * math.cos(math.pi / 4), 1.93 * math.sin(math.pi / 4), 0.60), (0, 1.93, 0.60)], 0.040, "steel", METAL, 7, spin)
    # crown: beacon, lifting ring, first links of the chain
    b.lathe([(0.34, 4.28), (0.36, 4.36), (0.30, 4.42), (0.30, 4.50)], "brass", METAL, steps=20)
    b.lathe([(0.24, 4.44), (0.25, 4.50), (0.25, 4.72), (0.18, 4.80), (0.001, 4.82)], "lamp", LAMP, steps=20)
    for k in range(5):
        a = 2 * math.pi * k / 5
        b.tube([(0.29 * math.cos(a), 0.29 * math.sin(a), 4.44), (0.29 * math.cos(a), 0.29 * math.sin(a), 4.80), (0.06 * math.cos(a), 0.06 * math.sin(a), 4.94)], 0.022, "brass", METAL, 6)
    for k in range(20):
        ring = [(0.085 * math.cos(2 * math.pi * j / 8), 0, 0.16 * math.sin(2 * math.pi * j / 8)) for j in range(9)]
        b.tube(ring, 0.032, "steel", METAL, 4, at(0, 0, 5.05 + k * 0.25) @ turn("Z", 90 * (k % 2)), caps=False)
    # ladder up to the opening
    for x in (-0.24, 0.24):
        b.tube([(x, 0.80, 0.05), (x, 0.62, 2.05)], 0.032, "steel", METAL, 7)
    for k in range(6):
        b.tube([(-0.24, 0.775 - k * 0.028, 0.32 + k * 0.30), (0.24, 0.775 - k * 0.028, 0.32 + k * 0.30)], 0.024, "steel", METAL, 6)
    return [b]


# ---------------------------------------------------------------- rock
def crag(name, size, seed, faces, waist=0.0):
    """A rock worn into layers. waist narrows it above the foot."""
    part, bm = Part(name), bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
    for v in bm.verts:
        p, off = v.co.copy(), Vector((seed * 7.3, seed * 3.1, seed))
        k = 1 + 0.42 * noise.noise(p * 1.1 + off) + 0.20 * (1 - 2 * abs(noise.noise(p * 2.3 + off))) + 0.08 * noise.noise(p * 5.5 + off)
        q = Vector((p.x * size[0], p.y * size[1], p.z * size[2])) * k
        h = (q.z / size[2] + 1) / 2
        q.xy *= 1 - waist * math.sin(math.pi * min(1, max(0, h))) + 0.10 * (abs((q.z * 1.5 + 0.6 * noise.noise(q * 0.5 + off)) % 1 - 0.5) - 0.25)
        q.z += size[2] * 0.72
        v.co = q
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -0.4), plane_no=(0, 0, 1), clear_inner=True)
    part.mesh(few(bm, faces), "rock")
    return part


def arch():
    part, bm, off = Part("arch"), bmesh.new(), Vector((3.7, 9.1, 1.4))
    rings, steps = 44, 22
    grid = []
    for i in range(rings + 1):
        u = i / rings
        a = math.pi * (1.08 * u - 0.04)
        center = Vector((-3.6 * math.cos(a), 0.5 * math.sin(a * 2), 4.3 * math.sin(a) - 0.3))
        out = Vector((-math.cos(a), 0, math.sin(a)))
        r = 0.95 + 0.75 * abs(math.cos(a)) ** 1.6
        row = []
        for k in range(steps):
            b = 2 * math.pi * k / steps
            d = out * math.cos(b) * r + Vector((0, 1, 0)) * math.sin(b) * r * 1.15
            p = center + d
            p += d * (0.45 * noise.noise(p * 0.7 + off) + 0.22 * (1 - 2 * abs(noise.noise(p * 1.4 + off))) + 0.10 * noise.noise(p * 3.1 + off))
            row.append(bm.verts.new(p))
        grid.append(row)
    for i in range(rings):
        for k in range(steps):
            bm.faces.new((grid[i][k], grid[i][(k + 1) % steps], grid[i + 1][(k + 1) % steps], grid[i + 1][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    part.mesh(few(bm, 2600), "rock")
    return part


def few(bm, faces):
    mesh = bpy.data.meshes.new("few")
    bm.to_mesh(mesh)
    ob = bpy.data.objects.new("few", mesh)
    bpy.context.scene.collection.objects.link(ob)
    mod = ob.modifiers.new("few", "DECIMATE")
    mod.ratio = min(1, faces / sum(len(p.vertices) - 2 for p in mesh.polygons))
    out = bmesh.new()
    out.from_mesh(bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bpy.data.objects.remove(ob)
    bm.free()
    return out


# ---------------------------------------------------------------- what grows on it. The fourth number of a vertex says how far it sways.
def garden():
    rng = random.Random(4)
    sponge = Part("sponge")
    for k in range(8):
        a, d, h, r = rng.uniform(0, 6.28), rng.uniform(0.05, 0.30), rng.uniform(0.25, 0.75), rng.uniform(0.045, 0.085)
        lean = Vector((math.cos(a), math.sin(a), 0)) * d
        pts = [lean * (1 + 0.6 * t) + Vector((0, 0, -0.1 + (h + 0.1) * t)) for t in (0, 0.25, 0.5, 0.75, 1)]
        sponge.tube(pts, lambda u, r=r: r * (0.72 + 0.42 * u), "#e7b8d8" if k % 3 else "#f0a06a", steps=10, caps=False)
        sponge.tube(list(reversed(pts[2:])), lambda u, r=r: r * (0.98 - 0.35 * u), "#7d3f7a" if k % 3 else "#8a4a2f", steps=10)
    fan = Part("fan")

    def branch(p, a, length, r, depth):
        q = p + Vector((math.sin(a), 0.10 * math.sin(a * 5 + depth), math.cos(a))) * length
        fan.tube([p, (p + q) / 2 + Vector((0, 0.02, 0)), q], lambda u: r * (1 - 0.3 * u), "#ff8f86" if depth % 2 else "#ffb08a", steps=5, extra=lambda u: 0.35 * (p.z + (q.z - p.z) * u))
        if depth < 5:
            for side in (-1, 1):
                branch(q, a * 0.86 + side * rng.uniform(0.28, 0.50), length * rng.uniform(0.70, 0.86), r * 0.70, depth + 1)
    branch(Vector((0, 0, -0.05)), 0.0, 0.30, 0.042, 0)
    whip = Part("whip")
    for k in range(9):
        a, d, h = rng.uniform(0, 6.28), rng.uniform(0.02, 0.22), rng.uniform(0.7, 1.5)
        foot, tip = Vector((math.cos(a) * d, math.sin(a) * d, -0.05)), Vector((math.cos(a) * (d + 0.32), math.sin(a) * (d + 0.32), h))
        whip.tube(bezier(foot, foot + Vector((0, 0, h * 0.5)), tip - Vector((0, 0, h * 0.35)), tip, 7), lambda u: 0.020 - 0.008 * u, "teal", steps=5, extra=lambda u, h=h: 0.5 * h * u * u)
        whip.ball(0.034, "yellow", SPOT, at(*tip), 6, 4)
        whip.extra[-(6 * 5):] = [0.5 * h] * 30
    kelp = Part("kelp")
    for k in range(3):
        a, h = 2.1 * k, 5.2 - k * 0.9
        foot = Vector((0.22 * math.cos(a), 0.22 * math.sin(a), -0.1))
        stem = [foot + Vector((0.16 * math.sin(t * 7 + k), 0.16 * math.cos(t * 6 + k), h * t)) for t in (i / 14 for i in range(15))]
        kelp.tube(stem, 0.020, "kelp", steps=5, extra=lambda u, h=h: h * u * u * 0.32)
        for j in range(2, 15):
            for side in (-1, 1):
                p, b = stem[j], a + j * 1.1 + side * 1.4
                d, w = Vector((math.cos(b), math.sin(b), 0.45)), Vector((-math.sin(b), math.cos(b), 0)) * 0.060
                rows = [(p + d * (0.50 * t) - Vector((0, 0, 0.30 * t * t)), math.sin(math.pi * (0.12 + 0.88 * t)) + 0.05) for t in (0, 0.25, 0.5, 0.75, 1)]
                verts = [q + w * s * m for q, m in rows for s in (-1, 1)]
                sway = [h * (j / 14) ** 2 * 0.32 + 0.12 * t for t in (0, 0.25, 0.5, 0.75, 1) for _ in (0, 1)]
                kelp.add(verts, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(4)], "kelp" if (j + k) % 3 else "#86a84e", extra=sway)
    return [sponge, fan, whip, kelp]


# ---------------------------------------------------------------- the eel, 11 m, straight along -y with its nose at 0. The web bends it.
EEL = 11.0


def eel():
    e = Part("eel")
    rings, steps = 84, 16

    def girth(u):   # half height and half width along the body
        neck = 0.36 + 0.20 * math.sin(min(1, u / 0.34) * math.pi / 2)
        tail = max(0.0, 1 - max(0, (u - 0.30) / 0.70) ** 1.5)
        return neck * tail + 0.012, (neck * tail) * (0.82 - 0.35 * u) + 0.008
    first = 0.085
    rows = []
    for i in range(rings + 1):
        u = first + (1 - first) * (i / rings) ** 1.05
        high, wide = girth(u)
        fin = 0.42 * math.sin(math.pi * min(1, max(0, (u - 0.13) / 0.90))) ** 0.6 * (1 + 0.10 * math.sin(u * 240))
        for k in range(steps):
            a = 2 * math.pi * k / steps
            x, z = math.sin(a) * wide, math.cos(a) * high
            if k == 0:
                z += fin
            elif k == steps // 2 and u > 0.45:
                z -= fin * 0.7
            rows.append((x, -u * EEL, z, k))
    for i in range(rings):
        for k in range(steps):
            q = (i * steps + k, (i + 1) * steps + k, (i + 1) * steps + (k + 1) % steps, i * steps + (k + 1) % steps)
            under = 5 <= k <= 10
            e.add([rows[j][:3] for j in q], [(3, 2, 1, 0)], "belly" if under else "eel" if (i // 3 + k // 2) % 3 else "#2c3440")
    for k in range(30):   # a row of small lights on each side
        u = 0.15 + 0.76 * k / 29
        for side in (-1, 1):
            e.ball(0.050 - 0.030 * u, "teal", SPOT, at(side * girth(u)[1] * 0.97, -u * EEL, 0.10 * (1 - u)), 5, 4)
    # head: two jaws, teeth and eyes
    skull = at(0, -0.62, 0.10)
    for i, (z, tilt, squash, color) in enumerate(((0.05, 7, (0.33, 0.78, 0.25), "eel"), (-0.21, -17, (0.28, 0.70, 0.13), "#2c3440"))):
        e.ball(1.0, color, MATTE, skull @ at(0, 0, z) @ turn("X", tilt) @ at(0, 0.02, 0), 18, 12, squash)
    e.ball(1.0, "#7a2436", MATTE, skull @ at(0, -0.05, -0.10), 14, 8, (0.24, 0.55, 0.13))
    for side in (-1, 1):
        for k in range(7):
            u = k / 6
            y, x = 0.66 - 0.62 * u, side * (0.09 + 0.20 * math.sqrt(u))
            long = 0.19 if k == 1 else 0.13 - 0.05 * u
            e.lathe([(0.026, 0), (0.016, -long * 0.6), (0.001, -long)], "bone", MATTE, skull @ at(x, y, -0.02 + 0.08 * (1 - u)), 5)
            e.lathe([(0.001, long * 0.9), (0.015, long * 0.5), (0.024, 0)], "bone", MATTE, skull @ at(x * 0.88, y - 0.06, -0.24 - 0.13 * (1 - u)), 5)
        e.ball(0.072, "eye", EYE, skull @ at(side * 0.245, 0.30, 0.165), 10, 6)
        e.lathe([(0.075, -0.02), (0.095, 0.0), (0.075, 0.03)], "#20262f", MATTE, skull @ at(side * 0.235, 0.30, 0.165) @ turn("Y", side * 70), 10)
    return [e]


# ---------------------------------------------------------------- light and file
def objectify(part):
    mesh = bpy.data.meshes.new(part.name)
    mesh.from_pydata([tuple(v) for v in part.v], [], part.f)
    paint = mesh.attributes.new("paint", "INT32_2D", "FACE")
    paint.data.foreach_set("value", np.array([(r << 16 | g << 8 | b, kind) for r, g, b, kind in part.paint], dtype=np.int32).ravel())
    extra = mesh.attributes.new("extra", "FLOAT", "POINT")
    extra.data.foreach_set("value", np.array(part.extra, dtype=np.float32))
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    ob = bpy.data.objects.new(part.name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    mesh.set_sharp_from_angle(angle=math.radians(62 if part.name in ("arch", "spire", "slab", "stone") else 44))
    return ob


def bake(objects, samples, distance, floor):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.world = scene.world or bpy.data.worlds.new("w")
    scene.world.light_settings.distance = distance
    ground = None
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=60)
        ground = bpy.context.object
    for ob in bpy.data.objects:
        ob.hide_render = ob not in objects and ob is not ground
    for ob in objects:
        ob.data.color_attributes.new("light", "FLOAT_COLOR", "CORNER")
        ob.data.color_attributes.active_color_name = "light"
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if ground:
        bpy.data.objects.remove(ground)


def rows_of(part, ob):
    mesh = ob.data
    mesh.calc_loop_triangles()
    light, normal = np.zeros(len(mesh.loops) * 4), np.zeros(len(mesh.loops) * 3)
    mesh.color_attributes["light"].data.foreach_get("color", light)
    mesh.corner_normals.foreach_get("vector", normal)
    light, normal = light[::4], normal.reshape(-1, 3)
    out = []
    for tri in mesh.loop_triangles:
        r, g, b, kind = part.paint[tri.polygon_index]
        for loop in tri.loops:
            i = mesh.loops[loop].vertex_index
            p, n = mesh.vertices[i].co - part.joint, normal[loop]
            out.append((p.x, p.z, -p.y, part.extra[i], n[0], n[2], -n[1], light[loop], r, g, b, kind))
    rows = np.array(out)
    key = np.round(np.concatenate([rows[:, :3] * 3000, rows[:, 4:7] * 24, rows[:, 8:]], 1)).astype(np.int64)
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    index = index.reshape(-1)
    verts = rows[first].copy()
    verts[:, 7] = np.bincount(index, rows[:, 7]) / np.bincount(index)
    tri = index.reshape(-1, 3)
    return verts, tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 2] != tri[:, 0])]


def main():
    options = argparse.ArgumentParser()
    options.add_argument("out", type=Path)
    options.add_argument("--samples", type=int, default=96)
    options = options.parse_args(sys.argv[sys.argv.index("--") + 1:])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # parts baked together shade each other: (parts, reach of the shade in metres, whether they stand on the ground)
    batches = [(diver(), 0.5, False), (bell(), 2.0, True), (eel(), 0.8, False), ([arch()], 4.0, True)]
    batches += [([crag("spire", (1.5, 1.3, 3.4), 2, 1800, 0.30)], 3.0, True), ([crag("slab", (2.6, 1.7, 1.25), 5, 2000)], 2.5, True), ([crag("stone", (0.85, 0.75, 0.55), 9, 260)], 1.2, True)]
    batches += [([part], 0.8, True) for part in garden()]
    groups, verts, tris, start, count = {}, [], [], 0, 0
    for parts, distance, floor in batches:
        objects = [objectify(p) for p in parts]
        bake(objects, options.samples, distance, floor)
        for part, ob in zip(parts, objects):
            v, t = rows_of(part, ob)
            groups[part.name] = {"start": count, "count": int(t.size), "first": start, "vertices": len(v), "joint": [round(part.joint.x, 4), round(part.joint.z, 4), round(-part.joint.y, 4)]}
            verts.append(v)
            tris.append(t)
            start, count = start + len(v), count + int(t.size)
    v, t = np.concatenate(verts), np.concatenate(tris)
    # the eel is longer than the scale, so it is stored at half size
    place = v[:, :4].copy()
    for name, g in groups.items():
        size = 2.0 if np.abs(place[g["first"]:g["first"] + g["vertices"], :3]).max() > SCALE else 1.0
        place[g["first"]:g["first"] + g["vertices"], :3] /= size
        g["size"] = size
    place = np.round(place / SCALE * 32767).astype("<i2")
    normal = np.round(np.clip(v[:, 4:7], -1, 1) * 127).astype(np.int8)
    light = np.round(np.clip(v[:, 7:8], 0, 1) * 127).astype(np.int8)
    raw = place.tobytes() + np.concatenate([normal, light], 1).tobytes() + v[:, 8:12].astype(np.uint8).tobytes() + t.astype("<u2").tobytes()
    assert max(g["vertices"] for g in groups.values()) < 65536
    options.out.mkdir(parents=True, exist_ok=True)
    (options.out / "dive.bin").write_bytes(raw)
    (options.out / "dive.json").write_text(json.dumps({"vertices": len(v), "indices": int(t.size), "scale": SCALE, "eel": EEL, "parts": groups}, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("DIVE", len(v), "vertices", len(t), "triangles", len(raw) // 1024, "KB", {k: g["count"] // 3 for k, g in groups.items()})


if __name__ == "__main__":
    main()
