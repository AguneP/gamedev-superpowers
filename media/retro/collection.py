"""Export the library GLBs and render fallback posters with the console's materials and studio lights.
blender -b media/retro/workstation.blend -P media/retro/collection.py
"""
from pathlib import Path
from math import pi, radians
from mathutils import Vector
import bpy

scene = bpy.context.scene
out = Path(__file__).resolve().parents[2] / 'web/src/assets'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for device in prefs.devices:
    device.use = device.type == 'OPTIX'
scene.cycles.device = 'GPU' if any(d.use for d in prefs.devices) else 'CPU'
scene.cycles.samples = 24
scene.render.resolution_x, scene.render.resolution_y = 800, 600
for o in list(scene.objects):
    if o.type not in ('LIGHT','CAMERA'):
        bpy.data.objects.remove(o, do_unlink=True)
m = bpy.data.materials
shell, black, red, gold, steel, cream = [m[name] for name in [
    'Biscuit ABS','Inset graphite','Cherry enamel','Burnished rim','Steel','Key legends']]
models = out.parents[1] / 'public' / 'models'
models.mkdir(exist_ok=True)
silver = steel.copy()
silver.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.62,.63,.65,1)
group = None

def reset(turn, tilt=0, offset=(0,0,0)):
    global group
    group=bpy.data.objects.new('Pivot',None)
    scene.collection.objects.link(group)
    group.location=Vector((0,0,2.2))+Vector(offset)
    group.rotation_euler=(radians(-12),radians(tilt),radians(turn))

def finish(material,bevel):
    o=bpy.context.object
    o.parent=group
    o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Fillet','BEVEL')
        mod.width=bevel
        mod.segments=4
        mod.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o

def box(x,y,z,w,d,h,material,b=.035):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z),size=1)
    bpy.context.object.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(material,min(b,min(w,d,h)*.45))

def disc(x,y,z,r,d,material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=r,depth=d,location=(x,y,z),rotation=(pi/2,0,0))
    return finish(material,min(d*.4,.04))

def label(text,x,y,z,size,material):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(pi/2,0,0))
    data=bpy.context.object.data
    data.body=text
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=size
    data.extrude=.002
    return finish(material,0)

def export(name):
    bpy.ops.object.select_all(action='DESELECT')
    parts = [o for o in scene.objects if o.type in ('MESH', 'FONT')]
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj = bpy.context.object
    obj.name = name
    obj.location.z = -2.2
    bpy.ops.export_scene.gltf(filepath=str(models/(name+'.glb')), use_selection=True,
                              export_format='GLB', export_texcoords=False, export_animations=False)

def render(name,scale):
    camera=scene.camera
    camera.location=(4,-11,5.5)
    camera.rotation_euler=(Vector((0,0,2.2))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type='ORTHO'
    camera.data.ortho_scale=scale
    scene.render.filepath=str(out/('studio-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
    export(name)
    for obj in list(scene.objects):
        if obj.type not in ('LIGHT','CAMERA'):
            bpy.data.objects.remove(obj,do_unlink=True)

# 3.5 inch archive disks
for i, color in enumerate([steel,red,black]):
    reset(-12+7*i,-18+i*17,((1-i)*.7,.54-i*.52,.21-i*.2))
    box(0,0,0,3.15,.19,3.33,color,.085)
    box(-.1,-.1,1.04,2.09,.04,1.22,silver)
    box(.38,-.13,1.05,.46,.035,.99,black)
    box(0,-.11,-.68,2.54,.035,1.94,cream)
    box(0,-.14,.13,2.48,.018,.12,red,0)
    label('CASE FILES',0,-.15,-.44,.33,black)
    label('VOL.  0'+str(i+1),0,-.15,-.82,.15,black)
    for j in range(2): box(0,-.15,-1.16-j*.21,2.17,.02,.019,black)
    for side in [-1,1]: box(side*1.43,-.1,-1.38,.18,.025,.23,steel)
render('cases',6.6)

# Two-button controller with a ribbed grip
reset(-8,-14)
box(0,0,0,5.5,.86,2.94,shell,.37)
box(0,-.375,0,5.12,.23,2.49,black,.115)
for i in range(5):
    box(0,-.498,.97-i*.14,1.17,.02,.07,steel)
label('SELECT   START',0,-.505,-.63,.139,cream)
for x in [-.29,.29]:
    box(x,-.565,-.24,.41,.17,.14,steel,.07)
disc(-1.52,-.54,0,.9,.12,gold)
for w,h in [(1.54,.51),(.51,1.54)]: box(-1.52,-.68,0,w,.23,h,black,.06)
for x,z in [(1.19,-.27),(1.99,.19)]:
    disc(x,-.55,z,.406,.13,shell)
    disc(x,-.69,z,.332,.22,red)
label('GDS',1.57,-.54,.88,.22,cream)
render('learn',7)

# Studio microphone
reset(-15,12)
box(0,0,.57,1.95,1.48,2.8,silver,.69)
for i in range(9):
    z=-.18+i*.22
    box(0,-.722,z,1.76-abs(i-4)*.065,.11,.105,black,.05)
box(0,-.79,.7,.16,.08,2.04,shell)
disc(0,-.85,.65,.27,.09,red)
for x in [-1.15,1.15]:
    box(x,0,-.42,.19,.49,2.13,steel)
    disc(x,-.25,.38,.17,.08,gold)
box(0,0,-1.44,2.46,.48,.23,steel)
box(0,0,-1.81,.39,.35,.66,silver)
box(0,0,-2.12,2.52,1.33,.24,black,.11)
render('people',6.7)

# Reference manuals
for i,(color,title) in enumerate([(steel,'GRAPHICS'),(red,'GAME FEEL'),(black,'SYSTEMS')]):
    reset(-7+i*10,-7,(0,0,(i-1)*.88))
    box(0,0,0,4.28,3,.78,cream)
    for z in [-.4,.4]: box(0,0,z,4.52,3.17,.1,color)
    box(0,-1.55,0,4.52,.24,.9,color,.11)
    label(title,-.39,-1.675,0,.37,cream)
    label('0'+str(i+1),1.74,-1.675,0,.28,cream)
    for x in [-1.97,1.3]: box(x,-1.68,0,.055,.023,.87,cream)
    if i == 2:
        label('G D S',0,0,.46,.7,cream).rotation_euler.x = 0
render('sources',7.8)

# Mechanical score counter
reset(-5,-9)
box(0,0,0,5.24,1.78,2.63,shell,.28)
box(0,-.85,0,4.85,.34,2.08,black,.17)
for i,n in enumerate('01234'):
    x=(i-2)*.89
    box(x,-1.02,0,.83,.15,1.64,steel,.065)
    label(n,x,-1.105,0,1.28,cream)
    box(x,-1.13,0,.85,.02,.048,black)
box(1.44,0,1.36,1.19,.8,.22,red,.1)
for x in [-1.84,1.84]: box(x,0,-1.35,.6,1.18,.27,black)
render('daily',7.6)
