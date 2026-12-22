import * as THREE from 'three';
import { growVessels } from './vessels.js';
import { Blood } from './blood.js';
import { Healing } from './heal.js';
import { VesselPass, makeSkin, bulge } from './skin.js';
import { Gore } from './gore.js';
import { DAY } from './day.js';

export { bulge };
export { seeded } from './random.js';

const PATCH = 0.05; // metres between two places whose colour is worked out
const PALES = 9, BLUSHES = 6; // seconds

export class Wall {
  static async build(scene, data) {
    return new Wall(scene, data, await new THREE.TextureLoader().loadAsync('assets/skin_normal.jpg'));
  }

  constructor(scene, data, normal) {
    this.data = data;
    this.size = data.wall;
    const grown = growVessels(data);
    this.first = grown.list;
    this.fed = grown.fed;
    this.blood = new Blood({ list: [...grown.list.map((vessel) => ({ ...vessel }))], tipOf: grown.tipOf }, data.heart);
    this.healing = new Healing(this.blood, this, data.seed);
    this.pass = new VesselPass();
    this.findFeeders();
    this.gore = new Gore(scene, data);
    scene.add(makeSkin(data.wall, normal, this.pass, this.colour, this.gore.wall.target.texture));
    this.reset();
  }

  /** For every patch of skin the four tips closest to it, and how much each one matters. */
  findFeeders() {
    const { length, height } = this.size, wide = Math.ceil(length / PATCH), high = Math.ceil(height / PATCH), cell = 0.25, across = Math.ceil(length / cell);
    const bins = new Map();
    this.fed.forEach(([x, y], tip) => { const key = Math.floor(y / cell) * across + Math.floor(x / cell); bins.get(key)?.push(tip) || bins.set(key, [tip]); });
    Object.assign(this, { wide, high, tips: new Int32Array(wide * high * 4), shares: new Float32Array(wide * high * 4), level: new Float32Array(wide * high) });
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
      const x = (i + 0.5) * PATCH, y = (j + 0.5) * PATCH, near = [], gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      for (let b = gy - 1; b <= gy + 1; b++) for (let a = gx - 1; a <= gx + 1; a++) if (a >= 0 && a < across) for (const tip of bins.get(b * across + a) || []) {
        near.push([(this.fed[tip][0] - x) ** 2 + (this.fed[tip][1] - y) ** 2, tip]);
      }
      near.sort((a, b) => a[0] - b[0]);
      const four = near.slice(0, 4), sum = four.reduce((all, [d]) => all + 1 / (d + 0.0008), 0);
      four.forEach(([d, tip], k) => { this.tips[(j * wide + i) * 4 + k] = tip; this.shares[(j * wide + i) * 4 + k] = 1 / (d + 0.0008) / sum; });
    }
    this.colour = new THREE.DataTexture(new Uint8Array(wide * high), wide, high, THREE.RedFormat);
    this.colour.magFilter = this.colour.minFilter = THREE.LinearFilter;
  }

  reset() {
    const { blood } = this;
    blood.list.length = 0;
    blood.list.push(...this.first.map((vessel) => ({ ...vessel })));
    blood.reset();
    this.healing.reset();
    this.gore.reset();
    this.time = 0;
    this.full = Float32Array.from(blood.list, () => 1);
    this.pass.load(blood);
    this.level.fill(1);
    this.aim();
    this.relax(0);
  }

  /** What the colour of every patch and the filling of every vessel move towards. */
  aim() {
    const { blood, tips, shares } = this, fed = this.fed.map((_, tip) => DAY < 3 ? 1 : Math.min(1, blood.fed(tip) * 1.04));
    this.goal = Float32Array.from(this.level, (_, i) => { let sum = 0; for (let k = 0; k < 4; k++) sum += shares[i * 4 + k] * fed[tips[i * 4 + k]]; return sum; });
    this.fullGoal = Float32Array.from(blood.list, ({ kind }, i) => DAY < 3 || kind === 'vein' || blood.flow[i] > 1e-6 ? 1 : 0);
    this.restless = 60;
  }

  relax(dt) {
    if (this.restless <= 0) return;
    this.restless -= dt;
    const pale = 1 - Math.exp(-dt / PALES), blush = 1 - Math.exp(-dt / BLUSHES), { level, goal, full, fullGoal } = this, { data } = this.colour.image;
    for (let i = 0; i < level.length; i++) { level[i] += (goal[i] - level[i]) * (goal[i] < level[i] ? pale : blush); data[i] = level[i] * 255; }
    for (let i = 0; i < full.length; i++) full[i] += (fullGoal[i] - full[i]) * pale;
    this.colour.needsUpdate = true;
    this.pass.fill(full);
  }

  vessels() { return this.blood.list; }
  radius(id, t) { return this.blood.radius(id, t); }
  flow(id) { return DAY < 3 ? 1 : this.blood.flow[id]; }
  pressure(id) { return DAY < 3 ? { from: 90, to: 90 } : { from: this.blood.from[id], to: this.blood.to[id] }; }
  bleeding(id) { return this.blood.bleeding(id, this.time); }
  get lost() { return this.blood.lost; }

  supply(x, y) {
    const i = Math.min(this.wide - 1, Math.max(0, x / PATCH - 0.5)), j = Math.min(this.high - 1, Math.max(0, y / PATCH - 0.5)), a = Math.floor(i), b = Math.floor(j);
    const at = (p, q) => this.level[Math.min(this.high - 1, q) * this.wide + Math.min(this.wide - 1, p)];
    return (at(a, b) * (1 - i + a) + at(a + 1, b) * (i - a)) * (1 - j + b) + (at(a, b + 1) * (1 - i + a) + at(a + 1, b + 1) * (i - a)) * (j - b);
  }

  /** The vessel under a point, or nothing when there is only skin. */
  nearest(x, y) {
    let best, close = 1;
    for (const vessel of this.blood.list) for (const [px, py] of vessel.path) {
      const away = Math.hypot(px - x, py - y) / (0.008 + vessel.radius * 0.003);
      if (away < close) [best, close] = [vessel, away];
    }
    return best;
  }

  cut(id) {
    if (!this.blood.cut(id)) return;
    this.gore.open(this.blood.list[id]);
    if (DAY >= 3) this.aim();
  }

  step(dt, time, player) {
    this.time = time;
    if (this.blood.step(dt, time)) this.aim();
    if (DAY >= 5 && this.blood.wounds.size) {
      const before = this.blood.list.length;
      if (this.healing.step(dt, player.view())) {
        this.pass.load(this.blood, before);
        this.full = Float32Array.from(this.blood.list, (_, i) => this.full[i] ?? 0);
        this.aim();
      }
    }
    this.relax(dt);
    if (DAY >= 3) this.gore.step(dt, (id) => this.bleeding(id));
  }

  update(t, camera, renderer) {
    this.gore.update(renderer);
    this.pass.draw(renderer, camera, t, this.data.heart.rate / 60);
  }
}
