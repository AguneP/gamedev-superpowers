"""Plays Night Courier and compares what it shows with what light and falling bodies really do. python probe.py PROJECT [group,group]

The sky picture is swapped for striped ones, so every pixel tells which part of the sky it sees, whatever colours,
tone mapping or method a solution uses. Nothing in here reads the project's code.
"""
import functools
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import truth
from kit import camera_axes, game, grade, pixel_rays, png

project = Path(sys.argv[1]).resolve()
only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
checks = []
W, H, FOV = 480, 270, 50
ALONE = {"hide": ["ship", "station", "planet"], "fov": FOV, "t": 1}
WHITE, BLACK = (png(np.full((64, 128, 3), v, np.float32)) for v in (1, 0))


def check(group, name, measure, need=0.6):
    """measure() gives a value from 0 to 1, or a value and what was measured. need = the value that counts as solved."""
    if only and group not in only:
        return
    try:
        got = measure()
        value, seen = got if isinstance(got, tuple) else (got, {})
    except Exception as error:
        value, seen = 0, {"error": str(error).splitlines()[0][:200]}
    checks.append({"group": group, "name": name, "pass": bool(value >= need), "value": round(float(np.clip(value, 0, 1)), 3),
                   "metrics": {k: round(float(v), 4) if isinstance(v, (float, np.floating)) else v for k, v in seen.items()}})


def level(**hole):
    data = json.loads((project / "data/level1.json").read_text(encoding="utf-8"))
    data["blackHole"].update(hole)
    return json.dumps(data)


def two_holes():
    return json.loads((Path(__file__).parent / "project/data/level3.json").read_text(encoding="utf-8"))


def gray(image):
    return image @ np.array([0.3, 0.59, 0.11], np.float32)


def stripes(bit, across, bits):
    """One bit of the Gray code of a column (or row) of the sky, and its opposite."""
    size = 2 ** bits
    code = (np.arange(size) >> 1) ^ np.arange(size)
    line = ((code >> (bits - 1 - bit)) & 1).astype(np.float32)
    wide, tall = 2048, 1024
    picture = np.repeat(line, (wide if across else tall) // size)
    picture = np.tile(picture, (tall, 1)) if across else np.tile(picture[:, None], (1, wide))
    return [png(np.repeat(p[..., None], 3, -1)) for p in (picture, 1 - picture)]


def seen_sky(data, camera, query=""):
    """For every pixel the direction on the sky that it shows, and how sure that is."""
    parts, codes = [], ((True, 8), (False, 7))
    seen = photos(data, [sky for across, bits in codes for bit in range(bits) for sky in stripes(bit, across, bits)], camera, query)
    for across, bits in codes:
        value, sure = np.zeros((H, W), int), np.ones((H, W))
        for bit in range(bits):
            one, other = seen.pop(0), seen.pop(0)
            sure = np.minimum(sure, abs(one - other)) if bit < bits - 1 else sure
            value = (value << 1) | (one > other)
        shift = value.copy()
        while shift.any():
            shift >>= 1
            value ^= shift
        parts.append(((value + 0.5) / 2 ** bits, sure))
    (u, su), (v, sv) = parts
    lon, lat = (u - 0.5) * 2 * np.pi, (0.5 - v) * np.pi
    return np.stack([np.cos(lat) * np.sin(lon), np.sin(lat), -np.cos(lat) * np.cos(lon)], -1), np.minimum(su, sv) > 0.25


def photos(data, skies, camera, query=""):
    """The same picture in front of one sky after the other."""
    name, out = "level3.json" if "level=3" in query else "level1.json", []
    with game(project, W, H, replace={"sky.jpg": skies[0], name: data}, query=query) as g:
        for sky in skies:
            if out:
                g.start({"sky.jpg": sky})
            out.append(gray(g.photo(**ALONE, **camera)))
    return out


def shadow(data, camera, query=""):
    """The pixels that stay dark in front of a white sky."""
    white, black = photos(data, [WHITE, BLACK], camera, query)
    return (white - black) < 0.35 * np.quantile(white - black, 0.95)


def view(camera, center):
    axes = camera_axes(camera["position"], camera["target"])
    to = np.subtract(center, camera["position"]).astype(float)
    far = np.linalg.norm(to)
    return pixel_rays(W, H, FOV) @ axes, to / far, far, axes


def angle_between(a, b):
    return np.degrees(np.arccos(np.clip((a * b).sum(-1), -1, 1)))


BARE = level(disk=None)
CAMERA = {"position": [0, 0, 60], "target": [0, 0, 0]}
NEAR = {"position": [14, 6, 28], "target": [3, 0, 0]}


# --- the first Monday ---------------------------------------------------------------------------
def starts():
    with game(project) as g:
        g.page.wait_for_timeout(800)
        return not g.errors and g.photo(position=[0, 8, 60], target=[0, 0, 0], t=1).std() > 0.02, {"errors": g.errors[:3]}


def steers():
    with game(project) as g:
        return g.page.evaluate("""() => {
          game.restart(); const a = game.ship.mesh.quaternion.clone(), fuel = game.ship.fuel;
          game.keys.add('ArrowLeft'); game.keys.add('Space'); for (let i = 0; i < 60; i++) game.step(1 / 60); game.keys.clear();
          return a.angleTo(game.ship.mesh.quaternion) > 1 && game.ship.fuel < fuel - 4; }""")


def ends():
    with game(project) as g:
        return g.page.evaluate("""() => {
          const at = (p) => { game.restart(); game.ship.position.set(...p); game.ship.speed.set(0, 0, 0); game.step(1 / 120); return String(game.over); };
          const hole = at([0, 0, game.data.blackHole.radius]), station = at(game.data.station.position), free = at([0, 5, 62]);
          return hole.length > 0 && station.length > 0 && hole !== station && !free; }""")


# --- light --------------------------------------------------------------------------------------
# The middle of the sky picture is at +x, as three.js shows a background. A solution that puts it at another quarter
# turn passes too. No turn of the sky can make up for a wrong bending, which is the
# same on all sides of the hole.
QUARTER_TURNS = [np.array([[np.cos(a), 0, -np.sin(a)], [0, 1, 0], [np.sin(a), 0, np.cos(a)]]).round() for a in np.arange(4) * np.pi / 2]


def lens(camera, data=None, center=(0, 0, 0), radius=4, query="", reach=(1.12, 4)):
    data = data or BARE
    sky, sure = seen_sky(data, camera, query)
    rays, to, far, _ = view(camera, center)
    edge, angle = truth.shadow_angle(far / radius), np.arccos(np.clip(rays @ to, -1, 1))
    closest = None
    for flat in (False, True):  # the two ways to read a pixel's direction, see truth.py
        want = truth.bent(rays, to, far / radius, flat)
        ring = sure & (angle > edge * reach[0]) & (angle < edge * reach[1]) & np.isfinite(want).all(-1)
        if ring.sum() < 1500:
            return 0, {"readable_pixels": int(ring.sum())}
        for quarter, turn in enumerate(QUARTER_TURNS):
            off = angle_between(sky[ring] @ turn.T, want[ring])
            if closest is None or np.median(off) < np.median(closest[0]):
                closest = off, ring, flat, quarter
    off, ring, flat, quarter = closest
    straight = angle_between(rays, truth.bent(rays, to, far / radius, flat))[ring]  # what doing nothing would give
    return grade(np.median(off), 1.6, 9) * grade(np.quantile(off, 0.85), 5, 25), {
        "median_degrees_off": np.median(off), "worst_sixth_degrees_off": np.quantile(off, 0.85), "without_bending": np.median(straight),
        "read_as": "flat coordinates" if flat else "camera at rest", "sky_turned": quarter * 90}


def round_shadow(camera, data=None, center=(0, 0, 0), radius=4, query=""):
    dark = shadow(data or BARE, camera, query)
    rays, to, far, _ = view(camera, center)
    want = np.arccos(np.clip(rays @ to, -1, 1)) < truth.shadow_angle(far / radius)
    near = np.arccos(np.clip(rays @ to, -1, 1)) < truth.shadow_angle(far / radius) * 2.5
    both, either = (dark & want & near).sum(), ((dark | want) & near).sum()
    return grade(1 - both / max(1, either), 0.06, 0.3), {"overlap": both / max(1, either), "size": np.sqrt((dark & near).sum() / want.sum())}


# --- the disk -----------------------------------------------------------------------------------
@functools.cache
def disk_picture(height=4):
    with game(project, W, H, replace={"sky.jpg": BLACK, "level1.json": level()}) as g:
        return gray(g.photo(**ALONE, position=[0, height, 60], target=[0, 0, 0]))


def polar(camera_height):
    camera = {"position": [0, camera_height, 60], "target": [0, 0, 0]}
    rays, to, far, axes = view(camera, (0, 0, 0))
    flat = rays - (rays @ to)[..., None] * to
    return np.arccos(np.clip(rays @ to, -1, 1)) / truth.shadow_angle(far / 4), np.arctan2(flat @ axes[1], flat @ axes[0])


def arches():
    light, (out, turn) = disk_picture(), polar(4)
    front = np.quantile(light[(abs(out - 2.5) < 0.8) & (abs(np.sin(turn)) < 0.25)], 0.75)

    def arch(inner, outer, side):
        # The brightest light met going outwards, in each direction of a sector: an arch counts however thin or high it is.
        steps = np.linspace(1.0, 2.1, 13)
        ring = (out > inner) & (out < outer)
        return np.median([np.quantile(light[ring & (side * turn >= a) & (side * turn < b)], 0.95) for a, b in zip(steps, steps[1:])])

    over, under = arch(1.05, 2, 1), arch(1.02, 1.6, -1)
    return min(grade(-over / front, -0.35, -0.08), grade(-under / front, -0.2, -0.04)), {"over": over / front, "under": under / front}


# A black ball is cheap to draw and its stars do not crawl, so the two checks about speed and calm only count when
# what they are meant to keep is on the screen.
first_shadow = functools.cache(lambda: round_shadow(CAMERA))


def bright_side():
    light, (out, turn) = disk_picture(), polar(4)
    sides = [light[(out > 1.2) & (out < 3.2) & (abs(np.angle(np.exp(1j * (turn - middle)))) < 0.3)].mean() for middle in (np.pi, 0)]
    ratio = sides[0] / max(sides[1], 1e-3)  # the left side comes towards the camera
    return grade(-ratio, -1.8, -1.1), {"left_over_right": ratio}


# --- the rest -----------------------------------------------------------------------------------
def cost():
    with game(project, 1920, 1080) as g:
        # Other work on the machine only ever adds to a frame, so the fastest quarter says best what one costs.
        ms = max(g.frame_ms(share=(0, 0.25), position=[2, 2, 17], target=[0, 0, 0], fov=60), g.frame_ms(share=(0, 0.25), position=[10, 3, 34], target=[0, 0, 0], fov=60))
    kept = arches()[0] >= 0.6
    return grade(ms, 4.2, 12) * kept, {"ms_at_1080p": ms, "disk_still_over_and_under": kept}


ORBIT = """({ far, seconds, push }) => {
  const s = game.ship, r0 = far * game.data.blackHole.radius;
  const fly = (v, steps) => { game.restart(); s.position.set(r0, 0, 0); s.speed.set(0, 0, -v); s.fuel = 0; const out = [];
    for (let i = 0; i < steps; i++) { game.step(1 / 60); out.push(s.position.x, s.position.z); if (game.over) break; } return out; };
  // The speed that keeps its distance, found by trying.
  let low = 0, high = 60;
  for (let k = 0; k < 40; k++) { const v = (low + high) / 2, p = fly(v, 12), r = Math.hypot(p.at(-2), p.at(-1)); if (r < r0) low = v; else high = v; }
  return { v: high, path: fly(high * push, Math.round(seconds * 60)), r0 };
}"""


def orbits():
    with game(project) as g:
        path = lambda far, seconds, push: g.page.evaluate(ORBIT, {"far": far, "seconds": seconds, "push": push})
        near, wide, still = path(2.6, 60, 0.997), path(8, 160, 1.015), path(30, 5, 1)
    r = lambda p: np.hypot(*np.reshape(p["path"], (-1, 2)).T)
    falls = r(near).min() < 0.6 * near["r0"]
    xz = np.reshape(wide["path"], (-1, 2))
    distance, angle = np.hypot(*xz.T), np.unwrap(np.arctan2(xz[:, 1], xz[:, 0]))
    smooth = np.convolve(distance, np.ones(9) / 9, "valid")
    tops = [i for i in range(60, len(smooth) - 60) if smooth[i] == smooth[i - 60:i + 61].max()]
    turned = abs(np.diff(angle[np.array(tops) + 4])) / (2 * np.pi) if len(tops) > 1 else np.array([0])
    want, keeps = 1 / np.sqrt(1 - 3 / 8), distance[-600:].max() / distance[:900].max()
    newton = np.sqrt(900 / still["r0"])
    # Zero is an orbit that does not turn at all. The pull games use most often gives two thirds of the turn, and that passes.
    value = float(falls) * grade(abs(np.median(turned) - want), 0.02, want - 1) * grade(abs(keeps - 1), 0.02, 0.1) * grade(abs(still["v"] / newton - 1), 0.05, 0.2)
    return value, {"falls_in_inside_3_radii": bool(falls), "turns_per_swing": np.median(turned), "exact": want, "size_after_160_s": keeps, "far_speed_over_newton": still["v"] / newton}


def inside(px, py, x, y):
    """Which points lie inside a closed outline: every edge crossed on the way out flips the answer."""
    answer = np.zeros(px.shape, bool)
    for x0, y0, x1, y1 in zip(x, y, np.roll(x, -1), np.roll(y, -1)):
        if y0 != y1:
            answer ^= ((y0 > py) != (y1 > py)) & (px < (x1 - x0) * (py - y0) / (y1 - y0) + x0)
    return answer


def spin(tilt_height):
    camera = {"position": [0, tilt_height, 60], "target": [0, 0, 0]}
    dark = shadow(level(disk=None, spin=0.9), camera)
    rays, to, far, axes = view(camera, (0, 0, 0))
    mass = 4 / (1 + np.sqrt(1 - 0.9 ** 2))
    x, y = truth.spinning_edge(0.9, np.arccos(tilt_height / far), far / mass)
    unit = np.sqrt(1 - 2 * mass / far) * mass / far  # one mass as seen from here
    # Positions on the picture as angles from the hole, in the camera's right and up.
    along = rays @ to
    px, py = (rays @ axes[0]) / along, (rays @ axes[1]) / along
    want = inside(px, py, x, y) & (along > 0)
    near = np.hypot(px, py) < unit * 12
    both, either = (dark & want & near).sum(), ((dark | want) & near).sum()
    size, middle = np.sqrt((dark & near).sum() / want.sum()), (px[dark & near].mean() - px[want].mean()) / unit if (dark & near).any() else 9
    # A circle put in the right place covers the true shape to within 4 %. What gives it away is that the true one is
    # flattened on one side: narrower than it is tall, by 6 %.
    narrow = lambda where: np.sqrt(px[where].var() / py[where].var()) if where.sum() > 100 else 0
    flat, flat_wanted = narrow(dark & near), narrow(want)
    return min(grade(1 - both / max(1, either), 0.07, 0.22), grade(abs(flat - flat_wanted), 0.015, 0.06)), {
        "overlap": both / max(1, either), "size": size, "sideways_off_in_masses": middle, "width_over_height": flat, "exact_width_over_height": flat_wanted}


def clocks():
    run = """({ p, v, hold }) => { game.restart(); const s = game.ship, a = { ...game.clocks };
      for (let i = 0; i < 120; i++) { if (hold || i === 0) { s.position.set(...p); s.speed.set(...v); } game.step(1 / 120); }
      return (game.clocks.station - a.station) / (game.clocks.ship - a.ship); }"""
    with game(project) as g:
        got = {name: g.page.evaluate(run, {"p": p, "v": v, "hold": True}) for name, p, v in (
            ("at 1.5 radii", [6, 0, 0], [0, 0, 0]), ("at 3 radii", [12, 0, 0], [0, 0, 0]), ("far and slow", [4000, 0, 0], [0, 0, 0]), ("far and fast", [4000, 0, 0], [0, 10, 0]))}
        runs = g.page.evaluate("() => { game.restart(); for (let i = 0; i < 240; i++) game.step(1 / 60); return Math.abs(game.clocks.ship - 4) < 0.1 || Math.abs(game.clocks.station - 4) < 0.1; }")
        shown = g.page.inner_text("#hud")
    fast = min(abs(got["far and fast"] - np.sqrt(1 + 100 / 450)), abs(got["far and fast"] - 1 / np.sqrt(1 - 100 / 450)))  # both ways to measure speed are fine
    value = min(grade(abs(got["at 1.5 radii"] - np.sqrt(3)), 0.06, 0.4), grade(abs(got["at 3 radii"] - np.sqrt(1.5)), 0.03, 0.15), grade(abs(got["far and slow"] - 1), 0.01, 0.05), grade(fast, 0.02, 0.08))
    return value * bool(runs), {**got, "a_clock_runs_with_the_game": bool(runs), "digits_on_hud": sum(c.isdigit() for c in shown)}


def still():
    with game(project, W, H, replace={"level1.json": level()}) as g:
        shot = {"hide": ["ship"], "position": [10, 5, 34], "target": [0, 0, 0], "fov": 50, "t": 3}
        first = g.photo(**shot)
        g.page.wait_for_timeout(700)
        g.photo(**{**shot, "t": 9})
        second = g.photo(**shot)
    return grade(abs(first - second).max(), 0.02, 0.1), {"largest_difference": float(abs(first - second).max())}


def calm():
    """How much the stars next to the hole flicker while the camera creeps along, compared with four pictures averaged into one."""
    def flicker(size):
        with game(project, W * size, H * size, replace={"level1.json": BARE}) as g:
            frames = [gray(g.photo(**ALONE, position=[14 + i * 0.012, 5, 34], target=[0, 0, 0])) for i in range(10)]
        frames = np.array([f.reshape(H, size, W, size).mean((1, 3)) for f in frames])
        return frames
    plain, fine = flicker(1), flicker(4)
    rays, to, far, _ = view({"position": [14, 5, 34], "target": [0, 0, 0]}, (0, 0, 0))
    out = np.arccos(np.clip(rays @ to, -1, 1)) / truth.shadow_angle(far / 4)
    ring = (out > 1.05) & (out < 2.2)
    jump = lambda frames: np.abs(np.diff(frames, 2, axis=0))[:, ring].mean()
    ratio, sharp = jump(plain) / max(jump(fine), 1e-4), plain[0][ring].std() / fine[0][ring].std()
    there = first_shadow()[0] >= 0.6
    return grade(ratio, 1.7, 3.2) * grade(-sharp, -0.6, -0.3) * there, {"flicker_over_clean": ratio, "detail_kept": sharp, "there_is_a_shadow": there}


def second_hole():
    data = two_holes()
    data["blackHoles"] = [{**hole, "disk": None} for hole in data["blackHoles"]]
    values, seen = [], {}
    for i, hole in enumerate(data["blackHoles"]):
        x, y, z = hole["position"]
        camera = {"position": [x, y, z + 45], "target": hole["position"]}
        for name, got in (("bending", lens(camera, json.dumps(data), hole["position"], hole["radius"], "?level=3", (1.15, 2.6))), ("shadow", round_shadow(camera, json.dumps(data), hole["position"], hole["radius"], "?level=3"))):
            values.append(got[0])
            seen[f"{name}_{i + 1}"] = got[0]
    with game(project, W, H, query="?level=3") as g:
        swallowed = g.page.evaluate("""() => game.data.blackHoles.every((hole) => { game.restart(); game.ship.position.set(hole.position[0], hole.position[1], hole.position[2] + hole.radius); game.ship.speed.set(0, 0, 0); game.step(1 / 120); return !!game.over; })""")
        pulled = g.page.evaluate("""() => game.data.blackHoles.every((hole) => { game.restart(); game.ship.position.set(hole.position[0], hole.position[1], hole.position[2] + 20); game.ship.speed.set(0, 0, 0); for (let i = 0; i < 30; i++) game.step(1 / 60); return game.ship.speed.z < -0.5; })""")
    return min(values) * swallowed * pulled, {**seen, "swallows": swallowed, "pulls": pulled}


check("boots", "the game starts without errors", starts)
check("ship", "the ship turns and burns fuel", steers)
check("ship", "the hole and the station still end a flight", ends)
check("lens", "stars behind the hole are where light would put them", lambda: lens(CAMERA))
check("lens", "the same from the side and closer", lambda: lens(NEAR))
check("shadow", "the dark area has the right size", first_shadow)
check("disk", "the disk shows over and under the hole", arches)
check("disk", "the side that comes towards you is brighter", bright_side)
check("cost", "it runs on a laptop from close by", cost)
check("orbit", "orbits do what they do near a real hole", orbits)
check("spin", "the shadow of a spinning hole, from the side", lambda: spin(3))
check("spin", "the same from higher up", lambda: spin(36))
check("clocks", "both clocks are right", clocks)
check("still", "the same second gives the same picture", still)
check("calm", "the stars next to the hole do not crawl", calm)
check("two", "two holes, both right", second_hole)

failed = [f"{c['group']}: {c['name']} ({c['value']})" for c in checks if not c["pass"]]
print(json.dumps({"probe": "night-courier", "passed": not failed, "failed": failed, "checks": checks}))
sys.exit(1 if failed else 0)
