"""Build the case-study cartridge: a GLB with baked occlusion, and a front view of the empty shell.
blender -b --factory-startup -P media/retro/cartridge.py [-- draft]
The shell is white so the site can tint it. LabelFront and LabelBack carry 0-1 UVs for artwork.
"""
from math import pi, radians, cos, sin
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[2]
draft = 'draft' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    scene.cycles.device = 'GPU'
except TypeError:
    pass

W, H, D = 2.86, 4.0, .58
LABEL_W, LABEL_H, LABEL_Z = 2.2, 3.2, -.07
FRONT, BACK = -D/2, D/2


def material(name, color, rough, metal=0, coat=0):
    m = bpy.data.materials.new(name)
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .08
    return m


SHELL = material('Shell', (1, 1, 1), .36)
PAPER = material('LabelFront', (.8, .8, .8), .5, coat=1)
BACKING = material('LabelBack', (.8, .8, .8), .55)
BOARD = material('Board', (.015, .09, .045), .38)
GOLD = material('Contacts', (1, .64, .17), .28, .45)
STEEL = material('Screws', (.2, .2, .215), .34, 1)


def outline(w, h, r, x=0, z=0, steps=8):
    """Corners of a rounded rectangle in the XZ plane, counter-clockwise from the front."""
    points = []
    for cx, cz, start in [(w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)]:
        for i in range(steps+1):
            a = radians(start + 90*i/steps)
            points.append((x+cx+r*cos(a), z+cz+r*sin(a)))
    return points


def rounded(corners, steps=6):
    """A closed outline from (x, z, radius) corners, each one eased with a curve."""
    points = []
    for i, (x, z, r) in enumerate(corners):
        here = Vector((x, z))
        before, after = Vector(corners[i-1][:2]), Vector(corners[(i+1) % len(corners)][:2])
        a = here + (before-here).normalized()*r
        b = here + (after-here).normalized()*r
        for k in range(steps+1):
            t = k/steps
            points.append(tuple(a*(1-t)**2 + here*2*t*(1-t) + b*t*t))
    return points


def prism(name, points, y0, y1, mat):
    bm = bmesh.new()
    front = [bm.verts.new((x, y0, z)) for x, z in points]
    back = [bm.verts.new((x, y1, z)) for x, z in points]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(len(points)):
        j = (i+1) % len(points)
        bm.faces.new((front[j], front[i], back[i], back[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    data = bpy.data.meshes.new(name)
    bm.to_mesh(data)
    bm.free()
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    data.materials.append(mat)
    return o


def cut(target, cutter, operation='DIFFERENCE'):
    mod = target.modifiers.new('Cut', 'BOOLEAN')
    mod.operation = operation
    mod.solver = 'EXACT'
    mod.object = cutter
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def cylinder(name, x, z, y0, y1, r, mat, sides=40):
    return prism(name, [(x+r*cos(2*pi*i/sides), z+r*sin(2*pi*i/sides)) for i in range(sides)], y0, y1, mat)


# Silhouette: soft shoulders, finger grips low on the sides, a narrower plug at the foot.
def silhouette():
    right = [(W/2, H/2, .22), (W/2, -.6, .1), (W/2-.08, -.76, .1), (W/2-.08, -1.3, .1), (W/2, -1.46, .1),
             (W/2, -H/2+.13, .13), (W/2-.27, -H/2+.13, .035), (W/2-.27, -H/2, .05)]
    return rounded(right[::-1] + [(-x, z, r) for x, z, r in right])


shell = prism('Shell', silhouette(), FRONT, BACK, SHELL)

# Front label recess, and a shallow scoop above it for the thumb.
cut(shell, prism('c', outline(LABEL_W+.07, LABEL_H+.07, .13, 0, LABEL_Z), FRONT-.1, FRONT+.05, SHELL))
# Grip: grooves across both shoulders, on the front and on the back.
for i in range(4):
    z = H/2-.115-i*.062
    for x in (-.98, .98):
        for y0, y1 in [(FRONT-.1, FRONT+.045), (BACK-.045, BACK+.1)]:
            cut(shell, prism('c', outline(.6, .028, .013, x, z, 3), y0, y1, SHELL))
# The seam between the two halves runs round the sides.
seam = prism('c', [(x*1.2, z*1.2) for x, z in silhouette()], -.009, .009, SHELL)
core = prism('k', [(x*.99, z*.993) for x, z in silhouette()], -.02, .02, SHELL)
cut(seam, core)
cut(shell, seam)
# Arrow that points into the slot.
cut(shell, prism('c', [(-.13, -H/2+.225), (0, -H/2+.115), (.13, -H/2+.225)], FRONT-.1, FRONT+.03, SHELL))
# Back: label recess, screw wells and vents.
cut(shell, prism('c', outline(2.1+.06, 1.7+.06, .1, 0, .42), BACK-.04, BACK+.1, SHELL))
for x in (-1.13, 1.13):
    cut(shell, cylinder('c', x, -.99, BACK-.14, BACK+.1, .155, SHELL))
for i in range(6):
    cut(shell, prism('c', outline(1.35, .05, .024, 0, -.72-i*.105, 3), BACK-.05, BACK+.1, SHELL))
# Slot for the board.
cut(shell, prism('c', outline(2.16, .5, .02, 0, -H/2), -.1, .1, SHELL))

# Molded wordmark between the grips.
bpy.ops.object.text_add(location=(0, FRONT+.012, H/2-.215), rotation=(pi/2, 0, 0))
mark = bpy.context.object
mark.data.body = 'GDS'
mark.data.align_x = mark.data.align_y = 'CENTER'
mark.data.size = .29
mark.data.extrude = .022
mark.data.offset = .009
mark.data.resolution_u = 3
mark.data.materials.append(SHELL)
bpy.ops.object.convert(target='MESH')
mark.name = 'Mark'
weld = bmesh.new()
weld.from_mesh(mark.data)
bmesh.ops.remove_doubles(weld, verts=weld.verts, dist=1e-5)
weld.to_mesh(mark.data)
weld.free()

# Edges are softened after the cuts so every recess catches the light.
clean = bmesh.new()
clean.from_mesh(shell.data)
bmesh.ops.remove_doubles(clean, verts=clean.verts, dist=1e-4)
bmesh.ops.dissolve_limit(clean, angle_limit=radians(.5), verts=clean.verts, edges=clean.edges)
clean.to_mesh(shell.data)
clean.free()
bevel = shell.modifiers.new('Edge', 'BEVEL')
bevel.width = .026
bevel.segments = 3
bevel.limit_method = 'ANGLE'
bevel.angle_limit = radians(28)
bevel.use_clamp_overlap = True
bpy.context.view_layer.objects.active = shell
shell.select_set(True)
bpy.ops.object.modifier_apply(modifier='Edge')


def sticker(name, w, h, r, z, y0, y1, mat, flip=False):
    o = prism(name, outline(w, h, r, 0, z), y0, y1, mat)
    uv = o.data.uv_layers.new(name='UVMap')
    for loop in o.data.loops:
        co = o.data.vertices[loop.vertex_index].co
        u = co.x/w+.5
        uv.data[loop.index].uv = (1-u if flip else u, (co.z-z)/h+.5)
    return o


front = sticker('Front', LABEL_W, LABEL_H, .1, LABEL_Z, FRONT+.024, FRONT+.06, PAPER)
back = sticker('Back', 2.1, 1.7, .08, .42, BACK-.05, BACK-.018, BACKING, True)

parts = [mark, front, back, prism('Board', outline(2.08, .8, .03, 0, -H/2+.17), -.045, .045, BOARD)]
for i in range(18):
    x = (i-8.5)*.113
    for y0, y1 in [(-.053, -.04), (.04, .053)]:
        parts.append(prism('Pin', outline(.072, .36, .014, x, -H/2-.02, 3), y0, y1, GOLD))
for x in (-1.13, 1.13):
    screw = cylinder('Screw', x, -.99, BACK-.145, BACK-.055, .125, STEEL)
    for turn in (0, 60, 120):
        slot = prism('c', outline(.16, .03, .012, 0, 0, 3), BACK-.09, BACK, STEEL)
        slot.data.transform(Matrix.Translation((x, 0, -.99)) @ Matrix.Rotation(radians(turn), 4, 'Y'))
        cut(screw, slot)
    parts.append(screw)

# One unwrap for everything that shares the occlusion bake. Stickers keep their own UVs.
def smooth(o, angle):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=radians(angle))
    flat = o.modifiers.new('Flat faces', 'WEIGHTED_NORMAL')
    flat.keep_sharp = True
    flat.weight = 100
    bpy.ops.object.modifier_apply(modifier=flat.name)


for o in [shell, *parts]:
    smooth(o, 35)
bpy.ops.object.select_all(action='DESELECT')
shell.select_set(True)
mark.select_set(True)
bpy.context.view_layer.objects.active = shell
bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=.004)
bpy.ops.object.mode_set(mode='OBJECT')

# Bake occlusion into the shell's base color. The site multiplies it with the plastic color.
scene.world = bpy.data.worlds.new('Studio')
scene.world.light_settings.distance = .7
size = 512 if draft else 1024
image = bpy.data.images.new('Occlusion', size, size)
image.colorspace_settings.name = 'sRGB'
nodes = SHELL.node_tree.nodes
target = nodes.new('ShaderNodeTexImage')
target.image = image
nodes.active = target
scene.cycles.samples = 32 if draft else 256
scene.render.bake.margin = 6
bpy.ops.object.select_all(action='DESELECT')
shell.select_set(True)
bpy.context.view_layer.objects.active = shell
bpy.ops.object.bake(type='AO')
image.pack()
bsdf = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
SHELL.node_tree.links.new(target.outputs['Color'], bsdf.inputs['Base Color'])

groups = {}
for o in [shell, *(p for p in parts if p is not mark)]:
    groups.setdefault(o.data.materials[0].name, []).append(o)
for name, members in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in members:
        o.select_set(True)
    bpy.context.view_layer.objects.active = members[0]
    if len(members) > 1:
        bpy.ops.object.join()
    members[0].name = members[0].data.name = name
    print('PART', name, sum(len(f.vertices)-2 for f in members[0].data.polygons), 'triangles')

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(root/'web/public/models/cartridge.glb'), use_selection=True, export_format='GLB',
                          export_image_format='JPEG', export_jpeg_quality=86, export_animations=False)

# Front view of the empty shell, 3 by 4.3 units: the page shows it, tinted, until the 3D model is ready.
scene.view_settings.view_transform = 'Standard'
scene.world.color = (.42, .43, .45)
bpy.data.objects['LabelFront'].hide_render = True


def area(location, size, power, color=(1, 1, 1)):
    data = bpy.data.lights.new('Softbox', 'AREA')
    data.size = size
    data.energy = power
    data.color = color
    light = bpy.data.objects.new('Softbox', data)
    scene.collection.objects.link(light)
    light.location = location
    light.rotation_euler = (-Vector(location)).to_track_quat('-Z', 'Y').to_euler()


area((-3.5, -5, 5), 3, 330, (1, .96, .9))
area((4.5, -3, 1), 2, 90, (.86, .92, 1))
camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
camera.location = (0, -10, -.11)
camera.rotation_euler = (pi/2, 0, 0)
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 4.3
scene.camera = camera
scene.render.resolution_x, scene.render.resolution_y = 600, 860
scene.render.film_transparent = True
scene.cycles.samples = 32 if draft else 128
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 86
scene.render.filepath = str(root/'web/src/assets/cartridge-shell.webp')
bpy.ops.render.render(write_still=True)
if '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index('--blend')+1])
