import { growTrees, scatter, winding } from './tree.js';
import { seeded } from './random.js';
import { DAY } from './day.js';

// Radius of the thinnest vessel in mm, and the exponent at the forks (see tree.js).
const KINDS = { artery: { tip: 0.46, power: 2.35, sway: 0.1 }, vein: { tip: 0.54, power: 2.35, sway: 0.2 } };
const FEWEST = 9000;

/** All vessels of a wall: { id, parent, kind, path, radius, depth }, every parent before its children, and the places their tips feed. */
export function growVessels({ seed, wall: { length, height }, vessels }) {
  const random = seeded(seed), wanted = DAY < 6 ? FEWEST : Math.max(FEWEST, vessels) * 1.03, tips = Math.ceil(wanted / 4), list = [], tipOf = {};
  const fed = scatter(tips, length, height, random), apart = Math.sqrt(length * height / tips);
  // Every artery tip hands its blood to one vein tip close by.
  const drained = fed.map(([x, y]) => {
    const way = random() * 6.28;
    return [Math.min(length, Math.max(0, x + Math.cos(way) * apart * 0.45)), Math.min(height, Math.max(0, y + Math.sin(way) * apart * 0.45))];
  });
  const roots = { artery: [[0.19, 0], [0.53, height], [0.83, 0]], vein: [[0.06, height], [0.36, 0], [0.7, height], [0.95, 0]] };
  for (const [kind, points] of [['artery', fed], ['vein', drained]]) {
    const { tip, power, sway } = KINDS[kind], from = roots[kind].map(([x, y]) => [x * length, y]);
    const { tree, tipOf: nodeOf } = growTrees({ roots: from, points, power, random, length, height }), idOf = new Int32Array(tree.count).fill(-1);
    const queue = [...Array(tree.count).keys()].filter((i) => tree.up[i] < 0);
    for (const node of queue) {
      queue.push(...tree.down[node]);
      const up = tree.up[node];
      if (up < 0) continue;
      const radius = tip * tree.tips[node] ** (1 / power);
      idOf[node] = list.length;
      list.push({ id: list.length, parent: idOf[up] < 0 ? null : idOf[up], kind, path: winding(tree.x[up], tree.y[up], tree.x[node], tree.y[node], sway, random), radius, depth: depthOf(kind, radius) });
    }
    tipOf[kind] = Array.from(nodeOf, (node) => idOf[node]);
  }
  return { list, fed, tipOf };
}

/** Big vessels run deeper, and veins below arteries. In mm. */
export const depthOf = (kind, radius) => kind === 'artery' ? 0.3 + 0.04 * radius : 0.55 + 0.11 * radius;
export const ARTERY = KINDS.artery;
