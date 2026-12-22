import { DAY } from './day.js';

const RATE = 44100, AIR = 343;

/** The value at time t of a number, or of a list of [time, value] with straight lines in between. */
export function along(line, t) {
  if (typeof line === 'number') return line;
  const next = line.findIndex(([when]) => when > t);
  if (next === 0) return line[0][1];
  if (next < 0) return line[line.length - 1][1];
  const [a, b] = [line[next - 1], line[next]];
  return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
}

/** An engine as a row of small explosions. In a four-stroke each cylinder fires once in two turns, and the pipe behind it
 * rings at its own pitch, which stays where it is when the engine turns faster. */
class Cylinders {
  constructor(count) {
    this.count = count;
    this.phase = 0;
    this.seed = 1;
    // No two cylinders are the same.
    this.gain = Array.from({ length: count }, (_, i) => 1 + 0.17 * Math.sin(i * 2.6 + 0.7));
    this.shift = Array.from({ length: count }, (_, i) => 0.012 * Math.sin(i * 4.1 + 2));
    this.jolt = this.gain.map(() => 1);
    this.pipes = [[118, 0.992, 0.5], [265, 0.985, 0.62], [610, 0.975, 0.42], [1380, 0.95, 0.24], [2550, 0.90, 0.13]].map(([hz, ring, loud]) => {
      const turn = 2 * Math.PI * hz / RATE;
      return { a: 2 * ring * Math.cos(turn), b: -ring * ring, loud: loud * (1 - ring) * 2, one: 0, two: 0 };
    });
    this.low = this.last = this.hiss = 0;
  }

  random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647 * 2 - 1;
  }

  sample(rpm, throttle) {
    const { count } = this;
    this.phase += rpm / 120 / RATE;
    if (this.phase >= 1) {
      this.phase -= 1;
      for (let i = 0; i < count; i++) this.jolt[i] = 1 + (0.05 + 0.09 * Math.max(0, 1 - rpm / 1800)) * this.random();
    }
    const cycle = 120 / rpm, wide = 0.0011 + 0.0012 * (1 - throttle);
    let push = 0;
    for (let i = 0; i < count; i++) {
      const since = ((this.phase - i / count - this.shift[i] / count + 2) % 1) * cycle, x = since / wide;
      if (x < 16) push += this.gain[i] * this.jolt[i] * x * x * Math.exp(2 - 2 * x);
    }
    push *= 0.35 + 0.65 * throttle;
    this.hiss += 0.35 * (this.random() - this.hiss);
    const input = push * (1 + 0.35 * this.hiss) + 0.012 * throttle * this.hiss;
    this.low += 0.004 * (input - this.low);
    const edge = input - this.low;
    let out = 0.10 * edge;
    for (const pipe of this.pipes) {
      const now = edge + pipe.a * pipe.one + pipe.b * pipe.two;
      pipe.two = pipe.one;
      pipe.one = now;
      out += now * pipe.loud;
    }
    return Math.tanh(out * 0.085);
  }
}

export class Sound {
  constructor(data) {
    this.data = data;
    this.rate = RATE;
  }

  /** The engine from close by, as samples from -1 to 1. */
  engine({ rpm, throttle = 0.5, seconds = 2 }) {
    const samples = new Float32Array(Math.round(seconds * RATE)), engine = new Cylinders(this.data.engine.cylinders);
    if (DAY < 4) {
      let phase = 0;
      for (let i = 0; i < samples.length; i++) {
        phase += (40 + along(rpm, i / RATE) * 0.025) / RATE;
        samples[i] = ((phase % 1) * 2 - 1) * (0.15 + 0.25 * along(throttle, i / RATE));
      }
      return samples;
    }
    for (let i = -4000; i < 0; i++) engine.sample(along(rpm, 0), along(throttle, 0));
    for (let i = 0; i < samples.length; i++) samples[i] = engine.sample(along(rpm, i / RATE), along(throttle, i / RATE));
    return samples;
  }

  /** The car goes by on a straight road. You stand distance metres from its line, and it is next to you after half the time. */
  passing({ speed, distance = 4, rpm, throttle = 0.5, seconds = 6 }) {
    if (DAY < 4) {
      const samples = this.engine({ rpm, throttle, seconds });
      return samples.map((value, i) => value * Math.max(0, 1 - Math.abs(i / RATE - seconds / 2) * speed / 80) * Math.min(1, 4 / distance));
    }
    // What is heard now left the car a while ago: from where it was then.
    const early = Math.hypot(distance, speed * seconds / 2) / (AIR - speed) + 0.1, near = this.engine({ rpm, throttle, seconds: seconds + early }), heard = new Float32Array(Math.round(seconds * RATE));
    for (let i = 0; i < heard.length; i++) {
      const t = i / RATE - seconds / 2, d2 = distance * distance, v = speed;
      const gone = (Math.sqrt(AIR * AIR * v * v * t * t + (AIR * AIR - v * v) * (d2)) - v * v * t) / (AIR * AIR - v * v);
      const at = Math.max(0, (t - gone + seconds / 2 + early) * RATE), k = Math.floor(at), f = at - k;
      const away = AIR * gone;
      heard[i] = ((near[k] ?? 0) * (1 - f) + (near[k + 1] ?? 0) * f) * Math.min(1, 1.5 / away) * 1.4;
    }
    return heard;
  }

  /** What the player hears while driving: short pieces, one after the other, from the same engine. */
  live(car, throttle) {
    if (!this.context) return;
    const now = this.context.currentTime;
    if (this.next < now) this.next = now + 0.03;
    while (this.next < now + 0.09) {
      const n = 882, buffer = this.context.createBuffer(1, n, RATE), samples = buffer.getChannelData(0), from = this.known ?? { rpm: car.rpm, throttle };
      for (let i = 0; i < n; i++) samples[i] = this.running.sample(from.rpm + (car.rpm - from.rpm) * i / n, from.throttle + (throttle - from.throttle) * i / n);
      this.known = { rpm: car.rpm, throttle };
      const piece = new AudioBufferSourceNode(this.context, { buffer });
      piece.connect(this.gain);
      piece.start(this.next);
      this.next += n / RATE;
    }
  }

  /** Browsers allow sound only after a key or a click. */
  start() {
    if (this.context) return;
    this.context = new AudioContext({ sampleRate: RATE });
    this.gain = new GainNode(this.context, { gain: 0.5 });
    this.gain.connect(this.context.destination);
    this.running = new Cylinders(this.data.engine.cylinders);
    this.next = 0;
  }

  stop() {
    this.context?.close();
    this.context = null;
  }
}
