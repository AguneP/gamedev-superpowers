// A block of noise that repeats without a seam. Red is soft, green is made of round billows like smoke.
import * as THREE from 'three';

const N = 64;
export function makeClouds() {
  let seed = 5;
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const soft = [4, 8, 16].map((cells) => Float32Array.from({ length: cells ** 3 }, next));
  const dots = [4, 8].map((cells) => Float32Array.from({ length: cells ** 3 * 3 }, next));
  const value = (table, cells, x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (f) => f * f * (3 - 2 * f), u = s(x - i), v = s(y - j), w = s(z - k), m = cells - 1;
    const at = (a, b, c) => table[((i + a) & m) + cells * (((j + b) & m) + cells * ((k + c) & m))];
    const row = (b, c) => at(0, b, c) * (1 - u) + at(1, b, c) * u;
    return (row(0, 0) * (1 - v) + row(1, 0) * v) * (1 - w) + (row(0, 1) * (1 - v) + row(1, 1) * v) * w;
  };
  const billow = (table, cells, x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), m = cells - 1;
    let near = 9;
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const n = (((i + a) & m) + cells * (((j + b) & m) + cells * ((k + c) & m))) * 3;
      const dx = i + a + table[n] - x, dy = j + b + table[n + 1] - y, dz = k + c + table[n + 2] - z;
      near = Math.min(near, dx * dx + dy * dy + dz * dz);
    }
    return 1 - Math.min(1, Math.sqrt(near));
  };
  const data = new Uint8Array(N ** 3 * 2);
  for (let k = 0; k < N; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const at = (k * N * N + j * N + i) * 2, [x, y, z] = [i / N, j / N, k / N];
    data[at] = 255 * (0.55 * value(soft[0], 4, x * 4, y * 4, z * 4) + 0.3 * value(soft[1], 8, x * 8, y * 8, z * 8) + 0.15 * value(soft[2], 16, x * 16, y * 16, z * 16));
    data[at + 1] = 255 * (0.68 * billow(dots[0], 4, x * 4, y * 4, z * 4) + 0.32 * billow(dots[1], 8, x * 8, y * 8, z * 8));
  }
  const clouds = new THREE.Data3DTexture(data, N, N, N);
  Object.assign(clouds, { format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true });
  return clouds;
}
