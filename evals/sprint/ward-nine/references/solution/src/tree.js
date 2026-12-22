/**
 * Grows vessels the way Schreiner and Buxbaum did (IEEE Trans Biomed Eng 40:482, 1993): one tip after the other joins the
 * tree where that costs the least blood. A vessel that feeds n tips has the radius tip * n^(1/x), so at every fork
 * parent^x = one^x + other^x. Murray (1926) worked out x = 3, measured arteries lie between 2.1 and 3.
 * The place of a fork that costs the least volume also has the angles that Murray's second paper of 1926 asks for.
 */
/** Math.hypot is many times slower. */
const far = (x, y) => Math.sqrt(x * x + y * y);

export class Tree {
  constructor({ length, height, power, size, cell }) {
    Object.assign(this, { length, height, power, cellSize: cell });
    this.x = new Float64Array(size);
    this.y = new Float64Array(size);
    this.up = new Int32Array(size).fill(-1);
    this.down = Array.from({ length: size }, () => []);
    this.tips = new Float64Array(size);
    this.count = 0;
    this.wide = Math.ceil(length / cell) + 1;
    this.high = Math.ceil(height / cell) + 1;
    this.cells = Array.from({ length: this.wide * this.high }, () => []);
    this.seen = new Int32Array(size);
    this.volume = Float64Array.from({ length: size + 2 }, (_, n) => n ** (2 / power));
  }

  node(x, y, up, tips = 0) {
    const i = this.count++;
    [this.x[i], this.y[i], this.up[i], this.tips[i]] = [x, y, up, tips];
    if (up >= 0) { this.down[up].push(i); this.register(i); }
    return i;
  }

  /** Notes the vessel that ends in a node in every cell it crosses. */
  register(i) {
    const a = this.up[i], steps = Math.ceil(this.long(i) / this.cellSize * 2) + 1;
    let last = -1;
    for (let s = 0; s <= steps; s++) {
      const cell = this.cell(this.x[a] + (this.x[i] - this.x[a]) * s / steps, this.y[a] + (this.y[i] - this.y[a]) * s / steps);
      if (cell !== last) this.cells[last = cell].push(i);
    }
  }

  cell(x, y) { return Math.min(this.high - 1, Math.max(0, Math.floor(y / this.cellSize))) * this.wide + Math.min(this.wide - 1, Math.max(0, Math.floor(x / this.cellSize))); }
  long(i) { return far(this.x[i] - this.x[this.up[i]], this.y[i] - this.y[this.up[i]]); }

  /** The vessels closest to a point. */
  around(x, y, enough = 12) {
    const cx = Math.floor(x / this.cellSize), cy = Math.floor(y / this.cellSize), found = [], search = this.searches = (this.searches || 0) + 1;
    let extra = 1;
    for (let ring = 0; ring < this.wide && extra >= 0; ring++) {
      for (let gy = cy - ring; gy <= cy + ring; gy++) for (let gx = cx - ring; gx <= cx + ring; gx += Math.abs(gy - cy) === ring ? 1 : Math.max(1, 2 * ring)) {
        if (gx < 0 || gy < 0 || gx >= this.wide || gy >= this.high) continue;
        for (const i of this.cells[gy * this.wide + gx]) {
          if (this.seen[i] === search) continue;
          this.seen[i] = search;
          found.push([i, this.distance(i, x, y)]);
        }
      }
      if (found.length >= enough) extra--;
    }
    return found.sort((a, b) => a[1] - b[1]).slice(0, enough).map(([i]) => i);
  }

  distance(i, x, y) {
    const a = this.up[i], dx = this.x[i] - this.x[a], dy = this.y[i] - this.y[a];
    const s = Math.min(1, Math.max(0, ((x - this.x[a]) * dx + (y - this.y[a]) * dy) / (dx * dx + dy * dy || 1)));
    return far(this.x[a] + dx * s - x, this.y[a] + dy * s - y);
  }

  /** The point with the least blood between three ends, each pulling with the cross-section of its vessel. */
  balance(ends, rounds, x, y) {
    for (let k = 0; k < rounds; k++) {
      let sx = 0, sy = 0, sum = 0;
      for (const [ex, ey, pull] of ends) {
        const w = pull / Math.max(1e-4, far(ex - x, ey - y));
        sx += ex * w; sy += ey * w; sum += w;
      }
      x = sx / sum; y = sy / sum;
    }
    return [x, y];
  }

  /** Where a new tip adds the least volume, the wider vessels upstream included. */
  cheapest(x, y, allowed = () => true) {
    let best = null;
    for (const i of this.around(x, y)) {
      if (!allowed(i)) continue;
      const a = this.up[i], n = this.tips[i], { volume } = this;
      const [fx, fy] = this.balance([[this.x[a], this.y[a], volume[n + 1]], [this.x[i], this.y[i], volume[n]], [x, y, 1]], 7, (this.x[a] + this.x[i] + x) / 3, (this.y[a] + this.y[i] + y) / 3);
      let cost = far(fx - x, fy - y) + volume[n] * far(this.x[i] - fx, this.y[i] - fy) + volume[n + 1] * far(this.x[a] - fx, this.y[a] - fy) - volume[n] * this.long(i);
      for (let up = a; this.up[up] >= 0 && (!best || cost < best.cost); up = this.up[up]) cost += (volume[this.tips[up] + 1] - volume[this.tips[up]]) * this.long(up);
      if (!best || cost < best.cost) best = { cost, i, a, fx, fy };
    }
    return best;
  }

  join(x, y) { return this.split(this.cheapest(x, y), x, y); }

  /** Forks a vessel towards a new tip. */
  split({ i, a, fx, fy }, x, y) {
    const fork = this.node(fx, fy, a, this.tips[i]);
    this.down[a].splice(this.down[a].indexOf(i), 1);
    this.up[i] = fork;
    this.down[fork].push(i);
    this.register(i);
    const tip = this.node(x, y, fork, 1);
    for (let up = fork; up >= 0; up = this.up[up]) this.tips[up]++;
    return tip;
  }

  /** Lets every fork slide to where its three vessels pull evenly. */
  settle(rounds, first = 0) {
    for (let k = 0; k < rounds; k++) for (let i = first; i < this.count; i++) {
      if (this.up[i] < 0 || this.down[i].length < 2) continue;
      const near = [this.up[i], ...this.down[i]], ends = near.map((j, n) => [this.x[j], this.y[j], this.volume[this.tips[n ? j : i]]]);
      const [x, y] = this.balance(ends, 1, this.x[i], this.y[i]);
      if (ends.every(([ex, ey]) => far(ex - x, ey - y) > 0.007)) [this.x[i], this.y[i]] = [x, y];
    }
  }
}

/** Points that keep their distance from each other and leave no gap. */
export function scatter(count, length, height, random) {
  const apart = Math.sqrt(0.66 * length * height / count), cell = apart / Math.SQRT2, wide = Math.ceil(length / cell), high = Math.ceil(height / cell);
  const grid = new Int32Array(wide * high).fill(-1), points = [];
  for (let k = 0; k < count * 60 && points.length < count; k++) {
    const x = random() * length, y = random() * height, gx = Math.floor(x / cell), gy = Math.floor(y / cell);
    let free = true;
    for (let j = Math.max(0, gy - 2); free && j <= Math.min(high - 1, gy + 2); j++) for (let i = Math.max(0, gx - 2); free && i <= Math.min(wide - 1, gx + 2); i++) {
      const other = grid[j * wide + i];
      if (other >= 0 && far(points[other][0] - x, points[other][1] - y) < apart) free = false;
    }
    if (free) { grid[gy * wide + gx] = points.length; points.push([x, y]); }
  }
  return points;
}

/** A vessel is never quite straight. It leaves and arrives in the direction of its forks. */
export function winding(ax, ay, bx, by, sway, random) {
  const long = far(bx - ax, by - ay), steps = Math.min(24, Math.max(2, Math.round(long / 0.011))), nx = (ay - by) / long, ny = (bx - ax) / long;
  const swing = sway * Math.min(long, 0.12) * (random() - 0.5) * 2, waves = 0.5 + random() * long * 7, phase = random() * 6.28, path = [];
  for (let s = 0; s <= steps; s++) {
    const at = s / steps, off = swing * Math.sin(Math.PI * at) ** 2 * Math.sin(phase + waves * 6.28 * at);
    path.push([ax + (bx - ax) * at + nx * off, ay + (by - ay) * at + ny * off]);
  }
  return path;
}

/** Trees that together reach every one of the points. */
export function growTrees({ roots, points, power, random, length, height }) {
  const tree = new Tree({ length, height, power, size: points.length * 2 + roots.length + 4, cell: 1.3 * Math.sqrt(length * height / points.length) }), left = [...points.keys()], tipOf = new Int32Array(points.length);
  for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
  for (const [x, y] of roots) {
    const goal = left.reduce((best, p) => { const away = far(points[p][0] - x, points[p][1] - height / 2); return away < best[1] ? [p, away] : best; }, [-1, Infinity])[0];
    left.splice(left.indexOf(goal), 1);
    tipOf[goal] = tree.node(...points[goal], tree.node(x, y, -1, 1), 1);
  }
  for (const p of left) tipOf[p] = tree.join(...points[p]);
  tree.settle(40);
  return { tree, tipOf };
}
