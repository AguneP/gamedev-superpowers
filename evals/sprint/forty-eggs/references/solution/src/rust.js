// When rust gets where. It starts at scratches and in the seams, and from there it creeps from place to place, at a pace that
// is different everywhere. Every small cube of the body knows the year in which it arrives, so a car that gets older only ever rusts more.
import * as THREE from 'three';

const CELL = 0.02, LAST = 64, LOW = new THREE.Vector3(-0.9, 0.1, -2.1), SIZE = [90, 72, 210];
const PACE = 210; // years for a metre of clean paint
const place = (x, y, z) => x + SIZE[0] * (y + SIZE[1] * z);

function random(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

/** A list that always gives back the smallest key first. */
class Queue {
  constructor() { this.items = []; }
  push(key, value) {
    const { items } = this;
    let i = items.push([key, value]) - 1;
    for (let up = (i - 1) >> 1; i > 0 && items[up][0] > items[i][0]; i = up, up = (i - 1) >> 1) [items[i], items[up]] = [items[up], items[i]];
  }
  pop() {
    const { items } = this, first = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) {
        let low = i;
        for (const k of [2 * i + 1, 2 * i + 2]) if (k < items.length && items[k][0] < items[low][0]) low = k;
        if (low === i) break;
        [items[i], items[low]] = [items[low], items[i]];
        i = low;
      }
    }
    return first;
  }
}

/** The year of arrival for the body of a car, as a 3D picture in the space of the model. */
export function rustYears(shape, { scratches = [], seams = [] }) {
  const at = shape.attributes.position, index = shape.index, skin = new Uint8Array(SIZE[0] * SIZE[1] * SIZE[2]), cells = [];
  const corners = [0, 1, 2].map(() => new THREE.Vector3()), p = new THREE.Vector3();
  const cell = (point) => [0, 1, 2].map((k) => THREE.MathUtils.clamp(Math.floor((point.getComponent(k) - LOW.getComponent(k)) / CELL), 1, SIZE[k] - 2));
  for (let i = 0; i < index.count; i += 3) {
    corners.forEach((corner, k) => corner.fromBufferAttribute(at, index.getX(i + k)));
    const n = Math.ceil(Math.max(corners[0].distanceTo(corners[1]), corners[1].distanceTo(corners[2]), corners[2].distanceTo(corners[0])) / (CELL * 0.6));
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) {
      p.set(0, 0, 0).addScaledVector(corners[0], a / n).addScaledVector(corners[1], b / n).addScaledVector(corners[2], (n - a - b) / n);
      const id = place(...cell(p));
      if (!skin[id]) cells.push(id);
      skin[id] = 1;
    }
  }
  const years = new Float64Array(skin.length).fill(Infinity), queue = new Queue(), chance = random(20011);
  const start = (point, year) => {
    let best = -1, least = 0.09;
    const [x, y, z] = cell(point);
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) {
      const id = place(x + a, y + b, z + c), d = Math.hypot(a, b, c) * CELL;
      if (skin[id] && d < least) [best, least] = [id, d];
    }
    if (best >= 0 && year < years[best]) {
      years[best] = year;
      queue.push(year, best);
    }
  };
  scratches.forEach((point) => start(p.set(...point), 1 + 3 * chance()));
  for (const line of seams) for (let i = 1; i < line.length; i++) {
    const a = new THREE.Vector3(...line[i - 1]), b = new THREE.Vector3(...line[i]), n = Math.ceil(a.distanceTo(b) / 0.05);
    for (let k = 0; k < n; k++) if (chance() < 0.3) start(p.lerpVectors(a, b, (k + chance()) / n), 6 + 50 * chance());
  }
  const steps = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) steps.push([a + SIZE[0] * (b + SIZE[1] * c), Math.hypot(a, b, c) * CELL]);
  // How willing the metal is, differs from place to place.
  const slow = new Float32Array(skin.length);
  for (const id of cells) slow[id] = 0.12 + 2.1 * chance() ** 3 * (0.6 + 0.8 * chance());
  while (queue.items.length) {
    const [year, id] = queue.pop();
    if (year > years[id]) continue;
    for (const [step, far] of steps) {
      const next = id + step;
      if (!skin[next]) continue;
      const then = year + far * PACE * (slow[id] + slow[next]);
      if (then < years[next]) {
        years[next] = then;
        queue.push(then, next);
      }
    }
  }
  // The cubes around the skin take the year of their neighbors, so that the picture can be read smoothly.
  const pixels = new Uint8Array(skin.length).fill(255), known = new Uint8Array(skin);
  for (const id of cells) pixels[id] = Math.min(255, years[id] / LAST * 255);
  for (let pass = 0; pass < 2; pass++) {
    const added = [];
    for (const id of cells) for (const [step] of steps) {
      const next = id + step * (pass + 1);
      if (known[next]) continue;
      let sum = 0, count = 0;
      for (const [other] of steps) if (known[next + other] === 1) { sum += pixels[next + other]; count++; }
      if (count) { pixels[next] = sum / count; known[next] = 2; added.push(next); }
    }
    for (const id of added) known[id] = 1;
  }
  const picture = new THREE.Data3DTexture(pixels, ...SIZE);
  Object.assign(picture, { format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  return picture;
}

export const RUST_BOX = { low: LOW, size: new THREE.Vector3(...SIZE).multiplyScalar(CELL), last: LAST };
