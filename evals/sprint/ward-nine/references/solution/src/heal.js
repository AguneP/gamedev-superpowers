import { Tree, winding } from './tree.js';
import { ARTERY, depthOf } from './vessels.js';
import { seeded } from './random.js';

const STARVED = 0.3, LONGEST = 45, SLOWEST = 0.012; // seconds for the whole repair, metres per second

/**
 * Starved skin calls for blood, and arteries around it answer with sprouts (Secomb et al., PLoS Comput Biol 9:e1002983, 2013).
 * The plan is made at once with the same rule as the first growth, from forks that still have blood towards the skin that has none.
 * It becomes real vessel by vessel, and only where nobody looks.
 */
export class Healing {
  constructor(blood, wall, seed) { Object.assign(this, { blood, wall, seed }); this.reset(); }
  reset() { this.plan = []; this.waits = this.known = this.slept = 0; }

  makePlan() {
    const { blood, wall, seed } = this, { list, flow, feeder, kids, feeds } = blood, random = seeded(seed + list.length);
    const starved = wall.fed.map(([x, y], tip) => ({ x, y, tip })).filter(({ tip }) => blood.fed(tip) < STARVED);
    if (!starved.length) return;
    const alive = list.filter((vessel) => vessel.kind === 'artery' && flow[vessel.id] > 0 && !blood.wounds.has(vessel.id));
    const tree = new Tree({ ...wall.size, power: ARTERY.power, size: alive.length * 2 + starved.length * 2 + 4, cell: 0.12 }), nodeOf = new Map(), idOf = [];
    for (const { id, parent, path } of alive) {
      const up = nodeOf.get(parent) ?? (idOf.push(null), tree.node(...path[0], -1));
      idOf.push(id);
      nodeOf.set(id, tree.node(...path.at(-1), up, 0));
    }
    for (const [id, node] of nodeOf) if (feeds.has(id)) for (let up = node; up >= 0; up = tree.up[up]) tree.tips[up]++;
    const old = tree.count, isFork = (node) => idOf[node] !== null && kids[idOf[node]].some((kid) => flow[kid] > 0);

    // The skin closest to living vessels first.
    for (const place of starved) place.far = Math.min(...tree.around(place.x, place.y, 6).map((i) => tree.distance(i, place.x, place.y)));
    starved.sort((a, b) => a.far - b.far);
    for (const place of starved) {
      let best = null;
      for (const i of tree.around(place.x, place.y, 24)) if (i < old && isFork(i)) {
        // A thin vessel would have to widen a lot to feed more, so thick ones are worth a detour.
        let cost = Math.hypot(tree.x[i] - place.x, tree.y[i] - place.y);
        for (let up = i; tree.up[up] >= 0; up = tree.up[up]) cost += (tree.volume[tree.tips[up] + 1] - tree.volume[tree.tips[up]]) * tree.long(up);
        if (!best || cost < best.cost) best = { cost, i };
      }
      const joined = tree.cheapest(place.x, place.y, (i) => i >= old);
      if (joined && (!best || joined.cost < best.cost)) place.node = tree.split(joined, place.x, place.y);
      else if (best) {
        place.node = tree.node(place.x, place.y, best.i, 0);
        for (let up = place.node; up >= 0; up = tree.up[up]) tree.tips[up]++;
      }
    }
    tree.settle(30, old);

    const tipAt = new Map(starved.map(({ node, tip }) => [node, tip])), queue = [];
    for (let i = old; i < tree.count; i++) if (tree.up[i] < old) queue.push(i);
    for (const node of queue) queue.push(...tree.down[node]);
    this.plan = queue.map((node) => {
      const up = tree.up[node];
      return { node, up: up < old ? null : up, parent: up < old ? idOf[up] : null, long: tree.long(node), grown: 0, tip: tipAt.get(node),
        path: winding(tree.x[up], tree.y[up], tree.x[node], tree.y[node], 0.3, random), radius: ARTERY.tip * tree.tips[node] ** (1 / ARTERY.power) };
    });
    const ends = new Map();
    let longest = 0;
    for (const sprout of this.plan) longest = Math.max(longest, ends.set(sprout.node, (ends.get(sprout.up) || 0) + sprout.long).get(sprout.node));
    this.speed = Math.max(SLOWEST, longest / LONGEST);
    this.widths = [...nodeOf].map(([id, node]) => [id, ARTERY.tip * tree.tips[node] ** (1 / ARTERY.power)]).filter(([id, wide]) => wide > list[id].radius * 1.001);
    this.fresh = [];
  }

  /** Lets unseen sprouts grow. True when the wall has new vessels. */
  step(dt, seen) {
    const { blood } = this, { list } = blood;
    if (blood.wounds.size > this.known) {
      this.known = blood.wounds.size;
      this.waits = 5;
      this.plan = [];
    }
    if (this.waits > 0 && (this.waits -= dt) <= 0) this.makePlan();
    if (!this.plan.length || (this.slept += dt) < 0.8) return false;
    dt = this.slept;
    this.slept = 0;
    const start = list.length;
    for (const sprout of this.plan) {
      if (sprout.parent === null || seen(...sprout.path[0]) || seen(...sprout.path.at(-1))) continue;
      sprout.grown += this.speed * dt;
      if (sprout.grown < sprout.long) continue;
      const id = list.length;
      list.push({ id, parent: sprout.parent, kind: 'artery', path: sprout.path, radius: sprout.radius, depth: depthOf('artery', sprout.radius) });
      for (const next of this.plan) if (next.up === sprout.node) next.parent = id;
      sprout.id = id;
    }
    if (list.length === start) return false;
    for (const { id, tip } of this.plan) if (id !== undefined && tip !== undefined) { blood.feed(tip, id); this.fresh.push(id); }
    this.plan = this.plan.filter(({ id }) => id === undefined);
    // What feeds more than before gets wider.
    const share = 1 / Math.max(1, this.plan.length ? 6 : 1);
    this.widths.forEach(([id, wide]) => { list[id].radius += (wide - list[id].radius) * share; });
    blood.grew(start);
    for (let k = 0; k < (this.plan.length ? 1 : 8); k++) { blood.solve(); blood.regulate(this.fresh); }
    blood.solve();
    return true;
  }
}
