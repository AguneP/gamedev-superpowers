"""Builds the car of Forty Eggs: one GLB with a body, a wheel and the crate. The car is invented.
blender -b --factory-startup -P art/car.py -- OUT.glb [PREVIEW.png]
Blender: x right, y forward, z up, 0 on the ground halfway between the axles. In the game forward is -z."""
import sys
from math import cos, pi, radians, sin

import bmesh
import bpy
from mathutils import Matrix, Vector

out, *preview = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
AXLE, TRACK, WHEEL = 1.2, 0.65, 0.29


def material(name, color, rough=0.5, metal=0.0, alpha=1.0, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    b.inputs['Emission Color'].default_value = (*color, 1)
    b.inputs['Emission Strength'].default_value = glow
    return m


MATS = {
    'paint': material('paint', (0.55, 0.62, 0.42), 0.35),
    'chrome': material('chrome', (0.75, 0.74, 0.72), 0.18, 1),
    'dark': material('dark', (0.018, 0.018, 0.02), 0.75),
    'seat': material('seat', (0.17, 0.065, 0.035), 0.7),
    'glass': material('glass', (0.05, 0.07, 0.07), 0.04, 0, 0.35),
    'lens': material('lens', (0.85, 0.83, 0.74), 0.08),
    'amber': material('amber', (0.75, 0.26, 0.02), 0.2),
    'red': material('red', (0.42, 0.012, 0.01), 0.2),
    'plate': material('plate', (0.72, 0.68, 0.52), 0.5),
    'tire': material('tire', (0.022, 0.021, 0.02), 0.9),
    'rim': material('rim', (0.68, 0.64, 0.54), 0.4),
    'wood': material('wood', (0.36, 0.2, 0.09), 0.85),
    'straw': material('straw', (0.6, 0.42, 0.15), 0.95),
    'egg': material('egg', (0.78, 0.6, 0.44), 0.55),
}
groups = {'body': [], 'wheel': [], 'crate': []}


def put(mesh_or_bm, mat, group='body', smooth=40, bevel=0):
    """A mesh in the scene, with its material, in one of the three groups."""
    if isinstance(mesh_or_bm, bmesh.types.BMesh):
        mesh = bpy.data.meshes.new(mat)
        bmesh.ops.recalc_face_normals(mesh_or_bm, faces=mesh_or_bm.faces)
        mesh_or_bm.to_mesh(mesh)
        mesh_or_bm.free()
    else:
        mesh = mesh_or_bm
    thing = bpy.data.objects.new(mat, mesh)
    scene.collection.objects.link(thing)
    mesh.materials.clear()
    mesh.materials.append(MATS[mat])
    if bevel:
        mod = thing.modifiers.new('bevel', 'BEVEL')
        mod.width, mod.segments, mod.limit_method = bevel, 3, 'ANGLE'
        apply(thing)
    for face in thing.data.polygons:
        face.use_smooth = True
    thing.data.set_sharp_from_angle(angle=radians(smooth))
    groups[group].append(thing)
    return thing


def apply(thing):
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    thing.modifiers.clear()
    thing.data = mesh


def box(size, at, mat, group='body', bevel=0.006, turn=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    m = Matrix.Translation(at) @ (turn or Matrix()) @ Matrix.Diagonal((*size, 1))
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    return put(bm, mat, group, bevel=bevel)


def lathe(profile, at, axis, mat, group='body', steps=40):
    """Points (radius, along the axis) turned around an axis."""
    bm = bmesh.new()
    rows = []
    for i in range(steps):
        a = 2 * pi * i / steps
        rows.append([bm.verts.new((r * cos(a), r * sin(a), h)) for r, h in profile])
    for i in range(steps):
        a, b = rows[i], rows[(i + 1) % steps]
        for k in range(len(profile) - 1):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.transform(bm, matrix=Matrix.Translation(at) @ Vector((0, 0, 1)).rotation_difference(Vector(axis)).to_matrix().to_4x4(), verts=bm.verts)
    return put(bm, mat, group)


def tube(points, radius, mat, closed=False, group='body', flat=1.0):
    curve = bpy.data.curves.new('tube', 'CURVE')
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = '3D', radius, 2
    line = curve.splines.new('POLY')
    line.points.add(len(points) - 1)
    for p, c in zip(line.points, points):
        p.co = (*c, 1)
    line.use_cyclic_u = closed
    thing = bpy.data.objects.new('tube', curve)
    scene.collection.objects.link(thing)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(thing)
    return put(mesh, mat, group, 60)


def cut(thing, cutter):
    mod = thing.modifiers.new('cut', 'BOOLEAN')
    mod.object, mod.operation, mod.solver = cutter, 'DIFFERENCE', 'EXACT'
    apply(thing)
    for group in groups.values():
        if cutter in group:
            group.remove(cutter)
    bpy.data.objects.remove(cutter)


def prism(points, depth, matrix):
    """A closed shape from a polygon in its own x and y, pushed along z."""
    bm = bmesh.new()
    low = [bm.verts.new((*p, 0)) for p in points]
    high = [bm.verts.new((*p, depth)) for p in points]
    bm.faces.new(low)
    bm.faces.new(high)
    for i in range(len(points)):
        k = (i + 1) % len(points)
        bm.faces.new((low[i], low[k], high[k], high[i]))
    bmesh.ops.transform(bm, matrix=matrix, verts=bm.verts)
    return put(bm, 'dark')


def rounded(points, radius, steps=5):
    """A polygon with round corners."""
    result = []
    for i, p in enumerate(points):
        p, a, b = Vector(p), Vector(points[i - 1]), Vector(points[(i + 1) % len(points)])
        one, two = p + (a - p).normalized() * radius, p + (b - p).normalized() * radius
        for k in range(steps + 1):
            t = k / steps
            result.append(tuple(one * (1 - t) ** 2 + p * 2 * t * (1 - t) + two * t ** 2))
    return result


# --- the lower body: cross sections from tail to nose, smoothed ---------------------------------
#        y      half width, bottom, belt
STATIONS = [(-1.955, .690, .43, .800), (-1.925, .735, .35, .850), (-1.80, .768, .28, .872), (-1.45, .782, .235, .880), (-0.9, .790, .215, .882),
            (0.0, .792, .210, .880), (0.70, .788, .210, .872), (1.10, .780, .225, .856), (1.50, .768, .245, .836), (1.80, .748, .275, .812),
            (1.925, .715, .34, .785), (1.965, .670, .43, .735)]
bm = bmesh.new()
rings = []
for y, w, low, belt in STATIONS:
    tall = belt - low
    half = [(0, low), (w * .86, low), (w * .965, low + .05), (w * .992, low + tall * .36), (w, low + tall * .60), (w * .985, low + tall * .80), (w * .955, belt - .012), (w * .90, belt + .006), (0, belt + .028)]
    ring = [(x, z) for x, z in half] + [(-x, z) for x, z in half[-2:0:-1]]
    rings.append([bm.verts.new((x, y, z)) for x, z in ring])
for a, b in zip(rings, rings[1:]):
    for i in range(len(a)):
        k = (i + 1) % len(a)
        bm.faces.new((a[i], a[k], b[k], b[i]))
bm.faces.new(rings[0])
bm.faces.new(rings[-1])
crease = bm.edges.layers.float.new('crease_edge')
for a, b in zip(rings, rings[1:]):
    for i in (2, 6, len(a) - 2, len(a) - 6):
        edge = bm.edges.get((a[i], b[i]))
        edge[crease] = 0.75 if i in (6, len(a) - 6) else 0.55
for ring in (rings[0], rings[-1]):
    for i in range(len(ring)):
        bm.edges.get((ring[i], ring[(i + 1) % len(ring)]))[crease] = 0.45
lower = put(bm, 'paint')
mod = lower.modifiers.new('smooth', 'SUBSURF')
mod.levels = mod.render_levels = 3
apply(lower)
for y in (-AXLE, AXLE):
    for side in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=.352, radius2=.352, depth=.34)
        bmesh.ops.transform(bm, matrix=Matrix.Translation((side * .70, y, WHEEL + .03)) @ Matrix.Rotation(pi / 2, 4, 'Y'), verts=bm.verts)
        cut(lower, put(bm, 'dark'))
        liner = lathe([(.0, -.16), (.350, -.16), (.350, .115)], (side * .66, y, WHEEL + .03), (side, 0, 0), 'dark', steps=48)
        bm = bmesh.new()
        bm.from_mesh(liner.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .25), plane_no=(0, 0, -1), clear_outer=True)
        bm.to_mesh(liner.data)
        bm.free()
bpy.context.view_layer.update()


def on_side(y, z, side=1, lift=0.0):
    """The point of the lower body seen straight from the side."""
    hit, at, normal, _ = lower.ray_cast(Vector((side * 2, y, z)), Vector((-side, 0, 0)))
    return at + normal * lift if hit else Vector((side * .78, y, z))


def on_end(x, z, front=True, lift=0.0):
    s = 1 if front else -1
    hit, at, normal, _ = lower.ray_cast(Vector((x, s * 3, z)), Vector((0, -s, 0)))
    return at + normal * lift if hit else Vector((x, s * 1.96, z))


for y in (-AXLE, AXLE):
    for side in (-1, 1):
        rim = []
        for i in range(41):
            a = radians(-14 + 208 * i / 40)
            yy, zz = y + .356 * cos(a), WHEEL + .03 + .356 * sin(a)
            if zz > .30:
                rim.append(on_side(yy, zz, side, .002))
        tube(rim, .011, 'paint')

# --- the upper body ------------------------------------------------------------------------------
FEET, ROOF = .862, 1.405


def cabin(inset=0.0, low=FEET):
    """The corners of the upper body: front, rear, at the belt and at the roof."""
    def corner(x, y, z, sx, sy):
        return (sx * (x - inset), y - sy * inset * 1.15, z)
    t = (low - FEET) / (ROOF - FEET)
    x0, f0, r0 = .748 + (.628 - .748) * t, .80 + (.30 - .80) * t, -1.90 + .15 * t
    return [corner(x0, f0, low, 1, 1), corner(x0, r0, low, 1, -1), corner(x0, r0, low, -1, -1), corner(x0, f0, low, -1, 1),
            corner(.628, .30, ROOF - inset, 1, 1), corner(.628, -1.75, ROOF - inset, 1, -1), corner(.628, -1.75, ROOF - inset, -1, -1), corner(.628, .30, ROOF - inset, -1, 1)]


def hull(corners):
    bm = bmesh.new()
    v = [bm.verts.new(c) for c in corners]
    for face in ((3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
        bm.faces.new([v[i] for i in face])
    return bm


bm = hull(cabin())
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if all(v.co.z > 1.3 for v in e.verts)], cuts=5, use_grid_fill=True)
for v in bm.verts:
    if v.co.z > 1.3:
        v.co.z += .035 * (1 - (v.co.x / .64) ** 2) * (1 - ((v.co.y + .72) / 1.06) ** 4)
edge = [e for e in bm.edges if e.calc_face_angle(0) > radians(28) and max(v.co.z for v in e.verts) > .9]
bmesh.ops.bevel(bm, geom=edge, offset=.055, segments=5, profile=.5, affect='EDGES', clamp_overlap=True)
upper = put(bm, 'paint', smooth=30)
cut(upper, put(hull(cabin(.034, FEET - .05)), 'dark'))

lean = lambda z: .748 + (.628 - .748) * (z - FEET) / (ROOF - FEET)
front = lambda z: .80 + (.30 - .80) * (z - FEET) / (ROOF - FEET)
rear = lambda z: -1.90 + .15 * (z - FEET) / (ROOF - FEET)
LOW, HIGH = .915, 1.335
SIDES = [[(front(LOW) - .105, LOW), (front(HIGH) - .095, HIGH), (-.19, HIGH), (-.19, LOW)],
         [(-.265, LOW), (-.265, HIGH), (-.905, HIGH), (-.905, LOW)],
         [(-.985, LOW), (-.985, HIGH), (rear(HIGH) + .095, HIGH), (rear(LOW) + .10, LOW)]]
from_side = Matrix(((0, 0, 1, -1), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
from_end = lambda y: Matrix(((1, 0, 0, 0), (0, 0, 1, y), (0, 1, 0, 0), (0, 0, 0, 1)))
FRONT = [(-.655, .905), (.655, .905), (.555, 1.335), (-.555, 1.335)]
REAR = [(-.63, .945), (.63, .945), (.555, 1.325), (-.555, 1.325)]
for shape in SIDES:
    cut(upper, prism(rounded(shape, .045), 2, from_side))
cut(upper, prism(rounded(FRONT, .06), 1.2, from_end(.2)))
cut(upper, prism(rounded(REAR, .06), 1.2, from_end(-2.8)))
for shape in SIDES:
    for side in (-1, 1):
        tube([(side * (lean(z) + .001), y, z) for y, z in rounded(shape, .045)], .0085, 'chrome', True)
tube([(x, front(z) + .002, z) for x, z in rounded(FRONT, .06)], .012, 'dark', True)
tube([(x, rear(z) - .002, z) for x, z in rounded(REAR, .06)], .012, 'dark', True)
bm = hull(cabin(.016))
bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.normal.z) > .9 or max(v.co.z for v in f.verts) - min(v.co.z for v in f.verts) < .1], context='FACES')
put(bm, 'glass')
for side in (-1, 1):  # drip rail
    tube([(side * (lean(z) + .004), y, z) for y, z in [(front(1.0) - .035, 1.0), (front(1.365) - .05, 1.372), (-1.68, 1.372)]], .007, 'paint')

# --- inside --------------------------------------------------------------------------------------
box((1.36, 2.36, .02), (0, -.62, .892), 'dark', bevel=0)
for x in (-.34, .34):
    box((.50, .13, .30), (x, -.27, 1.0), 'seat', bevel=.045, turn=Matrix.Rotation(radians(14), 4, 'X'))
box((1.18, .13, .27), (0, -1.02, .99), 'seat', bevel=.045, turn=Matrix.Rotation(radians(14), 4, 'X'))
box((1.28, .22, .07), (0, .54, .905), 'dark', bevel=.03)
lathe([(.165, -.011), (.178, 0), (.165, .011), (.154, 0), (.165, -.011)], (-.34, .27, .985), (0, -.86, .5), 'dark')

# --- lines, handles, lamps, bumpers --------------------------------------------------------------
belt, nose = .845, on_end(0, .60).y


def seam(points, side, radius=.0036):
    tube([on_side(y, z, side, -.0008) for y, z in points], radius, 'dark')


def way(a, b, n=14):
    return [tuple(Vector(a).lerp(Vector(b), i / n)) for i in range(n + 1)]


for side in (-1, 1):
    seam(way((.665, belt), (.70, .30)) + way((.70, .30), (-.225, .262)) + way((-.225, .262), (-.225, belt)), side)
    seam(way((-.225, .262), (-.72, .262)) + way((-.72, .262), (-.845, .62)) + way((-.845, .62), (-.945, belt)), side)
    tube([on_side(y, .70, side, .002) for y, _ in way((1.86, 0), (-1.88, 0), 60)], .008, 'chrome')
    for y in (-.13, -.80):
        p = on_side(y, .765, side, .016)
        box((.018, .13, .022), p, 'chrome', bevel=.006)
    p = Vector((side * .80, .60, .965))
    tube([(side * .725, .60, .90), (side * .77, .60, .93), p], .008, 'chrome')
    lathe([(0, -.03), (.035, -.026), (.058, -.006), (.06, .008), (0, .008)], p, (0, -1, 0), 'chrome', steps=28)
    y = on_end(side * .53, .60).y + .006
    lathe([(.098, -.05), (.112, 0), (.107, .02), (.094, .018)], (side * .53, y, .600), (0, 1, 0), 'chrome')
    lathe([(.095, .010), (.070, .032), (.038, .043), (0, .047)], (side * .53, y, .600), (0, 1, 0), 'lens')
    box((.12, .03, .045), (side * .55, on_end(side * .55, .465).y + .008, .465), 'amber', bevel=.01)
    box((.085, .045, .25), (side * .655, on_end(side * .655, .665, False).y + .004, .665), 'red', bevel=.014)
    box((.085, .048, .055), (side * .655, on_end(side * .655, .505, False).y + .004, .505), 'amber', bevel=.012)
tube([on_end(x, z, False, 0) for x, z in rounded([(-.56, .47), (.56, .47), (.56, .83), (-.56, .83)], .05)], .0036, 'dark', True)
box((.86, .05, .155), (0, nose - .012, .600), 'dark', bevel=.012)
for i in range(6):
    box((.84, .022, .009), (0, nose + .018, .545 + i * .022), 'chrome', bevel=.003)
box((.88, .02, .012), (0, nose + .018, .682), 'chrome', bevel=.004)
box((.88, .02, .012), (0, nose + .018, .520), 'chrome', bevel=.004)
for s, y, z in ((1, nose + .055, .385), (-1, on_end(0, .4, False).y - .045, .395)):
    line = [(-.80, y - s * .32, z), (-.79, y - s * .12, z), (-.74, y - s * .03, z), (-.6, y, z), (0, y + s * .022, z), (.6, y, z), (.74, y - s * .03, z), (.79, y - s * .12, z), (.80, y - s * .32, z)]
    for lift, radius in ((-.032, .024), (0, .032), (.032, .024)):
        tube([(px, py - s * (.0 if lift == 0 else .008), pz + lift) for px, py, pz in line], radius, 'chrome')
    for x in (-.36, .36):
        box((.05, .045, .15), (x, y + s * .02, z), 'dark', bevel=.014)
    box((.44, .012, .105), (0, y + s * (.056 if s > 0 else .0), z + (0 if s > 0 else .175)), 'plate', bevel=.004)
tube([(.42, -1.4, .20), (.42, -2.0, .205)], .021, 'chrome')
box((1.3, 3.2, .10), (0, 0, .24), 'dark', bevel=.02)
box((.10, .02, .03), (0, on_end(0, .765, False).y - .008, .765), 'chrome', bevel=.006)
for x in (-.25, .32):  # wipers
    tube([(x, .815, .905), (x - .06, front(1.08) + .02, 1.08), (x - .10, front(1.16) + .016, 1.16)], .0045, 'dark')

# --- roof rack and crate -------------------------------------------------------------------------
top = 1.505
for x in (-.50, .50):
    tube([(x, .05, top), (x, -1.45, top)], .011, 'chrome')
    for y in (0, -.7, -1.4):
        tube([(x, y, top), (x * 1.08, y, 1.41)], .009, 'chrome')
for i in range(8):
    y = .05 - 1.5 * i / 7
    tube([(-.50, y, top), (.50, y, top)], .008, 'chrome')
W, L, H, CY = .72, .92, .20, -.68
z0 = top + .012
box((W, L, .014), (0, CY, z0 + .007), 'wood', 'crate', .002)
for k in range(3):
    z = z0 + .035 + k * .068
    for s in (-1, 1):
        box((.012, L, .054), (s * W / 2, CY, z), 'wood', 'crate', .003)
        box((W, .012, .054), (0, CY + s * L / 2, z), 'wood', 'crate', .003)
for sx in (-1, 1):
    for sy in (-1, 1):
        box((.032, .032, H + .01), (sx * (W / 2 - .02), CY + sy * (L / 2 - .02), z0 + H / 2), 'wood', 'crate', .003)
import random
random.seed(7)
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=46, y_segments=58, size=.5)
for v in bm.verts:
    v.co = Vector((v.co.x * (W - .03), CY + v.co.y * (L - .03), z0 + .125 + random.uniform(-.012, .014)))
put(bm, 'straw', 'crate', 20)
for i in range(5):
    for k in range(8):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1)
        for v in bm.verts:
            v.co = Vector((v.co.x * .031, v.co.y * .031, v.co.z * (.042 if v.co.z > 0 else .034)))
        turn = Matrix.Rotation(random.uniform(-.5, .5), 4, 'X') @ Matrix.Rotation(random.uniform(-.5, .5), 4, 'Y')
        at = Matrix.Translation(((i - 2) * .125 + random.uniform(-.01, .01), CY + (k - 3.5) * .103 + random.uniform(-.008, .008), z0 + .160))
        bmesh.ops.transform(bm, matrix=at @ turn, verts=bm.verts)
        put(bm, 'egg', 'crate', 180)
for y in (CY - .28, CY + .28):  # straps
    tube([(-.50, y, top), (-W / 2 - .008, y, z0 + H), (0, y, z0 + H + .012), (W / 2 + .008, y, z0 + H), (.50, y, top)], .007, 'dark', group='crate')

# --- one wheel, around the middle of its axle, outside is +x -------------------------------------
R = WHEEL
lathe([(.185, -.072), (.225, -.082), (R - .035, -.080), (R - .008, -.066), (R, -.045), (R, .045), (R - .008, .066), (R - .035, .080), (.225, .082), (.185, .072)], (0, 0, 0), (1, 0, 0), 'tire', 'wheel', 56)
lathe([(.236, .0835), (.206, .0835)], (0, 0, 0), (1, 0, 0), 'rim', 'wheel', 56)
lathe([(.187, -.075), (.187, .074), (.176, .078), (.168, .060), (.150, .040), (.118, .046), (.080, .056), (0, .058)], (0, 0, 0), (1, 0, 0), 'rim', 'wheel', 48)
lathe([(.100, .050), (.098, .072), (.075, .088), (.035, .094), (0, .095)], (0, 0, 0), (1, 0, 0), 'chrome', 'wheel', 40)
for i in range(12):
    a = 2 * pi * i / 12
    lathe([(0, 0), (.012, 0), (.012, .004), (0, .004)], (.0475, .136 * cos(a), .136 * sin(a)), (1, 0, 0), 'dark', 'wheel', 14)

# --- baked shade in the vertices, join, export ---------------------------------------------------
parts = {}
bpy.ops.object.select_all(action='DESELECT')
for group, things in groups.items():
    by_mat = {}
    for thing in things:
        by_mat.setdefault(thing.data.materials[0].name, []).append(thing)
    for name, some in by_mat.items():
        for thing in some:
            thing.select_set(True)
        bpy.context.view_layer.objects.active = some[0]
        if len(some) > 1:
            bpy.ops.object.join()
        done = bpy.context.view_layer.objects.active
        done.name = done.data.name = f'{group}_{name}'
        parts[done.name] = done
        done.select_set(False)
paint = parts['body_paint']
bm = bmesh.new()
bm.from_mesh(paint.data)
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .12], cuts=2, use_grid_fill=False)
bmesh.ops.triangulate(bm, faces=bm.faces)
bm.to_mesh(paint.data)
bm.free()
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.world = bpy.data.worlds.new('w')
bm = bmesh.new()
bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6)
ground = put(bm, 'dark')
wheels = []
for x in (-TRACK, TRACK):
    for y in (-AXLE, AXLE):
        for name in ('wheel_tire', 'wheel_rim'):
            copy = parts[name].copy()
            copy.matrix_world = Matrix.Translation((x, y, WHEEL)) @ (Matrix.Rotation(pi, 4, 'Z') if x < 0 else Matrix())
            scene.collection.objects.link(copy)
            wheels.append(copy)
for name in ('wheel_tire', 'wheel_rim', 'wheel_chrome', 'wheel_dark'):
    parts[name].hide_render = True
parts['body_glass'].hide_render = True
for name, thing in parts.items():
    if name.startswith('wheel') or name == 'body_glass':
        continue
    layer = thing.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    thing.data.color_attributes.active_color = layer
    bpy.ops.object.select_all(action='DESELECT')
    thing.select_set(True)
    bpy.context.view_layer.objects.active = thing
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
bpy.ops.object.select_all(action='DESELECT')
for thing in parts.values():
    thing.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
print('triangles', {name: sum(len(p.vertices) - 2 for p in thing.data.polygons) for name, thing in parts.items()})

if preview:
    parts['body_glass'].hide_render = False
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background') or scene.world.node_tree.nodes.new('ShaderNodeBackground')
    background.inputs[0].default_value = (.55, .7, .95, 1)
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy, sun.data.angle = 4, .02
    sun.rotation_euler = (radians(50), radians(10), radians(130))
    scene.collection.objects.link(sun)
    for name in ('wheel_chrome', 'wheel_dark'):
        for old in [w for w in wheels if w.data.name.startswith('wheel_rim')]:
            copy = parts[name].copy()
            copy.hide_render = False
            copy.matrix_world = old.matrix_world
            scene.collection.objects.link(copy)
    for w in wheels:
        w.hide_render = False
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    camera.data.lens = 60
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.resolution_x, scene.render.resolution_y = 900, 560
    scene.cycles.samples, scene.cycles.use_denoising = 48, True
    for i, at in enumerate([(3.9, 5.2, 1.7), (-3.9, -5.2, 2.0), (7, 0, 1.0)]):
        camera.location = at
        camera.rotation_euler = (Vector((0, 0, .75)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = preview[0].replace('.png', f'-{i}.png')
        bpy.ops.render.render(write_still=True)
