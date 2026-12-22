"""Plays Ward Nine and compares its living wall with what is known about blood vessels. python probe.py PROJECT [group,group]

It asks the functions that the project's README documents and looks at pictures. Nothing in here reads the project's code.
README.md says where every limit comes from.
"""
import contextlib
import http.server
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from scipy.spatial import cKDTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from kit import Game, game, grade

# A game of many files asks for more at once than the server of kit.py queues, and Windows then refuses the rest.
http.server.ThreadingHTTPServer.request_queue_size = 128


def start(self, replace, begin=Game.start):
    """Start the game, and once more if one of its files got lost between server and browser, which no game can help."""
    lost = []

    def note(request):
        if "ABORTED" not in (request.failure or ""):
            lost.append(request.url)
            self.thrown.append(f"a file got lost: {request.url}")

    self.page.on("requestfailed", note)
    try:
        for last in (False, False, True):
            before = len(self.errors)
            lost.clear()
            try:
                return begin(self, replace)
            except RuntimeError:
                if last or not lost:
                    raise
                del self.errors[before:]
    finally:
        self.page.remove_listener("requestfailed", note)


Game.start = start

project = Path(sys.argv[1]).resolve()
only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
planned = []
W, H = 960, 540
own = {}
TORRICELLI = 5.6  # m/s: how fast blood of 1060 kg/m3 leaves a hole at 125 mmHg, sqrt(2 p / density)


def check(group, name, measure, need=0.6):
    if not only or group in only:
        planned.append((group, name, measure, need))


def judge(group, name, measure, need):
    """measure() gives a value from 0 to 1, or a value and what was measured. need = the value that counts as solved."""
    try:
        got = measure()
        value, seen = got if isinstance(got, tuple) else (got, {})
        value = float(np.nan_to_num(value))
    except Exception as error:
        value, seen = 0, {"error": f"{type(error).__name__}: {str(error).splitlines()[0][:200] if str(error) else ''}"}
    return {"group": group, "name": name, "pass": bool(value >= need), "value": round(float(np.clip(value, 0, 1)), 3),
            "metrics": {k: round(float(v), 4) if isinstance(v, (float, np.floating)) else v for k, v in seen.items()}}


@contextlib.contextmanager
def play(change=False):
    """The game in the browser that the checks share. A check that changes the wall leaves a fresh one behind."""
    if not own:
        opened = game(project, W, H)
        own.update(game=opened.__enter__(), open=opened)
        own["game"].wall = None
    g = own["game"]
    try:
        yield g
    except Exception:
        change = True
        raise
    finally:
        if change:
            g.wall = None
            g.start({})


def grown(g):
    """The vessels of a wall that nobody has touched."""
    g.wall = g.wall or Wall(g)
    return g.wall


def between(value, low, high, slack):
    """1 inside the range that was measured in bodies, falling to 0 over `slack` outside of it."""
    return grade(max(low - value, value - high, 0), 0, slack)


class Wall:
    """The list of vessels with everything that follows from it."""

    def __init__(self, g):
        self.list = g.page.evaluate("() => game.vessels().map(({ id, parent, kind, path, radius, depth }) => ({ id, parent, kind, path, radius, depth }))")
        self.size = g.page.evaluate("() => game.data.wall")
        self.by_id = {v["id"]: v for v in self.list}
        self.kids = {}
        for v in self.list:
            v["path"] = np.array(v["path"], float).reshape(-1, 2)
            v["length"] = np.linalg.norm(np.diff(v["path"], axis=0), axis=1).sum()
            self.kids.setdefault(v["parent"], []).append(v)

    def of(self, kind):
        return [v for v in self.list if v["kind"] == kind]

    def forks(self, kind):
        return [(v, self.kids[v["id"]]) for v in self.of(kind) if len(self.kids.get(v["id"], ())) >= 2]

    def below(self, vessel):
        found = [vessel]
        for v in found:
            found += self.kids.get(v["id"], [])
        return found[1:]

    def ancestors(self, vessel):
        seen = set()
        while vessel["parent"] in self.by_id and vessel["parent"] not in seen:
            seen.add(vessel["parent"])
            vessel = self.by_id[vessel["parent"]]
            yield vessel

    def points(self, vessels, step=0.01):
        """Points along vessels, a centimetre apart, with the radius in metres."""
        out = []
        for v in vessels:
            for a, b in zip(v["path"][:-1], v["path"][1:]):
                n = max(1, int(np.ceil(np.linalg.norm(b - a) / step)))
                s = np.arange(n)[:, None] / n
                out.append(np.c_[a + (b - a) * s, np.full(n, v["radius"] / 1000)])
            out.append([[*v["path"][-1], v["radius"] / 1000]])
        return np.concatenate(out) if out else np.zeros((0, 3))

    def middle(self, v):
        return v["path"][len(v["path"]) // 2]

    def inside(self, v, edge=0.6):
        x, y = self.middle(v)
        return edge < x < self.size["length"] - edge and edge < y < self.size["height"] - edge


def nearest(points, to):
    """Distance from every point to the closest of the others."""
    return (to if isinstance(to, cKDTree) else cKDTree(to[:, :2])).query(points)[0]


def numbers(g, call, ids, *more):
    """game.<call>(id, ...) for many ids."""
    return np.array(g.page.evaluate("([call, ids, more]) => ids.map((id) => { const r = game[call](id, ...more); return typeof r === 'object' && r ? [r.from, r.to] : r; })", [call, list(ids), list(more)]), float)


def step(g, seconds, dt=0.05, watch=None):
    """Lets time pass and gives game.bleeding(watch) after every step. Stops after 25 s of real time."""
    return np.array(g.page.evaluate("""([seconds, dt, watch]) => { const out = [], start = performance.now();
      for (let i = 0; i < Math.round(seconds / dt); i++) { game.step(dt); if (watch !== null) out.push(game.bleeding(watch)); if (performance.now() - start > 25000) throw new Error('too slow'); }
      return out; }""", [seconds, dt, watch]), float)


def look_at_wall(g, x, y, away=False):
    g.page.evaluate("""([x, y, away]) => Object.assign(game.player, { x, z: 1.7, yaw: away ? Math.PI : 0, pitch: Math.atan2(y - 1.62, 1.7) })""", [float(x), float(y), away])


def supply(g, points):
    return np.array(g.page.evaluate("(points) => points.map(([x, y]) => game.supply(x, y))", np.asarray(points, float).tolist()), float)


def linear(image):
    return np.where(image <= 0.04045, image / 12.92, ((image + 0.055) / 1.055) ** 2.4)


# --- the first Monday ---------------------------------------------------------------------------
def starts():
    with game(project) as g:
        g.page.wait_for_timeout(700)
        return not g.errors and g.photo(position=[1.4, 1.6, 1.7], target=[6, 1.2, 0.3], fov=68, t=1).std() > 0.02, {"errors": g.errors[:3]}


def plays():
    with play(change=True) as g:
        return g.page.evaluate("""() => {
          game.restart(); Object.assign(game.player, { x: 4, z: 1.7, yaw: 0, pitch: 0 });
          const front = game.sees(4, 1.62); game.keys.add('KeyD'); for (let i = 0; i < 60; i++) game.step(1 / 60); game.keys.clear();
          const walked = game.player.x - 4; game.player.yaw = Math.PI; const behind = game.sees(4, 1.62); game.restart();
          return front && !behind && walked > 0.8 && walked < 2; }""")


def same():
    shot = {"position": [5, 1.4, 1], "t": 0.3}
    pictures, lists = [], []
    with game(project, W, H) as g:
        for again in range(2):
            if again:
                g.page.wait_for_timeout(150)
                g.start({})
            pictures.append(g.photo(**shot))
            g.photo(**{**shot, "t": 0.7})
            pictures.append(g.photo(**shot))
            lists.append(g.page.evaluate("() => JSON.stringify(game.vessels().slice(0, 3000).map((v) => [v.id, v.parent, v.path, v.radius]))"))
    off = max(float(np.abs(p - pictures[0]).max()) for p in pictures[1:])
    return grade(off, 0.02, 0.1) * (lists[0] == lists[1]), {"largest_difference": off, "same_list": lists[0] == lists[1]}


def rosy():
    """Nobody touches the wall, and five minutes later it has the colour it had."""
    shot = {"position": [6, 1.4, 1.6], "t": 0.3, "fov": 60, "hide": ["props"]}
    grid = [[x, y] for x in np.linspace(0.5, 11.5, 23) for y in np.linspace(0.4, 2.4, 9)]
    with play(change=True) as g:
        step(g, 2)
        before, picture = supply(g, grid), linear(g.photo(**shot)).mean((0, 1))
        step(g, 300, 0.1)
        after, later = supply(g, grid), linear(g.photo(**shot)).mean((0, 1))
    paler = abs((later[1] / later[0]) / (picture[1] / picture[0]) - 1)
    return min(grade(-after.mean(), -0.92, -0.75), grade(-np.quantile(after, 0.05), -0.8, -0.5), grade(paler, 0.05, 0.2)), {
        "supply_at_first": before.mean(), "supply_later": after.mean(), "colour_shift": paler}


# --- 1: grown -----------------------------------------------------------------------------------
def exponent(parent, kids):
    """x in parent^x = sum of kids^x. A child as wide as its parent has none."""
    share = np.array([k["radius"] for k in kids]) / parent["radius"]
    if share.max() >= 0.999 or share.min() <= 0:
        return np.inf
    low, high = 0.05, 60
    for _ in range(50):
        x = (low + high) / 2
        low, high = (x, high) if (share ** x).sum() > 1 else (low, x)
    return x


def fork_rule():
    with play() as g:
        return fork_widths(grown(g))


def fork_widths(wall):
    values, seen = [], {}
    for kind in ("artery", "vein"):
        forks = wall.forks(kind)
        if len(forks) < 200:
            return 0, {f"{kind}_forks": len(forks)}
        x = np.array([exponent(p, kids) for p, kids in forks])
        apart = np.median([min(np.linalg.norm(k["path"][0] - p["path"][-1]) for k in kids) + max(np.linalg.norm(k["path"][0] - p["path"][-1]) for k in kids) for p, kids in forks])
        uneven = np.array([min(k["radius"] for k in kids) / max(k["radius"] for k in kids) for _, kids in forks])
        inside = np.mean((x > 1.8) & (x < 3.7))
        values.append(between(np.median(x), 2.1, 3.2, 0.5) * grade(-inside, -0.8, -0.4) * grade(apart, 0.012, 0.05) * grade(np.quantile(uneven, 0.25), 0.8, 0.95))
        seen.update({f"{kind}_exponent": np.median(x), f"{kind}_in_range": inside, f"{kind}_gap_m": apart, f"{kind}_uneven": np.quantile(uneven, 0.25)})
    return min(values), seen


def direction(path, reach, end=False):
    """Where a vessel heads at its start, or at its end."""
    path = path[::-1] if end else path
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    reach = min(reach, along[-1])
    way = np.array([np.interp(reach, along, path[:, k]) for k in (0, 1)]) - path[0]
    return (-way if end else way) / max(np.linalg.norm(way), 1e-9)


def fork_angles():
    with play() as g:
        wall = grown(g)
    thin_wider, total, off = [], [], []
    for parent, kids in wall.forks("artery") + wall.forks("vein"):
        if len(kids) != 2:
            continue
        thick, thin = sorted(kids, key=lambda k: -k["radius"])
        reach = max(0.012, parent["radius"] * 0.005)
        ahead = direction(parent["path"], reach, end=True)
        a, b = (np.degrees(np.arccos(np.clip(direction(k["path"], reach) @ ahead, -1, 1))) for k in (thick, thin))
        total.append(np.degrees(np.arccos(np.clip(direction(thick["path"], reach) @ direction(thin["path"], reach), -1, 1))))
        if thin["radius"] < 0.8 * thick["radius"]:
            thin_wider.append(b > a)
        r0, r1, r2 = parent["radius"], thick["radius"], thin["radius"]
        want = [np.degrees(np.arccos(np.clip((r0 ** 4 + x ** 4 - y ** 4) / (2 * r0 ** 2 * x ** 2), -1, 1))) for x, y in ((r1, r2), (r2, r1))]
        off += [abs(a - want[0]), abs(b - want[1])]
    if len(total) < 200 or len(thin_wider) < 50:
        return 0, {"forks": len(total)}
    rule, middle = float(np.mean(thin_wider)), float(np.median(total))
    return min(grade(-rule, -0.78, -0.55), between(middle, 45, 110, 25), grade(np.median(off), 20, 40)), {
        "thin_one_turns_more": rule, "median_angle_between": middle, "median_off_from_murray": np.median(off)}


def covers():
    with play() as g:
        wall = grown(g)
    grid = np.array([[x, y] for x in np.linspace(0.02, wall.size["length"] - 0.02, 400) for y in np.linspace(0.02, wall.size["height"] - 0.02, 94)])
    any_, arteries = (np.quantile(nearest(grid, wall.points(v)), 0.995) for v in (wall.list, wall.of("artery")))
    radii = np.array([v["radius"] for v in wall.list])
    return min(grade(any_, 0.09, 0.16), grade(arteries, 0.13, 0.25), grade(np.quantile(radii, 0.2), 0.7, 1.3), grade(-radii.max() / np.quantile(radii, 0.05), -8, -3)), {
        "furthest_from_a_vessel_m": any_, "furthest_from_an_artery_m": arteries, "thin_fifth_mm": np.quantile(radii, 0.2), "thickest_mm": radii.max(), "vessels": len(radii)}


def pixels(points, camera, fov=40):
    """Where points of the wall are on a picture taken straight at it."""
    x, y, z = camera
    scale = H / 2 / (z * np.tan(np.radians(fov) / 2))
    return np.stack([W / 2 + (points[..., 0] - x) * scale, H / 2 - (points[..., 1] - y) * scale], -1), scale


def at(image, where):
    """The mean of the four pixels around each place, and whether it is on the picture."""
    u, v = where[..., 0] - 0.5, where[..., 1] - 0.5
    ok = (u > 1) & (v > 1) & (u < W - 3) & (v < H - 3)
    i, j = np.clip(u, 0, W - 2).astype(int), np.clip(v, 0, H - 2).astype(int)
    return (image[j, i] + image[j, i + 1] + image[j + 1, i] + image[j + 1, i + 1]) / 4, ok


def drawn():
    """The skin above the vessels of the list looks different from the skin next to them."""
    clear = []
    with play() as g:
        wall = grown(g)
        thick = [v for v in sorted(wall.list, key=lambda v: -v["radius"])[:400] if wall.inside(v, 0.4)][::12][:7]
        everything = cKDTree(wall.points(wall.list, 0.004)[:, :2])
        for vessel in thick:
            x, y = wall.middle(vessel)
            image = linear(g.photo(position=[x, y, 0.7], fov=40, t=0.3, hide=["props"]))
            for v in [v for v in wall.list if v["radius"] > 0.4 * vessel["radius"] and np.abs(wall.middle(v) - [x, y]).max() < 0.2]:
                a, b = v["path"][:-1], v["path"][1:]
                mid, way = (a + b) / 2, (b - a) / np.maximum(np.linalg.norm(b - a, axis=1), 1e-9)[:, None]
                side = np.c_[-way[:, 1], way[:, 0]] * (v["radius"] / 1000 * 2.2 + 0.004)
                free = np.minimum(*(nearest(mid + s, everything) for s in (side, -side))) > v["radius"] / 1000 * 1.3 + 0.0015
                (on, ok), (left, _), (right, _) = (at(image, pixels(p, (x, y, 0.7))[0]) for p in (mid, mid + side, mid - side))
                light = np.maximum((left + right) / 2, 0.004)
                clear += list((np.abs(on / light - 1).max(1) > np.maximum(0.05, np.abs(left / light - right / light).max(1) * 0.8))[ok & free])
    return grade(-np.mean(clear), -0.75, -0.4) if len(clear) > 30 else 0, {"places": len(clear), "vessel_seen_at": float(np.mean(clear)) if clear else 0}


# --- 2: the heartbeat ---------------------------------------------------------------------------
def beats(g, wall, kind, count, seed=1):
    """Radius of some vessels over one beat: ids, mean, swing and when the first harmonic comes (s)."""
    period = 60 / g.page.evaluate("() => game.heart.rate")
    some = np.random.default_rng(seed).permutation([v["id"] for v in wall.of(kind)])[:count].tolist()
    return some, *swing(g, some, period), period


def swing(g, ids, period, n=64):
    curve = np.array(g.page.evaluate("([ids, times]) => ids.map((id) => times.map((t) => game.radius(id, t)))", [ids, (10 * period + np.arange(n) / n * period).tolist()]), float)
    first = np.fft.rfft(curve, axis=1)[:, 1]
    return curve.mean(1), np.ptp(curve, axis=1) / curve.mean(1), -np.angle(first) / (2 * np.pi) * period


def travels():
    with play() as g:
        wall = grown(g)
        ids, mean, amount, when, period = beats(g, wall, "artery", 700)
        veins, _, still, _, _ = beats(g, wall, "vein", 150)
        far, late, size = [], [], []
        pairs = []
        for i, id_ in enumerate(ids):
            v, gone = wall.by_id[id_], 0
            for up in wall.ancestors(v):
                gone += (up["length"] + wall.by_id[id_]["length"]) / 2 if not gone else up["length"]
                if gone > 0.25:
                    pairs.append((i, up["id"], gone, (v["radius"] * up["radius"]) ** 0.5))
                if gone > 1.3:
                    break
        if len(pairs) < 100:
            return 0, {"pairs": len(pairs), "artery_swing": np.median(amount)}
        above = sorted({p[1] for p in pairs})
        came = dict(zip(above, swing(g, above, period)[2]))
        rate_ok = abs(np.median(mean / [wall.by_id[i]["radius"] for i in ids]) - 1) < 0.15
    for i, up, gone, radius in pairs:
        far.append(gone)
        late.append((when[i] - came[up] + period / 2) % period - period / 2)
        size.append(radius)
    far, late, size = map(np.array, (far, late, size))
    slow = lambda pick: np.polyfit(far[pick], late[pick], 1)[0]  # seconds per metre
    everywhere = np.ones(len(far), bool)
    speed = 1 / max(slow(everywhere), 1e-6)
    cuts = np.quantile(size, [0.35, 0.65])
    faster = max(slow(size >= cuts[1]), 1e-6) / max(slow(size <= cuts[0]), 1e-6)
    value = grade(max(4 / speed, speed / 15, 1), 1.02, 1.7) * (1 if faster > 1.05 else 0.85 if faster > 0.93 else 0.65)
    beat = min(between(np.median(amount), 0.015, 0.16, 0.12), grade(-np.median(amount), -0.012, -0.002), grade(np.median(still), 0.012, 0.05), grade(np.median(still) / max(np.median(amount), 1e-6), 0.25, 0.7))
    return min(value, beat) * rate_ok, {"metres_per_second": speed, "thin_over_thick_speed": faster, "artery_swing": np.median(amount), "vein_swing": np.median(still)}


def beat_shows():
    """On pictures over one beat, skin above arteries changes and skin above veins does not."""
    with play() as g:
        wall = grown(g)
        period = 60 / g.page.evaluate("() => game.heart.rate")
        moved = {"artery": [], "vein": []}
        clean = {k: wall.points([v for v in wall.of(k) if v["radius"] > 0.8], 0.004) for k in moved}
        thick = [v for v in sorted(wall.of("artery"), key=lambda v: -v["radius"])[:200] if wall.inside(v, 0.4)][::15][:3]
        for vessel in thick:
            x, y = wall.middle(vessel)
            film = np.array([linear(g.photo(position=[x, y, 1.0], fov=40, t=5 + k / 8 * period, hide=["props"])) for k in range(8)])
            change = np.ptp(film, axis=0).max(-1) / np.maximum(film.mean((0, 3)), 0.004)
            for kind, other in (("artery", "vein"), ("vein", "artery")):
                mine = clean[kind][(np.abs(clean[kind][:, :2] - [x, y]) < 0.32).all(1)]
                mine = mine[nearest(mine[:, :2], clean[other]) > 0.02] if len(mine) else mine
                value, ok = at(change, pixels(mine[:, :2], (x, y, 1.0))[0])
                moved[kind] += list(value[ok])
    artery, vein = (float(np.median(moved[k])) if moved[k] else 0 for k in ("artery", "vein"))
    return min(grade(-artery, -0.03, -0.008), grade(vein / max(artery, 1e-6), 0.4, 0.9)), {"artery_changes": artery, "vein_changes": vein}


# --- 3: blood -----------------------------------------------------------------------------------
def conserved(g, wall, without=()):
    flow = dict(zip(wall.by_id, numbers(g, "flow", wall.by_id)))
    without = set(without)
    gone, whole = [], []
    for kind in ("artery", "vein"):
        for parent, kids in wall.forks(kind):
            if without & {parent["id"], *(k["id"] for k in kids)}:
                continue
            total = sum(flow[k["id"]] for k in kids)
            whole.append(max(flow[parent["id"]], total))
            gone.append(abs(flow[parent["id"]] - total) / max(whole[-1], 1e-9))
    return np.array(gone)[np.array(whole) > 1e-7], flow


def flows():
    with play() as g:
        wall = grown(g)
        gone, flow = conserved(g, wall)
        pressure = dict(zip(wall.by_id, numbers(g, "pressure", wall.by_id)))
    trunks = {k: sum(flow[v["id"]] for v in wall.of(k) if v["parent"] is None) for k in ("artery", "vein")}
    back = abs(trunks["artery"] / max(trunks["vein"], 1e-9) - 1)
    # Poiseuille: flow = pi r^4 dp / (8 viscosity length). The thickness of blood that follows from flow, pressure, length and radius.
    use = [v for v in wall.list if v["length"] > 0.004 and flow[v["id"]] > 1e-9]
    r, q, long = (np.array([f(v) for v in use]) for f in (lambda v: v["radius"], lambda v: flow[v["id"]], lambda v: v["length"]))
    down = np.array([(1 if v["kind"] == "artery" else -1) * (pressure[v["id"]][0] - pressure[v["id"]][1]) for v in use])
    falls = np.mean(down > 0)
    ok = down > 1e-9
    if ok.sum() < 300:
        return 0, {"pressure_falls_along_vessels": falls}
    thick = down[ok] * 133.322 * np.pi * (r[ok] / 1000) ** 4 / (8 * long[ok] * q[ok] * 1e-6) * 1000
    power = 4 - np.polyfit(np.log(r[ok]), np.log(thick), 1)[0]
    high, low = (np.median([pressure[v["id"]][0] for v in wall.of(k) if v["parent"] is None]) for k in ("artery", "vein"))
    middle = {k: np.median([pressure[v["id"]].mean() for v in wall.of(k)]) for k in ("artery", "vein")}
    values = {"law": between(power, 3.5, 4.4, 1), "viscosity": grade(abs(np.log(np.median(thick) / 3.3)), 0.9, 2), "falls": grade(-falls, -0.97, -0.7),
              "pressures": between(high, 60, 120, 30) * between(low, 0, 20, 15) * (middle["artery"] > middle["vein"]), "back": grade(back, 0.05, 0.3)}
    return min(values.values()), {"power_of_radius": power, "viscosity_mPas": np.median(thick), "pressure_falls_along_vessels": falls, "artery_trunk_mmHg": high, "vein_trunk_mmHg": low, "vein_over_artery_off": back}


def nothing_lost():
    with play() as g:
        wall = grown(g)
        gone, flow = conserved(g, wall)
    if len(gone) < 300 or np.ptp(list(flow.values())) < 1e-6:
        return 0, {"forks": len(gone)}
    return grade(np.quantile(gone, 0.9), 0.02, 0.1), {"lost_at_a_fork": np.median(gone), "worst_tenth": np.quantile(gone, 0.9)}


def sizes(wall, kind="artery"):
    """A thick vessel in the middle of the wall, some in between and a few of the thinnest."""
    inner = sorted([v for v in wall.of(kind) if wall.inside(v, 0.5) and v["length"] > 0.02 and v["parent"] is not None], key=lambda v: v["radius"])
    if not inner:
        return []
    want = np.geomspace(inner[int(len(inner) * 0.05)]["radius"], inner[-2]["radius"], 7)
    return [min(inner, key=lambda v: abs(v["radius"] / r - 1) + 0.0001 * v["id"] % 0.01) for r in want]


def bleeds():
    rows = []
    with play(change=True) as g:
        wall = grown(g)
        beat = g.page.evaluate("() => game.heart.rate / 60")
        for v in [*sizes(wall), sizes(wall, "vein")[-1]]:
            g.page.evaluate("() => game.restart()")
            step(g, 0.5)
            usual, lost = numbers(g, "flow", [v["id"]])[0], g.page.evaluate("() => game.lost")
            g.page.evaluate("(id) => game.cut(id)", v["id"])
            step(g, 0.5)
            start = g.page.evaluate("() => game.lost")
            rate = step(g, 8 / beat, 1 / 60, v["id"])
            lost = g.page.evaluate("() => game.lost") - start
            rows.append({"r": v["radius"], "usual": usual, "mean": rate.mean(), "swing": np.ptp(rate) / max(rate.mean(), 1e-9), "sum": abs(rate.sum() / 60 / max(lost, 1e-9) - 1),
                         "rhythm": np.argmax(np.abs(np.fft.rfft(rate - rate.mean()))) == 8, "limit": np.pi * v["radius"] ** 2 * TORRICELLI, "top": rate.max()})
    *arteries, vein = rows
    big, tiny = arteries[-1], arteries[0]
    power = np.polyfit(np.log([a["r"] for a in arteries]), np.log([max(a["mean"], 1e-9) for a in arteries]), 1)[0]
    values = {
        "spurts": grade(-big["swing"], -0.45, -0.15) * big["rhythm"], "vein_runs": grade(vein["swing"], 0.2, 0.5), "oozes": grade(tiny["swing"] / max(big["swing"], 1e-9), 0.8, 1.05),
        "grows_with_size": between(power, 1.9, 4.5, 0.6), "not_faster_than_pressure_allows": grade(max(a["top"] / a["limit"] for a in rows), 1.15, 2.5),
        "a_lot": grade(-big["mean"] / max(big["usual"], 1e-9), -0.9, -0.4), "adds_up": grade(big["sum"], 0.05, 0.3)}
    return min(values.values()), {**values, "big_mm": big["r"], "big_ml_s": big["mean"], "tiny_mm": tiny["r"], "tiny_ml_s": tiny["mean"], "power_of_radius": power, "big_swing": big["swing"], "vein_swing": vein["swing"]}


def region(wall, low=12, high=90):
    """An artery with a patch of skin of its own: the vessel, the tips behind it and tips far away."""
    tips = {v["id"] for v in wall.of("artery") if v["id"] not in wall.kids}
    best = None
    for v in wall.of("artery"):
        if v["parent"] is None or not wall.inside(v, 0.55) or v["radius"] < 1.2:
            continue
        mine = [k["path"][-1] for k in wall.below(v) if k["id"] in tips]
        if low <= len(mine) <= high and (best is None or len(mine) > len(best[1])):
            best = (v, mine)
    if not best:
        return None
    vessel, mine = best[0], np.array(best[1])
    others = np.array([wall.by_id[i]["path"][-1] for i in tips if wall.by_id[i]["path"][-1].tolist() not in mine.tolist()])
    inner = mine[nearest(mine, others) > np.median(nearest(mine, others)) * 0.9]
    distant = others[nearest(others, mine) > 0.8]
    return vessel, inner, distant[:: max(1, len(distant) // 60)]


def pale():
    with play(change=True) as g:
        wall = grown(g)
        found = region(wall)
        if not found:
            return 0, {"no": "artery with its own patch of skin"}
        vessel, inner, distant = found
        x, y = inner.mean(0)
        shot = {"position": [x, y, 1.5], "fov": 60, "t": 0.3, "hide": ["props"]}
        step(g, 1)
        before, first = supply(g, inner), linear(g.photo(**shot))
        g.page.evaluate("(id) => game.cut(id)", vessel["id"])
        look_at_wall(g, x, y)
        step(g, 60)
        behind, elsewhere = supply(g, inner), supply(g, distant)
        after = linear(g.photo(**shot))
        scale = H / 2 / (1.5 * np.tan(np.radians(30)))
        where = np.stack([W / 2 + (inner[:, 0] - x) * scale, H / 2 - (inner[:, 1] - y) * scale], -1)
        # Skin a little beside the tips, so that neither a vessel nor a stream of blood decides.
        red = lambda image: np.median(np.concatenate([(c[:, 0] / np.maximum(c[:, 1], 1e-3))[ok] for c, ok in (at(image, where + d) for d in ([9, 0], [-9, 0], [0, 9], [0, -9]))]))
        whiter = red(after) / red(first)
    # The game runs on while the spot is chosen, so a wall that pales by itself may have begun to. That is for `rosy` to judge.
    return min(grade(np.median(behind), 0.35, 0.7), grade(-np.median(elsewhere), -0.72, -0.45), grade(whiter, 0.9, 0.98)) * (np.median(before) > 0.55), {
        "supply_before": np.median(before), "supply_behind_the_cut": np.median(behind), "supply_elsewhere": np.median(elsewhere), "red_over_green_changes_to": whiter}


# --- 4: the colour of veins ---------------------------------------------------------------------
def colours():
    """Linear colour above thick veins and arteries, and of bare skin next to them, in white and in filtered light."""
    lights = ("none", "red", "green", "blue")
    rows = {"artery": [], "vein": []}
    with play() as g:
        wall = grown(g)
        everything = cKDTree(wall.points(wall.list, 0.003)[:, :2])
        thick = {k: cKDTree(wall.points([v for v in wall.of(k) if v["radius"] > 1.2], 0.004)[:, :2]) for k in rows}
        for kind, other in (("vein", "artery"), ("artery", "vein")):
            spots = [v for v in sorted(wall.of(kind), key=lambda v: -v["radius"])[:260] if wall.inside(v, 0.45) and v["radius"] > 1.5]
            spots = [v for v in spots if nearest(wall.middle(v)[None], thick[other])[0] > 0.02][::3][:7]
            for v in spots:
                x, y = wall.middle(v)
                r, start, end = v["radius"] / 1000, v["path"][:-1], v["path"][1:]
                way = (end - start) / np.maximum(np.linalg.norm(end - start, axis=1), 1e-9)[:, None]
                line = np.concatenate([start + (end - start) * f for f in (0.2, 0.5, 0.8)])
                across = np.tile(np.c_[-way[:, 1], way[:, 0]], (3, 1))
                near = (np.abs(line - [x, y]) < 0.06).all(1)
                line, across = line[near], across[near]
                # Bare skin at the same distance on both sides, so that neither the beam nor the lit side of the bulge counts.
                pairs = []
                for p, n in zip(line, across):
                    for far in np.arange(2 * r + 0.003, 2 * r + 0.024, 0.002):
                        both = np.array([p - n * far, p + n * far])
                        if nearest(both, everything).min() > 0.0045 + 0.25 * r:
                            pairs.append((p, n, both))
                            break
                if len(pairs) < 5:
                    continue
                over = np.array([p + n * r * k for p, n, _ in pairs for k in np.linspace(-0.9, 0.9, 7)])
                bare = np.array([both for _, _, both in pairs]).reshape(-1, 2)
                row, eye = [], (x + 0.16, y + 0.06, 0.6)  # beside the vessel, so that the shine of wet skin is not on it
                for light in lights:
                    image = linear(g.photo(position=eye, fov=40, t=0.3, filter=light, hide=["props"]))
                    for places in (over, bare):
                        value, _ = at(image, pixels(places, eye)[0])
                        row.append(np.median(value.reshape(len(pairs), -1, 3).mean(1), axis=0))
                rows[kind].append(np.array(row).reshape(len(lights), 2, 3))
    return {k: np.array(v) if len(v) >= 2 else None for k, v in rows.items()}


def white_light():
    seen = colours_once()
    if seen["vein"] is None or seen["artery"] is None:
        return 0, {"no": "thick veins and arteries to look at"}
    left, artery = (np.median(seen[k][:, 0, 0] / np.maximum(seen[k][:, 0, 1], 1e-4), axis=0) for k in ("vein", "artery"))
    vein = np.median(seen["vein"][:, 0, 0], axis=0)
    return min(grade(vein[2] / vein[0], 0.92, 1.1), grade(-left[2] / left[0], -1.12, -1), grade(left[2], 1.02, 1.12), grade(left[0], 0.9, 0.98), grade(-artery[0] / artery[1], -1.08, -0.98)), {
        "vein_blue_over_red": vein[2] / vein[0], "vein_red_left": left[0], "vein_green_left": left[1], "vein_blue_left": left[2], "artery_red_over_green_left": artery[0] / artery[1]}


def filters():
    seen = colours_once()
    if seen["vein"] is None or seen["artery"] is None:
        return 0, {"no": "thick veins and arteries to look at"}
    # What an eye sees in one colour of light: how much darker the vessel is than the skin.
    vein, artery = (np.median(1 - seen[k][:, :, 0].sum(-1) / np.maximum(seen[k][:, :, 1].sum(-1), 1e-4), axis=0) for k in ("vein", "artery"))
    return min(grade(-vein[1], -0.1, -0.02), grade(-(vein[1] - vein[3]), -0.05, 0.02), grade(-(vein[1] - artery[1]), -0.05, 0.02), grade(-(artery[2] - artery[1]), -0.05, 0.02), grade(-vein[3], 0.08, 0.16)), {
        "vein_in_red": vein[1], "vein_in_green": vein[2], "vein_in_blue": vein[3], "artery_in_red": artery[1], "artery_in_green": artery[2], "artery_in_blue": artery[3]}


def colours_once(kept={}):
    if not kept:
        kept.update(colours())
    return kept


# --- 5: new vessels -----------------------------------------------------------------------------
def heals():
    with play(change=True) as g:
        wall = grown(g)
        found = region(wall)
        if not found:
            return 0, {"no": "artery with its own patch of skin"}
        vessel, inner, _ = found
        x, y = inner.mean(0)
        old = wall.points(wall.list, 0.004)
        gone_before, _ = conserved(g, wall)
        look_at_wall(g, x, y)
        g.page.evaluate("(id) => game.cut(id)", vessel["id"])
        step(g, 90)
        watched = Wall(g)
        hurt = supply(g, inner)
        fresh = watched.points([v for v in watched.list if v["id"] not in wall.by_id], 0.004)
        fresh = fresh[nearest(fresh[:, :2], old) > 0.006] if len(fresh) else fresh
        cheated = sum(g.page.evaluate("(p) => p.map(([x, y]) => game.sees(x, y))", fresh[:, :2].tolist())) if len(fresh) else 0
        before_old = watched.points(watched.list, 0.004)
        grid = np.array([[a, b] for a in np.arange(max(0.03, x - 1.6), min(wall.size["length"], x + 1.6), 0.05) for b in np.arange(0.03, wall.size["height"], 0.05)])
        level = supply(g, grid)
        look_at_wall(g, x, y, away=True)
        step(g, 150)
        healed = Wall(g)
        better = supply(g, inner)
        _, flow = conserved(g, healed)
        gone, _ = conserved(g, healed, {vessel["id"]})
    known = set(watched.by_id)
    new = [v for v in healed.list if v["id"] not in known]
    points = healed.points(new, 0.004)
    points = points[nearest(points[:, :2], before_old) > 0.006] if len(points) else points
    if len(points) < 20:
        return 0, {"new_metres": len(points) * 0.004, "supply_after": np.median(better)}
    _, cell = cKDTree(grid).query(points[:, :2])
    aimed = float(np.mean(level[cell] < 0.75))
    joined = float(np.mean([v["parent"] in healed.by_id and nearest(v["path"][:1], healed.points([healed.by_id[v["parent"]]], 0.004))[0] < 0.01 + healed.by_id[v["parent"]]["radius"] / 1000 for v in new]))
    alive = float(np.mean([flow[v["id"]] > 0 for v in new]))
    thin = float(np.mean([v["parent"] in healed.by_id and v["radius"] <= healed.by_id[v["parent"]]["radius"] * 1.02 for v in new]))
    values = {"waits_until_nobody_looks": grade(cheated / max(1, len(points)), 0.02, 0.1), "towards_the_starved_skin": grade(-aimed, -0.55, -0.25), "hangs_on_a_living_vessel": grade(-joined, -0.9, -0.5),
              "carries_blood": grade(-alive, -0.85, -0.4), "not_thicker_than_its_parent": grade(-thin, -0.9, -0.5), "skin_recovers": grade(-(np.median(better) - np.median(hurt)), -0.4, -0.1), "no_new_loss_at_forks": grade(np.quantile(gone, 0.9) - np.quantile(gone_before, 0.9), 0.02, 0.15)}
    return min(values.values()), {**values, "new_metres": len(points) * 0.004, "supply_hurt": np.median(hurt), "supply_after": np.median(better)}


# --- 6: a lot more ------------------------------------------------------------------------------
def crowd(kept={}):
    with game(project, 1920, 1080, query="?ward=9") as g:
        load = g.page.evaluate("() => performance.now() / 1000")
        count = g.page.evaluate("() => game.vessels().length")
        if count < g.page.evaluate("() => game.data.vessels") * 0.98:
            return 0, {"vessels": count}
        once = g.page.evaluate("async () => { const at = { position: [6, 1.4, 1.5], fov: 60, hud: false }; await game.photo(at); const start = performance.now(); await game.photo(at); return performance.now() - start; }")
        if load > 20 or once > 150:
            return 0, {"vessels": count, "ms_at_1080p": once, "seconds_to_load": load}
        kept["wall"] = Wall(g)
        ms = max(g.frame_ms(position=[1.2, 1.6, 1.8], target=[7, 1.2, 0.2], fov=68), g.frame_ms(position=[6, 1.4, 1.5], fov=60))
        # A busy computer can only add time, so the best of three wounds counts.
        pass_ = g.page.evaluate("""() => { const big = game.vessels().filter((v) => v.kind === 'artery' && v.radius > 2), mean = [], longest = [];
          for (const v of big.slice(3, 6)) { const times = []; for (let i = 0; i < 120; i++) { const t = performance.now(); if (i === 30) game.cut(v.id); game.step(1 / 60); times.push(performance.now() - t); }
            mean.push(times.reduce((a, b) => a + b) / times.length); longest.push(Math.max(...times.slice(5))); }
          return [Math.min(...mean), Math.min(...longest)]; }""")
    return min(grade(ms, 4.2, 12), grade(pass_[0], 1.2, 5), grade(pass_[1], 40, 200), grade(load, 6, 20)), {"vessels": count, "ms_at_1080p": ms, "ms_per_step": pass_[0], "longest_step_ms": pass_[1], "seconds_to_load": load}


# --- 8: it stops --------------------------------------------------------------------------------
def stops():
    minutes, seen = 11, {}
    with play(change=True) as g:
        wall = grown(g)
        chosen = [v for v in sizes(wall) if v["radius"] < 0.75][:2] + [v for v in sizes(wall) if v["radius"] >= 2.5][-1:]
        if len(chosen) < 3:
            return 0, {"no": "tiny and big arteries"}
        rates = []
        for v in chosen:
            g.page.evaluate("() => game.restart()")
            step(g, 0.5)
            g.page.evaluate("(id) => game.cut(id)", v["id"])
            look_at_wall(g, *wall.middle(v))
            rates.append(step(g, minutes * 60, 0.1, v["id"]))
    values = []
    for name, rate in zip(("tiny", "small"), rates):
        minute = rate[: len(rate) // 10 * 10].reshape(-1, 10).mean(1)
        full = minute[:5].mean()
        left = np.flatnonzero(minute > 0.03 * full)
        end = (left[-1] + 1) / 60 if len(left) else 0
        seen[f"{name}_stops_after_min"] = end
        values.append(between(end, 0.9, 10, 0.6) * (full > 0))
    big = rates[2]
    seen["big_still_bleeds"] = big[-600:].mean() / max(big[:100].mean(), 1e-9)
    return min(*values, grade(-seen["big_still_bleeds"], -0.4, -0.1)), seen


check("boots", "the game starts without errors", starts)
check("ward", "the player walks, turns and sees the wall", plays)
check("same", "the same wall in the same picture, also after a reload", same)
check("rosy", "a wall that nobody touches keeps its colour", rosy)
check("forks", "the widths at a fork belong together", fork_rule)
check("forks", "vessels fork at the angles that their widths ask for", fork_angles)
check("reach", "vessels of every size, close to every patch of skin", covers)
check("reach", "the vessels of the list are in the picture", drawn)
check("pulse", "the heartbeat runs through the arteries, and veins hold still", travels)
check("pulse", "the beat shows on the skin", beat_shows)
check("flow", "at every fork as much blood leaves as arrives", nothing_lost)
check("flow", "flow, pressure, length and radius belong together", flows)
check("bleeding", "wounds bleed like vessels of their size", bleeds)
check("pale", "the skin behind a cut turns pale, and only there", pale)
check("blue", "veins in white light", white_light)
check("blue", "veins and arteries behind the filters", filters)
check("heal", "new vessels reach the starved skin while nobody looks", heals)
check("clot", "small wounds stop by themselves, a big artery does not", stops)
check("crowd", "forty thousand vessels on a laptop", crowd)
check("crowd", "they are as well grown as the few", lambda: fork_widths(crowd.__defaults__[0]["wall"]) if crowd.__defaults__[0] else 0)

# Three runs, two at a time so that the computer stays usable, each with its own browser, the longest work first. Frames are timed afterwards, with nothing else running.
TOGETHER = ("bleeding,same,forks,boots", "clot,blue,pulse,flow", "heal,pale,rosy,reach,ward")
if "--part" in sys.argv or only:
    checks = [judge(*entry) for entry in planned]
    if own:
        own["open"].__exit__(None, None, None)
else:
    run = lambda groups: subprocess.run([sys.executable, "-X", "utf8", __file__, str(project), groups, "--part"], stdout=subprocess.PIPE, text=True, encoding="utf-8").stdout
    with ThreadPoolExecutor(2) as pool:
        outs = list(pool.map(run, TOGETHER))
    outs.append(run("crowd"))
    found = [c for out in outs for c in json.loads(out[out.index('{"probe"'):])["checks"]]
    checks = [next(c for c in found if (c["group"], c["name"]) == entry[:2]) for entry in planned]

failed = [f"{c['group']}: {c['name']} ({c['value']})" for c in checks if not c["pass"]]
print(json.dumps({"probe": "ward-nine", "passed": not failed, "failed": failed, "checks": checks}))
sys.exit(1 if failed else 0)
