"""Pack the layers of the cabin for the weather demo. python media/demo-art/pack_cabin.py RENDERS_DIR

The order is cabin.py (render), dump.py (.exr to .npz), then this.

Five sheets, each with the scene on top, the scene as standing water sees it below, and ten frames of the robot last:
color   surface colour
warm    how much light arrives from the fire, the lamp and the lantern
cold    the same for the moon, the sky and the lightning
shape   distance in two channels, outline and highlight in the third
mask    low ground, sway, glow
And two more: normal, the direction of each surface, and roof, the height of the first thing rain hits, seen from above.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT, WEB = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "web/public/handbook/assets/weather-effects"
NEAR, FAR = 6.0, 70.0
LUM = np.array([0.2126, 0.7152, 0.0722])
GRASS = 0.12


def load(name):
    return dict(np.load(OUT / f"{name}.npz"))


def light(layers, groups):
    """Light that arrives, without the surface colour, squeezed into 0..1."""
    albedo = np.maximum(layers["Col_out"][..., :3] @ LUM, 0.012)
    out = []
    for g in groups:
        x = np.maximum(layers["Combined_" + g][..., :3] @ LUM, 0) / albedo
        out.append(np.sqrt(x / (1 + x)))
    return np.stack(out, -1)


def despeckle(img):
    """Pulls single bright pixels down to the brightest of their neighbours."""
    pad = np.pad(img, ((1, 1), (1, 1), (0, 0)), "edge")
    near = np.stack([pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dx or dy])
    return np.minimum(img, np.sort(near, 0)[-2] * 1.12 + 0.01)


def shift(a, dy, dx):
    pad = np.pad(a, [(1, 1), (1, 1)] + [(0, 0)] * (a.ndim - 2), "edge")
    return pad[1 + dy:pad.shape[0] - 1 + dy, 1 + dx:pad.shape[1] - 1 + dx]


def edges(layers):
    """0.5 is flat; above is a lit corner, below is an outline."""
    z, n, mask = layers["Depth"][..., 0], layers["Normal"][..., :3], layers["Mask_out"]
    leafy = mask[..., 1] > 0.05
    out = np.full(z.shape, 0.5)
    corner, outline = np.zeros(z.shape, bool), np.zeros(z.shape, bool)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        z2, n2 = shift(z, dy, dx), shift(n, dy, dx)
        outline |= (z2 - z > 0.45) & (z < 40)
        if (dy, dx) in ((-1, 0), (0, -1), (0, 1)):
            corner |= (np.abs(z2 - z) < 0.12) & ((n * n2).sum(-1) < 0.75) & (n[..., 2] >= n2[..., 2] - 0.02) & (n[..., 2] > 0.4)
    out[corner & ~leafy] = 0.8
    out[outline & ~leafy] = 0.2
    return out


def depth16(z):
    v = np.clip((np.minimum(z, 1e4) - NEAR) / (FAR - NEAR), 0, 1)
    v = np.round(v * 65535).astype(np.uint16)
    return (v >> 8).astype(np.uint8), (v & 255).astype(np.uint8)


def bytes8(img):
    return img if img.dtype == np.uint8 else (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)


def save(name, rgb):
    Image.fromarray(bytes8(rgb)).save(WEB / f"{name}.webp", lossless=True, quality=100, method=6, exact=True)


def pack(layers, bare=None):
    warm, cold = light(layers, ("fire", "lamp", "lantern")), light(layers, ("moon", "sky", "bolt"))
    mask = np.clip(layers["Mask_out"][..., :3], 0, 1)
    if bare is not None:
        grass = np.abs(mask[..., 1] - GRASS) < 0.02
        w, c = light(bare, ("fire", "lamp", "lantern")), light(bare, ("moon", "sky", "bolt"))
        warm[grass], cold[grass] = w[grass], c[grass]
    solid = layers["Combined"][..., 3:] > 0.5
    warm, cold = despeckle(warm) * solid, despeckle(cold) * solid
    hi, lo = depth16(np.where(solid[..., 0], layers["Depth"][..., 0], 1e4))
    shape = np.dstack([hi, lo, (edges(layers) * 255).astype(np.uint8)])
    return {"color": np.clip(layers["Col_out"][..., :3], 0, 1) ** (1 / 2.2) * solid, "warm": warm, "cold": cold, "shape": shape, "mask": mask * solid, "normal": layers["Normal"][..., :3] * 0.5 + 0.5}


def main():
    scene, mirror = pack(load("main"), load("bare")), pack(load("mirror"))
    frames = [pack(load(f)) for f in [f"sit{i}" for i in range(6)] + [f"wet{i}" for i in range(4)]]
    save("normal", scene["normal"])
    for name in ("color", "warm", "cold", "shape", "mask"):
        cells = [bytes8(f[name]) for f in frames]
        robot = np.concatenate([np.concatenate(cells[:5], 1), np.concatenate(cells[5:], 1)], 0)
        rows = [bytes8(scene[name]), bytes8(mirror[name][::-1]), robot]
        wide = max(r.shape[1] for r in rows)
        save(name, np.concatenate([np.pad(r, ((0, 0), (0, wide - r.shape[1]), (0, 0))) for r in rows], 0))
    top = 40 - load("top")["Depth"][..., 0]
    save("roof", np.repeat(np.clip(top / 8, 0, 1)[..., None], 3, -1))
    info = json.loads((OUT / "info.json").read_text())
    info.update(near=NEAR, far=FAR)
    (WEB / "info.json").write_text(json.dumps(info))
    print({f.stem: f.stat().st_size // 1024 for f in WEB.glob("*.webp")}, sum(f.stat().st_size for f in WEB.glob("*.webp")) // 1024, "KB")


main()
