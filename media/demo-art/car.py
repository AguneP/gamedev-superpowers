"""The old hatchback of the car demos, as a mesh for the web. No brand, no model.

blender -b --factory-startup -P media/demo-art/car.py -- web/public/handbook/assets/cars

Writes car.bin (vertices, then triangles) and car.json (what is where). car_maps.py draws the two pictures that go with it.
Built the way car artists do it: wheels first at the real wheelbase, then one continuous shell, and the openings last.
Here x is forward, y is left and z is up. The web gets x forward, y up and z right.
"""
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform, tessellate_polygon

OUT = Path(sys.argv[sys.argv.index("--") + 1])
FRONT, REAR, RADIUS, TRACK = 1.22, -1.22, 0.285, 0.665
PARTS = ["paint", "glass", "trim", "chrome", "lens", "red", "amber", "under", "cabin", "plate", "tire", "rim"]

# Half a cross section at each station, from the middle of the floor to the middle of the roof: (y, z), with x shifts where the car leans.
# Station: x, floor z, sill width, widest, shoulder width, belt width and height, top edge width and height, top middle height.
STATIONS = [
    (1.80, 0.27, 0.66, 0.700, 0.700, 0.690, 0.655, 0.655, 0.700, 0.712),
    (1.72, 0.22, 0.69, 0.735, 0.735, 0.722, 0.690, 0.685, 0.745, 0.760),
    (1.45, 0.20, 0.71, 0.765, 0.765, 0.750, 0.730, 0.700, 0.795, 0.815),
    (1.05, 0.19, 0.72, 0.780, 0.780, 0.765, 0.775, 0.705, 0.845, 0.868),
    (0.78, 0.19, 0.72, 0.785, 0.785, 0.768, 0.805, 0.700, 0.875, 0.900),
    (0.66, 0.19, 0.72, 0.787, 0.787, 0.768, 0.818, 0.672, 0.900, 0.930),
    (0.14, 0.19, 0.72, 0.790, 0.790, 0.768, 0.850, 0.560, 1.335, 1.365),
    (-0.02, 0.19, 0.72, 0.790, 0.790, 0.768, 0.855, 0.556, 1.368, 1.396),
    (-0.50, 0.19, 0.72, 0.790, 0.790, 0.768, 0.862, 0.556, 1.384, 1.412),
    (-1.00, 0.19, 0.72, 0.788, 0.788, 0.765, 0.868, 0.552, 1.372, 1.400),
    (-1.32, 0.20, 0.71, 0.780, 0.780, 0.756, 0.870, 0.545, 1.342, 1.368),
    (-1.44, 0.21, 0.70, 0.772, 0.772, 0.750, 0.868, 0.540, 1.310, 1.334),
    (-1.74, 0.24, 0.68, 0.745, 0.745, 0.728, 0.845, 0.655, 0.905, 0.925),
    (-1.80, 0.29, 0.66, 0.725, 0.725, 0.712, 0.800, 0.655, 0.840, 0.852),
]


def new_object(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def shell():
    """The body as one closed surface, before anything is cut into it."""
    bm = bmesh.new()
    crease = bm.edges.layers.float.new("crease_edge")
    rings = []
    for x, zf, w2, w3, w4, w5, z5, w6, z6, z7 in STATIONS:
        half = [(0, zf), (w2 * 0.62, zf), (w2 * 0.93, zf + 0.012), (w2 + 0.02, zf + 0.09), (w3, 0.47), (w4 + 0.004, 0.60), (w5, z5), (w6, z6), (w6 * 0.62, z6 + (z7 - z6) * 0.72), (0, z7)]
        left = [bm.verts.new((x, y, z)) for y, z in half]
        right = [bm.verts.new((x, -y, z)) for y, z in half[1:-1]]
        rings.append(left + right[::-1])
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    bm.normal_update()
    bm.edges.ensure_lookup_table()

    def sharpen(a, b, amount):
        edge = bm.edges.get((a, b))
        if edge:
            edge[crease] = amount

    last = len(rings) - 1
    for s, ring in enumerate(rings):
        for i in range(n):
            if s in (0, last):
                sharpen(ring[i], ring[(i + 1) % n], 0.62)
        # across the car: foot of the windscreen, its top, and both ends of the tailgate glass
        for i in (7, 8, 9, 10):
            if s in (5, 6, 11, 12):
                sharpen(ring[i], ring[(i + 1) % n], {5: 0.85, 6: 0.45, 11: 0.45, 12: 0.7}[s])
        if s < last:
            for i, amount in ((6, 0.62), (7, 0.66), (3, 0.4), (5, 0.35)):
                sharpen(ring[i], rings[s + 1][i], amount)
                sharpen(ring[(n - i) % n], rings[s + 1][(n - i) % n], amount)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("cage")
    bm.to_mesh(mesh)
    obj = new_object("cage", mesh)
    mod = obj.modifiers.new("smooth", "SUBSURF")
    mod.levels = mod.render_levels = 3
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    return mesh


class Smooth:
    """Normals of the uncut shell, so that openings leave the reflections alone."""

    def __init__(self, mesh):
        mesh.calc_loop_triangles()
        self.verts = [v.co.copy() for v in mesh.vertices]
        self.normals = [v.normal.copy() for v in mesh.vertices]
        self.tris = [tuple(t.vertices) for t in mesh.loop_triangles]
        self.tree = BVHTree.FromPolygons(self.verts, self.tris)

    def at(self, p):
        hit, _, index, _ = self.tree.find_nearest(p)
        a, b, c = self.tris[index]
        return barycentric_transform(hit, self.verts[a], self.verts[b], self.verts[c], self.normals[a], self.normals[b], self.normals[c]).normalized()


def rounded(points, radius, steps=5):
    """A polygon with round corners."""
    out, n = [], len(points)
    for i, p in enumerate(points):
        p, a, b = Vector(p), Vector(points[i - 1]), Vector(points[(i + 1) % n])
        r = min(radius, (a - p).length * 0.45, (b - p).length * 0.45)
        s, e = p + (a - p).normalized() * r, p + (b - p).normalized() * r
        for k in range(steps + 1):
            t = k / steps
            out.append(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)
    return out


def opening(bm, polygon, axis, side, limit, material, depth=0.010):
    """Cuts a convex window into the surface: clips the faces against each edge of the polygon, then sinks what is inside."""
    keep = {"y": lambda c: c.y * side > limit, "x": lambda c: c.x * side > limit}[axis]
    flat = (lambda c: Vector((c.x, c.z))) if axis == "y" else (lambda c: Vector((c.y, c.z)))
    pts = rounded(*polygon)
    center = sum(pts, Vector((0, 0))) / len(pts)
    inside = [f for f in bm.faces if f.material_index == 0 and keep(f.calc_center_median()) and f.normal[1 if axis == "y" else 0] * side > 0.12]
    for a, b in zip(pts, pts[1:] + pts[:1]):
        if (b - a).length < 1e-6:
            continue
        across = Vector((-(b - a).y, (b - a).x)).normalized()
        if across.dot(center - a) < 0:
            across = -across
        co = Vector((a.x, 0, a.y)) if axis == "y" else Vector((0, a.x, a.y))
        no = Vector((across.x, 0, across.y)) if axis == "y" else Vector((0, across.x, across.y))
        geom = list({e for f in inside for e in f.edges} | {v for f in inside for v in f.verts}) + inside
        cut = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, dist=1e-6)
        faces = {g for g in cut["geom"] if isinstance(g, bmesh.types.BMFace)}
        inside = [f for f in faces if f.is_valid and across.dot(flat(f.calc_center_median()) - a) > 0]
    # a black rubber seal around the pane, then the pane itself a little deeper
    for f in inside:
        f.material_index = PARTS.index(material)
    rim = bmesh.ops.inset_region(bm, faces=inside, thickness=0.014, depth=0.0, use_even_offset=True)
    for f in rim["faces"]:
        f.material_index = PARTS.index("trim")
    for v in {v for f in inside for v in f.verts}:
        v.co -= v.normal * depth
    return inside


def lathe(profile, steps, matrix, bm, material):
    """Turns a list of (radius, y) around the y axis."""
    rings = [[bm.verts.new(matrix @ Vector((r * math.cos(k * math.tau / steps), y, r * math.sin(k * math.tau / steps)))) for k in range(steps)] for r, y in profile]
    for a, b in zip(rings, rings[1:]):
        for k in range(steps):
            f = bm.faces.new((a[k], b[k], b[(k + 1) % steps], a[(k + 1) % steps]))
            f.material_index, f.smooth = PARTS.index(material), True


class Kit:
    """Loose parts. Each one is a box with round edges, or a turned shape."""

    def __init__(self):
        self.bm = bmesh.new()

    def box(self, center, size, material, bevel=0.012, segments=2, turn=None, taper=None):
        verts = bmesh.ops.create_cube(self.bm, size=1.0)["verts"]
        faces = list({f for v in verts for f in v.link_faces})
        for v in verts:
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
            if taper:
                v.co = taper(v.co)
        if bevel:
            edges = list({e for f in faces for e in f.edges})
            made = bmesh.ops.bevel(self.bm, geom=edges + verts, offset=min(bevel, min(size) * 0.45), segments=segments, affect="EDGES", profile=0.5)
            faces = [f for f in {f for v in made["verts"] for f in v.link_faces} | {f for f in faces if f.is_valid}]
        m = Matrix.Translation(center) @ (turn or Matrix.Identity(4))
        for v in {v for f in faces for v in f.verts}:
            v.co = m @ v.co
        for f in faces:
            f.material_index, f.smooth = PARTS.index(material), True

    def pair(self, center, size, material, **kw):
        turn = kw.pop("turn", None)
        self.box(center, size, material, turn=turn, **kw)
        flip = Matrix.Scale(-1, 4, (0, 1, 0))
        self.box((center[0], -center[1], center[2]), size, material, turn=flip @ turn @ flip if turn else None, **kw)

    def rod(self, a, b, radius, material, steps=10):
        a, b = Vector(a), Vector(b)
        m = Matrix.Translation(a) @ (b - a).to_track_quat("Y", "Z").to_matrix().to_4x4()
        lathe([(0.0005, 0), (radius, 0), (radius, (b - a).length), (0.0005, (b - a).length)], steps, m, self.bm, material)


def body():
    base = shell()
    smooth = Smooth(base)
    bm = bmesh.new()
    bm.from_mesh(base)
    for f in bm.faces:
        f.material_index, f.smooth = 0, True
    bm.normal_update()
    # side windows: door, then the one behind it
    for side in (1, -1):
        opening(bm, ([(0.50, 0.885), (0.13, 1.300), (-0.40, 1.322), (-0.44, 0.900)], 0.035), "y", side, 0.4, "glass")
        opening(bm, ([(-0.53, 0.902), (-0.49, 1.322), (-1.08, 1.300), (-1.30, 0.915)], 0.05), "y", side, 0.4, "glass")
    opening(bm, ([(-0.60, 0.945), (-0.505, 1.318), (0.505, 1.318), (0.60, 0.945)], 0.05), "x", 1, 0.1, "glass")
    opening(bm, ([(-0.585, 0.945), (-0.485, 1.292), (0.485, 1.292), (0.585, 0.945)], 0.05), "x", -1, 1.38, "glass")
    mesh = bpy.data.meshes.new("body")
    bm.to_mesh(mesh)
    bm.free()
    for name in PARTS:
        mesh.materials.append(bpy.data.materials.get(name) or bpy.data.materials.new(name))
    obj = new_object("body", mesh)
    # wheel arches
    cutter = bmesh.new()
    for x in (FRONT, REAR):
        for side in (1, -1):
            m = Matrix.Translation((x, side * 0.71, RADIUS + 0.035))
            lathe([(0.001, -0.26), (0.345, -0.26), (0.345, 0.26), (0.001, 0.26)], 56, m, cutter, "under")
    bmesh.ops.remove_doubles(cutter, verts=cutter.verts, dist=0.003)
    bmesh.ops.recalc_face_normals(cutter, faces=cutter.faces)
    cut_mesh = bpy.data.meshes.new("cutter")
    cutter.to_mesh(cut_mesh)
    for name in PARTS:
        cut_mesh.materials.append(bpy.data.materials[name])
    cut = new_object("cutter", cut_mesh)
    mod = obj.modifiers.new("arches", "BOOLEAN")
    mod.operation, mod.object, mod.solver = "DIFFERENCE", cut, "EXACT"
    done = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(cut)
    bpy.data.objects.remove(obj)
    return done, smooth


def details():
    k = Kit()
    nose, tail = STATIONS[0][0], STATIONS[-1][0]
    def wrap(v):  # bumpers bend back at the corners
        v.x -= abs(v.y) ** 4 * 0.24
        return v
    def wrap_back(v):
        v.x += abs(v.y) ** 4 * 0.24
        return v
    for center, turn in (((nose + 0.035, 0, 0.415), wrap), ((tail - 0.035, 0, 0.435), wrap_back)):
        # five boxes in a row so that the bend has something to bend
        verts = bmesh.ops.create_grid(k.bm, x_segments=1, y_segments=1, size=0.5)["verts"]
        bmesh.ops.delete(k.bm, geom=verts, context="VERTS")
        rows, half = 25, 0.765
        loop = [(-0.075, -0.075), (0.045, -0.075), (0.066, -0.055), (0.070, 0.0), (0.066, 0.055), (0.045, 0.075), (-0.075, 0.075)]
        flip = 1 if turn is wrap else -1
        rings = []
        for r in range(rows):
            y = -half + 2 * half * r / (rows - 1)
            shrink = 1 - max(0, (abs(y) - 0.70) / 0.065) ** 2 * 0.35
            rings.append([k.bm.verts.new(Vector(center) + turn(Vector((flip * px * shrink, y, pz * shrink)))) for px, pz in loop])
        for a, b in zip(rings, rings[1:]):
            for i in range(len(loop)):
                f = k.bm.faces.new((a[i], a[(i + 1) % len(loop)], b[(i + 1) % len(loop)], b[i]))
                f.material_index, f.smooth = PARTS.index("trim"), True
        for ring in (rings[0], rings[-1]):
            k.bm.faces.new(ring).material_index = PARTS.index("trim")
        # the end of the bumper that reaches round to the wheel arch
        side_x = center[0] - flip * 0.20
        k.pair((side_x, 0.757, center[2]), (0.26, 0.055, 0.145), "trim", bevel=0.022, segments=3)
    # front: grille, headlamps with a bowl behind a lens, indicators, plate
    k.box((nose + 0.002, 0, 0.598), (0.020, 0.74, 0.135), "trim", bevel=0.006)
    for i in range(5):
        k.box((nose + 0.014, 0, 0.549 + i * 0.0245), (0.016, 0.72, 0.008), "trim", bevel=0.003, segments=1)
    k.pair((nose + 0.000, 0.485, 0.598), (0.030, 0.225, 0.150), "trim", bevel=0.010)
    k.pair((nose + 0.012, 0.485, 0.598), (0.012, 0.200, 0.126), "chrome", bevel=0.004)
    k.pair((nose + 0.022, 0.485, 0.598), (0.014, 0.206, 0.132), "lens", bevel=0.012, segments=3)
    k.pair((nose - 0.004, 0.640, 0.598), (0.040, 0.066, 0.130), "amber", bevel=0.010, segments=3)
    k.box((nose + 0.108, 0, 0.405), (0.008, 0.40, 0.092), "plate", bevel=0.003, segments=1)
    k.pair((nose + 0.100, 0.545, 0.375), (0.018, 0.13, 0.045), "lens", bevel=0.006)
    # back: lamps, plate, handle, wiper, exhaust
    k.pair((tail - 0.006, 0.600, 0.665), (0.026, 0.150, 0.190), "trim", bevel=0.010)
    k.pair((tail - 0.016, 0.600, 0.705), (0.020, 0.136, 0.082), "red", bevel=0.008, segments=3)
    k.pair((tail - 0.016, 0.632, 0.622), (0.020, 0.072, 0.080), "amber", bevel=0.008, segments=3)
    k.pair((tail - 0.016, 0.562, 0.622), (0.020, 0.062, 0.080), "lens", bevel=0.008, segments=3)
    k.box((tail - 0.006, 0, 0.640), (0.016, 0.44, 0.120), "trim", bevel=0.006)
    k.box((tail - 0.015, 0, 0.640), (0.008, 0.40, 0.092), "plate", bevel=0.003, segments=1)
    k.box((tail - 0.008, 0, 0.752), (0.026, 0.13, 0.024), "trim", bevel=0.008)
    k.rod((tail - 0.075, 0.42, 0.245), (tail + 0.25, 0.42, 0.245), 0.021, "chrome", 16)
    # sides: rubbing strip, door handle, mirror, rain gutter, sill
    for x0, x1 in ((0.80, -0.455), (-0.475, -0.84)):
        k.pair(((x0 + x1) / 2, 0.792, 0.498), (abs(x1 - x0), 0.016, 0.044), "trim", bevel=0.006)
    k.pair((-0.335, 0.786, 0.742), (0.135, 0.022, 0.026), "trim", bevel=0.009)
    k.pair((0.455, 0.835, 0.948), (0.070, 0.145, 0.098), "trim", bevel=0.026, segments=4)
    k.pair((0.419, 0.838, 0.948), (0.006, 0.122, 0.078), "chrome", bevel=0.002, segments=1)
    k.pair((0.470, 0.765, 0.905), (0.040, 0.05, 0.035), "trim", bevel=0.010)
    for side in (1, -1):
        rail = [(0.60, 0.688, 0.934), (0.16, 0.571, 1.333), (-0.02, 0.566, 1.362), (-0.5, 0.566, 1.378), (-1.0, 0.562, 1.367), (-1.32, 0.555, 1.336)]
        for a, b in zip(rail, rail[1:]):
            k.rod((a[0], a[1] * side, a[2]), (b[0], b[1] * side, b[2]), 0.0075, "trim", 6)
    k.box((-0.30, 0, 0.158), (3.0, 1.18, 0.10), "under", bevel=0.03)
    # wipers and aerial
    for y0, y1 in ((0.10, 0.56), (-0.46, 0.02)):
        k.rod((0.672, y0, 0.951), (0.545, y1 * 0.97, 1.060), 0.006, "trim", 6)
    k.rod((0.80, 0.665, 0.885), (0.60, 0.69, 1.36), 0.0062, "chrome", 6)
    # inside: seats, dashboard, steering wheel, back shelf
    lean = Matrix.Rotation(math.radians(-14), 4, "Y")
    for y in (0.33, -0.33):
        k.box((-0.02, y, 0.53), (0.46, 0.44, 0.17), "cabin", bevel=0.05, segments=3)
        k.box((-0.30, y, 0.82), (0.14, 0.42, 0.56), "cabin", bevel=0.05, segments=3, turn=lean)
        k.box((-0.375, y, 1.150), (0.085, 0.24, 0.15), "cabin", bevel=0.035, segments=3, turn=lean)
    k.box((-0.80, 0, 0.55), (0.44, 1.10, 0.20), "cabin", bevel=0.05, segments=3)
    k.box((-1.05, 0, 0.80), (0.16, 1.08, 0.42), "cabin", bevel=0.05, segments=3, turn=lean)
    k.box((0.50, 0, 0.835), (0.30, 1.26, 0.13), "cabin", bevel=0.04, segments=3)
    wheel = Matrix.Translation((0.27, 0.33, 0.905)) @ Matrix.Rotation(math.radians(62), 4, "Y")
    steps, tube = 28, 8
    ring = [[k.bm.verts.new(wheel @ Vector(((0.178 + 0.012 * math.cos(b * math.tau / tube)) * math.cos(a * math.tau / steps), (0.178 + 0.012 * math.cos(b * math.tau / tube)) * math.sin(a * math.tau / steps), 0.012 * math.sin(b * math.tau / tube)))) for b in range(tube)] for a in range(steps)]
    for a in range(steps):
        for b in range(tube):
            f = k.bm.faces.new((ring[a][b], ring[(a + 1) % steps][b], ring[(a + 1) % steps][(b + 1) % tube], ring[a][(b + 1) % tube]))
            f.material_index, f.smooth = PARTS.index("trim"), True
    for spoke in (0, 180):
        k.box((0.27, 0.33, 0.905), (0.03, 0.17, 0.012), "trim", bevel=0.004, turn=Matrix.Rotation(math.radians(62), 4, "Y") @ Matrix.Rotation(math.radians(spoke), 4, "Z") @ Matrix.Translation((0, 0.09, 0)))
    bmesh.ops.recalc_face_normals(k.bm, faces=k.bm.faces)
    mesh = bpy.data.meshes.new("details")
    k.bm.to_mesh(mesh)
    return mesh


def wheel():
    """A narrow tire on a steel rim with round holes. Its axle is the y axis and its outside is +y."""
    bm = bmesh.new()
    one = Matrix.Identity(4)
    tire = [(0.186, 0.066), (0.196, 0.078), (0.226, 0.084), (0.256, 0.081), (0.273, 0.070), (0.2815, 0.052), (0.2850, 0.030), (0.2855, 0.0)]
    lathe([(r, y) for r, y in tire] + [(r, -y) for r, y in tire[::-1][1:]], 64, one, bm, "tire")
    rim = [(0.188, -0.070), (0.180, -0.066), (0.172, -0.02), (0.172, 0.036), (0.180, 0.060), (0.190, 0.068), (0.187, 0.073), (0.178, 0.068), (0.168, 0.050), (0.158, 0.040), (0.120, 0.043), (0.088, 0.052)]
    lathe(rim, 64, one, bm, "rim")
    cap = [(0.088, 0.052), (0.074, 0.058), (0.066, 0.052), (0.062, 0.058), (0.050, 0.072), (0.026, 0.079), (0.0005, 0.081)]
    lathe(cap, 40, one, bm, "chrome")
    for i in range(10):
        a = i * math.tau / 10
        m = Matrix.Translation((0.140 * math.cos(a), 0.0425, 0.140 * math.sin(a)))
        lathe([(0.0005, 0.0022), (0.0165, 0.0022), (0.0190, 0.0012)], 14, m, bm, "under")
    for i in range(4):
        a = i * math.tau / 4 + 0.4
        m = Matrix.Translation((0.0745 * math.cos(a), 0.058, 0.0745 * math.sin(a)))
        lathe([(0.0055, 0), (0.0055, 0.008), (0.0005, 0.009)], 6, m, bm, "chrome")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("wheel")
    bm.to_mesh(mesh)
    return mesh


def bake(objects, ground):
    """How much sky each corner sees, into a color attribute."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.world = bpy.data.worlds.new("w")
    scene.world.light_settings.distance = 0.9
    floor = None
    if ground:
        mesh = bpy.data.meshes.new("floor")
        mesh.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)])
        floor = new_object("floor", mesh)
    for obj in objects:
        obj.data.color_attributes.new("ao", "FLOAT_COLOR", "CORNER")
        obj.data.color_attributes.active_color = obj.data.color_attributes["ao"]
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    if floor:
        bpy.data.objects.remove(floor)


def triangles(obj, smooth=None):
    """Lists of corner position, normal and light by part."""
    mesh = obj.data
    mesh.calc_loop_triangles()
    ao = np.zeros(len(mesh.loops) * 4)
    mesh.color_attributes["ao"].data.foreach_get("color", ao)
    ao = ao[::4]
    # one value for each corner that shares a place and a direction, so that no speckle is left
    normals = np.zeros(len(mesh.loops) * 3)
    mesh.corner_normals.foreach_get("vector", normals)
    normals = normals.reshape(-1, 3)
    names = [m.name for m in mesh.materials]
    out = {}
    for tri in mesh.loop_triangles:
        part = names[tri.material_index]
        rows = out.setdefault(part, [])
        for loop in tri.loops:
            p = mesh.vertices[mesh.loops[loop].vertex_index].co
            n = Vector(normals[loop])
            if smooth and part in ("paint", "glass"):
                s = smooth.at(p)
                if s.dot(tri.normal) > 0.75:
                    n = s
            rows.append((p.x, p.z, -p.y, n.x, n.z, -n.y, ao[loop]))
    return out


def far_copy(objects, wheel_obj, smooth, share=0.075):
    """The whole car with few triangles, for a street full of them."""
    bpy.ops.object.select_all(action="DESELECT")
    copies = []
    for obj in objects:
        copies.append(new_object("far", obj.data.copy()))
    for x in (FRONT, REAR):
        for side in (1, -1):
            copy = new_object("far", wheel_obj.data.copy())
            copy.matrix_world = Matrix.Translation((x, side * TRACK, RADIUS)) @ Matrix.Rotation(0 if side > 0 else math.pi, 4, "Z")
            copies.append(copy)
    for copy in copies:
        copy.select_set(True)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    whole = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mod = whole.modifiers.new("few", "DECIMATE")
    mod.ratio = share
    mesh = bpy.data.meshes.new_from_object(whole.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    return triangles(new_object("few", mesh), smooth)


def weld(rows):
    rows = np.array(rows)
    key = np.round(np.concatenate([rows[:, :3] * 4000, rows[:, 3:6] * 60], 1)).astype(np.int64)
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    index = index.reshape(-1)
    light = np.bincount(index, rows[:, 6]) / np.bincount(index)
    verts = rows[first].copy()
    verts[:, 6] = light
    tri = index.reshape(-1, 3)
    return verts, tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 2] != tri[:, 0])]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in PARTS:
        bpy.data.materials.new(name)
    mesh, smooth = body()
    objects = [new_object("shell", mesh), new_object("details", details())]
    wheel_obj = new_object("wheel", wheel())
    for obj in objects[1:] + [wheel_obj]:
        for name in PARTS:
            obj.data.materials.append(bpy.data.materials[name])
        obj.data.set_sharp_from_angle(angle=math.radians(38))
    objects[0].data.set_sharp_from_angle(angle=math.radians(50))
    wheel_obj.hide_render = True
    bake(objects, True)
    wheel_obj.hide_render = False
    for obj in objects:
        obj.hide_render = True
    bake([wheel_obj], False)

    OUT.mkdir(parents=True, exist_ok=True)
    groups, verts, tris, start = {}, [], [], 0
    whole = triangles(objects[0], smooth)
    for part, rows in triangles(objects[1]).items():
        whole.setdefault(part, []).extend(rows)
    for owner, parts in (("body", whole), ("wheel", triangles(wheel_obj)), ("far", far_copy(objects, wheel_obj, smooth))):
        for part, rows in parts.items():
            v, t = weld(rows)
            groups[f"{owner}.{part}"] = {"start": sum(len(x) for x in tris) * 3, "count": len(t) * 3}
            verts.append(v)
            tris.append(t + start)
            start += len(v)
    v, t = np.concatenate(verts), np.concatenate(tris)
    place = np.round(v[:, :3] / 2.0 * 32767).astype("<i2")
    extra = np.concatenate([np.round(v[:, 3:6] * 127).astype(np.int8), np.round(np.clip(v[:, 6:7], 0, 1) * 127).astype(np.int8)], 1)
    raw = place.tobytes() + extra.tobytes() + b"\0" * (len(v) * 10 % 4) + t.astype("<u4" if len(v) > 65535 else "<u2").tobytes()
    (OUT / "car.bin").write_bytes(raw)
    (OUT / "car.json").write_text(json.dumps({"vertices": len(v), "indices": int(t.size), "wide": len(v) > 65535, "scale": 2.0, "axles": [FRONT, REAR], "track": TRACK, "radius": RADIUS, "groups": groups}, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("CAR", len(v), "vertices", len(t), "triangles", len(raw) // 1024, "KB", {k: g["count"] // 3 for k, g in groups.items()})


main()
