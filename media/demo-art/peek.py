"""Quick look at a rendered layer file: a rough relight and every layer on one sheet. Runs with Blender's Python.

blender -b -P peek.py -- in.exr out.png [scale]
"""
import sys

import numpy as np
import OpenImageIO as oiio


def load(path):
    """Every layer of the file as an array. Blender writes each one as its own part."""
    f = oiio.ImageInput.open(str(path))
    layers, part = {}, 0
    while f.seek_subimage(part, 0):
        data = f.read_image(part, 0, 0, f.spec().nchannels, "float")
        for i, n in enumerate(f.spec().channelnames):
            head, _, ch = n.rpartition(".")
            layers.setdefault(head.split(".")[-1], {})[ch] = data[..., i]
        part += 1
    f.close()
    return {k: np.stack([v[c] for c in ("R", "G", "B", "A", "X", "Y", "Z", "V") if c in v], -1) for k, v in layers.items()}


if __name__ == "__main__":
    a = sys.argv[sys.argv.index("--") + 1:]
    L = load(a[0])
    print({k: v.shape for k, v in L.items()})
    k = int(a[2]) if len(a) > 2 else 2
    tone = lambda x: np.clip(x / (1 + x * 0.35), 0, 1) ** (1 / 2.2)
    g = lambda n: L["Combined_" + n][..., :3]
    night = g("fire") * (3.2, 1.25, 0.4) + g("lamp") * (1.6, 1.0, 0.5) + g("lantern") * (1.6, 0.95, 0.4) + g("moon") * (0.13, 0.19, 0.3) + g("sky") * (0.05, 0.08, 0.14)
    day = g("sky") * 0.5 + g("moon") * 0.5
    sheet = [night, day] + [g(n) for n in ("fire", "lamp", "lantern", "moon", "bolt")] + [L["Mask_out"][..., :3]]
    big = lambda im: np.repeat(np.repeat(im, k, 0), k, 1)
    rows = [np.concatenate([big(tone(im)) for im in sheet[i:i + 2]], 1) for i in range(0, len(sheet), 2)]
    img = (np.concatenate(rows, 0) * 255).astype(np.uint8).copy()
    out = oiio.ImageOutput.create(a[1])
    out.open(a[1], oiio.ImageSpec(img.shape[1], img.shape[0], 3, "uint8"))
    out.write_image(img)
    out.close()
