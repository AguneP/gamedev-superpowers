import { DAY } from './day.js';

// Pressures in mmHg, flow in ml/s, radius in mm, length in m.
const HEART = 95, SPENT = 25, VEINS = 5, HEART_LIMIT = 0.15;
const THICK = 8 * 0.0035 / Math.PI / 133.322 * 1e6; // Poiseuille: resistance = THICK * length / radius^4, blood of 3.5 mPa s
const ORIFICE = 1060 / 2 / 133.322; // Bernoulli: what it costs to leave through a hole, mmHg per (m/s)^2
const FASTEST_CLOT = 70;

/** The heartbeat at a place where it has been going on for `phase` beats: steep rise, notch, slow fall. Between 0 and 1. */
export function wave(phase) {
  const p = phase - Math.floor(phase), bump = (at, wide) => Math.exp(-(((p - at) / wide) ** 2));
  return bump(0.16, 0.075) + 0.42 * bump(0.38, 0.1) + 0.2 * bump(0.56, 0.16);
}
/** The same in GLSL. */
export const WAVE = `float wave(float phase) {
  float p = fract(phase);
  return exp(-pow((p - .16) / .075, 2.)) + .42 * exp(-pow((p - .38) / .1, 2.)) + .2 * exp(-pow((p - .56) / .16, 2.));
}`;
const WAVE_MEAN = Array.from({ length: 400 }, (_, i) => wave(i / 400)).reduce((a, b) => a + b) / 400;

/** Moens and Korteweg: thin arteries are stiffer for their size, and the pulse runs faster in them. In m/s. */
export const pulseSpeed = (radius) => Math.min(13, 5.2 * (6 / radius) ** 0.24);

/** Where the blood goes. Arteries push it to their tips, every artery tip hands it to a vein tip, veins collect it. */
export class Blood {
  constructor({ list, tipOf }, heart) {
    this.list = list;
    this.heart = heart;
    this.tipOf = tipOf;
    this.reset();
  }

  reset() {
    this.wounds = new Map();
    this.lost = 0;
    this.kids = [];
    this.arrives = [];
    this.long = [];
    this.bed = new Map();
    this.need = new Float64Array(this.tipOf.artery.length);
    this.feeder = [...this.tipOf.artery];
    this.feeds = new Map(this.feeder.map((id, tip) => [id, tip]));
    this.grew(0);
    this.settleBeds();
    this.solve();
    this.tipOf.artery.forEach((id, tip) => { this.need[tip] = this.flow[id]; });
  }

  /** Takes in the vessels from `start` on. */
  grew(start) {
    for (let i = start; i < this.list.length; i++) {
      const { parent, path, radius, kind } = this.list[i];
      let long = 0;
      for (let k = 1; k < path.length; k++) long += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]);
      this.long[i] = long;
      this.kids[i] = [];
      if (parent !== null) this.kids[parent].push(i);
      // Seconds the pulse needs from the heart to the end of this vessel.
      this.arrives[i] = kind === 'vein' ? 0 : (parent === null ? 0 : this.arrives[parent]) + long / pulseSpeed(radius);
    }
    this.up = Int32Array.from(this.list, ({ parent }) => parent ?? -1);
    this.vein = Uint8Array.from(this.list, ({ kind }) => kind === 'vein');
    this.resist = Float64Array.from(this.list, ({ radius }, i) => THICK * this.long[i] / radius ** 4);
    this.flow = new Float64Array(this.list.length);
    this.from = new Float64Array(this.list.length);
    this.to = new Float64Array(this.list.length);
  }

  /** The finest vessels open just so far that every patch of skin gets the same. */
  settleBeds(share = 1) {
    const { list } = this, tips = new Float64Array(list.length), drop = new Float64Array(list.length);
    for (let i = list.length - 1; i >= 0; i--) if (list[i].kind === 'artery') {
      if (this.feeds.has(i)) tips[i] += 1;
      if (list[i].parent !== null) tips[list[i].parent] += tips[i];
    }
    let sum = 0;
    for (let i = 0; i < list.length; i++) if (list[i].kind === 'artery') {
      drop[i] = (list[i].parent === null ? 0 : drop[list[i].parent]) + tips[i] * this.resist[i];
      if (this.feeds.has(i)) sum += drop[i];
    }
    this.each ||= 32 / (sum / this.feeds.size);
    for (const i of this.feeds.keys()) this.bed.set(i, Math.max(3, HEART - SPENT - 3 - this.each * drop[i]) / this.each / share);
  }

  /** Pressure and flow everywhere. A wound is a hole with nothing behind it, so what it feeds gets nothing. */
  solve() {
    const { list, kids, flow, from, to, wounds, up, vein, resist } = this, n = list.length, open = new Float64Array(n), behind = new Float64Array(n);
    this.end = new Float64Array(n);
    const beds = new Float64Array(n), holes = new Map([...wounds].filter(([id]) => !vein[id]).map(([id, wound]) => [id, wound.flow || 0]));
    for (const [id, bed] of this.bed) beds[id] = bed;
    for (let round = 0, off = 1; off > 0.002 && round < 40; round++) {
      off = 0;
      for (let i = n - 1; i >= 0; i--) {
        if (vein[i]) continue;
        let path = 0, push = 0, resists = resist[i];
        if (holes.has(i)) {
          resists /= 2;
          const area = Math.PI * list[i].radius ** 2 * wounds.get(i).open * Math.min(1, 0.25 + 0.3 * list[i].radius); // small ones pull themselves together
          path = area > 1e-6 ? 1 / (ORIFICE * Math.max(holes.get(i), 0.01) / area ** 2 + 0.02 * resist[i]) : 0;
        } else {
          for (const kid of kids[i]) { path += open[kid]; push += open[kid] * behind[kid]; }
          if (beds[i]) { path += 1 / beds[i]; push += SPENT / beds[i]; }
        }
        open[i] = path > 0 ? 1 / (resists + 1 / path) : 0;
        behind[i] = path > 0 ? push / path : 0;
      }
      for (let i = 0; i < n; i++) {
        if (vein[i]) continue;
        const parent = up[i], cut = holes.has(i), dead = parent >= 0 && this.end[parent] < 0;
        if (parent < 0) {
          flow[i] = open[i] ? (HEART - behind[i]) / (HEART_LIMIT + 1 / open[i]) : 0;
          from[i] = HEART - flow[i] * HEART_LIMIT;
        } else {
          from[i] = dead ? 0 : to[parent];
          flow[i] = dead ? 0 : (from[i] - behind[i]) * open[i];
        }
        to[i] = Math.max(0, from[i] - flow[i] * resist[i] * (cut ? 0.5 : 1));
        this.end[i] = cut || dead ? -1 : 0;
      }
      for (const [id, was] of holes) {
        off = Math.max(off, Math.abs(was - flow[id]) / Math.max(flow[id], 1e-6));
        holes.set(id, was ? (was + flow[id]) / 2 : flow[id]);
      }
    }
    for (const [id, now] of holes) wounds.get(id).flow = now;
    this.collect();
  }

  /** What the veins carry back. A cut vein loses what comes from behind it, and valves keep the rest where it is. */
  collect() {
    const { list, flow, from, to, tipOf, wounds } = this;
    for (let i = 0; i < list.length; i++) if (this.vein[i]) flow[i] = 0;
    this.feeder.forEach((id, tip) => { flow[tipOf.vein[tip]] += this.need[tip] ? this.fed(tip) * this.need[tip] : flow[id]; });
    for (let i = list.length - 1; i >= 0; i--) {
      const { kind, parent } = list[i], wound = wounds.get(i);
      if (kind === 'vein' && parent !== null) flow[parent] += flow[i] * (wound ? 1 - wound.open : 1);
    }
    for (let i = 0; i < list.length; i++) if (list[i].kind === 'vein') {
      from[i] = list[i].parent === null ? VEINS : to[list[i].parent];
      to[i] = from[i] + flow[i] * this.resist[i];
    }
  }

  /** How much of its usual blood the skin around a tip gets. */
  fed(tip) {
    const id = this.feeder[tip];
    return this.need[tip] ? Math.max(0, this.to[id] - SPENT) / this.bed.get(id) / this.need[tip] : 1;
  }

  /** A new vessel takes over the skin of a tip that got nothing. */
  feed(tip, id) {
    this.feeds.delete(this.feeder[tip]);
    this.bed.delete(this.feeder[tip]);
    this.feeder[tip] = id;
    this.feeds.set(id, tip);
    this.bed.set(id, 12 / this.need[tip]);
  }

  /** The finest vessels behind new ones open or close until their skin gets what it needs. */
  regulate(ids) {
    for (const id of ids) {
      const least = 4 / this.need[this.feeds.get(id)];
      this.bed.set(id, Math.max(least, this.bed.get(id) * Math.min(2, Math.max(0.5, this.fed(this.feeds.get(id))))));
    }
  }

  /** The pulse at the end of a vessel at time t, around its mean. */
  pulse(id, t, before = 0) { return wave((t - this.arrives[id] + before) * this.heart.rate / 60) - WAVE_MEAN; }

  radius(id, t) {
    const { radius, kind } = this.list[id];
    if (DAY < 2) return radius * (1 + 0.3 * Math.max(0, Math.sin(t * this.heart.rate / 60 * Math.PI * 2)) ** 2);
    if (kind === 'vein' || !this.flow[id]) return radius;
    return radius * (1 + (0.025 + 0.03 * radius / (radius + 1.5)) * this.pulse(id, t));
  }

  /** A big artery is close to the heart's push. In a tiny one the walls have swallowed most of it. */
  bleeding(id, t) {
    const wound = this.wounds.get(id);
    if (!wound || !wound.open) return 0;
    if (DAY < 3) return 1;
    const { radius, kind } = this.list[id], mean = this.flow[id] * (kind === 'vein' ? wound.open : 1);
    return kind === 'vein' ? mean : mean * (1 + 1.35 * radius ** 2 / (radius ** 2 + 5) * this.pulse(id, t, this.long[id] / 2 / pulseSpeed(radius)));
  }

  cut(id) {
    if (this.wounds.has(id)) return false;
    this.wounds.set(id, { open: 1, age: 0 });
    if (DAY >= 3) this.solve();
    return true;
  }

  /** Small vessels squeeze shut and plug themselves. Where the push is too strong the plug is washed away. */
  step(dt, t) {
    let changed = false;
    for (const [id, wound] of this.wounds) {
      this.lost += this.bleeding(id, t) * dt;
      if (DAY < 8 || !wound.open) continue;
      wound.age += dt;
      const { radius, kind } = this.list[id], stops = FASTEST_CLOT + 190 * radius, shut = kind === 'vein' ? 2.2 : 1.4;
      const open = Math.max(0, 1 - wound.age / stops), least = Math.min(1, Math.max(0, (radius - shut) / 1.2));
      const next = Math.max(open, least);
      if (Math.abs(next - wound.open) > 0.03 || (!next && wound.open)) { wound.open = next; changed = true; }
    }
    if (changed) this.solve();
    return changed;
  }
}
