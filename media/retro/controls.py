"""blender -b media/retro/workstation.blend -P media/retro/controls.py"""
from pathlib import Path
import bpy
from mathutils import Matrix, Vector

scene = bpy.context.scene
out = Path(__file__).resolve().parents[2] / 'web/src/assets'
# Only the control panel changes. Keep bounds in sync with Hero.astro.
r = scene.render
r.use_border = r.use_crop_to_border = True
r.border_min_x, r.border_max_x = .475, .75
r.border_min_y, r.border_max_y = .175, .45
scene.cycles.samples = 18
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
scene.cycles.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'

def render(name):
    r.filepath = str(out / ('retro-' + name + '.png'))
    bpy.ops.render.render(write_still=True)

stick = scene.objects['Stick']
pivot = Matrix.Translation(stick.location - Vector((0, 0, .22)))
parts = [stick, scene.objects['Sphere']]
initial = [o.matrix_world.copy() for o in parts]
for name, angle in [('left', -.53), ('right', .53), ('rest', 0)]:
    for obj, basis in zip(parts, initial):
        obj.matrix_world = pivot @ Matrix.Rotation(angle, 4, 'Y') @ pivot.inverted() @ basis
    if angle:
        render(name)
for name, obj in zip(['fire', 'next'], [scene.objects['Fire'], scene.objects['Fire.001']]):
    obj.location.z -= .073
    render(name)
    obj.location.z += .073
