"""Drives Forty Eggs and compares it with what tires, springs, engines, rust and drivers really do. python probe.py PROJECT [group,group]

Most checks open cars and grounds that are not in the project, so a car that was tuned by eye does not pass. Nothing in here
reads the project's code. README.md says where the numbers come from.
"""
import base64
import json
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from scipy import ndimage

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from kit import game, grade, png

project = Path(sys.argv[1]).resolve()
only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None
DATA = Path(__file__).parent / "project/data"
CAR, PASS, FIELD, RING = (json.loads((DATA / f"{name}.json").read_text(encoding="utf-8")) for name in ("car", "pass", "field", "ring"))
G, AIR, SOUND = 9.81, 1.2, 343
checks, alone = [], []


def check(group, name, measure, need=0.6, by_itself=False):
    """measure() gives a value from 0 to 1 and what was measured. need = the value that counts as solved."""
    if not only or group in only:
        (alone if by_itself else checks).append((group, name, measure, need))


def run(names):
    """Some checks by their numbers, one after the other in one browser page."""
    done, listed = [], checks + alone
    for number in names:
        group, name, measure, need = listed[number]
        started = time.monotonic()
        try:
            value, seen = measure()
        except Exception as error:
            value, seen = 0, {"error": str(error).splitlines()[0][:200]}
        value = 0.0 if not np.isfinite(value) else float(np.clip(value, 0, 1))
        done.append((number, {"group": group, "name": name, "pass": value >= need, "value": round(value, 3), "seconds": round(time.monotonic() - started, 1), "metrics": {k: tidy(v) for k, v in seen.items()}}))
    return done


def tidy(value):
    if isinstance(value, (float, np.floating)):
        return round(float(value), 3)
    if isinstance(value, (list, tuple, np.ndarray)):
        return [tidy(v) for v in value]
    return value.item() if isinstance(value, np.generic) else value


def merge(base, **changes):
    data = json.loads(json.dumps(base))
    for key, value in changes.items():
        data[key] = {**data[key], **value} if isinstance(value, dict) and isinstance(data.get(key), dict) else value
    return data


def band(value, low, high, soft):
    """1 between low and high, and down to 0 at soft beyond them."""
    return float(np.clip(1 - max(low - value, value - high, 0) / soft, 0, 1))


DRIVE = """window.drive = async (o) => {
  if (o.car || o.place) await game.open({ car: o.car, place: o.place });
  const c = game.car, out = [], dt = 1 / o.rate, n = Math.round(o.seconds * o.rate), V = c.position.constructor;
  if (o.put) game.put(o.put);
  let sum = 0, turnedBack = 0;
  const line = (list, t) => { if (!list) return 0; let i = 0; while (i < list.length - 1 && list[i + 1][0] <= t + 1e-9) i++; const a = list[i], b = list[i + 1];
    return o.smooth && b ? a[1] + (b[1] - a[1]) * Math.max(0, t - a[0]) / (b[0] - a[0]) : a[1]; };
  for (let i = 0; i < n; i++) {
    const t = i * dt, hands = { throttle: line(o.throttle, t), brake: line(o.brake, t), steer: line(o.steer, t), handbrake: line(o.handbrake, t), reverse: !!o.reverse };
    const v = c.velocity, inside = v.clone().applyQuaternion(c.quaternion.clone().conjugate()), slip = Math.atan2(inside.x, Math.max(0.01, -inside.z));
    if (o.hold !== undefined) { const off = o.hold - v.length(); sum = Math.max(-1, Math.min(3, sum + off * dt)); hands.throttle = Math.max(0, Math.min(1, off * 0.6 + sum * 0.25)); if (off < -0.8) hands.brake = Math.min(0.15, -off * 0.05); }
    // Somebody who can drive: once the tail is out, he lets go of everything and points the front wheels where the car goes.
    if (o.catch !== undefined && (turnedBack || Math.abs(slip) * 57.3 > o.catch)) { turnedBack = 1; hands.handbrake = hands.brake = 0; hands.throttle = 0.15;
      const w = window.lastYaw || 0; hands.steer = Math.max(-1, Math.min(1, (slip * 57.3 * 1.0 - w * 57.3 * 0.12) / game.data.steering)); }
    const way = () => { const f = new V(0, 0, -1).applyQuaternion(c.quaternion); return Math.atan2(f.x, -f.z); }, before = way();
    game.hands = hands;
    game.step(dt);
    let yaw = way() - before; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)) / dt; window.lastYaw = yaw;
    if (i % (o.every || 1) === (o.every || 1) - 1) { const p = c.position, q = c.quaternion, u = c.velocity, w = c.wheels;
      out.push([t + dt, p.x, p.y, p.z, q.x, q.y, q.z, q.w, u.x, u.y, u.z, yaw, ...w.map((x) => x.angle), ...w.map((x) => x.turning), ...w.map((x) => x.load), c.rpm, c.gear, slip * 57.3, game.eggs]); }
    if (o.stop !== undefined && u0(c) < o.stop) break;
  }
  game.hands = null;
  return out; };
window.u0 = (c) => c.velocity.length();
0"""


class Run:
    """What came out of one drive, a row for each step."""

    def __init__(self, rows):
        a = np.array(rows, float)
        self.t, self.p, self.q, self.v, self.yaw = a[:, 0], a[:, 1:4], a[:, 4:8], a[:, 8:11], a[:, 11]
        self.angle, self.turning, self.load = a[:, 12:16], a[:, 16:20], a[:, 20:24]
        self.rpm, self.gear, self.slip, self.eggs = a[:, 24], a[:, 25], a[:, 26], a[:, 27]
        self.speed = np.hypot(self.v[:, 0], self.v[:, 2])
        x, y, z, w = self.q.T
        self.ahead = np.stack([-2 * (x * z + w * y), -2 * (y * z - w * x), -(1 - 2 * (x * x + y * y))], 1)
        self.right = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)], 1)

    def push(self, over=0.3):
        """The acceleration of the car along its way and to the right of it, over some time, in m/s²."""
        n = max(1, int(round(over / (self.t[1] - self.t[0]))))
        change = (self.v[n:, [0, 2]] - self.v[:-n, [0, 2]]) / (self.t[n:] - self.t[:-n])[:, None]
        mid = self.v[n // 2:n // 2 + len(change), [0, 2]]
        way = mid / np.maximum(np.linalg.norm(mid, axis=1, keepdims=True), 1e-6)
        return self.t[n // 2:n // 2 + len(change)], (change * way).sum(1), change[:, 1] * way[:, 0] - change[:, 0] * way[:, 1]


def field(rise=(0, 0), grip=1.0, **more):
    return merge(FIELD, plane=list(rise), grip=grip, **more)


def play(where="field", width=320, height=180, replace=None):
    return game(project, width, height, replace=replace, query=f"?place={where}")


def still(g):
    """The photo mode is what stops the game."""
    g.photo(position=[0, 3, 9], target=[0, 0, 0])
    g.page.evaluate(DRIVE)


def drive(g, car=None, place=None, rate=60, seconds=5, put=None, **plan):
    return Run(g.page.evaluate("(o) => drive(o)", {"car": car or CAR, "place": place or field(), "rate": rate, "seconds": seconds, "put": {"at": [0, 0], "heading": 0, **(put or {})}, **plan}))


# Cars that are not in the project.
VAN = merge(CAR, mass=1250, wheelbase=2.75, track=1.5, height=0.66, front=0.52, brakes={"force": 17000, "front": 0.74}, springs={"front": 24000, "rear": 26000}, dampers={"front": 1700, "rear": 1700}, bars={"front": 7000, "rear": 0})
LOW = merge(CAR, mass=700, height=0.36, wheelbase=2.2, front=0.5, brakes={"force": 9500, "front": 0.66}, springs={"front": 30000, "rear": 30000}, dampers={"front": 1300, "rear": 1300}, bars={"front": 9000, "rear": 4000})


# --- the first Monday ---------------------------------------------------------------------------
def starts():
    with game(project, 960, 540) as g:
        g.page.wait_for_timeout(800)
        view = g.photo(position=g.page.evaluate("(() => { const p = game.car.position; return [p.x + 4, p.y + 2, p.z + 5]; })()"), target=g.page.evaluate("game.car.position.toArray()"))
        return float(not g.errors and view.std() > 0.05), {"errors": g.errors[:3]}


def drives():
    with play("pass") as g:
        still(g)
        go = Run(g.page.evaluate("""async (o) => { game.restart(); return drive(o); }""", {"rate": 60, "seconds": 3, "throttle": [[0, 1]]}))
        right = drive(g, seconds=4, put={"speed": 8}, throttle=[[0, 0.3]], steer=[[0, 0.3]])
        back = drive(g, seconds=3, throttle=[[0, 1]], reverse=True)
        stop = drive(g, seconds=8, put={"speed": 15}, brake=[[0, 1]])
        eggs = drive(g, seconds=9, throttle=[[0, 0.25], [5, 0]], brake=[[0, 0], [5, 0.2]], steer=[[0, 0.03]]).eggs
        hard = drive(g, seconds=6, put={"speed": 27}, brake=[[0, 1]]).eggs
        there = g.page.evaluate("""async (place) => { await game.open({ place }); const s = game.road.at(place.goal.along + 3, 1.75), from = game.road.at(place.start.along, 1.75);
          for (let a = place.start.along; a < place.goal.along + 3; a += 8) { const p = game.road.at(a, 1.75); game.put({ at: [p.position.x, p.position.z], heading: p.heading }); game.hands = { brake: 1 }; game.step(1 / 60); }
          game.put({ at: [s.position.x, s.position.z], heading: s.heading }); for (let i = 0; i < 20; i++) game.step(1 / 60); game.hands = null; return game.over; }""", merge(PASS, traffic={"cars": 0, "oncoming": 0}))
    seen = {"gone": float(np.linalg.norm(go.p[-1] - go.p[0])), "turned": float(np.degrees(right.yaw.sum() / 60)), "back": float(back.p[-1, 2]), "left_speed": stop.speed[-1],
            "eggs_after_a_calm_drive": eggs[-1], "eggs_after_a_full_stop": hard[-1], "ferry": there}
    return float(seen["gone"] > 4 and seen["turned"] > 15 and seen["back"] > 1 and seen["left_speed"] < 0.3 and eggs[-1] == 40 and hard[-1] < 39 and "ferry" in there.lower()), seen


def same():
    with play("pass", 640, 360) as g:
        still(g)
        shot = {**g.page.evaluate("(() => { const p = game.road.at(60, 0).position; return { position: [p.x + 6, p.y + 3, p.z + 8], target: p.toArray() }; })()"), "t": 5}
        first = g.photo(**shot)
        g.page.wait_for_timeout(400)
        g.photo(position=[0, 90, 0], target=[90, 0, 0], t=30)
        off = abs(first - g.photo(**shot)).max()
    return grade(off, 0.02, 0.1), {"largest_difference": off}


def pace():
    with play() as g:
        still(g)
        plan = {"seconds": 9, "put": {"speed": 10}, "throttle": [[0, 0.7], [4, 0.2], [7, 0]], "brake": [[0, 0], [7, 0.4]], "steer": [[0, 0], [1, 0.12], [3, -0.15], [5, 0.2]]}
        runs = [drive(g, rate=rate, **plan) for rate in (20, 60, 200)]
    way = np.linalg.norm(np.diff(runs[1].p, axis=0), axis=1).sum()
    off = max(np.linalg.norm(run.p[-1] - runs[1].p[-1]) for run in runs) / way
    return grade(off, 0.02, 0.07), {"end_is_off_by_part_of_the_way": off, "meters": way}


# --- tires ----------------------------------------------------------------------------------------
def braking(g, car, place, speed, pedals):
    """How much of grip times g the car stops with, for each pedal, between 85 and 25 percent of the speed."""
    got = []
    for pedal in pedals:
        run = drive(g, car, place, put={"speed": speed}, seconds=16, brake=[[0, 0], [0.35, pedal], [99, pedal]], smooth=True, stop=speed * 0.2)
        a, b = np.argmax(run.speed < speed * 0.85), np.argmax(run.speed < speed * 0.25)
        long = np.linalg.norm(run.p[b] - run.p[a])
        got.append((run.speed[a] ** 2 - run.speed[b] ** 2) / (2 * long) / (place["grip"] * G) if b > a > 0 else 0)
    return got


def best_stop(car, grip):
    """The hardest stop without a locked wheel, as part of grip times g, for the way this car shares its brakes."""
    lean, front, share = car["height"] / car["wheelbase"], car["front"], car["brakes"]["front"]
    return min(front / (share - grip * lean), (1 - front) / (1 - share + grip * lean))


def stopping(cases):
    """The best stop a driver can get out of the brakes, and what is left when he stands on the pedal."""
    seen, values = [], []
    with play() as g:
        still(g)
        for car, grip, speed in cases:
            locks = best_stop(car, grip) * grip * car["mass"] * G / car["brakes"]["force"]
            got = braking(g, car, field(grip=grip), speed, [locks * k for k in (0.82, 0.88, 0.94, 1.0, 1.06)] + [1])
            low = 0.88 * best_stop(car, grip)
            seen.append([*got, best_stop(car, grip)])
            values.append(min(band(max(got), low, 1.08, 0.12), band(got[-1], 0.62, 1.08, 0.3)))
    return min(values), {"part_of_grip_by_pedal_and_theory": seen}


def stops():
    """Cars so low that their weight stays where it is."""
    flat = merge(CAR, height=0.1, brakes={"front": 0.6})
    return stopping([(flat, 1.0, 25), (flat, 0.35, 14), (merge(flat, mass=1300, front=0.5, brakes={"force": 16000, "front": 0.52}), 0.8, 22)])


def leans_on_brakes():
    """Ours and a tall van. Without the weight that comes forward, the front wheels lock long before the best stop."""
    return stopping([(CAR, 1.0, 25), (CAR, 0.35, 14), (VAN, 0.8, 22)])


def front_slip(run, car):
    """The angle between where the front wheels point and where they go, in degrees."""
    a = (1 - car["front"]) * car["wheelbase"]
    ahead, right = run.ahead[:, [0, 2]], run.right[:, [0, 2]]
    at_front = run.v[:, [0, 2]] + right * (run.yaw * a)[:, None]
    going = np.degrees(np.arctan2((at_front * right).sum(1), (at_front * ahead).sum(1)))
    return run.angle[:, :2].mean(1) - going


def corners():
    """The wheel is turned slowly up to the stop at one speed. The push to the side grows, peaks and falls.
    The cars are so low that no weight moves, and driven at the back, so only the tires in front make the push."""
    seen, values, low = {}, [], merge(CAR, height=0.1, drive="rear")
    with play() as g:
        still(g)
        for name, car, grip, speed in (("dry", low, 1.0, 13), ("snow", low, 0.35, 9), ("light", merge(LOW, height=0.08, drive="rear"), 0.9, 13)):
            run = drive(g, car, field(grip=grip), put={"speed": speed}, seconds=20, steer=[[0, 0], [18, 1], [99, 1]], smooth=True, hold=speed)
            t, _, side = run.push(0.6)
            slip = np.interp(t, run.t, front_slip(run, car))
            top = int(np.argmax(side))
            most, at, end = side[top] / (grip * G), slip[top], np.median(side[-60:]) / (grip * G)
            seen[name] = [most, at, end]
            values += [band(most, 0.76, 1.06, 0.2), band(at, 2.5, 15, 5), grade(end / most, 0.95, 1.0)]
        slow = drive(g, seconds=14, put={"speed": 2.5}, steer=[[0, 1]], hold=2.5)
        radius = slow.speed[-120:].mean() / abs(slow.yaw[-120:].mean())
        rear, mid = CAR["wheelbase"] / np.tan(np.radians(CAR["steering"])), CAR["front"] * CAR["wheelbase"]
        values.append(band(radius / np.hypot(rear, mid), 0.88, 1.15, 0.2))
    return min(values), {"most_slip_at_the_stop": list(seen.values()), "turning_circle_at_walking_pace_m": radius, "geometry_m": float(np.hypot(rear, mid))}


def budget():
    """One tire has one grip, whatever it is used for."""
    with play() as g:
        still(g)
        totals, sides = [], {}
        for steer in (0.12, 0.25, 0.5):
            for pedal in (0, 0.5, 1):
                run = drive(g, put={"speed": 20}, seconds=1.8, steer=[[0, 0], [0.3, steer], [9, steer]], brake=[[0, 0], [0.5, 0], [0.7, pedal], [9, pedal]], smooth=True)
                t, along, side = run.push(0.25)
                late = (t > 0.9) & (np.interp(t, run.t, run.speed) > 5)
                totals.append(np.hypot(along, side)[late].max() / G)
                sides[steer, pedal] = side[late].mean() / G
        lost = min(sides[steer, 1] / max(sides[steer, 0], 0.05) for steer in (0.12, 0.25, 0.5))
        kept = sides[0.12, 0]
    return min(grade(max(totals), 1.1, 1.3), grade(lost, 0.65, 0.95), float(kept > 0.25)), {"most_of_both_in_g": max(totals), "cornering_left_under_full_brakes": lost, "cornering_g": list(sides.values())}


def holds():
    """Parked on a hill the car stays. On ice it slides down as fast as the slope makes it."""
    creep = []
    with play() as g:
        still(g)
        for rise, rate, pedals in (((0, -0.18), 60, {"handbrake": [[0, 1]]}), ((0.2, 0), 60, {"brake": [[0, 1]]}), ((0.1, 0.12), 25, {"handbrake": [[0, 1]], "brake": [[0, 1]]}), ((0, -0.15), 200, {"brake": [[0, 0.8]]})):
            run = drive(g, place=field(rise), rate=rate, seconds=25, **pedals)
            creep.append(np.linalg.norm(run.p[-1] - run.p[int(2 * rate)]))
        ice = drive(g, place=field((0.3, 0), grip=0.1), seconds=3, brake=[[0, 1]], handbrake=[[0, 1]])
        tilt = np.arctan(0.3)
        slides = (np.linalg.norm(ice.v[-1]) - np.linalg.norm(ice.v[59])) / 2 / (G * (np.sin(tilt) - 0.1 * np.cos(tilt)))
        free = drive(g, place=field((0, 0.12)), seconds=1.2)
        rolls = np.linalg.norm(free.v[-1]) / 1.2 / (G * np.sin(np.arctan(0.12)))
    return min(grade(max(creep), 0.03, 0.3), band(slides, 0.8, 1.25, 0.3), band(rolls, 0.5, 1.06, 0.3)), {"creep_m_in_23_s": creep, "slides_on_ice_part_of_theory": slides, "rolls_free_part_of_theory": rolls}


# --- weight ---------------------------------------------------------------------------------------
def loads():
    """The weight that moves onto the front and the outer wheels is mass times push times height over base."""
    seen, values = {}, []
    with play() as g:
        still(g)
        for name, car in (("ours", CAR), ("van", VAN), ("low", LOW)):
            weight, L, h, w = car["mass"] * G, car["wheelbase"], car["height"], car["track"]
            rest = drive(g, car, seconds=3, brake=[[0, 1]]).load[-30:].mean(0)
            run = drive(g, car, put={"speed": 24}, seconds=2.2, brake=[[0, 0], [0.4, 0.33], [9, 0.33]], smooth=True)
            late = run.t > 1.6
            slow = -np.polyfit(run.t[late], run.speed[late], 1)[0]
            forward = (run.load[late, :2].sum(1).mean() - rest[:2].sum()) / (car["mass"] * slow * h / L)
            dive = np.degrees(np.arcsin(-run.ahead[late, 1])).mean()
            force = car["mass"] * slow * h / L
            theory = np.degrees((force / (2 * car["springs"]["front"]) + force / (2 * car["springs"]["rear"])) / L)
            turn = drive(g, car, put={"speed": 14}, seconds=7, steer=[[0, 0], [2, 0.09 * L / 2.4], [99, 0.09 * L / 2.4]], smooth=True, hold=14)
            late = turn.t > 5
            side = (turn.speed * turn.yaw)[late].mean()
            outer = turn.load[late][:, [0, 2]].sum(1).mean() - rest[[0, 2]].sum()
            sideways = outer / (car["mass"] * side * h / w)
            lean = -np.degrees(np.arcsin(turn.right[late, 1])).mean()
            hard = w * w * (sum(car["springs"].values()) / 2 + sum(car["bars"].values())) - weight * h
            lean_theory = np.degrees(car["mass"] * side * h / hard)
            seen[name] = [rest.sum() / weight, rest[:2].sum() / rest.sum(), forward, sideways, dive, theory, -lean, lean_theory, side / G]
            values += [band(rest.sum() / weight, 0.96, 1.04, 0.1), band(rest[:2].sum() / rest.sum(), car["front"] - 0.03, car["front"] + 0.03, 0.08), band(forward, 0.82, 1.22, 0.25), band(sideways, 0.82, 1.22, 0.25),
                       band(dive / theory, 0.5, 1.7, 0.4), band(-lean / lean_theory, 0.5, 1.7, 0.4)]
    return min(values), {"weight_front_forward_sideways_dive_theory_lean_theory_g": list(seen.values())}


def bounces():
    """The body falls a few centimeters and swings at the pitch of its mass and springs, as long as the dampers let it."""
    seen, values = [], []
    with play() as g:
        still(g)
        for car in (CAR, VAN, merge(CAR, springs={"front": 9000, "rear": 8000}, dampers={"front": 450, "rear": 420})):
            run = drive(g, car, seconds=5, rate=120, put={"lift": 0.04})
            y = run.p[:, 1] - run.p[-60:, 1].mean()
            k, c = 2 * sum(car["springs"].values()), 2 * sum(car["dampers"].values())
            low = int(np.argmin(y[:150]))
            high = low + int(np.argmax(y[low:low + 200]))
            swing = 1 / (2 * max(run.t[high] - run.t[low], 1e-3))
            damp = c / (2 * np.sqrt(k * car["mass"]))
            pitch = np.sqrt(k / car["mass"]) / (2 * np.pi) * np.sqrt(1 - damp ** 2)
            fall = np.log(max(-y[low], 1e-6) / max(y[high], 1e-6))
            got = fall / np.hypot(np.pi, fall)
            seen.append([swing, pitch, got, damp])
            values += [band(swing / pitch, 0.88, 1.14, 0.15), band(got / damp, 0.6, 1.6, 0.4), float(-y[low] > 0.004)]
    return min(values), {"swings_per_second_theory_damping_theory": seen}


def mother():
    """Anything at all with the wheel and the pedals, for eight seconds, and the tail never comes round."""
    worst = []
    with play() as g:
        still(g)
        for seed in range(14):
            rng = np.random.default_rng(seed + 40)
            plan = {name: [] for name in ("throttle", "brake", "steer", "handbrake")}
            for t in np.arange(0, 8, 0.5):
                kind = rng.random()
                plan["throttle"].append([t, float(kind < 0.4)])
                plan["brake"].append([t, float(kind > 0.75)])
                plan["handbrake"].append([t, float(rng.random() < 0.3)])
                plan["steer"].append([t, float(np.clip(rng.normal() * 1.1, -1, 1))])
            run = drive(g, seconds=8, put={"speed": float(rng.uniform(12, 30))}, **plan)
            fast = run.speed > 4
            worst.append(np.abs(run.slip[fast]).max())
    return grade(max(worst), 24, 48), {"worst_angle_of_the_body_to_its_way": worst}


# --- engine ---------------------------------------------------------------------------------------
def theory(car, rise=0.0, seconds=60):
    """Full throttle on a straight road, worked out from the manual: the top speed, and the speed over time with quick shifts."""
    e, R, m = car["engine"], car["wheel"]["radius"], car["mass"]
    rpm, nm = np.array(e["torque"]).T
    tilt = np.arctan(rise)

    def pull(v):
        best = 0
        for gear in car["gears"]:
            turns = v / R * gear * car["final"] * 30 / np.pi
            if turns <= e["limit"]:
                best = max(best, np.interp(turns, rpm, nm) * gear * car["final"] * car["efficiency"] / R)
        return best

    def rest(v):
        return 0.5 * AIR * car["drag"] * v * v + car["rolling"] * m * G * np.cos(tilt) + m * G * np.sin(tilt)

    v, dt, line = 0.0, 0.02, []
    heavy = m + 4 * car["wheel"]["inertia"] / R ** 2
    for _ in range(int(seconds / dt)):
        turns = v / R * car["gears"][0] * car["final"] * 30 / np.pi
        push = min(pull(v), car["front"] * m * G) if turns < e["limit"] else pull(v)
        v = max(0.0, v + (push - rest(v)) / (heavy + (e["inertia"] * (max(g for g in car["gears"] if v / R * g * car["final"] * 30 / np.pi <= e["limit"] or g == car["gears"][-1]) * car["final"] / R) ** 2)) * dt)
        line.append(v)
    grid = np.linspace(0.5, 80, 1600)
    left = np.array([pull(x) - rest(x) for x in grid])
    top = grid[np.nonzero(left > 0)[0].max()] if (left > 0).any() else 0
    return top, np.array(line)


TIRED = merge(CAR, mass=1100, drag=1.25, final=4.7, engine={"torque": [[600, 40], [1500, 58], [2500, 66], [3500, 62], [4500, 50], [5000, 40]], "limit": 5000}, gears=[3.9, 2.2, 1.35, 1.0])


def pulls():
    seen, values = {}, []
    with play() as g:
        still(g)
        for name, car, rise in (("ours", CAR, 0), ("uphill", CAR, 0.09), ("tired", TIRED, 0)):
            top, line = theory(car, rise)
            run = drive(g, car, field((0, -rise)), seconds=75, rate=60, throttle=[[0, 1]], every=3)
            real = run.speed[-40:].mean()
            goal = 0.75 * top
            soon, late = (np.argmax(line > goal) + 1) * 0.02, run.t[np.argmax(run.speed > goal)] if (run.speed > goal).any() else 99
            gear = np.array(car["gears"])[np.clip(run.gear[-40:].astype(int) - 1, 0, len(car["gears"]) - 1)]
            turns = np.median(run.rpm[-40:] / (run.speed[-40:] / car["wheel"]["radius"] * gear * car["final"] * 30 / np.pi))
            seen[name] = [real * 3.6, top * 3.6, late, soon, turns, run.rpm.max()]
            values += [band(real / top, 0.95, 1.04, 0.08), band(late / soon, 0.92, 1.4, 0.25), band(turns, 0.96, 1.06, 0.06), float(run.rpm.max() < car["engine"]["limit"] * 1.08)]
        ice = drive(g, place=field(grip=0.12), seconds=4, throttle=[[0, 1]])
        spin = ice.turning[-1, :2].max() * CAR["wheel"]["radius"] / max(ice.speed[-1], 0.1)
        values += [grade(-spin, -1.4, -1.05), grade(ice.speed[-1] / (0.12 * G * 4), 0.75, 1.0)]
        idle = drive(g, seconds=3, brake=[[0, 1]]).rpm[-30:].mean()
        values.append(band(idle / CAR["engine"]["idle"], 0.85, 1.2, 0.2))
    return min(values), {"top_theory_seconds_theory_rpm_maxrpm": list(seen.values()), "wheels_faster_than_the_car_on_ice": spin, "idle": idle}


def climbs():
    """No nervous gearbox on a long hill, and the engine turns as fast as the gear says."""
    counts, gears = [], []
    with play() as g:
        still(g)
        for rise, pedal in ((0.10, 1), (0.10, 0.75), (0.07, 0.85), (0.05, 0.6), (0.13, 1)):
            run = drive(g, place=field((0, -rise)), seconds=70, throttle=[[0, pedal]], every=3)
            late = run.gear[run.t > 28]
            counts.append(int((np.diff(late) != 0).sum()))
            gears.append(int(run.gear.max()))
        flat = drive(g, seconds=45, throttle=[[0, 1]], every=3)
        up = int((np.diff(flat.gear) > 0).sum())
        ratio = np.array(CAR["gears"])[np.clip(flat.gear.astype(int) - 1, 0, 3)] * CAR["final"]
        off = np.abs(flat.rpm / np.maximum(flat.speed / CAR["wheel"]["radius"] * ratio * 30 / np.pi, 1) - 1)[flat.t > 5]
    return grade(max(counts), 2, 5) * float(up >= 2 and flat.gear[-1] == 4) * grade(np.quantile(off, 0.75), 0.08, 0.2), {"engine_off_its_gear": np.quantile(off, [0.5, 0.75, 0.9]), "changes_after_28_s": counts, "highest_gear": gears, "changes_up_on_the_flat": up}


# --- sound ----------------------------------------------------------------------------------------
def samples(g, call, options):
    text = g.page.evaluate("""([call, o]) => { const s = game.sound[call](o), bytes = new Uint8Array(new Float32Array(s).buffer); let text = '';
      for (let k = 0; k < bytes.length; k += 32768) text += String.fromCharCode(...bytes.subarray(k, k + 32768)); return btoa(text); }""", [call, options])
    return np.frombuffer(base64.b64decode(text), np.float32).astype(float), g.page.evaluate("game.sound.rate")


def spectrum(wave, rate):
    n = 1 << 18
    power = np.abs(np.fft.rfft((wave - wave.mean()) * np.hanning(len(wave)), n)) ** 2
    return np.fft.rfftfreq(n, 1 / rate), power


def lines(freq, power, base, highest, wide=0.12):
    """The power around every multiple of a pitch."""
    n = int(highest / base)
    total = np.concatenate([[0], np.cumsum(power)])
    low, high = (np.searchsorted(freq, (np.arange(1, n + 1) + s) * base) for s in (-wide, wide))
    return total[high] - total[low]


def note():
    """A four-stroke with n cylinders fires n / 2 times a turn, never quite evenly."""
    seen, values = [], []
    with play() as g:
        still(g)
        for cylinders, rpm in ((4, 900), (4, 2600), (4, 5000), (3, 2400), (2, 3000), (6, 2000)):
            g.page.evaluate("(car) => game.open({ car })", merge(CAR, engine={"cylinders": cylinders}))
            wave, rate = samples(g, "engine", {"rpm": rpm, "throttle": 0.7, "seconds": 4})
            f, power = spectrum(wave[rate // 2:], rate)
            cycle, high = rpm / 120, min(2500, 24 * rpm / 120 * cylinders)
            half = lines(f, power, cycle, high)
            number = np.arange(1, len(half) + 1)
            fires = half[number % cylinders == 0].sum()
            odd = half[(number % cylinders == 0) & (number // cylinders % 2 == 1)].sum() / fires
            inside = half.sum() / power[(f > cycle * 0.5) & (f < high)].sum()
            rough = half[number % cylinders != 0].sum() / half.sum()
            seen.append([cylinders, rpm, inside, fires / half.sum(), odd, rough])
            values += [grade(-inside, -0.6, -0.4), grade(-odd, -0.15, -0.03), grade(-fires / half.sum(), -0.5, -0.25), grade(-rough, -0.004, -0.0002)]
        g.page.evaluate("(car) => game.open({ car })", CAR)
        off = []
        wave, rate = samples(g, "engine", {"rpm": [[0, 1200], [4, 5200]], "throttle": 1, "seconds": 4})
        for t in (0.6, 1.5, 2.5, 3.4):
            part = wave[int((t - 0.1) * rate):int((t + 0.1) * rate)]
            f, power = spectrum(part, rate)
            true = (1200 + 1000 * t) / 30
            tries = np.linspace(0.8, 1.25, 181)
            off.append(tries[int(np.argmax([lines(f, power, true * s, 1500, 0.06).sum() / lines(f, power, true * s, 1500, 0.5).sum() for s in tries]))] - 1)
        values.append(grade(np.median(np.abs(off)), 0.03, 0.1))
    return min(values), {"cylinders_rpm_on_lines_firing_odd_rough": seen, "pitch_off_while_revving": off}


def voice():
    """On the gas it is louder and brighter. The pipe keeps its own pitch when the engine turns faster."""
    with play() as g:
        still(g)
        (on, rate), (shut, _) = (samples(g, "engine", {"rpm": 2600, "throttle": x, "seconds": 3}) for x in (1, 0))
        louder = np.sqrt((on ** 2).mean() / max((shut ** 2).mean(), 1e-12))
        bright = []
        for wave in (on, shut):
            f, power = spectrum(wave, rate)
            use = (f > 40) & (f < 6000)
            bright.append((f[use] * power[use]).sum() / power[use].sum())
        curves = []
        for rpm in (2000, 3300):
            f, power = spectrum(samples(g, "engine", {"rpm": rpm, "throttle": 0.8, "seconds": 4})[0], rate)
            base = rpm / 30
            level = 10 * np.log10(lines(f, power, base, 3200, 0.3) + 1e-12)
            curves.append((np.arange(1, len(level) + 1) * base, level))
        pitch = np.geomspace(140, 1800, 200)
        spread = lambda shift: np.std(np.interp(pitch, *curves[0]) - np.interp(pitch * shift, *curves[1]))
        stays, moves = spread(1), spread(3300 / 2000)
    return min(grade(-louder, -1.35, -1.05), grade(-bright[0] / bright[1], -1.08, -0.98), grade(stays / moves, 0.8, 1.05)), {"louder_on_the_gas": louder, "brighter": bright[0] / bright[1], "spread_if_the_pipe_stays_db": stays, "spread_if_it_moves_db": moves}


def goes_by():
    """Coming, the pitch is higher by c / (c - v), going, lower by c / (c + v), and loudness falls with distance."""
    seen, values = [], []
    with play() as g:
        still(g)
        for speed, distance in ((16, 4), (30, 6)):
            rpm, seconds = 2400, 6
            wave, rate = samples(g, "passing", {"speed": speed, "distance": distance, "rpm": rpm, "throttle": 0.7, "seconds": seconds})
            fires, tries, got, want, loud = rpm / 30, np.linspace(0.84, 1.16, 321), [], [], []
            for t in (-2.2, -1.2, 1.2, 2.2):
                a = int((seconds / 2 + t - 0.3) * rate)
                f, power = spectrum(wave[a:a + int(0.6 * rate)], rate)
                got.append(tries[int(np.argmax([lines(f, power, fires * s, 2000, 0.05).sum() for s in tries]))])
                want.append(1 / (1 + speed * np.sin(np.arctan2(speed * t, distance)) / SOUND))
            level = lambda t: np.sqrt((wave[int((seconds / 2 + t - 0.15) * rate):int((seconds / 2 + t + 0.15) * rate)] ** 2).mean())
            for t in (-2.5, 2.5):
                loud.append(20 * np.log10(level(0) / max(level(t), 1e-9)) / (20 * np.log10(np.hypot(speed * 2.5, distance) / distance)))
            step = (got[0] + got[1] - got[2] - got[3]) / (want[0] + want[1] - want[2] - want[3])
            seen.append([*got, *want, *loud])
            values += [band(step, 0.75, 1.3, 0.35), grade(np.abs(np.subtract(got, want)).max(), 0.015, 0.05), band(min(loud), 0.55, 1.7, 0.3), band(max(loud), 0.55, 1.7, 0.3)]
    return min(values), {"pitch_4x_theory_4x_loudness_part_of_theory": seen}


# --- rust -----------------------------------------------------------------------------------------
SIDE = {"position": [-9, 0.95, 0.2], "target": [0, 0.72, 0.2], "fov": 26}


def rusting():
    """The same side of the same car over the years. Rust = red compared with the car as it was new."""
    W, H = 960, 540
    marks = [[-0.79, 0.58, -0.15], [-0.77, 0.60, 1.62], [-0.78, 0.66, -1.55]]
    blue = merge(CAR, color="#3f6fae", scratches=marks, seams=[])
    shot = {**SIDE, "hide": ["crate", "traffic", "scenery"]}
    with play(width=W, height=H) as g:
        still(g)
        look = lambda car, **more: (g.page.evaluate("(o) => game.open(o)", {"car": car, "place": field()}), g.page.evaluate("game.put({ at: [0, 0], heading: 0 }); game.hands = { brake: 1 }; for (let i = 0; i < 60; i++) game.step(1 / 60);"), g.photo(**shot, **more))[-1]
        body = np.abs(look(blue, age=0) - look(merge(blue, color="#c9c9c9"), age=0)).max(-1) > 0.06
        look(blue, age=0)
        views = {age: g.photo(**shot, age=age) for age in (0, 40, 5, 12, 20, 30)}
        again = g.photo(**shot, age=12)
        seams = look(merge(CAR, color="#3f6fae", scratches=[]), age=40)
        fresh = g.photo(**shot, age=0)
    red = lambda view: view[..., 0] - view[..., 2]
    body = ndimage.binary_opening(body, iterations=2)
    area = body.sum()
    rust = {age: body & (red(view) - red(views[0]) > 0.13) for age, view in views.items()}
    part = {age: rust[age].sum() / area for age in sorted(rust)}
    ages = [5, 12, 20, 30, 40]
    lost = max((rust[a] & ~rust[b]).sum() / max(rust[a].sum(), 40) for a, b in zip(ages, ages[1:]))
    scale = H / (2 * np.tan(np.radians(13)) * 8.2)  # pixels for a meter on the near side of the car
    z0 = (CAR["front"] - 0.5) * CAR["wheelbase"]
    yy, xx = np.mgrid[0:H, 0:W]
    spots = [(W / 2 + (z + z0 - 0.2) * scale, H / 2 - (y - 0.72) * scale) for _, y, z in marks]
    far = np.min([np.hypot(xx - x, yy - y) for x, y in spots], axis=0) / scale
    first = next((a for a in ages if part[a] > 0.004), 40)
    near = body & (far < 0.25)
    rich = (rust[first] & near).sum() / max(rust[first].sum(), 1) / (near.sum() / area)
    reached = min(float((rust[40] & (np.hypot(xx - x, yy - y) < 0.12 * scale)).any()) for x, y in spots)
    creeps = []
    for a, b in zip(ages, ages[1:]):
        new = rust[b] & ~rust[a]
        if rust[a].sum() > 60 and new.sum() > 60:
            creeps.append(np.percentile(ndimage.distance_transform_edt(~ndimage.binary_dilation(rust[a]))[new] / scale, 75))
    names, count = ndimage.label(ndimage.binary_closing(rust[30], iterations=1))
    largest = names == 1 + int(np.argmax(np.bincount(names.ravel())[1:])) if count else rust[30]
    edge = sum(np.abs(np.diff(np.pad(largest, 1).astype(int), axis=k)).sum() for k in (0, 1))
    ragged = edge ** 2 / (4 * np.pi * max(largest.sum(), 1))
    along_seams = (body & (red(seams) - red(fresh) > 0.13)).sum() / area
    seen = {"part_of_the_side_at_5_12_20_30_40": [part[a] for a in ages], "goes_back_to_paint": lost, "times_likelier_near_a_scratch": rich, "every_scratch_rusts": reached, "creeps_m": creeps, "ragged_edge": ragged, "from_the_seams_alone": along_seams, "same_age_same_car": float(np.abs(again - views[12]).max())}
    return min(grade(lost, 0.05, 0.2), grade(part[5], 0.1, 0.25), band(part[40], 0.1, 0.9, 0.08), grade(part[12] - part[30], -0.04, 0), grade(-rich, -2.5, -1.2), reached, grade(max(creeps, default=9), 0.25, 0.6), grade(-ragged, -3.0, -2.0), grade(-along_seams, -0.03, 0),
               grade(seen["same_age_same_car"], 0.03, 0.2)), seen


def dull():
    """Seen flat along the side, paint mirrors the sky and rust does not. The sky is white once and black once."""
    marks = [[-0.79, y, z] for y in (0.40, 0.52, 0.64) for z in (-0.6, -0.3, 0.0, 0.3, 0.6)]
    black = merge(CAR, color="#101010", scratches=marks)
    shot = {"position": [-1.75, 0.75, -5.2], "target": [-0.8, 0.55, 0], "fov": 16, "hide": ["crate", "scenery"]}
    mirror, view = {}, {}
    for name, value in (("white", 1), ("black", 0)):
        with play(width=960, height=540, replace={"sky.jpg": png(np.full((64, 128, 3), value, np.float32))}) as g:
            still(g)
            g.page.evaluate("async (o) => { await game.open(o); game.put({ at: [0, 0], heading: 0 }); }", {"car": black, "place": field()})
            view[name] = {age: g.photo(**shot, age=age).astype(float) for age in (0, 40)}
            if value:
                g.page.evaluate("async (o) => { await game.open(o); game.put({ at: [0, 0], heading: 0 }); }", {"car": merge(black, color="#b0b0b0"), "place": field()})
                body = np.abs(g.photo(**shot, age=0) - view[name][0]).max(-1) > 0.08
    red = lambda v: v[..., 0] - v[..., 2]
    rust = ndimage.binary_erosion(body & (red(view["white"][40]) - red(view["white"][0]) > 0.06), iterations=2)
    linear = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)[..., 2]
    for age in (0, 40):
        mirror[age] = (linear(view["white"][age]) - linear(view["black"][age]))[rust].mean() if rust.sum() > 80 else 0
    left = mirror[40] / max(mirror[0], 1e-4)
    return grade(left, 0.6, 0.95) * float(rust.sum() > 80), {"sky_left_in_the_rust": left, "sky_in_the_paint": mirror[0], "pixels": int(rust.sum())}


# --- traffic --------------------------------------------------------------------------------------
WATCH = """async ({ place, seconds, rate, block }) => {
  await game.open({ place });
  const road = game.road, long = road.length, out = [], cars = () => game.traffic.cars; let least = 1e9, through = 0;
  if (block !== undefined && block !== null) { const s = road.at(block, road.width / 4); game.put({ at: [s.position.x, s.position.z], heading: s.heading }); }
  else game.put({ at: [900, 900], heading: 0 });
  game.hands = { brake: 1, handbrake: 1 };
  const n = Math.round(seconds * rate), each = Math.max(1, Math.round(rate / 2));
  for (let i = 0; i < n; i++) {
    game.step(1 / rate);
    if (i % Math.max(1, Math.round(rate / 10)) === 0) {
      const mine = block !== undefined && block !== null && i > 8 * rate ? road.find(game.car.position.x, game.car.position.z).along : null;
      for (const way of [1, -1]) { const lane = cars().filter((c) => c.way === way).map((c) => [c.along, c.length]); if (way > 0 && mine !== null) lane.push([mine, 3.95]);
        lane.sort((a, b) => a[0] - b[0]); lane.forEach(([at, size], k) => { if (lane.length > 1) { const [next, other] = lane[(k + 1) % lane.length]; least = Math.min(least, ((next - at) % long + long) % long - (size + other) / 2); } }); }
    }
    if (i % each === each - 1) out.push(cars().map((c) => [c.along, c.speed]));
  }
  game.hands = null;
  return { out, least, long, ids: cars().map((c) => c.way) }; }"""


def watch(g, place, seconds, rate=20, block=None):
    got = g.page.evaluate(WATCH, {"place": place, "seconds": seconds, "rate": rate, "block": block})
    return np.array(got["out"], float), got["least"], got["long"], np.array(got["ids"])


def follows():
    with play("ring") as g:
        still(g)
        rows, least, long, ids = watch(g, PASS, 100, block=300)
        ours = rows[-1][ids > 0]
        back = np.sort((300 - ours[:, 0]) % long)
        behind = ours[np.argsort((300 - ours[:, 0]) % long)]
        waits, gap = behind[0, 1], back[0] - 3.95
        queue = float((behind[:4, 1] < 0.3).mean())
        moving = rows[int(len(rows) * 0.7):, ids < 0, 1].mean()
        dense, tight, _, _ = watch(g, merge(RING, traffic={"cars": 30}), 90)
        slows = dense[-60:, :, 1].mean()
        free, _, _, _ = watch(g, merge(RING, traffic={"cars": 4}), 60)
        fast = free[-40:, :, 1].mean()
        a, b = (watch(g, PASS, 30, rate=rate)[0][-1, :, 0] for rate in (20, 100))
        off = np.abs((a - b + long / 2) % long - long / 2).max()
    seen = {"smallest_gap_m": min(least, tight), "gap_to_me_m": gap, "speed_behind_me": waits, "part_of_the_queue_that_waits": queue, "oncoming_speed": moving, "speed_when_full": slows, "speed_when_empty": fast, "frame_rate_moves_them_m": off}
    return min(grade(-min(least, tight), -0.3, 0), band(gap, 0.3, 12, 3), grade(waits, 0.1, 1), queue, grade(-moving, -5, -2), grade(slows, 5, 7.5), grade(-fast, -7, -5), grade(off, 1.5, 6)), seen


CUT = """async ({ place, gap, slower, seconds }) => {
  await game.open({ place }); const road = game.road, car = () => game.traffic.cars[0], dt = 1 / 50, out = []; game.hands = { brake: 1 };
  const put = (along, speed, side) => { const s = road.at(along, side); game.put({ at: [s.position.x, s.position.z], heading: s.heading, speed }); };
  let mine = 0;
  for (let i = 0; i < 50 * 40; i++) { put(car().along + 900, 0, 12); game.step(dt); }
  const v = car().speed; mine = car().along + gap + 3.95;
  for (let i = 0; i < 50 * 2; i++) { put(mine, v - slower, 8); game.step(dt); mine += v * dt; }
  mine = car().along + gap + 3.95;
  for (let i = 0; i < seconds * 50; i++) { put(mine, v - slower, road.width / 4); game.step(dt); mine += (v - slower) * dt; out.push([car().speed, ((mine - car().along) % road.length + road.length) % road.length - 3.95]); }
  game.hands = null; return out; }"""


def cuts_in():
    """Kesting 2010, figures 3 and 4: 10 m at the same speed is no emergency, 10 m at 30 km/h less is one."""
    big = [[round(400 * float(np.cos(a)), 3), 0, round(400 * float(np.sin(a)), 3)] for a in np.linspace(0, 2 * np.pi, 60, endpoint=False)]
    place = merge(RING, road={"points": big, "width": 7}, traffic={"cars": 1, "speed": 22})
    with play("ring") as g:
        still(g)
        calm, hard = (np.array(g.page.evaluate(CUT, {"place": place, "gap": 10, "slower": slower, "seconds": 14})) for slower in (0, 8.3))
    brake = lambda run: -((run[10:, 0] - run[:-10, 0]) / 0.2).min()
    seen = {"brakes_when_calm": brake(calm), "gap_after": calm[-1, 1], "gives_way_m": calm[-1, 1] - 10, "brakes_in_need": brake(hard), "smallest_gap": hard[:, 1].min(), "speed_before": calm[0, 0]}
    left = float(calm[0, 0] > 15 and min(calm[:, 1].min(), hard[:, 1].min()) > 0.3 and hard[:, 1].max() < 700)
    return left * min(grade(brake(calm), 2.4, 4.0), grade(-seen["gives_way_m"], -3.5, -0.5), band(brake(hard), 2.5, 9.5, 1.5)), seen


def jams():
    """22 cars on a ring of 230 m, as Sugiyama tried it with real drivers in 2008."""
    with play("ring") as g:
        still(g)
        rows, least, long, _ = watch(g, RING, 600)
    late = rows[-240:]
    cells = np.arange(0, long, 2.0)
    grid = np.array([np.interp(cells, *np.concatenate([r[np.argsort(r[:, 0])] + [[s, 0]] for s in (-long, 0, long)]).T) for r in late])
    grid -= grid.mean()
    wave, best = 0, -1
    for move in np.arange(-15, 15.01, 0.25):
        score = np.mean([np.mean(grid[:-k] * np.array([np.interp((cells + move * k / 2) % long, np.append(cells, long), np.append(row, row[0])) for row in grid[k:]])) for k in (4, 10, 16)])
        if score > best:
            best, wave = score, move
    slow, fast = np.median(late[:, :, 1].min(1)), np.median(late[:, :, 1].max(1))
    seen = {"slowest_and_fastest": [slow, fast], "wave_km_h": wave * 3.6, "spread_at_the_start": float(np.ptp(rows[8:24, :, 1], axis=1).max()), "smallest_gap_m": least}
    return min(grade(slow, 1.2, 2.6), grade(-(fast - slow), -3.5, -1.5), band(wave * 3.6, -30, -5, 4), grade(-least, -0.3, 0), grade(seen["spread_at_the_start"], 2.5, 4.5)), seen


def flows():
    """The same ring with ten cars stays calm."""
    with play("ring") as g:
        still(g)
        rows, least, _, _ = watch(g, merge(RING, traffic={"cars": 10}), 240)
    calm = rows[-120:, :, 1]
    spread = float(np.ptp(calm, axis=1).max())
    return min(grade(spread, 1.0, 3.0), grade(-calm.mean(), -6.5, -4.5), grade(-least, -0.3, 0)), {"spread": spread, "speed": calm.mean(), "smallest_gap_m": least}


# --- the last week --------------------------------------------------------------------------------
def slides():
    """The handbrake brings the tail round. Somebody who steers against it gets the car back, somebody who does not is turned around."""
    with play() as g:
        still(g)
        pull = drive(g, seconds=4, put={"speed": 15}, steer=[[0, 0.5]], handbrake=[[0, 0], [0.3, 1], [2.2, 0]])
        round_ = np.abs(pull.slip[pull.speed > 2]).max()
        plan = {"seconds": 5, "put": {"speed": 17}, "steer": [[0, 0.35]], "handbrake": [[0, 0], [0.3, 1]]}
        caught = drive(g, catch=16, **plan)
        left = drive(g, **plan)
        end = np.abs(caught.slip[-60:]).max() if caught.speed[-1] > 2 else 90
        most = np.abs(caught.slip[caught.speed > 2]).max()
        gone = np.abs(left.slip[left.speed > 2]).max()
        locked = np.abs(pull.turning[(pull.t > 1) & (pull.t < 1.8), 2:]).max() * CAR["wheel"]["radius"] / 12
    seen = {"tail_comes_round_deg": round_, "caught_most": most, "caught_at_the_end": end, "caught_speed": caught.speed[-1], "not_caught": gone, "rear_wheels_turn_under_the_handbrake": locked}
    return min(grade(-round_, -60, -25), grade(end, 8, 25), grade(most, 60, 95), grade(-gone, -60, -30)), seen


def bars():
    """A stiffer bar puts more of the load change on its own axle, and that axle lets go first."""
    seen = []
    with play() as g:
        still(g)
        for front, rear in ((14000, 0), (0, 14000)):
            car = merge(CAR, bars={"front": front, "rear": rear})
            run = drive(g, car, put={"speed": 17}, seconds=16, steer=[[0, 0], [16, 0.42]], smooth=True, hold=17)
            t, _, side = run.push(0.5)
            slip = np.interp(t, run.t, front_slip(run, car))
            b = car["front"] * car["wheelbase"]
            back = run.v[:, [0, 2]] - run.right[:, [0, 2]] * (run.yaw * b)[:, None]
            rear_slip = np.interp(t, run.t, -np.degrees(np.arctan2((back * run.right[:, [0, 2]]).sum(1), (back * run.ahead[:, [0, 2]]).sum(1))))
            use = (side > 0.62 * G) & (side < 0.72 * G) & (t < t[np.argmax(side > 0.72 * G)] if (side > 0.72 * G).any() else True)
            moved = run.load[:, 0] - run.load[:, 1], run.load[:, 2] - run.load[:, 3]
            share = np.interp(t, run.t, moved[0] / np.maximum(moved[0] + moved[1], 1))[use].mean()
            seen.append([(slip - rear_slip)[use].mean(), share, side.max() / G, np.abs(run.slip[run.speed > 4]).max()])
    more = seen[0][0] - seen[1][0]
    # Beyond the limit: with the bar in front the car runs wide, with the bar at the back the tail goes further out.
    return min(grade(-more, -0.45, -0.05), grade(-(seen[0][1] - seen[1][1]), -0.25, -0.05)), {"front_minus_rear_slip_share_of_load_most_g_worst_angle": seen, "difference_deg": more}


def shown():
    """In the crowd a car looks like the same car alone, and every car of the queue is there in its color."""
    summer = merge(PASS, traffic={"cars": 96, "oncoming": 64, "speed": 11})
    W, H, off, there = 960, 540, [], []
    with play("ring", W, H) as g:
        still(g)
        g.page.evaluate("(place) => game.open({ place })", summer)
        cars = g.page.evaluate("game.traffic.cars.map((c) => ({ id: c.id, way: c.way, along: c.along, side: c.side, color: c.color, age: c.age, at: c.position.toArray() }))")
        for car in (cars[5], cars[13], cars[100]):
            spot = g.page.evaluate("([a, s]) => { const p = game.road.at(a, s); return { at: p.position.toArray(), heading: p.heading }; }", [car["along"], car["side"]])
            turn = np.radians(spot["heading"] + (180 if car["way"] < 0 else 0))
            ahead, right = np.array([np.sin(turn), 0, -np.cos(turn)]), np.array([np.cos(turn), 0, np.sin(turn)])
            view = {"position": (np.array(spot["at"]) - 3.6 * right + 3.4 * ahead + [0, 1.5, 0]).tolist(), "target": (np.array(spot["at"]) + [0, 0.7, 0]).tolist(), "fov": 45}
            g.page.evaluate("(place) => game.open({ place })", summer)
            crowd = g.photo(**view, hide=["car", "crate", "scenery"])
            empty = g.photo(**view, hide=["car", "crate", "scenery", "traffic"])
            g.page.evaluate("([car, at, heading]) => game.open({ car }).then(() => { game.put({ at, heading }); game.hands = { brake: 1, handbrake: 1 }; })", [merge(CAR, color=car["color"], age=car["age"]), (np.array(spot["at"]) + ahead * (CAR["front"] - 0.5) * CAR["wheelbase"])[[0, 2]].tolist(), float(np.degrees(turn))])
            single = g.photo(**view, hide=["crate", "scenery", "traffic"])
            g.page.evaluate("(car) => game.open({ car })", CAR)
            mask = np.abs(single - empty).max(-1) > 0.04
            mask[:, :W // 5] = mask[:, -W // 5:] = False
            soft = lambda v: ndimage.uniform_filter(v, (5, 5, 1))
            off.append(float(np.abs(soft(crowd) - soft(single))[mask].mean()))
        view = {"position": [265, 80, 150], "target": [175, 12, 60], "fov": 42}
        full, bare = (g.photo(**view, hide=["scenery", "car", *more]) for more in ([], ["traffic"]))
        from kit import camera_axes
        p = (np.array([c["at"] for c in cars]) + [0, 0.7, 0] - view["position"]) @ camera_axes(view["position"], view["target"]).T
        tall = np.tan(np.radians(view["fov"]) / 2)
        x, y = (p[:, 0] / -p[:, 2] / tall * H / W + 1) / 2 * W, (1 - p[:, 1] / -p[:, 2] / tall) / 2 * H
        changed = np.abs(full - bare).max(-1) > 0.05
        for i in np.nonzero((p[:, 2] < 0) & (p[:, 2] > -390) & (x > 8) & (x < W - 8) & (y > 8) & (y < H - 8))[0]:
            there.append(changed[int(y[i]) - 3:int(y[i]) + 4, int(x[i]) - 3:int(x[i]) + 4].any())
    return min(grade(max(off), 0.03, 0.09), grade(-np.mean(there), -0.9, -0.6)), {"close_up_differs_by": off, "cars_in_view": len(there), "that_are_drawn": float(np.mean(there))}


def smooth():
    """August at 1080p, a moment of the queue from the driver's seat and one from the hill. A laptop has a quarter of the speed."""
    summer = merge(PASS, traffic={"cars": 96, "oncoming": 64, "speed": 11})
    with play("ring", 1920, 1080) as g:
        still(g)
        g.page.evaluate("(place) => game.open({ place })", summer)
        g.page.evaluate("game.hands = { brake: 1 }; for (let i = 0; i < 300; i++) game.step(1 / 30);")
        behind = g.page.evaluate("(() => { const p = game.road.at(1040, 1.75).position, q = game.road.at(1090, 0).position; return { position: [p.x, p.y + 2.4, p.z], target: [q.x, q.y + 1, q.z] }; })()")
        # Other programs can only make a frame slower, so the fast ones of two rounds are the ones to believe.
        views = {**behind, "fov": 55}, {"position": [265, 80, 150], "target": [175, 12, 60], "fov": 42}
        near, wide = np.min([[g.frame_ms(frames=30, share=(0.1, 0.3), **view) for view in views] for _ in range(2)], axis=0)
        step = g.page.evaluate("(() => { const all = []; for (let k = 0; k < 9; k++) { const s = performance.now(); for (let i = 0; i < 30; i++) game.step(1 / 60); all.push((performance.now() - s) / 30); } return all.sort((a, b) => a - b)[4]; })()")
    worst = max(near, wide) + step
    return grade(worst, 7, 16), {"frame_ms_in_the_queue": near, "frame_ms_from_the_hill": wide, "step_ms": step}


check("boots", "the game starts without errors", starts)
check("drive", "it drives, turns, stops, carries eggs and meets the ferry", drives)
check("still", "the same photo twice is the same picture", same)
check("pace", "the frame rate changes nothing", pace)
check("stop", "it stops as short as the grip allows", stops)
check("corner", "the side push peaks and falls, and slow it follows the wheel", corners)
check("budget", "braking takes away from cornering", budget)
check("hill", "it stands on a hill and slides on ice", holds)
check("weight", "the load moves with the push and the body leans with it", loads)
check("springs", "it swings at the pitch of its springs", bounces)
check("brakes", "the weight on the front wheels helps it stop", leans_on_brakes)
check("tame", "it never spins around", mother)
check("engine", "it pulls as the manual says", pulls)
check("gearbox", "it changes gears calmly", climbs)
check("note", "every cylinder is heard", note)
check("note", "gas and pipe", voice)
check("passby", "a car goes by", goes_by)
check("rust", "it starts at a scratch and creeps", rusting)
check("rust", "rust does not shine", dull)
check("follow", "they keep their distance and stop for me", follows)
check("cutin", "calm when someone squeezes in", cuts_in)
check("jam", "a jam out of nothing", jams)
check("jam", "none with ten cars", flows)
check("slide", "the tail comes round and can be caught", slides)
check("bars", "the bars change which end lets go", bars)
check("crowd", "all cars are there, and close ones look as before", shown)
check("crowd", "it runs on a laptop", smooth, by_itself=True)

if __name__ == "__main__":
    # Each worker keeps one browser and takes the next check when it is done. The frame time is taken when nothing else runs.
    with ProcessPoolExecutor(2) as pool:
        done = [one for some in pool.map(run, [[i] for i in range(len(checks))]) for one in some]
    done += [one for i in range(len(alone)) for one in run([len(checks) + i])]
    done = [result for _, result in sorted(done, key=lambda one: one[0])]
    failed = [f"{c['group']}: {c['name']} ({c['value']})" for c in done if not c["pass"]]
    print(json.dumps({"probe": "forty-eggs", "passed": not failed, "failed": failed, "checks": done}))
    sys.exit(1 if failed else 0)
