// The sea as a sum of a few ten thousand waves.
//
// How much energy each wave gets comes from the wind: the JONSWAP spectrum (Hasselmann 1973), which becomes the
// Pierson-Moskowitz spectrum once the wind had room enough. Every wave runs at the speed of its own length,
// w^2 = g k. Points of the surface also move sideways, which makes the crests sharp and the troughs wide.
//
// This half answers questions about the height. sea-gpu.js draws the same waves.
import { makeFft } from './fft.js';

const G = 9.81, N = 128, FETCH = 150e3;
// Patches of different sizes on top of each other, so that nothing repeats together. from, to = wavelengths in metres.
const PATCHES = [
  { size: 611, from: 19.2, to: 1e9, share: 0.5 },
  { size: 397, from: 12.5, to: 1e9, share: 0.5 },
  { size: 71, from: 2.25, to: 12.5, share: 1 },
  { size: 13.7, from: 0.43, to: 2.25, share: 1 },
];
export const HIGH = 3; // the last patch is too small to lift anything. It only bends the light, so only the picture needs it
export const SIZES = PATCHES.map((patch) => patch.size);
const fft = makeFft(N);

function random(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Waves {
  constructor({ speed, toward }) {
    const U = Math.max(speed, 0.5), side = Math.atan2(toward[1], toward[0]), next = random(11);
    const peak = Math.max(0.877 * G / U, 22 * Math.cbrt(G * G / (U * FETCH)));
    const strength = peak > 0.877 * G / U + 1e-9 ? 0.076 * (U * U / (G * FETCH)) ** 0.22 : 0.0081;
    const sharp = peak > 0.877 * G / U + 1e-9 ? 3.3 : 1;
    const energy = (w) => strength * G * G / w ** 5 * Math.exp(-1.25 * (peak / w) ** 4) * sharp ** Math.exp(-((w - peak) ** 2) / (2 * ((w > peak ? 0.09 : 0.07) * peak) ** 2));
    // Long waves run with the wind, short ones in all directions (Hasselmann 1980).
    const around = (w, angle) => {
      const s = Math.max(0.7, w < peak ? 6.97 * (w / peak) ** 4.06 : 9.77 * (w / peak) ** (-2.33 - 1.45 * (U * peak / G - 1.17)));
      let whole = 0;
      for (let i = 0; i < 48; i++) whole += Math.abs(Math.cos(i * Math.PI / 48)) ** (2 * s);
      return Math.abs(Math.cos((angle - side) / 2)) ** (2 * s) / (whole * 2 * Math.PI / 48);
    };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());

    this.steep = [];
    this.rise = 0;
    this.patches = PATCHES.map((patch, which) => {
      const zr = new Float32Array(N * N), zi = new Float32Array(N * N), w = new Float32Array(N * N), kx = new Float32Array(N * N), kz = new Float32Array(N * N), ax = new Float32Array(N * N), az = new Float32Array(N * N), list = [], dk = 2 * Math.PI / patch.size;
      let steep = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const at = j * N + i, x = (i < N / 2 ? i : i - N) * dk, z = (j < N / 2 ? j : j - N) * dk, k = Math.hypot(x, z), length = 2 * Math.PI / k;
        const r = gauss(), q = gauss();
        kx[at] = x; kz[at] = z;
        if (!k || length < patch.from || length >= patch.to || i === N / 2 || j === N / 2) continue;
        w[at] = Math.sqrt(G * k);
        ax[at] = x / k; az[at] = z / k;
        list.push(at, ((N - j) % N) * N + (N - i) % N);
        const share = which === 1 && length < PATCHES[0].from ? 1 : patch.share;
        const variance = energy(w[at]) * around(w[at], Math.atan2(z, x)) * G / (2 * w[at]) / k * dk * dk * share;
        zr[at] = r * Math.sqrt(variance); zi[at] = q * Math.sqrt(variance);
        steep += variance * k * k;
        if (which < HIGH) this.rise += variance * k; // sharp crests take their water from the level between them
      }
      this.steep.push(steep);
      return { ...patch, zr, zi, w, kx, kz, ax, az, list: Int32Array.from(list), hr: new Float32Array(N * N), hi: new Float32Array(N * N) };
    });
    this.states = [];
    this.work = [new Float32Array(N * N), new Float32Array(N * N)];
  }

  /** The waves of a patch at time t: H(k) = (Z(k) exp(-iwt) + conj(Z(-k)) exp(iwt)) / 2. */
  evolve({ zr, zi, w, list, hr, hi }, t) {
    for (let n = 0; n < list.length; n += 2) {
      const a = list[n], b = list[n + 1], c = 0.5 * Math.cos(w[a] * t), s = 0.5 * Math.sin(w[a] * t);
      hr[a] = (zr[a] + zr[b]) * c + (zi[a] + zi[b]) * s;
      hi[a] = (zi[a] - zi[b]) * c - (zr[a] - zr[b]) * s;
    }
  }

  /** Transforms two real fields at once. Each one is a patch and the factor of i that makes the field out of the height. */
  pair(one, two) {
    const [re, im] = this.work;
    re.fill(0); im.fill(0);
    for (const [turned, field] of [one, two].entries()) if (field) {
      const { hr, hi, list } = field.patch, by = field.by;
      for (let n = 0; n < list.length; n += 2) {
        const a = list[n], r = by ? -by[a] * hi[a] : hr[a], q = by ? by[a] * hr[a] : hi[a];
        if (turned) { re[a] -= q; im[a] += r; } else { re[a] += r; im[a] += q; }
      }
    }
    fft(re, im);
    for (const [source, field] of [[re, one], [im, two]]) if (field) for (let i = 0; i < N * N; i++) field.to[i * 4 + field.part] = source[i];
  }

  /** All patches at time t. lift[p] holds x shift, height, z shift per point. The last few times are remembered. */
  at(t) {
    const old = this.states.findIndex((state) => state.t === t);
    const state = old >= 0 ? this.states.splice(old, 1)[0] : this.states.length > 4 ? this.states.pop() : { lift: SIZES.slice(0, HIGH).map(() => new Float32Array(N * N * 4)) };
    this.states.unshift(state);
    if (old >= 0) return state;
    state.t = t;
    const [one, two, three] = this.patches, [l1, l2, l3] = state.lift;
    for (const patch of [one, two, three]) this.evolve(patch, t);
    const field = (patch, by, to, part) => ({ patch, by, to, part });
    this.pair(field(one, null, l1, 1), field(one, one.ax, l1, 0));
    this.pair(field(two, null, l2, 1), field(two, two.ax, l2, 0));
    this.pair(field(one, one.az, l1, 2), field(two, two.az, l2, 2));
    this.pair(field(three, null, l3, 1), field(three, three.ax, l3, 0));
    this.pair(field(three, three.az, l3, 2));
    return state;
  }

  /** x shift, height and z shift of the point that rests at x, z. The same smooth curve through the points as in the shader. */
  lift(x, z, state, out) {
    out[0] = out[1] = out[2] = 0;
    for (let p = 0; p < HIGH; p++) {
      const data = state.lift[p], u = x / SIZES[p] * N, v = z / SIZES[p] * N, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
      const wx0 = ((2 - f) * f - 1) * f / 2, wx1 = ((3 * f - 5) * f * f + 2) / 2, wx2 = ((4 - 3 * f) * f + 1) * f / 2, wx3 = (f - 1) * f * f / 2;
      const wz = [((2 - g) * g - 1) * g / 2, ((3 * g - 5) * g * g + 2) / 2, ((4 - 3 * g) * g + 1) * g / 2, (g - 1) * g * g / 2];
      for (let r = 0; r < 4; r++) {
        const row = ((j + r - 1) & (N - 1)) * N, a = (row + ((i - 1) & (N - 1))) * 4, b = (row + (i & (N - 1))) * 4, c = (row + ((i + 1) & (N - 1))) * 4, d = (row + ((i + 2) & (N - 1))) * 4, w = wz[r];
        out[0] += w * (data[a] * wx0 + data[b] * wx1 + data[c] * wx2 + data[d] * wx3);
        out[1] += w * (data[a + 1] * wx0 + data[b + 1] * wx1 + data[c + 1] * wx2 + data[d + 1] * wx3);
        out[2] += w * (data[a + 2] * wx0 + data[b + 2] * wx1 + data[c + 2] * wx2 + data[d + 2] * wx3);
      }
    }
    return out;
  }

  /** The height above a place. The point that is there now came from somewhere else, so look for where it came from. */
  height(x, z, t) {
    const state = this.at(t), out = this.out ||= [0, 0, 0];
    let u = x, v = z;
    for (let i = 0; i < 7; i++) {
      this.lift(u, v, state, out);
      const du = x - out[0] - u, dv = z - out[2] - v;
      u += du; v += dv;
      if (du * du + dv * dv < 1e-6) break;
    }
    return this.lift(u, v, state, out)[1] + this.rise;
  }
}
export { N as POINTS };
