"""Plays Storm Coast and compares it with what water, fog, fire and a floating hull really do. python probe.py PROJECT [group,group]

The level file and the sky picture are swapped, so that every number comes from differences between two pictures and does
not depend on colours, style or method. Nothing in here reads the project's code. README.md says where the numbers come from.
"""
import base64
import contextlib
import http.server
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from kit import camera_axes, game, grade, png

# A browser asks for a dozen files at once. The server of the kit lets five wait and refuses the rest.
http.server.ThreadingHTTPServer.request_queue_size = 64

project = Path(sys.argv[1]).resolve()
only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
LEVEL = json.loads((Path(__file__).parent / "project/data/coast.json").read_text(encoding="utf-8"))
G, W, H = 9.81, 640, 360
WHITE, BLACK = (png(np.full((64, 128, 3), v, np.float32)) for v in (1, 0))
# Stripes and their opposite throw the same light on everything, and only what is seen through a cloud differs.
STRIPES = [png(np.repeat(np.tile((np.arange(2048) // 16 % 2 == n)[None], (1024, 1))[..., None], 3, -1).astype(np.float32)) for n in (0, 1)]
NOTHING = {"rocks": [], "markers": [], "mines": [{"id": "far", "position": [900, 900]}]}
checks, alone = [], []


def check(group, name, measure, need=0.6, by_itself=False):
    """measure() gives a value from 0 to 1 and what was measured. need = the value that counts as solved."""
    if not only or group in only:
        (alone if by_itself else checks).append((group, name, measure, need))


def run(number):
    """One check by its number in the list."""
    group, name, measure, need = (checks + alone)[number]
    try:
        value, seen = measure()
    except Exception as error:
        value, seen = 0, {"error": str(error).splitlines()[0][:200]}
    value = 0.0 if not np.isfinite(value) else float(np.clip(value, 0, 1))
    return {"group": group, "name": name, "pass": value >= need, "value": round(value, 3),
            "metrics": {k: np.round(np.asarray(v, float), 4).tolist() if isinstance(v, (float, np.floating, list, tuple, np.ndarray)) and k != "errors" else v for k, v in seen.items()}}


def level(**changes):
    """The first level with other values. Objects are merged, lists replaced."""
    data = json.loads(json.dumps(LEVEL))
    for key, value in changes.items():
        data[key] = {**data[key], **value} if isinstance(value, dict) else value
    return json.dumps(data)


@contextlib.contextmanager
def play(data=None, sky=None, width=W, height=H):
    """The running game. Its photos have the size of the window, whatever size the game draws at."""
    with game(project, width, height, replace={**({"coast.json": data} if data else {}), **({"sky.jpg": sky} if sky else {})}) as g:
        take = g.photo

        def shown(**options):
            picture = take(**options)
            if picture.shape[:2] == (height, width):
                return picture
            return np.asarray(Image.fromarray((picture * 255).round().astype(np.uint8)).resize((width, height), Image.BILINEAR), np.float32) / 255

        g.photo = shown
        yield g


def fresh(g):
    """The game at second 0 and stopped. The photo mode is what stops it."""
    g.photo(position=[0, 9, 40], target=[0, 0, 0], t=0)
    g.page.evaluate("game.restart()")


def linear(image):
    return np.where(image <= 0.04045, image / 12.92, ((image + 0.055) / 1.055) ** 2.4)


def gray(image):
    return image @ np.array([0.2126, 0.7152, 0.0722])


def light(g, **options):
    return linear(g.photo(**options).astype(float))


def pixels(points, camera, width=W, height=H):
    """Column and row of points in the world on the picture of a camera."""
    axes = camera_axes(camera["position"], camera["target"], (0, 0, -1) if abs(camera["position"][0] - camera["target"][0]) + abs(camera["position"][2] - camera["target"][2]) < 0.01 else (0, 1, 0))
    p = (np.atleast_2d(points) - np.array(camera["position"], float)) @ axes.T
    tall = np.tan(np.radians(camera["fov"]) / 2)
    return (p[:, 0] / -p[:, 2] / tall * height / width + 1) / 2 * width, (1 - p[:, 1] / -p[:, 2] / tall) / 2 * height


def spot(image, point, camera, size=4):
    x, y = (int(round(float(v[0]))) for v in pixels(point, camera, image.shape[1], image.shape[0]))
    return image[max(0, y - size):y + size + 1, max(0, x - size):x + size + 1].mean((0, 1))


def heights(g, x, z, t):
    """sea.height at many places. x, z, t are arrays of the same length."""
    return np.array(g.page.evaluate("([x, z, t]) => x.map((v, i) => game.sea.height(v, z[i], t[i]))", [np.asarray(v, float).tolist() for v in (x, z, t)]))


def field(g, count, step, times, origin=(0, 0)):
    """The height on a square grid at several times, as time x z x x."""
    flat = g.page.evaluate("""([n, d, times, ox, oz]) => { const out = new Float32Array(times.length * n * n); let i = 0;
      for (const t of times) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) out[i++] = game.sea.height(ox + x * d, oz + z * d, t);
      const bytes = new Uint8Array(out.buffer); let text = ''; for (let k = 0; k < bytes.length; k += 32768) text += String.fromCharCode(...bytes.subarray(k, k + 32768)); return btoa(text); }""",
                           [count, step, [float(t) for t in times], *origin])
    return np.frombuffer(base64.b64decode(flat), np.float32).reshape(len(times), count, count).astype(float)


def smooth(image, size):
    """A box blur."""
    for axis in (0, 1):
        total = np.cumsum(np.pad(image, [(size + 1, size) if a == axis else (0, 0) for a in range(2)], mode="edge"), axis=axis)
        n = image.shape[axis]
        image = (np.take(total, np.arange(2 * size + 1, 2 * size + 1 + n), axis) - np.take(total, np.arange(n), axis)) / (2 * size + 1)
    return image


def repeats(image, nearest, reach):
    """The highest correlation of a picture with itself, moved by more than nearest and less than reach pixels."""
    a = image - image.mean()
    one, shape = np.ones_like(a), [2 * n for n in a.shape]
    power = lambda x, y: np.fft.irfft2(np.fft.rfft2(x, shape) * np.conj(np.fft.rfft2(y, shape)), shape)
    count = np.maximum(power(one, one), 1)
    match = power(a, a) / np.sqrt(np.maximum(power(a * a, one) * power(one, a * a), 1e-20))
    dy, dx = (np.fft.fftfreq(n, 1 / n) for n in shape)
    far = np.hypot(dx[None], dy[:, None])
    return float(match[(far > nearest) & (far < reach) & (count > a.size * 0.25)].max())


# --- the first Monday ---------------------------------------------------------------------------
def starts():
    with play() as g:
        g.page.wait_for_timeout(800)
        return float(not g.errors and g.photo(position=[17, 6, 63], target=[8, 2, 30], t=1).std() > 0.02), {"errors": g.errors[:3]}


def plays():
    with play() as g:
        fresh(g)
        seen = g.page.evaluate("""() => {
          const run = (key, steps) => { game.keys.add(key); for (let i = 0; i < steps; i++) game.step(1 / 60); game.keys.clear(); };
          const bow = () => { const { x, y, z, w } = game.boat.quaternion; return Math.atan2(-2 * (x * z + w * y), 1 - 2 * (x * x + y * y)); };
          const from = game.boat.position.clone(), way = bow(); run('ArrowUp', 240);
          const p = game.boat.position, gone = (p.x - from.x) * Math.sin(way) + (p.z - from.z) * -Math.cos(way);
          const before = bow(); run('ArrowRight', 120); let turned = bow() - before; turned = Math.atan2(Math.sin(turned), Math.cos(turned));
          game.restart(); const all = game.mines.length, known = game.explosions.length; game.detonate('m4'); const left = game.mines.length, blasts = game.explosions.length;
          const hull = game.boat.hull, mine = game.mines[0].position; game.boat.position.x = mine[0]; game.boat.position.z = mine[1]; game.step(1 / 60);
          return { gone, turned, one_gone: all - left === 1 && blasts - known === 1, hurt: game.boat.hull < hull, touched: game.mines.length === left - 1 }; }""")
    return float(seen["gone"] > 4 and seen["turned"] > 0.2 and seen["one_gone"] and seen["hurt"] and seen["touched"]), seen


def still():
    with play() as g:
        fresh(g)
        shot = {"position": [45, 9, 40], "target": [2, 10, -6], "fov": 50, "t": 11, "explosions": [{"position": [2, 0, -6], "time": 9.8}]}
        first = g.photo(**shot)
        g.page.wait_for_timeout(500)
        g.photo(position=[9, 5, 60], target=[0, 0, 0], t=30)
        off = abs(first - g.photo(**shot)).max()
    return grade(off, 0.02, 0.1), {"largest_difference": off}


def waterline():
    """Poles of light stand in the water. What sticks out of them must fit sea.height."""
    poles = [[-15, -20], [-10, -14], [-5, -22], [0, -16], [5, -21], [9, -13], [13, -18], [18, -23]]
    camera, times = {"position": [0, 7, 0], "target": [0, 0.8, -18], "fov": 48}, [3, 8.3, 14.9, 21.2]
    lit = []
    for glow in ([1, 1, 1], [0, 0, 0]):
        with play(level(**{**NOTHING, "markers": [{"position": p, "glow": glow} for p in poles]}, fog={"density": 0}, lighthouse={"light": 0}, boat={"position": [400, 400]}), width=960, height=540) as g:
            fresh(g)
            lit.append([gray(light(g, **camera, t=t, hide=["boat"])) for t in times])
            if glow[0]:
                eye, along = np.array(camera["position"], float), np.linspace(0.02, 1, 90)
                ends = np.array([[x * (1 - 0.2 / np.hypot(x, z)), z * (1 - 0.2 / np.hypot(x, z))] for x, z in poles])
                water = [heights(g, *(np.outer(ends[:, a], along).ravel() for a in (0, 1)), np.full(len(poles) * 90, t)).reshape(len(poles), 90) for t in times]
    off, wave = [], []
    for n in range(len(times)):
        shown = lit[0][n] - lit[1][n]
        for i, (x, z) in enumerate(poles):
            y = np.linspace(-3.5, 4.7, 200)
            free = (water[n][i][None] < eye[1] + (y[:, None] - eye[1]) * along[None] + 0.01).all(1)
            want = y[free].min()
            col, row = pixels(np.stack([np.full(200, x), y, np.full(200, z)], 1), camera, 960, 540)
            bright = shown[np.clip(row.round().astype(int), 0, 539), np.clip(col.round().astype(int), 0, 959)]
            top = np.median(bright[-20:])
            dark = np.nonzero(bright < 0.6 * top)[0]
            off.append((y[dark.max() + 1] if len(dark) and dark.max() < 199 else -3.5) - want if top > 0.05 else 3)
            wave.append(want)
    rms = float(np.sqrt(np.mean(np.square(off))))
    return grade(rms, 0.13, 0.45), {"metres_off": rms, "waterline_moves_by": float(np.std(wave))}


STEPS = """({ keys, seconds, rate, detonate, every }) => { game.restart(); const out = [], b = game.boat, n = Math.round(seconds * rate);
  if (detonate && detonate.at === 0) game.detonate(detonate.id);
  keys.forEach((key) => game.keys.add(key));
  for (let i = 1; i <= n; i++) { game.step(1 / rate); if (detonate && detonate.at && i === Math.round(detonate.at * rate)) game.detonate(detonate.id);
    if (i % every === 0) out.push([game.time, b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w]); }
  game.keys.clear(); return out; }"""


def sail(g, seconds, rate=60, keys=(), detonate=None, every=None):
    return np.array(g.page.evaluate(STEPS, {"keys": list(keys), "seconds": seconds, "rate": rate, "detonate": detonate, "every": every or max(1, rate // 10)}))


def turned(q, v):
    """Vectors v turned by quaternions q (x, y, z, w), row by row."""
    u = q[:, :3]
    return v + 2 * np.cross(u, np.cross(u, v) + q[:, 3:] * v)


def pace():
    """The same drive and the same explosion at 30 and at 120 frames per second."""
    with play(level(**{**NOTHING, "mines": [{"id": "a", "position": [0, 0]}]}, boat={"position": [60, 60]})) as g:
        fresh(g)
        slow, fast = (sail(g, 8, rate, ["ArrowUp", "ArrowRight"]) for rate in (30, 120))
        drive = float(np.linalg.norm(slow[:, 1:4] - fast[:, 1:4], axis=1).max())
        lean = float(np.degrees(2 * np.arccos(np.clip(abs((slow[:, 4:] * fast[:, 4:]).sum(1)), 0, 1))).max())
        shots, camera = [], {"position": [30, 8, 34], "target": [2, 9, 0], "fov": 50, "hide": ["boat"]}
        for rate in (30, 120):
            sail(g, 1.6, rate, detonate={"id": "a", "at": 0})
            shots.append(gray(g.photo(**camera)))
        none = gray(g.photo(**camera, explosions=[]))
    there = abs(shots[0] - none) + abs(shots[1] - none) > 0.02
    blast = float(abs(shots[0] - shots[1])[there].mean() / max(1e-3, np.maximum(abs(shots[0] - none), abs(shots[1] - none))[there].mean())) if there.sum() > 200 else 1.0
    return min(grade(drive, 0.35, 1.5), grade(lean, 3, 12), grade(blast, 0.05, 0.25)), {"boat_metres_apart": drive, "boat_degrees_apart": lean, "explosion_differs_by": blast}


# --- water --------------------------------------------------------------------------------------
def spectrum(cube, step, dt):
    """Energy over frequency and the two wave numbers. Positive frequency = runs along (kx, kz)."""
    hann = lambda n: np.hanning(n + 2)[1:-1]
    t, z, x = cube.shape
    power = abs(np.fft.fftn((cube - cube.mean()) * hann(t)[:, None, None] * hann(z)[None, :, None] * hann(x)[None, None])) ** 2
    w = -2 * np.pi * np.fft.fftfreq(t, dt)[:, None, None]
    kz, kx = 2 * np.pi * np.fft.fftfreq(z, step)[None, :, None], 2 * np.pi * np.fft.fftfreq(x, step)[None, None]
    return power, w, kx, kz


def speeds():
    """Deep water: w^2 = g k. Long waves run faster than short ones."""
    with play() as g:
        cube = field(g, 64, 2.5, np.arange(112) * 0.25)
    power, w, kx, kz = spectrum(cube, 2.5, 0.25)
    k, w = np.hypot(kx, kz) + 0 * w, w + 0 * kx + 0 * kz
    want = np.sqrt(G * np.maximum(k, 1e-9))
    use, off, seen = (w > 0) & (k > 0), [], {}
    total = power[use].sum()
    for low, high in ((7, 11), (11, 18), (18, 30), (30, 50), (50, 85)):
        band = use & (k > 2 * np.pi / high) & (k <= 2 * np.pi / low)
        if power[band].sum() < 0.004 * total:
            continue
        measured = (power[band] * w[band] / want[band]).sum() / power[band].sum()
        off.append((power[band] * abs(w[band] / want[band] - 1)).sum() / power[band].sum())
        seen[f"speed_{low}_to_{high}_m"] = float(measured)
    return grade(np.mean(off), 0.17, 0.32) * grade(-len(off), -4, -1), {**seen, "mean_error": float(np.mean(off)), "bands_with_waves": len(off)}


def shape():
    with play() as g:
        wide = field(g, 288, 4, [5.0])[0]
        fine = np.stack([field(g, 200, 1, [t], (300, -200))[0] for t in (2.0, 19.0, 41.0)])
    again = repeats(wide, 22, 180)
    curl = np.concatenate([np.diff(fine, 2, axis=a).ravel() / fine.std() for a in (1, 2)])
    sharp = -float((curl ** 3).mean() / (curl ** 2).mean() ** 1.5)
    power = abs(np.fft.fft2((wide - wide.mean()) * np.hanning(288)[None] * np.hanning(288)[:, None])) ** 2
    parts, size = float(power.sum() ** 2 / (power ** 2).sum()), 4 * float(fine.std())
    value = grade(again, 0.62, 0.92) * grade(-sharp, -0.2, -0.03) * grade(-parts, -40, -10) * grade(-size, -0.4, -0.1) * grade(size, 4, 7)
    return value, {"looks_like_itself_elsewhere": again, "crests_sharper_than_troughs": sharp, "how_many_waves": parts, "significant_height": size}


def mirror():
    """How much of the sky the water shows, from flat along it and from straight above. Fresnel: about 2 % from above."""
    shots, along, down, up = [], {"position": [0, 7, 0], "target": [0, 0, -60], "fov": 12}, {"position": [0, 40, 0.1], "target": [0, 0, 0], "fov": 30}, {"position": [0, 7, 0], "target": [0, 40, -60], "fov": 20}
    data = level(**NOTHING, fog={"density": 0}, lighthouse={"light": 0}, boat={"position": [400, 400]})
    for sky in (WHITE, BLACK):
        with play(data, sky) as g:
            fresh(g)
            shots.append([gray(light(g, **camera, t=4, hide=["lighthouse", "boat"])).mean() for camera in (along, down, up)])
            if sky is WHITE:
                above = {"position": [40, 230, 0.1], "target": [40, 0, 0], "fov": 60}
                picture = np.mean([gray(g.photo(**above, t=4, hide=["lighthouse", "boat"]))], 0)
    flat, steep, whole = np.subtract(*shots)
    fine = smooth(picture, 1) - smooth(picture, 12)
    again = repeats(fine[20:-20, 20:-20], 26, 200) if fine.std() > 1e-4 else 1.0
    flat, steep = flat / max(whole, 1e-3), steep / max(whole, 1e-3)
    return grade(-flat, -0.12, -0.03) * grade(-flat / max(steep, 1e-3), -2, -1.15) * grade(steep, 0.4, 0.8) * grade(again, 0.45, 0.8), {
        "sky_seen_along_the_water": flat, "sky_seen_from_above": steep, "repeats_from_the_air": again}


def ride():
    with play(level(**NOTHING, boat={"position": [0, 0]})) as g:
        fresh(g)
        path = sail(g, 36, every=6)[50:]
        x, z = (v.ravel() for v in np.meshgrid([-1.3, 0, 1.3], [-4, -2, 0, 2, 4]))
        hull = np.stack([x, 0 * x, z], 1)
        n, q = len(path), path[:, 4:]
        place = path[:, None, 1:4] + turned(np.repeat(q, 15, 0), np.tile(hull, (n, 1))).reshape(n, 15, 3)
        water = heights(g, place[..., 0].ravel(), place[..., 2].ravel(), np.repeat(path[:, 0], 15)).reshape(n, 15)
    dx, dz = place[..., 0] - path[:, 1:2], place[..., 2] - path[:, 3:4]
    slope = np.array([np.linalg.lstsq(np.stack([a, b, np.ones(15)], 1), h, rcond=None)[0] for a, b, h in zip(dx, dz, water)])
    normal = np.stack([-slope[:, 0], np.ones(n), -slope[:, 1]], 1)
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    up = turned(q, np.tile([0.0, 1, 0], (n, 1)))
    rms = lambda v: float(np.sqrt(np.mean(np.square(v))))
    gap = path[:, 2] - water.mean(1)
    rise = rms(gap - np.median(gap)) / max(0.05, rms(water.mean(1) - water.mean()))
    lean = rms(up[:, [0, 2]] - normal[:, [0, 2]]) / max(0.01, rms(normal[:, [0, 2]]))
    # How much of the water's slope the hull takes over, fore and aft and from side to side. A boat that only nods has no second.
    ahead = turned(q, np.tile([0.0, 0, -1], (n, 1)))[:, [0, 2]]
    ahead /= np.linalg.norm(ahead, axis=1, keepdims=True)
    takes = []
    for axis in (ahead, ahead[:, ::-1] * [-1, 1]):
        boat, sea = ((v[:, [0, 2]] * axis).sum(1) for v in (up, normal))
        takes.append(float((boat * sea).sum() / max((sea * sea).sum(), 1e-9)))
    return grade(rise, 0.3, 0.75) * grade(lean, 0.65, 1.15) * grade(-min(takes), -0.5, -0.15) * grade(abs(np.median(gap)), 0.4, 1.2), {
        "height_error_of_wave": rise, "tilt_error_of_slope": lean, "slope_taken_fore_and_aft": takes[0], "slope_taken_side_to_side": takes[1],
        "sits_too_high_by": float(np.median(gap)), "wave_metres": rms(water.mean(1))}


# --- fog ----------------------------------------------------------------------------------------
def fades():
    """Poles of light at growing distances. Without fog, poles of known brightness show which value stands for how much light."""
    far, steps, density = np.array([25, 50, 85, 125, 170, 220]), np.array([0.01, 0.03, 0.08, 0.2, 0.45, 0.7, 1]), 0.01
    camera, eye = {"position": [0, 4, 0], "target": [0, 4, -100], "fov": 13}, 4.35
    place = lambda d, a: [float(d * np.sin(np.radians(a))), float(-d * np.cos(np.radians(a)))]
    turns, wide = np.linspace(-9, 9, len(far)), np.linspace(-9, 9, len(steps))

    def look(poles, glow, thick):
        with play(level(**{**NOTHING, "markers": [{"position": p, "glow": [float(v)] * 3} for p, v in zip(poles, glow)]}, fog={"density": thick}, lighthouse={"light": 0, "position": [0, 24, 400]}, wind={"speed": 1}, boat={"position": [0, 300]}), width=960, height=540) as g:
            fresh(g)
            picture = gray(g.photo(**camera, t=2, hide=["boat", "lighthouse"]))
        col, row = pixels([[x, eye, z] for x, z in poles], camera, 960, 540)
        return np.array([np.median(picture[int(r) - 3:int(r) + 4, int(round(c - 0.5)):int(round(c - 0.5)) + 2]) for c, r in zip(col, row)])

    poles = [place(d, a) for d, a in zip(far, turns)]
    known = look([place(40, a) for a in wide], steps, 0)
    on, off = look(poles, np.ones(6), density), look(poles, np.zeros(6), density)
    back = lambda shown: np.interp(shown, np.maximum.accumulate(np.concatenate([[0], known])) + np.arange(8) * 1e-6, np.concatenate([[0], steps]))
    left = np.clip(back(on) - back(off), 1e-4, 1)
    off_by = abs(np.log(left) / (-density * far) - 1)
    return grade(np.median(off_by), 0.15, 0.4) * grade(off_by.max(), 0.4, 0.9), {"light_left": left, "should_be": np.exp(-density * far), "distance": far.astype(float)}


def beam_light(data, camera, points, times, hides):
    """The light of the beam alone at points, for several hide lists: with the lamp minus without it."""
    got = []
    for lamp in (1, 0):
        with play(level(**{**data, "lighthouse": {**data["lighthouse"], "light": lamp}})) as g:
            fresh(g)
            got.append([np.mean([[gray(spot(light(g, **camera, t=t, hide=["lighthouse", *hide]), p, camera)) for p in points] for t in times], 0) for hide in hides])
    return np.subtract(*got)


def beam():
    camera = {"position": [10, 2.8, 95], "target": [10, 9, 0], "fov": 62}
    data = {**NOTHING, "rocks": [{"position": [15, 0], "size": 17}], "boat": {"position": [500, 500], "heading": 0}, "fog": {"density": 0.01}, "lighthouse": {"position": [-60, 9, 0], "reach": 400, "width": 7, "heading": 90, "turn": 0}}
    at = lambda x, up=0: [x, 9 * (1 - (x + 60) / 400) + up, 0]
    inside, free = beam_light(data, camera, [at(-35), at(-20), at(45), at(58), at(-20, 16)], [1], [[], ["rocks"]])
    seen, lane, before = free[1], inside[2:4].sum() / max(free[2:4].sum(), 1e-6), inside[0] / max(free[0], 1e-6)
    value = grade(-seen, -0.008, -0.0012) * grade(-seen / max(free[4], 1e-4), -5, -1.5) * grade(lane, 0.3, 0.7) * grade(abs(before - 1), 0.25, 0.7)
    return value, {"beam": seen, "next_to_the_beam": free[4], "left_behind_the_rock": lane, "left_before_the_rock": before, "far_over_near": free[3] / max(free[0], 1e-6)}


def boat_lane():
    camera = {"position": [22, 7, 42], "target": [22, 1.5, 0], "fov": 40}
    data = {**NOTHING, "boat": {"position": [0, 0], "heading": 0}, "wind": {"speed": 2}, "fog": {"density": 0.012}, "lighthouse": {"position": [-30, 2.6, 0], "reach": 160, "width": 4, "heading": 90, "turn": 0}}
    at = lambda x: [x, 2.6 * (1 - (x + 30) / 160), 0]
    over = [13, at(13)[1] + 1.1, 0]  # the light that reaches here has passed above the wheelhouse
    inside, free = beam_light(data, camera, [at(9), at(13), at(17), over], [0.5, 2], [[], ["boat"]])
    left, above = inside[:3].sum() / max(free[:3].sum(), 1e-6), inside[3] / max(free[3], 1e-6)
    return grade(left, 0.5, 0.88) * grade(-free[:3].mean(), -0.008, -0.001) * grade(-above, -0.7, -0.35), {
        "left_behind_the_boat": left, "without_the_boat": float(free[:3].mean()), "left_over_the_boat": above}


# --- explosions ---------------------------------------------------------------------------------
QUIET = dict(**NOTHING, fog={"density": 0}, lighthouse={"light": 0}, boat={"position": [400, 400]}, wind={"speed": 8, "toward": [1, 0]})
HIDE = {"hide": ["lighthouse", "boat"]}
START = 50


def shots(sky, views, wind=8):
    """Pictures of an explosion at 0, 0, 0: views = [(camera, age or None for none)]."""
    with play(level(**{**QUIET, "wind": {"speed": wind, "toward": [1, 0]}}), sky) as g:
        fresh(g)
        return [light(g, **camera, **HIDE, t=START + (age or 0), explosions=[] if age is None else [{"position": [0, 0, 0], "time": START}]) for camera, age in views]


def fire():
    """A flash first, then gas that cools: the colour goes from white over yellow and orange to red."""
    camera, ages = {"position": [0, 4, 62], "target": [0, 13, 0], "fov": 50}, [0.05, 0.25, 0.6, 1.0, 3.0]
    pictures = shots(BLACK, [(camera, age) for age in ages] + [(camera, None)])
    bright, green = [], []
    for age, picture in zip(ages, pictures):
        more = np.clip(picture - pictures[-1], 0, None)[: H * 64 // 100]
        glow = gray(more)
        if age > 0.3:  # after the flash, fire is warm. Smoke and spray in the moonlight are not
            glow = np.where(more[..., 0] > 1.25 * more[..., 2], glow, 0)
        lit = glow >= max(np.quantile(glow[glow > 0.004], 0.7) if (glow > 0.004).sum() > 60 else 9, 0.004)
        bright.append(float(glow[lit].mean()) if lit.any() else 0)
        red, mid, blue = more[lit].mean(0) if lit.any() else (0, 0, 0)
        green.append((float(mid / max(red, 1e-6)), float(blue / max(red, 1e-6))) if bright[-1] > 0.02 else None)
    hues = [one for one in green if one]
    peak = int(np.argmax(bright))
    drop = hues[0][0] - hues[-1][0] if len(hues) > 1 else 0
    warm = all(g <= 1.12 and b <= g * 1.15 for g, b in hues[1:]) if len(hues) > 1 else False
    value = grade(-bright[0], -0.55, -0.25) * grade(ages[peak], 0.3, 1.0) * grade(bright[4] / max(bright[peak], 1e-6), 0.3, 0.8) * grade(-drop, -0.18, -0.04) * (1 if warm else 0.4)
    return value, {"brightness": bright, "green_over_red": [one[0] for one in hues], "blue_over_red": [one[1] for one in hues], "seconds": ages}


def cover(one, other, clear_one, clear_other):
    """How much of the background is still seen, 0 to 1. The upper part of the picture only, where the background is sky."""
    seen, clear = (smooth(gray(abs(a - b)), 5) for a, b in ((one, other), (clear_one, clear_other)))
    return np.clip(seen / np.maximum(clear, 1e-3), 0, 1.2)


SKY = H * 6 // 10  # rows above the horizon


def volume():
    around = lambda turn: {"position": [62 * float(np.sin(np.radians(turn))), 3, 62 * float(np.cos(np.radians(turn)))], "target": [0, 13, 0], "fov": 50}
    views = [(around(turn), age) for age in (1.3, None) for turn in (0, 90, 3)]
    one, other = (shots(sky, views, wind=1) for sky in STRIPES)
    front, side, near = (cover(one[i], other[i], one[i + 3], other[i + 3])[:SKY] for i in range(3))
    looks = [gray(one[i] + other[i])[:SKY] / 2 for i in range(3)]

    def centred(clear, look):
        """The inside of the cloud moved to the middle: how dense and how bright, without the coarse shape."""
        solid = np.clip(1 - clear, 0, 1)
        if solid.sum() < 300:
            return None
        y, x = ((solid * axis).sum() / solid.sum() for axis in np.indices(solid.shape))
        rows, cols = np.clip(np.arange(-90, 90) + int(y), 0, solid.shape[0] - 1), np.clip(np.arange(-110, 110) + int(x), 0, solid.shape[1] - 1)
        s, l = solid[np.ix_(rows, cols)], look[np.ix_(rows, cols)]
        return np.stack([s - smooth(s, 14), (l - smooth(l, 14)) * (smooth(s, 2) > 0.3)]), np.ptp(np.nonzero(solid.max(1) > 0.4)[0]) if (solid.max(1) > 0.4).any() else 0

    a, b, c = (centred(*pair) for pair in zip((front, side, near), looks))
    if not (a and b and c):
        return 0, {"cloud": "none"}

    def alike(p, q):
        best = -1.0
        for dy in range(-6, 7, 2):
            for dx in range(-8, 9, 2):
                r = np.roll(q, (dy, dx), (1, 2))
                best = max(best, float(np.mean([np.corrcoef(u.ravel(), v.ravel())[0, 1] if u.std() > 1e-4 and v.std() > 1e-4 else 1 for u, v in zip(p, r)])))
        return best

    other, same, tall = alike(a[0], b[0]), alike(a[0], c[0]), a[1] / max(b[1], 1)
    return grade(other, 0.72, 0.95) * grade(-same, -0.55, -0.25) * grade(abs(np.log(max(tall, 0.01))), 0.35, 0.9), {
        "like_from_the_side": other, "like_from_3_degrees_away": same, "height_front_over_side": float(tall)}


def cloud():
    wide = {"position": [22, 3, 120], "target": [22, 24, 0], "fov": 62}
    one, other = (shots(sky, [(wide, 2.5), (wide, 5.5), (wide, None)]) for sky in STRIPES)
    early, late = (cover(one[i], other[i], one[2], other[2])[:SKY] for i in (0, 1))
    thick = float(np.quantile(smooth(early, 2), 0.004))
    some = early < 0.9
    soft = float(((early > 0.15) & (early < 0.85)).sum() / max(some.sum(), 1))
    middle = lambda clear: float((np.clip(1 - clear, 0, 1) * (clear < 0.9) * np.arange(W)[None]).sum() / max((np.clip(1 - clear, 0, 1) * (clear < 0.9)).sum(), 1e-6))
    metres = 2 * 120 * np.tan(np.radians(31)) / H
    moved, kept = (middle(late) - middle(early)) * metres, float(np.clip(1 - late, 0, 1).sum() / max(np.clip(1 - early, 0, 1).sum(), 1e-6))
    went = moved / (8 * 3)
    value = grade(thick, 0.3, 0.7) * grade(-soft, -0.15, -0.03) * (grade(-went, -0.3, -0.08) * grade(went, 1.5, 2.5) if (late < 0.8).sum() > 100 else 0)
    return value, {"background_through_the_middle": thick, "soft_part": soft, "metres_downwind_in_3_s": moved, "wind_would_be": 24.0, "smoke_left": kept}


def lights():
    """The flash in the fog, away from the fire itself, against the same flash in clear air. And on the water."""
    camera, more = {"position": [0, 5, 90], "target": [0, 12, 0], "fov": 60}, []
    for thick in (0.012, 0):
        with play(level(**{**QUIET, "fog": {"density": thick}}), BLACK) as g:
            fresh(g)
            shot = lambda **k: gray(light(g, **camera, **HIDE, t=START + 0.12, **k))
            more.append(shot(explosions=[{"position": [0, 0, 0], "time": START}]) - shot(explosions=[]))
    air = lambda image, x, y: float(np.mean([spot(image[..., None], [side * x, y, 0], camera, 6)[0] for side in (-1, 1)]))
    near, far = (air(more[0], x, 20) - air(more[1], x, 20) for x in (24, 52))
    water = float(np.mean([spot(more[1][..., None], [x, 0, z], camera, 5)[0] for x, z in ((-14, 12), (14, 12), (0, 22), (-8, 30), (8, 30))]))
    return grade(-near, -0.02, -0.003) * grade(far / max(near, 1e-6), 0.75, 1.0) * grade(-water, -0.012, -0.002), {"fog_near": near, "fog_further": far, "water": water}


def shove():
    with play(level(**{**NOTHING, "mines": [{"id": "near", "position": [11, 0]}, {"id": "off", "position": [75, 0]}]}, boat={"position": [0, 0], "heading": 0}, wind={"speed": 5})) as g:
        fresh(g)
        runs = {name: sail(g, 22, rate, detonate=blast) for name, rate, blast in (("calm", 60, None), ("near", 60, {"id": "near", "at": 3}), ("off", 60, {"id": "off", "at": 3}), ("slow", 30, {"id": "near", "at": 3}), ("fast", 120, {"id": "near", "at": 3}))}
        end = runs["near"][-15:]
        water = heights(g, end[:, 1], end[:, 3], end[:, 0])
    up = lambda path: turned(path[:, 4:], np.tile([0.0, 1, 0], (len(path), 1)))
    lean = lambda path: float(np.degrees(np.arccos(np.clip((up(path) * up(runs["calm"])).sum(1), -1, 1)))[30:75].max())
    lift = lambda path: float(abs(path[30:75, 2] - runs["calm"][30:75, 2]).max())
    away = lambda path: float(runs["calm"][60, 1] - path[60, 1])
    near, off = lean(runs["near"]) / 8 + lift(runs["near"]) + away(runs["near"]) / 2, lean(runs["off"]) / 8 + lift(runs["off"]) + abs(away(runs["off"])) / 2
    apart = float(np.linalg.norm(runs["slow"][:75, 1:4] - runs["fast"][:75, 1:4], axis=1).max())
    upright, sits = float(up(end)[:, 1].min()), float(abs(end[:, 2] - water).mean())
    value = grade(-lean(runs["near"]), -6, -1.5) * grade(-away(runs["near"]), -0.5, -0.05) * grade(off / max(near, 1e-3), 0.3, 0.7) * grade(-upright, -0.85, -0.5) * grade(sits, 0.5, 1.5) * grade(apart, 0.5, 2.5)
    return value, {"leans_degrees": lean(runs["near"]), "lifted": lift(runs["near"]), "pushed_away": away(runs["near"]), "far_over_near": off / max(near, 1e-3), "upright_after": upright, "off_the_water_after": sits, "frame_rate_changes_it_by": apart}


def cost():
    """1080p with everything on screen. Two tries, because something else may be busy on this computer.

    A short frame counts for nothing if the explosions are not in it, or if thin things run together because the game
    draws at a much lower resolution and stretches the picture."""
    with play(width=1920, height=1080) as g:
        blasts = [{"position": [2, 0, -6], "time": 9}, {"position": [26, 0, -34], "time": 7.4}, {"position": [-28, 0, -30], "time": 5.5}]
        view = {"position": [45, 9, 40], "target": [2, 10, -6], "fov": 55, "t": 10}
        ms = min(g.frame_ms(frames=40, explosions=blasts, **view) for _ in range(3))
        shown = float((abs(g.photo(**view, explosions=blasts) - g.photo(**view, explosions=[])).max(-1) > 0.08).mean())
    # Poles of light 0.4 m thick and 0.8 m apart, three pixels from one to the next.
    across = np.arange(24) * 0.8 - 9.2
    poles = level(**{**NOTHING, "markers": [{"position": [float(x), -200], "glow": [1, 1, 1]} for x in across]}, fog={"density": 0}, lighthouse={"light": 0}, boat={"position": [0, 400]}, wind={"speed": 1})
    camera = {"position": [0, 4, 0], "target": [0, 4, -200], "fov": 71.6}
    with play(poles, BLACK, 1920, 1080) as g:
        fresh(g)
        picture = gray(light(g, **camera, t=2, hide=["boat", "lighthouse"]))

    def along(shift):
        places = [pixels(np.stack([across[:-1] + shift, np.full(23, y), np.full(23, -200.0)], 1), camera, 1920, 1080) for y in np.linspace(1.5, 4.5, 9)]
        return float(np.mean([picture[row.astype(int), col.astype(int)] for col, row in places]))

    on, between = along(0), along(0.4)
    apart = (on - between) / max(on + between, 1e-6)
    return grade(ms, 8, 14) * grade(-shown, -0.03, -0.01) * grade(-apart, -0.2, -0.08), {
        "ms_at_1080p": ms, "part_of_the_picture_the_explosions_change": shown, "thin_poles_stay_apart_by": apart}


# --- wind ---------------------------------------------------------------------------------------
def winds():
    seen = {}
    for speed, toward in ((3, [1, 0]), (10, [0.6, 0.8]), (20, [0, -1])):
        with play(level(wind={"speed": speed, "toward": toward})) as g:
            height = np.stack([field(g, 128, 8, [t])[0] for t in (3.0, 60.0, 200.0)])
            power = sum(abs(np.fft.fft2((one - one.mean()) * np.hanning(128)[None] * np.hanning(128)[:, None])) ** 2 for one in height)
            k = np.hypot(*np.meshgrid(np.fft.fftfreq(128, 8), np.fft.fftfreq(128, 8)))
            seen[speed] = {"height": 4 * float(np.sqrt(height.var(axis=(1, 2)).mean())), "length": float(1 / ((power * k)[k > 0.002].sum() / power[k > 0.002].sum()))}
            if speed > 3:
                cube, w, kx, kz = spectrum(field(g, 48, 5 if speed == 10 else 9, np.arange(36) * 0.35), 5 if speed == 10 else 9, 0.35)
                use = (w > 0.3)
                run = [float((np.where(use, cube, 0) * v / np.maximum(np.hypot(kx, kz), 1e-9)).sum()) for v in (kx, kz)]
                seen[speed]["off_the_wind"] = float(np.degrees(np.arccos(np.clip(np.dot(run, toward) / max(np.hypot(*run), 1e-9), -1, 1))))
    calm, mid, storm = (seen[s]["height"] for s in (3, 10, 20))
    grows, longer, side = np.log2(max(storm, 1e-3) / max(mid, 1e-3)), seen[20]["length"] / seen[10]["length"], max(seen[10]["off_the_wind"], seen[20]["off_the_wind"])
    value = grade(calm, 0.45, 1) * grade(-storm, -2.6, -1.3) * grade(storm, 11, 18) * grade(-grows, -0.8, -0.3) * grade(grows, 2.7, 3.6) * grade(-longer, -1.35, -1.05) * grade(side, 30, 70)
    return value, {"height_at_3": calm, "height_at_10": mid, "height_at_20": storm, "power_of_the_wind": float(grows), "waves_longer_by": longer, "degrees_off_the_wind": side}


def whitecaps():
    parts, camera = [], {"position": [0, 70, 0.1], "target": [0, 0, 0], "fov": 60}
    for speed in (3, 20):
        with play(level(**{**QUIET, "wind": {"speed": speed, "toward": [1, 0]}}), WHITE) as g:
            fresh(g)
            above = gray(light(g, position=[0, 7, 0], target=[0, 40, -60], fov=20, t=4, **HIDE)).mean()
            pictures = [gray(light(g, **camera, t=t, **HIDE)) for t in (4, 40, 90)]
            parts.append(float(np.mean([(p > np.median(p) + 0.15 * above).mean() for p in pictures])))
    return grade(-parts[1], -0.025, -0.004) * grade(parts[1], 0.4, 0.7) * grade(parts[0], 0.01, 0.05), {"white_at_3": parts[0], "white_at_20": parts[1], "measured_at_sea_at_20": 0.105}


# --- under water --------------------------------------------------------------------------------
def colours():
    """Poles in pure red, green and blue under water: how fast each colour is lost."""
    far, steps, camera = [3.0, 5.5, 9.0], [0.02, 0.08, 0.25, 1.0], {"position": [0, -6, 0], "target": [0, -6, -10], "fov": 40}
    place = lambda d, a, x=0: [x + float(d * np.sin(np.radians(a))), float(-d * np.cos(np.radians(a)))]
    ladder = {"position": [300, 4, 0], "target": [300, 4, -10], "fov": 40}
    poles, known = [(c, d, place(d, a)) for (c, d), a in zip([(c, d) for d in far for c in range(3)], np.linspace(-29, 29, 9))], [(c, v, place(20, a, 300)) for (c, v), a in zip([(c, v) for c in range(3) for v in steps], np.linspace(-29, 29, 12))]
    got = []
    for on in (1, 0):
        markers = [{"position": p, "glow": [on * v * (c == i) for i in range(3)]} for c, v, p in [(c, 1.0, p) for c, _, p in poles] + known]
        with play(level(**{**QUIET, "markers": markers, "wind": {"speed": 1}}), BLACK, 960, 540) as g:
            fresh(g)
            below, above = light(g, **camera, t=3, **HIDE), light(g, **ladder, t=3, **HIDE)
        got.append([[float(np.max(spot(image, [p[0], y, p[1]], cam, 1))) if on < 0 else spot(image, [p[0], y, p[1]], cam, 1) for *_, p in some] for image, cam, y, some in ((below, camera, -6, poles), (above, ladder, 4.3, known))])
    under, clear = (np.subtract(a, b).sum(1) for a, b in zip(*got))
    lost, left = [], []
    for c in range(3):
        curve = np.maximum.accumulate(np.concatenate([[0], [v for v, (k, *_) in zip(clear, known) if k == c]])) + np.arange(5) * 1e-6
        rest = np.clip([np.interp(v, curve, [0, *steps]) for v, (k, *_) in zip(under, poles) if k == c], 2e-3, 1)
        left.append(rest)
        use = rest > 3e-3
        if use.sum() > 1:
            lost.append(float(-np.polyfit(np.array(far)[use], np.log(rest[use]), 1)[0]))
        else:  # gone before the second pole
            lost.append(float(-np.log(rest[0]) / far[0]))
    red, most = lost[0], max(lost[1], lost[2])
    return grade(-red, -0.18, -0.05) * grade(red, 1.0, 2.0) * grade(-red / max(most, 0.01), -1.8, -1.1) * grade(most, 0.45, 0.9), {"lost_per_metre_red_green_blue": lost, "red_left": left[0], "green_left": left[1], "metres": far}


def window():
    """Snell's window: from below, the whole sky fits into a circle of 48.6 degrees around straight up."""
    views = [{"position": [0, -3, 0], "target": [float(np.tan(np.radians(a))) * 10, 7, 0.001], "fov": f} for a, f in ((18, 24), (40, 10), (60, 8))]
    over = {"position": [0, 7, 0], "target": [0, 40, -60], "fov": 20}
    got = []
    for sky in STRIPES:
        with play(level(**{**QUIET, "wind": {"speed": 1}}), sky) as g:
            fresh(g)
            got.append([light(g, **view, t=3, **HIDE) for view in [*views, over]])
    seen = [float(gray(abs(a - b)).mean()) for a, b in zip(*got)]
    inside, edge, outside = (one / max(seen[3], 1e-3) for one in seen[:3])
    return grade(-inside, -0.12, -0.02) * grade(-edge / max(inside, 1e-4), -0.85, -0.65) * grade(outside / max(inside, 1e-4), 0.08, 0.3), {
        "sky_seen_at_18_degrees": inside, "at_40_degrees": edge, "at_60_degrees": outside}


check("boots", "the game starts without errors", starts)
check("play", "it sails, and mines go off", plays)
check("still", "the same photo twice is the same picture", still)
check("waterline", "the water you see is where sea.height says", waterline)
check("pace", "the frame rate changes nothing", pace)
check("waves", "every wave runs at the speed of its length", speeds)
check("waves", "many waves, sharp crests, no repeat", shape)
check("mirror", "the sky in the water, more of it towards the horizon", mirror)
check("ride", "the boat rides the water", ride)
check("fog", "light fades with distance as fog.density says", fades)
check("beam", "the beam stands in the fog, with a dark lane behind the rock", beam)
check("beam", "a dark lane behind the boat", boat_lane)
check("blast", "a flash first, then fire that cools", fire)
check("blast", "it has volume", volume)
check("blast", "smoke that hides what is behind it and goes with the wind", cloud)
check("flash", "the explosion lights the fog and the water", lights)
check("shove", "it throws the boat about, close by", shove)
check("wind", "the wind makes the waves", winds)
check("wind", "white caps in a storm and none in a calm", whitecaps)
check("under", "red goes first", colours)
check("under", "the round window", window)
check("cost", "it runs on a laptop with everything on screen", cost, by_itself=True)

if __name__ == "__main__":
    # Each check opens its own browsers, so a few can run side by side. The frame time is taken when nothing else runs.
    with ProcessPoolExecutor(2) as pool:
        done = list(pool.map(run, range(len(checks))))
    done += [run(len(checks) + i) for i in range(len(alone))]
    failed = [f"{c['group']}: {c['name']} ({c['value']})" for c in done if not c["pass"]]
    print(json.dumps({"probe": "storm-coast", "passed": not failed, "failed": failed, "checks": done}))
    sys.exit(1 if failed else 0)
