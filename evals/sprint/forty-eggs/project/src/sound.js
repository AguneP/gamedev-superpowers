const RATE = 44100;

/** The value at time t of a number, or of a list of [time, value] with straight lines in between. */
export function along(line, t) {
  if (typeof line === 'number') return line;
  const next = line.findIndex(([when]) => when > t);
  if (next === 0) return line[0][1];
  if (next < 0) return line[line.length - 1][1];
  const [a, b] = [line[next - 1], line[next]];
  return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
}

export class Sound {
  constructor(data) {
    this.data = data;
    this.rate = RATE;
  }

  /** The engine from close by, as samples from -1 to 1. */
  engine({ rpm, throttle = 0.5, seconds = 2 }) {
    const samples = new Float32Array(Math.round(seconds * RATE));
    let phase = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / RATE;
      phase += (40 + along(rpm, t) * 0.025) / RATE;
      samples[i] = ((phase % 1) * 2 - 1) * (0.15 + 0.25 * along(throttle, t));
    }
    return samples;
  }

  /** The car goes by on a straight road. You stand distance metres from its line, and it is next to you after half the time. */
  passing({ speed, distance = 4, rpm, throttle = 0.5, seconds = 6 }) {
    const samples = this.engine({ rpm, throttle, seconds });
    for (let i = 0; i < samples.length; i++) {
      const away = Math.abs(i / RATE - seconds / 2) * speed;
      samples[i] *= Math.max(0, 1 - away / 80) * Math.min(1, 4 / distance);
    }
    return samples;
  }

  /** What the player hears while driving. */
  live(car, throttle) {
    if (!this.context) return;
    this.tone.frequency.setTargetAtTime(40 + car.rpm * 0.025, this.context.currentTime, 0.03);
    this.gain.gain.setTargetAtTime(0.02 + 0.05 * throttle, this.context.currentTime, 0.05);
  }

  /** Browsers allow sound only after a key or a click. */
  start() {
    if (this.context) return;
    this.context = new AudioContext();
    this.tone = new OscillatorNode(this.context, { type: 'sawtooth' });
    this.gain = new GainNode(this.context, { gain: 0 });
    this.tone.connect(this.gain).connect(this.context.destination);
    this.tone.start();
  }

  stop() {
    this.gain?.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
  }
}
