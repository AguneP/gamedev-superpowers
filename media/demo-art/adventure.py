"""The pixel art of the first-game-engines demo: three places, by day and in the dark, with nine actors and three things.

blender -b --factory-startup -t 4 -P media/demo-art/adventure.py -- FOLDER [--only cellar] [--samples 48]    renders to FOLDER
python media/demo-art/adventure.py FOLDER                                                                    packs FOLDER

Everything is modelled here from plain shapes. The pack step shrinks the renders to 320 pixels, gives each place one palette
of 64 colors with an ordered dither, and writes web/public/handbook/assets/adventure/<place>.webp and sheets.json.
"""
import json
import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "web/public/handbook/assets/adventure"
WIDE, TALL, SCALE, CELL = 320, 144, 3, (64, 72)
PLACES = ("cellar", "shop", "dock")
POSES = ("stand", "talk", "walk0", "walk1", "walk2", "walk3", "jump")
CAST = {"cellar": ("guard", "rat", "ghost", "cheese"), "shop": ("keeper", "cat", "burglar", "pie"), "dock": ("robot", "blob", "pilot", "crystal")}


def pack(folder):
    import numpy as np
    from PIL import Image

    bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - 0.47

    def small(path, size):
        return np.asarray(Image.open(path).convert("RGBA").resize(size, Image.BOX)).astype(float)

    def snap(rgb, colors, spread):
        h, w = rgb.shape[:2]
        noise = np.tile(bayer, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * spread
        flat = (rgb + noise).reshape(-1, 1, 3)
        weight = np.array([0.6, 1.0, 0.5])
        near = np.argmin((((flat - colors[None]) * weight) ** 2).sum(2), 1)
        return colors[near].reshape(h, w, 3)

    def palette(samples, n):
        strip = Image.fromarray(np.concatenate(samples).reshape(-1, 1, 3).clip(0, 255).astype(np.uint8))
        got = strip.quantize(n, Image.MEDIANCUT, kmeans=4).getpalette()[: n * 3]
        return np.array(got, dtype=float).reshape(-1, 3)

    OUT.mkdir(parents=True, exist_ok=True)
    for place in PLACES:
        backs = [small(folder / f"{place}_{light}.png", (WIDE, TALL))[:, :, :3] for light in ("day", "dark")]
        sprites = {(who, pose): small(folder / f"{who}_{pose}.png", CELL) for who in CAST[place] for pose in (POSES if who != CAST[place][3] else ("stand",))}
        inks = [s[:, :, :3][s[:, :, 3] > 150] for s in sprites.values()]
        cast = palette(inks, 40)
        sheet = np.zeros((TALL * 2 + CELL[1] * 4, max(WIDE, CELL[0] * len(POSES)), 4))
        for k, back in enumerate(backs):
            sheet[TALL * k: TALL * (k + 1), :WIDE, :3] = snap(back, palette([back.reshape(-1, 3)], 64), 15)
            sheet[TALL * k: TALL * (k + 1), :WIDE, 3] = 255
        for (who, pose), s in sprites.items():
            row, col = CAST[place].index(who), POSES.index(pose)
            solid = s[:, :, 3] > (90 if who == "ghost" else 118)
            grown = solid.copy()
            grown[1:] |= solid[:-1]
            grown[:-1] |= solid[1:]
            grown[:, 1:] |= solid[:, :-1]
            grown[:, :-1] |= solid[:, 1:]
            cell = np.zeros((CELL[1], CELL[0], 4))
            cell[grown] = (22, 16, 30, 255)
            cell[solid, :3] = snap(s[:, :, :3], cast, 7)[solid]
            y, x = TALL * 2 + row * CELL[1], col * CELL[0]
            sheet[y: y + CELL[1], x: x + CELL[0]] = cell
        Image.fromarray(sheet.astype(np.uint8)).save(OUT / f"{place}.webp", lossless=True, quality=100, method=6)
    (OUT / "sheets.json").write_text(json.dumps({"wide": WIDE, "tall": TALL, "cell": CELL, "poses": POSES}) + "\n", encoding="utf-8", newline="\n")
    print({p.name: p.stat().st_size // 1024 for p in OUT.iterdir()})


def render(folder, only, samples):
    import bpy
    from mathutils import Vector

    sys.path.insert(0, str(HERE))
    from dive import C, Part, at, bezier, dome, turn
    from levels import scaled, worn

    MATTE, METAL, GLOW, GLASS = 0, 1, 2, 3
    C.update(skin="#e8a77c", skin2="#c9835c", steel="#a9b4c2", steel2="#6c7686", gold="#f0b63c", red="#c8372a", red2="#8e2320", leather="#6b4227", ink="#17131c", white="#f3f1ea", fur="#8d8794", fur2="#6d6775", pink="#f0a0a8", blue="#2f62a8",
             oak="#7d4f2b", oak2="#5e3a20", stone="#8a8594", stone2="#6d6878", wax="#f3e6c0", flame="#ffb648", glass="#9fd4e8", moss="#5b7a3e", cheese="#ffc840", rug="#9b2f4a", rug2="#e0a040", teal="#2f8f8a", teal2="#1f6663", plum="#6a3f7e",
             cream="#f3e4c4", mint="#a8d8bc", wall="#d99a6c", wall2="#a35a48", orange="#f08a2c", orange2="#c4601a", gray="#7f8aa0", gray2="#4e5870", dark="#262b3c", hull="#5b6884", hull2="#3c465e", lime="#7fe05a", lime2="#3fae4a", cyan="#5fe8f0", violet="#a06cff", warn="#f2c02e")

    def fresh():
        bpy.ops.wm.read_factory_settings(use_empty=True)
        s = bpy.context.scene
        s.render.engine = "CYCLES"
        s.cycles.samples = samples
        s.cycles.use_denoising = True
        s.view_settings.view_transform = "Standard"
        s.render.image_settings.color_mode = "RGBA"
        s.world = bpy.data.worlds.new("w")
        s.world.use_nodes = True
        return s

    def air(s, color, strength):
        node = s.world.node_tree.nodes.get("Background") or s.world.node_tree.nodes.new("ShaderNodeBackground")
        node.inputs[0].default_value = (*color, 1)
        node.inputs[1].default_value = strength

    paints = {}

    def put(part, glow=3.0):
        mesh = bpy.data.meshes.new(part.name)
        mesh.from_pydata([tuple(v) for v in part.v], [], part.f)
        keys = sorted(set(part.paint))
        for r, g, b, kind in keys:
            m = bpy.data.materials.new("m")
            m.use_nodes = True
            n = m.node_tree.nodes["Principled BSDF"]
            c = tuple((v / 255) ** 2.2 for v in (r, g, b)) + (1,)
            n.inputs["Base Color"].default_value = c
            n.inputs["Roughness"].default_value = 0.3 if kind == METAL else 0.05 if kind == GLASS else 0.75
            n.inputs["Metallic"].default_value = 0.55 if kind == METAL else 0
            if kind == GLOW:
                n.inputs["Emission Color"].default_value = c
                n.inputs["Emission Strength"].default_value = glow
            if kind == GLASS:
                n.inputs["Alpha"].default_value = 0.25
            mesh.materials.append(m)
        mesh.polygons.foreach_set("material_index", [keys.index(p) for p in part.paint])
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=math.radians(44))
        ob = bpy.data.objects.new(part.name, mesh)
        bpy.context.scene.collection.objects.link(ob)
        return ob

    def lamp(p, color, power, size=0.4, kind="POINT", aim=None):
        d = bpy.data.lights.new("l", kind)
        d.energy, d.color = power, color
        if kind == "AREA":
            d.size = size
        elif kind == "SUN":
            d.angle = size
        else:
            d.shadow_soft_size = size
        ob = bpy.data.objects.new("l", d)
        ob.location = p
        if aim:
            ob.rotation_euler = (Vector(aim) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(ob)
        return ob

    def shoot(path, w, h, wide, p, aim, ortho=True, clear=False, lens=35):
        s = bpy.context.scene
        cam = bpy.data.cameras.new("c")
        cam.type = "ORTHO" if ortho else "PERSP"
        if ortho:
            cam.ortho_scale = wide
        else:
            cam.lens = lens
        ob = bpy.data.objects.new("c", cam)
        ob.location = p
        ob.rotation_euler = (Vector(aim) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(ob)
        s.camera = ob
        s.render.film_transparent = clear
        s.render.resolution_x, s.render.resolution_y = w * SCALE, h * SCALE
        s.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(ob)

    # ---------------------------------------------------------------- places. The camera looks along +y, the floor is z = 0.
    def bricks(b, y, rows, tones, seed, hole=None, size=(0.92, 0.40), wide=6.2):
        rng = random.Random(seed)
        n = 0
        for r in range(rows):
            x = -wide - rng.random() * 0.5
            while x < wide:
                w = size[0] * rng.uniform(0.75, 1.25)
                if not (hole and hole(x + w / 2, (r + 0.5) * size[1])):
                    worn((w - 0.04, 0.35, size[1] - 0.04), rng.choice(tones), seed + n, chip=0.02, cuts=1, faces=30, matrix=at(x + w / 2, y + rng.uniform(-0.04, 0.04), (r + 0.5) * size[1]), part=b, kind=MATTE)
                x += w
                n += 1

    def barrel(b, x, y, s=1.0, lie=False):
        m = at(x, y, 0.42 * s) @ turn("X", 90) @ scaled(s, s, s) if lie else at(x, y, 0) @ scaled(s, s, s)
        z0 = -0.5 if lie else 0
        b.lathe([(0.001, z0 + 0.02), (0.33, z0 + 0.02), (0.40, z0 + 0.30), (0.42, z0 + 0.50), (0.40, z0 + 0.72), (0.33, z0 + 1.0), (0.30, z0 + 0.96), (0.001, z0 + 0.96)], "oak", MATTE, m, 16)
        for z in (0.14, 0.34, 0.68, 0.88):
            r = 0.345 + 0.085 * math.sin(math.pi * z)
            b.lathe([(r, z0 + z - 0.03), (r + 0.015, z0 + z), (r, z0 + z + 0.03)], "steel2", METAL, m, 16)

    def cellar():
        b = Part("cellar")
        door = lambda x, z: abs(x + 3.95) < 0.72 and z < 2.0  # noqa: E731
        bricks(b, 2.2, 12, ["stone", "stone", "stone2"], 10, lambda x, z: door(x, z) or (abs(x - 4.0) < 0.95 and z < 2.3))
        for x, w, z, h in ((-1.75, 9.6, 2.4, 4.8), (5.9, 1.9, 2.4, 4.8), (4.0, 2.2, 3.7, 2.6)):   # mortar behind the stones
            b.box((w, 0.05, h), "#3a3546", MATTE, at(x, 2.44, z), 0)
        rng = random.Random(2)
        for i in range(-7, 8):
            for j in range(6):
                worn((0.88, 0.70, 0.2), rng.choice(["stone2", "stone2", "#595466"]), 500 + i * 7 + j, chip=0.02, cuts=1, faces=26, matrix=at(i * 0.9 + (j % 2) * 0.45, 1.8 - j * 0.72, -0.1), part=b, kind=MATTE)
        for x in (-1.75, 1.75):                                                        # pillars and vault ribs
            for r in range(7):
                worn((0.62, 0.62, 0.44), "stone", 800 + r + int(x * 10), chip=0.02, cuts=1, faces=40, matrix=at(x, 1.75, 0.22 + r * 0.45), part=b, kind=MATTE)
        for cx in (-3.5, 0, 3.5):
            for k in range(9):
                a = math.pi * k / 8
                worn((0.40, 0.55, 0.50), "stone2", 900 + k, chip=0.02, cuts=1, faces=30, matrix=at(cx + 1.75 * math.cos(a), 1.7, 3.15 + 0.95 * math.sin(a)) @ turn("Y", 90 - math.degrees(a)), part=b, kind=MATTE)
        for k in range(5):                                                             # the door on the left
            b.box((0.27, 0.10, 1.95), "oak" if k % 2 else "oak2", MATTE, at(-4.5 + k * 0.275, 2.2, 0.98), 0.02, 1)
        for z in (0.45, 1.5):
            b.box((1.3, 0.05, 0.10), "steel2", METAL, at(-3.95, 2.12, z), 0.01, 1)
        b.lathe([(0.05, 0), (0.09, 0.02), (0.05, 0.04)], "gold", METAL, at(-3.45, 2.08, 1.0) @ turn("X", 90), 10)
        for k in range(7):                                                             # stairs up on the right
            worn((1.7, 0.42, 0.24), "stone", 950 + k, chip=0.015, cuts=1, faces=36, matrix=at(4.0, 1.75 + k * 0.30, 0.12 + k * 0.25), part=b, kind=MATTE)
        b.box((1.9, 0.1, 3), "#33425e", GLOW, at(4.0, 4.2, 2.6), 0)
        for x, y, s in ((-2.45, 1.55, 0.95), (-2.95, 1.35, 0.8), (2.55, 1.6, 1.0), (3.05, 1.2, 0.75)):
            barrel(b, x, y, s)
        for k in range(3):
            barrel(b, 0.62 + k * 0.80, 1.85, 0.85, True)
        barrel(b, 1.02, 1.85, 0.85, True)
        for x in (0.62, 1.42):                                                         # one more row on top
            b.lathe([(0.001, -0.42), (0.28, -0.42), (0.36, 0), (0.28, 0.42), (0.001, 0.42)], "oak2", MATTE, at(x + 0.40, 1.85, 1.02) @ turn("X", 90), 16)
        b.box((1.0, 0.62, 0.09), "oak", MATTE, at(-1.05, 0.95, 0.50), 0.02, 1)          # a low table for the thing
        for x in (-1.45, -0.65):
            b.box((0.10, 0.5, 0.48), "oak2", MATTE, at(x, 0.95, 0.24), 0.02, 1)
        b.box((0.56, 0.05, 0.05), "steel2", METAL, at(-1.75, 1.36, 2.35), 0.01, 1)
        for x, y, z, big in ((-1.75, 1.18, 2.05, 1), (1.75, 1.18, 2.05, 1), (-0.72, 0.92, 0.56, 0)):   # flames
            if big:
                b.lathe([(0.03, -0.25), (0.05, 0), (0.12, 0.08), (0.13, 0.14)], "steel2", METAL, at(x, y, z), 10)
            else:
                b.lathe([(0.06, 0), (0.06, 0.16), (0.001, 0.17)], "wax", MATTE, at(x, y, z), 8)
            b.lathe([(0.001, 0.12), (0.075, 0.22), (0.05, 0.34), (0.001, 0.50)] if big else [(0.001, 0.17), (0.03, 0.22), (0.001, 0.32)], "flame", GLOW, at(x, y, z), 10)
        for k in range(3):                                                             # hams and a web of rope
            b.tube([(-0.6 + k * 0.6, 1.5, 3.4), (-0.6 + k * 0.6, 1.5, 2.72)], 0.02, "leather", steps=5)
            b.ball(0.17, "red2", MATTE, at(-0.6 + k * 0.6, 1.5, 2.5), 10, 8, (0.8, 0.7, 1.3))
        return b

    def light_cellar(dark):
        lamp((-1.75, 0.95, 2.45), (1, 0.55, 0.22), 6 if dark else 150, 0.12)
        lamp((1.75, 0.95, 2.45), (1, 0.55, 0.22), 0 if dark else 150, 0.12)
        lamp((-0.72, 0.6, 0.95), (1, 0.62, 0.28), 5 if dark else 14, 0.05)
        lamp((4.0, 3.4, 3.2), (0.45, 0.62, 1.0), 130 if dark else 60, 0.3)
        lamp((0, -5, 4), (0.55, 0.50, 0.85), 40 if dark else 170, 3, "AREA", (0, 1, 1))
        return ((0.10, 0.12, 0.22), 0.35) if dark else ((0.32, 0.27, 0.42), 0.6)

    def shop():
        b = Part("shop")
        b.box((13, 0.2, 5), "wall", MATTE, at(0, 2.4, 2.5), 0)
        for k in range(27):
            b.box((0.10, 0.03, 5), "wall2", MATTE, at(-6.2 + k * 0.48, 2.29, 2.5), 0, 1)
        b.box((13, 0.14, 1.0), "teal2", MATTE, at(0, 2.27, 0.5), 0.02, 1)
        b.box((13, 0.20, 0.08), "cream", MATTE, at(0, 2.25, 1.02), 0.02, 1)
        for i in range(-8, 9):
            for j in range(7):
                b.box((0.76, 0.76, 0.1), "cream" if (i + j) % 2 else "teal", MATTE, at(i * 0.78, 2.0 - j * 0.78, -0.05), 0.01, 1)
        b.box((1.35, 0.14, 2.45), "white", MATTE, at(-4.0, 2.22, 1.22), 0.03, 1)        # door with a window
        b.box((1.10, 0.10, 2.25), "teal", MATTE, at(-4.0, 2.14, 1.15), 0.03, 1)
        b.box((0.80, 0.06, 1.0), "#bfe6ee", GLOW, at(-4.0, 2.09, 1.60), 0.02, 1)
        b.box((0.05, 0.05, 1.0), "white", MATTE, at(-4.0, 2.05, 1.60), 0, 1)
        b.ball(0.06, "gold", METAL, at(-3.58, 2.04, 1.05), 8, 6)
        b.box((2.5, 0.10, 1.65), "white", MATTE, at(-1.3, 2.25, 2.25), 0.03, 1)         # the big window
        b.box((2.3, 0.08, 1.45), "#a8dcf0", GLOW, at(-1.3, 2.20, 2.25), 0, 1)
        for x in (-2.05, -1.3, -0.55):
            b.box((0.05, 0.05, 1.45), "white", MATTE, at(x, 2.14, 2.25), 0, 1)
        for k in range(9):                                                             # an awning inside, for the color
            b.box((0.31, 0.50, 0.05), "red" if k % 2 else "white", MATTE, at(-2.55 + k * 0.31, 2.02, 3.22) @ turn("X", 24), 0.01, 1)
        rng = random.Random(6)
        for z in (1.25, 1.85, 2.45, 3.05):                                             # shelves of jars
            b.box((3.5, 0.45, 0.07), "oak", MATTE, at(2.35, 2.05, z), 0.01, 1)
            x = 0.75
            while x < 3.95:
                r = rng.uniform(0.08, 0.15)
                h = rng.uniform(0.18, 0.40)
                tone = rng.choice(["red", "gold", "mint", "plum", "orange", "blue", "pink", "lime2"])
                if rng.random() < 0.65:
                    b.lathe([(0.001, 0), (r, 0.01), (r, h * 0.75), (r * 0.7, h * 0.85), (r * 0.7, h)], tone, METAL, at(x + r, 2.0, z + 0.035), 10)
                    b.lathe([(r * 0.8, h), (r * 0.8, h + 0.05), (0.001, h + 0.05)], "cream", MATTE, at(x + r, 2.0, z + 0.035), 10)
                else:
                    b.box((r * 2, 0.25, h), tone, MATTE, at(x + r, 2.0, z + 0.035 + h / 2), 0.02, 1)
                x += r * 2 + rng.uniform(0.02, 0.10)
        b.box((3.1, 0.75, 0.95), "oak2", MATTE, at(2.45, 1.05, 0.48), 0.03, 1)          # the counter
        b.box((3.3, 0.90, 0.10), "oak", MATTE, at(2.45, 1.05, 1.0), 0.03, 1)
        for k in range(4):
            b.box((0.60, 0.05, 0.62), "wall2", MATTE, at(1.35 + k * 0.74, 0.66, 0.48), 0.02, 1)
        b.box((0.52, 0.40, 0.34), "red", METAL, at(3.45, 1.05, 1.22), 0.05, 2)          # the till
        b.box((0.44, 0.28, 0.20), "gold", METAL, at(3.45, 1.12, 1.46), 0.04, 2)
        b.box((0.42, 0.10, 0.10), "white", MATTE, at(3.45, 0.86, 1.20), 0.01, 1)
        b.lathe([(0.001, 0), (0.16, 0.01), (0.03, 0.10), (0.03, 0.30), (0.26, 0.36), (0.26, 0.39), (0.001, 0.39)], "white", MATTE, at(1.35, 1.0, 1.05), 16)
        b.lathe([(0.001, 0.36), (0.52, 0.37), (0.52, 0.42), (0.001, 0.44)], "cream", MATTE, at(-1.05, 0.95, 0.12), 18)    # a small round table
        b.lathe([(0.24, 0.0), (0.20, 0.04), (0.05, 0.08), (0.05, 0.50)], "oak2", MATTE, at(-1.05, 0.95, 0), 14)
        b.lathe([(0.001, 0.02), (1.35, 0.02), (1.35, 0.03), (0.001, 0.032)], "rug", MATTE, at(-0.2, -0.7, 0) @ scaled(1.3, 0.62, 1), 30)
        b.lathe([(0.9, 0.034), (1.15, 0.036)], "rug2", MATTE, at(-0.2, -0.7, 0) @ scaled(1.3, 0.62, 1), 30)
        for x in (-2.7, 0.2, 3.2):
            b.tube([(x, 1.0, 5), (x, 1.0, 3.55)], 0.015, "ink", steps=5)
            b.lathe([(0.30, 0), (0.26, 0.10), (0.06, 0.24), (0.001, 0.25)], "teal2", METAL, at(x, 1.0, 3.35), 16)
            b.ball(0.10, "wax", GLOW, at(x, 1.0, 3.36), 10, 6)
        b.lathe([(0.20, 0), (0.26, 0.34), (0.22, 0.34)], "wall2", MATTE, at(-2.95, 1.75, 0), 14)
        for k in range(12):
            a = k * 0.55
            b.tube(bezier((-2.95, 1.75, 0.3), (-2.95 + 0.1 * math.cos(a), 1.75, 0.8), (-2.95 + 0.35 * math.cos(a), 1.75 + 0.2 * math.sin(a), 1.15), (-2.95 + 0.55 * math.cos(a), 1.75 + 0.3 * math.sin(a), 0.85 + 0.2 * (k % 3)), 6), lambda u: 0.05 * math.sin(math.pi * (0.1 + 0.85 * u)) + 0.008, "lime2", steps=5)
        return b

    def light_shop(dark):
        if dark:
            lamp((-1.3, 1.9, 3.0), (0.40, 0.56, 1.0), 140, 0.8, "AREA", (-0.6, -1.4, 0))
            lamp((-4.0, 1.8, 2.0), (0.40, 0.56, 1.0), 40, 0.4)
            lamp((3.2, 0.7, 1.9), (1, 0.6, 0.3), 5, 0.1)
            lamp((0, -5, 4), (0.45, 0.50, 0.95), 60, 3, "AREA", (0, 1, 1))
            return (0.12, 0.15, 0.32), 0.35
        for x in (-2.7, 0.2, 3.2):
            lamp((x, 0.9, 3.15), (1, 0.76, 0.46), 70, 0.2)
        lamp((-1.3, 1.9, 2.6), (0.75, 0.90, 1.0), 90, 1.4, "AREA", (-0.6, -1.4, 0))
        lamp((-2, -6, 5), (1, 0.88, 0.74), 330, 2.5, "AREA", (0, 1, 1))
        return (0.75, 0.66, 0.62), 0.55

    def dock():
        b = Part("dock")
        for i in range(-7, 8):
            for j in range(6):
                b.box((0.84, 0.84, 0.10), "hull2" if (i + j) % 3 else "hull", METAL, at(i * 0.88, 1.8 - j * 0.88, -0.05), 0.03, 1)
        for k in range(8):
            b.box((0.42, 0.10, 0.02), "warn" if k % 2 else "ink", MATTE, at(-1.55 + k * 0.44, -1.25, 0.012) @ turn("Z", 0), 0, 1)
        for x in (-5.2, -2.72, 2.72, 5.2):                                             # the frame round the big window
            b.box((0.55, 0.5, 4.6), "hull", METAL, at(x, 2.1, 2.3), 0.10, 2)
            for z in (0.5, 1.3, 2.9, 3.7):
                b.box((0.35, 0.06, 0.22), "gray2", METAL, at(x, 1.83, z), 0.02, 1)
            b.box((0.10, 0.05, 0.62), "cyan", GLOW, at(x, 1.82, 2.1), 0.02, 1)
        b.box((6, 0.5, 0.75), "hull", METAL, at(0, 2.1, 0.38), 0.10, 2)
        b.box((13, 0.6, 0.75), "hull", METAL, at(0, 2.0, 3.95), 0.10, 2)
        for k in range(11):
            b.box((0.30, 0.05, 0.10), "warn" if k % 3 else "red", GLOW if k % 3 == 0 else MATTE, at(-2.2 + k * 0.44, 1.82, 0.45), 0.02, 1)
        for x in (-0.95, 0.95):
            b.box((0.12, 0.2, 2.9), "hull2", METAL, at(x, 2.15, 2.1), 0.03, 1)
        for x, tone in ((-3.95, "orange2"), (3.95, "teal")):                            # two doors
            b.box((1.95, 0.3, 3.0), "gray2", METAL, at(x, 2.25, 1.5), 0.10, 2)
            for s in (-1, 1):
                b.box((0.76, 0.20, 2.55), tone, METAL, at(x + s * 0.40, 2.08, 1.35), 0.08, 2)
                b.box((0.36, 0.06, 0.60), "ink", METAL, at(x + s * 0.38, 1.96, 1.85), 0.04, 1)
            b.box((0.34, 0.08, 0.14), "lime" if x > 0 else "red", GLOW, at(x, 1.98, 2.98), 0.02, 1)
        b.lathe([(0.001, 0.62), (0.40, 0.62), (0.44, 0.56), (0.30, 0.42), (0.26, 0.10), (0.42, 0.0)], "gray", METAL, at(-1.05, 0.95, 0), 14)    # a pedestal
        b.lathe([(0.30, 0.625), (0.36, 0.64), (0.36, 0.625)], "cyan", GLOW, at(-1.05, 0.95, 0), 18)
        for x, y, w, h, tone in ((2.35, 1.35, 0.9, 0.8, "orange"), (3.05, 1.2, 0.6, 0.55, "gray"), (2.30, 1.35, 0.55, 0.45, "teal")):
            z = 0.8 if tone == "teal" else 0
            b.box((w, 0.7, h), tone, METAL, at(x, y, z + h / 2), 0.06, 2)
            b.box((w * 0.7, 0.03, h * 0.35), "ink", MATTE, at(x, y - 0.36, z + h / 2), 0.02, 1)
        for k in range(3):
            b.tube(bezier((-5.6, 1.7, 3.5 - k * 0.16), (-3, 1.4, 2.9 - k * 0.2), (0, 1.5, 3.3 - k * 0.1), (5.6, 1.7, 3.5 - k * 0.13), 24), 0.045, ["red2", "gray", "warn"][k], steps=6)
        # outside: a planet, its ring and a ship
        b.ball(3.4, "violet", MATTE, at(1.9, 12, 3.8), 40, 24)
        for r, tone in ((4.3, "pink"), (4.9, "cream"), (5.4, "plum")):
            b.lathe([(r, 0), (r + 0.42, 0.01)], tone, MATTE, at(1.9, 12, 3.8) @ turn("X", 14) @ turn("Y", -18), 60)
        b.ball(0.55, "cream", MATTE, at(-2.6, 11, 5.0), 20, 12)
        rng = random.Random(4)
        for _ in range(240):
            b.ball(rng.uniform(0.02, 0.055), "white", GLOW, at(rng.uniform(-14, 14), 22, rng.uniform(-4, 13)), 4, 3)
        ship = at(-1.9, 8, 2.3) @ turn("Z", 20) @ scaled(0.85, 0.85, 0.85)
        b.tube([(-1.3, 0, 0), (-0.6, 0, 0.05), (0.6, 0, 0.02), (1.5, 0, -0.08)], lambda u: 0.34 * math.sin(math.pi * (0.18 + 0.78 * u)), "cream", METAL, 14, ship)
        b.box((0.75, 1.6, 0.06), "red", METAL, ship @ at(-0.5, 0, -0.05), 0.02, 1)
        b.box((0.45, 0.06, 0.55), "red", METAL, ship @ at(-0.95, 0, 0.35), 0.02, 1)
        b.ball(0.18, "cyan", GLOW, ship @ at(0.55, 0, 0.20), 10, 6, (1.6, 0.8, 0.7))
        b.lathe([(0.14, 0), (0.001, 0.5)], "flame", GLOW, ship @ at(-1.32, 0, 0) @ turn("Y", -90), 10)
        return b

    def light_dock(dark):
        lamp((-7, 4, 9), (1, 0.92, 0.85), 3.0, 0.02, "SUN", (1.9, 12, 3.8))
        lamp((0, 3.0, 2.4), (0.72, 0.55, 1.0), 90 if dark else 60, 2.0, "AREA", (0, -1, 0))
        if dark:
            lamp((-3.95, 1.2, 3.0), (1, 0.12, 0.10), 55, 0.2)
            lamp((3.95, 1.2, 3.0), (0.2, 1, 0.35), 14, 0.2)
            lamp((-1.05, 0.7, 0.9), (0.2, 0.9, 1), 8, 0.1)
            return (0.05, 0.05, 0.12), 0.4
        for x in (-3.6, 0, 3.6):
            lamp((x, 0.2, 3.5), (0.80, 0.92, 1.0), 95, 0.5)
        lamp((0, -6, 5), (0.80, 0.86, 1.0), 260, 2.5, "AREA", (0, 1, 1))
        return (0.05, 0.05, 0.10), 0.4

    # ---------------------------------------------------------------- actors. They face right (+x) and stand on z = 0.
    def swing(pose):   # legs, arms, height, mouth
        if pose.startswith("walk"):
            a = int(pose[4]) * math.pi / 2
            return math.sin(a) * 0.62, 0.05 * abs(math.cos(a)), 0.0
        return (0.35, 0.0, 0.5) if pose == "jump" else (0.0, 0.0, 1.0 if pose == "talk" else 0.0)

    def person(p, pose, tones, h=1.7, fat=1.0, skirt=False):
        """Legs, arms and a trunk. Returns the middle of the head."""
        step, up, _ = swing(pose)
        k = h / 1.7
        top, legs, shoes, hand = tones
        for s in (-1, 1):
            a = step * s * (1 if pose != "jump" else 1.2)
            hip = Vector((0, s * 0.12 * fat, 0.78 * k + up))
            knee = hip + Vector((math.sin(a) * 0.36 * k + (0.08 if pose == "jump" else 0), 0, -math.cos(a) * 0.36 * k))
            foot = knee + Vector((math.sin(a - max(0, -a) * 0.9) * 0.36 * k, 0, -math.cos(a) * 0.36 * k + max(0, -a) * 0.12))
            p.tube([hip, knee, foot], lambda u: (0.115 - 0.03 * u) * fat ** 0.5 * k, legs, steps=9)
            p.box((0.28 * k, 0.15 * k, 0.12 * k), shoes, MATTE, at(foot.x + 0.06 * k, foot.y, max(0.06 * k, foot.z)), 0.04, 2)
            a = -step * s * 0.9
            sh = Vector((0, s * (0.24 * fat), 1.24 * k + up))
            if pose == "talk" and s < 0:
                el, ha = sh + Vector((0.12, -0.10, -0.22)) * k, sh + Vector((0.40, -0.06, 0.02)) * k
            elif pose == "jump":
                el, ha = sh + Vector((0.10, s * 0.14, 0.12)) * k, sh + Vector((0.16, s * 0.18, 0.42)) * k
            else:
                el = sh + Vector((math.sin(a) * 0.27, s * 0.05, -math.cos(a) * 0.27)) * k
                ha = el + Vector((math.sin(a + 0.35) * 0.25, 0, -math.cos(a + 0.35) * 0.25)) * k
            p.tube([sh, el, ha], lambda u: (0.085 - 0.02 * u) * k, top, steps=8)
            p.ball(0.075 * k, hand, MATTE, at(*ha), 8, 6)
        p.lathe([(0.001, 0.70 * k), (0.21 * fat * k, 0.72 * k), (0.235 * fat * k, 0.90 * k), (0.23 * fat * k, 1.10 * k), (0.20 * k, 1.30 * k), (0.09 * k, 1.38 * k)], top, MATTE, at(0, 0, up) @ scaled(0.86, 1.0, 1), 16)
        if skirt:
            p.lathe([(0.30 * k, 0.30 * k), (0.24 * fat * k, 0.80 * k)], top, MATTE, at(0, 0, up), 16)
        return Vector((0.03, 0, 1.53 * k + up))

    def eyes(p, m, y=0.075, r=0.030, x=0.165, z=0.03):
        for s in (-1, 1):
            p.ball(r * 1.5, "white", MATTE, at(m.x + x * 0.93, s * y, m.z + z), 8, 6)
            p.ball(r, "ink", MATTE, at(m.x + x * 1.12, s * y - 0.012, m.z + z), 8, 6)

    def actor(who, pose):
        p = Part(who)
        neck = [0, None]

        def body(*args):
            neck[1] = person(p, *args)
            neck[0] = len(p.v)
            return neck[1]

        step, up, talk = swing(pose)
        if who == "guard":
            m = body(pose, ("red", "blue", "leather", "skin"), 1.62, 1.35)
            p.lathe([(0.325, 0.86), (0.335, 0.90), (0.325, 0.96)], "leather", MATTE, at(0, 0, up) @ scaled(0.84, 1, 1), 16)
            p.box((0.05, 0.12, 0.10), "gold", METAL, at(0.28, 0, 0.90 + up), 0.01, 1)
            p.ball(0.19, "skin", MATTE, at(*m), 14, 10)
            p.ball(0.055, "skin2", MATTE, at(m.x + 0.20, 0, m.z - 0.01), 8, 6)
            for s in (-1, 1):
                p.tube([(m.x + 0.17, s * 0.02, m.z - 0.075), (m.x + 0.17, s * 0.09, m.z - 0.10), (m.x + 0.10, s * 0.16, m.z - 0.05)], 0.035, "oak2", steps=6)
            if talk:
                p.ball(0.05, "ink", MATTE, at(m.x + 0.155, -0.02, m.z - 0.135), 8, 6, (0.6, 1.1, 0.7))
            eyes(p, m)
            p.lathe([(0.27, 0.02), (0.28, 0.04), (0.20, 0.07), (0.20, 0.15)] + dome(0.20, 0.15, 0.12, 4)[1:], "steel", METAL, at(m.x, 0, m.z + 0.02), 18)
            p.tube(bezier((m.x, 0, m.z + 0.28), (m.x - 0.05, 0, m.z + 0.48), (m.x - 0.25, 0, m.z + 0.46), (m.x - 0.32, 0, m.z + 0.25), 8), lambda u: 0.055 + 0.04 * math.sin(math.pi * u), "gold", steps=8)
        if who == "rat":
            lift = up + (0.05 if pose == "jump" else 0)
            p.lathe([(0.001, 0.12), (0.20, 0.16), (0.25, 0.34), (0.20, 0.55), (0.10, 0.70)], "fur", MATTE, at(-0.02, 0, lift), 14)
            p.lathe([(0.001, 0.20), (0.15, 0.24), (0.17, 0.36), (0.10, 0.52)], "cream", MATTE, at(0.09, 0, lift), 12)
            for s in (-1, 1):
                p.box((0.24, 0.10, 0.07), "pink", MATTE, at(0.08 + step * s * 0.22, s * 0.12, 0.04 + max(0, step * s) * 0.08), 0.03, 2)
                p.tube([(0.10, s * 0.14, 0.52 + lift), (0.24, s * 0.16, 0.42 + lift + (0.25 if pose == "jump" else 0)), (0.32, s * 0.08, 0.47 + lift + (0.3 if pose == "jump" or talk else 0))], 0.035, "fur2", steps=6)
                p.ball(0.13, "fur2", MATTE, at(-0.06, s * 0.17, 0.98 + lift), 12, 8, (0.35, 1, 1))
                p.ball(0.09, "pink", MATTE, at(-0.03, s * 0.17, 0.98 + lift), 10, 6, (0.35, 1, 1))
                p.ball(0.040, "ink", MATTE, at(0.20, s * 0.10, 0.88 + lift), 8, 6)
                p.ball(0.014, "white", GLOW, at(0.235, s * 0.10 - 0.012, 0.90 + lift), 5, 4)
            p.ball(0.19, "fur", MATTE, at(0.05, 0, 0.82 + lift), 14, 10)
            p.lathe([(0.15, 0), (0.09, 0.14), (0.04, 0.24), (0.001, 0.25)], "fur", MATTE, at(0.13, 0, 0.80 + lift) @ turn("Y", 96), 12)
            p.ball(0.045, "pink", MATTE, at(0.40, 0, 0.78 + lift), 8, 6)
            if talk:
                p.ball(0.05, "ink", MATTE, at(0.26, -0.02, 0.69 + lift), 8, 6)
            p.lathe([(0.14, 0.60), (0.20, 0.63), (0.14, 0.70)], "red", MATTE, at(0.02, 0, lift), 14)
            p.tube(bezier((-0.18, 0, 0.22), (-0.5, 0, 0.05), (-0.62, 0, 0.45), (-0.82, 0, 0.35 + step * 0.1), 10), lambda u: 0.045 * (1 - u * 0.75), "pink", steps=7)
        if who == "ghost":
            z = 0.18 + up * 2 + (0.1 if pose == "jump" else 0)
            sway = step * 0.10
            rows = 12
            verts = []
            for i in range(rows + 1):
                u = i / rows
                r = 0.33 * math.sin(math.pi / 2 * min(1, u * 2.6)) + 0.10 * u
                for k in range(20):
                    a = 2 * math.pi * k / 20
                    w = 1 + 0.12 * u * math.sin(a * 5 + sway * 20)
                    verts.append((math.cos(a) * r * w - 0.35 * u * u * (0.4 + sway * 3), math.sin(a) * r * w, z + 1.45 - 1.40 * u + (0.10 * math.sin(a * 5 + sway * 20) if i == rows else 0)))
            p.add(verts, [(i * 20 + k, (i + 1) * 20 + k, (i + 1) * 20 + (k + 1) % 20, i * 20 + (k + 1) % 20) for i in range(rows) for k in range(20)], "white", MATTE)
            for s in (-1, 1):
                p.ball(0.07, "ink", MATTE, at(0.285, s * 0.12 - 0.02, z + 1.10), 10, 8, (0.5, 0.9, 1.4))
                p.tube([(0.10, s * 0.32, z + 0.80), (0.34, s * 0.38, z + 0.82 + (0.25 if talk or pose == "jump" else 0)), (0.46, s * 0.34, z + 0.76 + (0.4 if talk or pose == "jump" else 0))], lambda u: 0.10 - 0.04 * u, "white", steps=8)
            p.ball(0.06 if talk else 0.03, "ink", MATTE, at(0.32, -0.02, z + 0.93), 8, 6, (0.5, 1, 1.5))
        if who == "keeper":
            m = body(pose, ("plum", "plum", "ink", "skin"), 1.5, 1.2, True)
            p.box((0.06, 0.34, 0.55), "white", MATTE, at(0.24, 0, 0.72 + up) @ turn("Y", -5), 0.03, 2)
            p.ball(0.19, "skin", MATTE, at(*m), 14, 10)
            p.ball(0.20, "white", MATTE, at(m.x - 0.04, 0, m.z + 0.06), 14, 10)
            p.ball(0.11, "white", MATTE, at(m.x - 0.08, 0, m.z + 0.28), 10, 8)
            p.ball(0.04, "skin2", MATTE, at(m.x + 0.20, 0, m.z - 0.02), 8, 6)
            for s in (-1, 1):
                p.lathe([(0.062, 0), (0.082, 0.01), (0.062, 0.02)], "red", METAL, at(m.x + 0.185, s * 0.085, m.z + 0.03) @ turn("Y", 90), 12)
                p.ball(0.03, "ink", MATTE, at(m.x + 0.185, s * 0.085 - 0.01, m.z + 0.03), 8, 6)
            p.ball(0.05 if talk else 0.022, "red2", MATTE, at(m.x + 0.17, -0.02, m.z - 0.11), 8, 6, (0.6, 1.2, 0.9))
        if who == "cat":
            z = up
            p.ball(1, "orange", MATTE, at(0, 0, 0.36 + z), 16, 10, (0.36, 0.17, 0.18))
            for k in range(4):
                p.lathe([(0.176, -0.02), (0.183, 0), (0.176, 0.02)], "orange2", MATTE, at(-0.20 + k * 0.12, 0, 0.365 + z) @ turn("Y", 90) @ scaled(1.0, 0.92, 1), 14)
            for i, (x, s) in enumerate(((-0.24, -1), (-0.24, 1), (0.22, -1), (0.22, 1))):
                a = step * (1 if i in (0, 3) else -1) + (0.7 if pose == "jump" and x > 0 else -0.7 if pose == "jump" else 0)
                p.tube([(x, s * 0.09, 0.32 + z), (x + math.sin(a) * 0.16, s * 0.09, 0.17 + z), (x + math.sin(a) * 0.26, s * 0.09, 0.05 + (z + 0.05 if pose == "jump" else 0))], 0.050, "orange", steps=7)
            hx, hz = 0.40, 0.60 + z
            p.ball(0.175, "orange", MATTE, at(hx, 0, hz), 14, 10)
            p.ball(0.085, "cream", MATTE, at(hx + 0.12, 0, hz - 0.055), 10, 6)
            p.ball(0.028, "pink", MATTE, at(hx + 0.20, 0, hz - 0.02), 6, 4)
            for s in (-1, 1):
                p.lathe([(0.075, 0), (0.001, 0.15)], "orange2", MATTE, at(hx - 0.02, s * 0.10, hz + 0.12), 6)
                p.ball(0.045, "lime", MATTE, at(hx + 0.135, s * 0.08, hz + 0.035), 8, 6)
                p.ball(0.026, "ink", MATTE, at(hx + 0.17, s * 0.08 - 0.01, hz + 0.035), 6, 5, (0.6, 0.5, 1.2))
            if talk:
                p.ball(0.045, "red2", MATTE, at(hx + 0.15, -0.02, hz - 0.12), 8, 6)
            p.tube(bezier((-0.32, 0, 0.42 + z), (-0.55, 0, 0.45), (-0.45, 0, 0.90), (-0.66, 0, 1.0 + step * 0.12), 10), lambda u: 0.05 - 0.015 * u, "orange", steps=7)
            p.ball(0.045, "cream", MATTE, at(-0.66, 0, 1.0 + step * 0.12), 8, 6)
        if who == "burglar":
            p.ball(0.24, "cream", MATTE, at(-0.34, 0.10, 1.02 + up), 14, 10, (0.95, 0.8, 1.1))
            p.lathe([(0.06, 0), (0.10, 0.10)], "cream", MATTE, at(-0.24, 0.08, 1.24 + up), 8)
            m = body(pose, ("white", "ink", "ink", "ink"), 1.72, 0.95)
            for k in range(5):
                z = 0.80 + k * 0.115 + up
                p.lathe([(0.232 - 0.006 * k, z - 0.028), (0.240 - 0.006 * k, z), (0.232 - 0.006 * k, z + 0.028)], "ink", MATTE, scaled(0.86, 1, 1), 16)
            p.ball(0.18, "skin", MATTE, at(*m), 14, 10)
            p.lathe([(0.183, -0.01), (0.196, 0.03), (0.183, 0.075)], "ink", MATTE, at(*m), 16)
            for s in (-1, 1):
                p.ball(0.045, "white", MATTE, at(m.x + 0.175, s * 0.075, m.z + 0.03), 8, 6)
                p.ball(0.024, "ink", MATTE, at(m.x + 0.215, s * 0.075 - 0.01, m.z + 0.03), 6, 5)
            p.ball(0.05, "skin2", MATTE, at(m.x + 0.20, 0, m.z - 0.045), 8, 6)
            p.ball(0.05 if talk else 0.022, "red2", MATTE, at(m.x + 0.155, -0.02, m.z - 0.115), 8, 6, (0.6, 1.2, 0.8))
            p.lathe([(0.19, 0.08), (0.20, 0.12), (0.17, 0.22), (0.001, 0.25)], "ink", MATTE, at(*m), 16)
        if who == "robot":
            z = 0.03 * abs(math.sin(step * 2)) + (0.04 if pose == "jump" else 0)
            p.lathe([(0.12, -0.10), (0.24, -0.10), (0.27, -0.06), (0.27, 0.06), (0.24, 0.10), (0.12, 0.10)], "ink", MATTE, at(0, 0, 0.27) @ turn("X", 90) @ turn("Z", step * 60), 18)
            p.lathe([(0.001, -0.115), (0.13, -0.11), (0.13, 0.11), (0.001, 0.115)], "warn", METAL, at(0, 0, 0.27) @ turn("X", 90), 12)
            for k in range(4):
                p.box((0.05, 0.24, 0.20), "gray2", METAL, at(0, 0, 0.27) @ turn("Y", 90 * k + step * 60) @ at(0, 0, 0.11), 0.01, 1)
            p.box((0.16, 0.34, 0.30), "gray2", METAL, at(0, 0, 0.55 + z), 0.03, 2)
            p.box((0.56, 0.52, 0.58), "teal", METAL, at(0, 0, 0.96 + z), 0.09, 3)
            p.box((0.05, 0.34, 0.26), "ink", METAL, at(0.275, 0, 1.0 + z), 0.03, 2)
            for k in range(3):
                p.ball(0.032, ["red", "warn", "lime"][k], GLOW, at(0.305, -0.10 + k * 0.10, 1.05 + z), 6, 5)
            p.box((0.28, 0.02, 0.24), "cream", MATTE, at(0, -0.265, 0.95 + z), 0.02, 1)
            for s in (-1, 1):
                sh = Vector((0, s * 0.30, 1.12 + z))
                el = sh + Vector((0.12, s * 0.08, -0.24)) if pose != "jump" else sh + Vector((0.10, s * 0.10, 0.18))
                ha = el + (Vector((0.24, 0, 0.16)) if talk or pose == "jump" else Vector((0.16, 0, -0.18)))
                p.tube([sh, el, ha], 0.045, "gray", METAL, 8, ridges=5)
                p.lathe([(0.03, 0), (0.09, 0.04), (0.10, 0.12), (0.06, 0.12)], "warn", METAL, at(*ha) @ turn("Y", 60), 10)
            p.lathe([(0.07, 0), (0.07, 0.12)], "gray2", METAL, at(0, 0, 1.24 + z), 10)
            p.box((0.46, 0.44, 0.32), "cream", METAL, at(0.02, 0, 1.50 + z), 0.09, 3)
            p.box((0.05, 0.36, 0.17), "ink", METAL, at(0.245, 0, 1.52 + z), 0.03, 2)
            for s in (-1, 1):
                p.ball(0.048, "cyan", GLOW, at(0.27, s * 0.09 - 0.01, 1.53 + z), 8, 6)
            p.box((0.04, 0.18, 0.05 if talk else 0.018), "cyan", GLOW, at(0.26, -0.01, 1.41 + z), 0.005, 1)
            p.tube([(0, 0, 1.64 + z), (-0.03, 0, 1.86 + z)], 0.014, "gray2", METAL, 5)
            p.ball(0.05, "red", GLOW, at(-0.03, 0, 1.88 + z), 8, 6)
        if who == "blob":
            sq = 1 + (0.16 * math.sin(int(pose[4]) * math.pi / 2) if pose.startswith("walk") else 0.22 if pose == "jump" else 0)
            p.lathe([(0.001, 0.0), (0.40, 0.01), (0.44, 0.10), (0.36, 0.30), (0.30, 0.48), (0.22, 0.62), (0.12, 0.71), (0.001, 0.74)], "lime", METAL, scaled(1 / sq, 1 / sq, sq), 20)
            for k in range(7):
                a = k * 0.9 + 2
                p.ball(0.055, "lime2", MATTE, at(math.cos(a) * 0.33 / sq, math.sin(a) * 0.33 / sq, (0.18 + 0.05 * (k % 3)) * sq), 8, 6, (0.8, 0.8, 1))
            p.ball(0.145, "white", METAL, at(0.17, -0.04, 0.52 * sq), 14, 10)
            p.ball(0.078, "violet", METAL, at(0.275, -0.075, 0.53 * sq), 10, 8)
            p.ball(0.042, "ink", METAL, at(0.325, -0.095, 0.53 * sq), 8, 6)
            p.ball(0.13 if talk else 0.10, "red2", MATTE, at(0.31, -0.06, 0.24 * sq), 10, 6, (0.4, 1.0, 0.7 if talk else 0.20))
            for s in (-1, 1):
                p.tube([(-0.02, s * 0.10, 0.68 * sq), (-0.06, s * 0.17, 0.90 * sq)], 0.022, "lime2", steps=6)
                p.ball(0.05, "pink", GLOW, at(-0.06, s * 0.17, 0.93 * sq), 8, 6)
        if who == "pilot":
            m = body(pose, ("orange", "orange", "white", "white"), 1.62, 1.18)
            p.box((0.24, 0.42, 0.52), "white", METAL, at(-0.29, 0, 1.06 + up), 0.06, 3)
            p.box((0.05, 0.24, 0.16), "gray2", METAL, at(0.235, 0, 1.08 + up), 0.02, 2)
            for k in range(3):
                p.ball(0.022, ["red", "warn", "cyan"][k], GLOW, at(0.27, -0.07 + k * 0.07, 1.09 + up), 6, 4)
            p.lathe([(0.15, 0), (0.18, 0.03), (0.15, 0.06)], "gray", METAL, at(0, 0, 1.30 + up), 16)
            p.ball(0.215, "white", METAL, at(m.x - 0.02, 0, m.z), 20, 14)
            p.ball(0.185, "blue", METAL, at(m.x + 0.075, 0, m.z + 0.01), 18, 12, (0.86, 0.98, 0.80))
            for s in (-1, 1):
                p.ball(0.030, "white", GLOW, at(m.x + 0.215, s * 0.07 - 0.03, m.z + 0.04), 8, 6, (0.5, 0.8, 1.3))
            p.ball(0.045 if talk else 0.020, "white", GLOW, at(m.x + 0.215, -0.03, m.z - 0.055), 8, 6, (0.4, 1.3, 0.7))
            p.lathe([(0.05, 0), (0.07, 0.05), (0.001, 0.06)], "red", METAL, at(m.x - 0.02, -0.21, m.z) @ turn("X", 90), 12)
        if neck[1]:                                                                    # large heads read better at this size
            for i in range(neck[0], len(p.v)):
                if p.v[i].z > neck[1].z - 0.23:
                    p.v[i] = neck[1] + (p.v[i] - neck[1]) * 1.34 + Vector((0, 0, 0.05))
        if who == "cheese":
            p.add([(-0.26, -0.18, 0), (0.30, 0, 0), (-0.26, 0.18, 0), (-0.26, -0.18, 0.24), (0.30, 0, 0.24), (-0.26, 0.18, 0.24)], [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], "cheese")
            for x, z, r in ((-0.12, 0.14, 0.05), (0.04, 0.08, 0.035), (0.08, 0.17, 0.03), (-0.02, 0.19, 0.025)):
                p.ball(r, "orange2", MATTE, at(x, -0.135 + (x + 0.12) * 0.30, z), 8, 6)
        if who == "pie":
            p.lathe([(0.001, 0), (0.22, 0.0), (0.29, 0.13), (0.27, 0.13)], "steel", METAL, steps=18)
            p.lathe([(0.29, 0.12), (0.31, 0.15), (0.26, 0.18)], "orange2", MATTE, steps=18)
            p.lathe([(0.27, 0.15), (0.16, 0.23), (0.001, 0.25)], "gold", MATTE, steps=18)
            for k in range(3):
                p.ball(0.05, "red", MATTE, at(-0.10 + k * 0.10, -0.13, 0.215), 8, 6)
        if who == "crystal":
            for x, r, h, a in ((0, 0.13, 0.50, 0), (-0.15, 0.09, 0.32, -22), (0.15, 0.09, 0.36, 20)):
                p.lathe([(r * 0.6, 0), (r, h * 0.3), (r * 0.8, h * 0.7), (0.001, h)], "cyan", GLOW, at(x, 0, 0) @ turn("Y", a), 6)
        return p

    folder.mkdir(parents=True, exist_ok=True)
    build = {"cellar": (cellar, light_cellar), "shop": (shop, light_shop), "dock": (dock, light_dock)}
    for place in PLACES:
        if only and only not in (place, *CAST[place]):
            continue
        make, light = build[place]
        if not only or only == place:
            for dark in (False, True):
                s = fresh()
                put(make(), 0.55 if dark else 1.6 if place != "dock" else 1.1)
                air(s, *light(dark))
                shoot(folder / f"{place}_{'dark' if dark else 'day'}.png", WIDE, TALL, 0, (0, -9.2, 2.75), (0, 1.6, 1.62), False, lens=38)
        for who in CAST[place]:
            if only and only not in (place, who):
                continue
            for pose in POSES if who != CAST[place][3] else ("stand",):
                s = fresh()
                put(actor(who, pose), 1.0)
                air(s, (0.72, 0.74, 0.86), 0.75)
                lamp((-3, -5, 6), (1, 0.93, 0.82), 3.1, 0.2, "SUN", (0, 0, 0.8))
                lamp((4, 3, 3), (0.65, 0.75, 1.0), 1.3, 0.2, "SUN", (0, 0, 0.8))
                wide, tall = CELL[0] / 32, CELL[1] / 32
                aim = Vector((0.0, 0, tall / 2 - 0.08))
                shoot(folder / f"{who}_{pose}.png", *CELL, max(wide, tall), aim + Vector((2.6, -6.0, 0.75)), aim, True, True)


if __name__ == "__main__":
    if "--" in sys.argv:
        words = sys.argv[sys.argv.index("--") + 1:]
        read = lambda key, other: words[words.index(key) + 1] if key in words else other  # noqa: E731
        render(Path(words[0]).resolve(), read("--only", None), int(read("--samples", 48)))
    else:
        pack(Path(sys.argv[1]))
