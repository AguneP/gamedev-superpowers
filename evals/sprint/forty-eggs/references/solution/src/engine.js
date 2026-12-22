import { DAY } from './day.js';

const TURN = Math.PI / 30, SHIFT = 0.35;

/** Engine, clutch and a gearbox that shifts by itself. */
export class Drive {
  constructor(data) {
    this.data = data;
    this.speed = 0;
    this.set(0);
  }

  ratio(gear) {
    return (gear < 0 ? -this.data.gears[0] : this.data.gears[gear - 1]) * this.data.final;
  }

  /** What the engine gives at full throttle, in Nm. */
  torque(rpm) {
    const line = this.data.engine.torque;
    if (rpm <= line[0][0]) return line[0][1];
    for (let i = 1; i < line.length; i++) if (rpm <= line[i][0]) {
      const [a, b] = [line[i - 1], line[i]];
      return a[1] + (b[1] - a[1]) * (rpm - a[0]) / (b[0] - a[0]);
    }
    return 0;
  }

  /** The car is set down at this speed. */
  set(speed) {
    const { data } = this, turning = Math.abs(speed) / data.wheel.radius;
    this.gear = speed < 0 ? -1 : 1;
    while (this.gear > 0 && this.gear < data.gears.length && turning * this.ratio(this.gear) / TURN > data.engine.limit * 0.62) this.gear++;
    this.rpm = Math.max(data.engine.idle, turning * Math.abs(this.ratio(this.gear)) / TURN);
    this.shifting = 0;
    this.since = 1;
    this.before = speed / data.wheel.radius;
  }

  /** One step. turning = [rad/s of the driven wheels]. Gives the turning push for each of them, in Nm s. */
  step(dt, throttle, reverse, turning, stopping) {
    const { data } = this, { idle, limit, inertia } = data.engine, wheels = (turning[0] + turning[1]) / 2;
    if (DAY < 3) return this.simple(dt, throttle, reverse, wheels);
    this.since += dt;
    this.before += (wheels - this.before) * dt / 0.4;
    if (this.shifting > 0) this.shifting -= dt;
    else this.choose(throttle, reverse, wheels);

    const ratio = this.ratio(this.gear), box = wheels * ratio, boxRpm = box / TURN;
    let speed = this.rpm * TURN;
    let open = this.shifting > 0 ? 0 : throttle;
    if (this.rpm > limit) open = 0;
    if (this.rpm < idle) open = Math.max(open, Math.min(1, (idle - this.rpm) / 120 + 0.12));
    speed += (open * this.torque(this.rpm) - (1 - open) * (7 + 0.0045 * this.rpm)) / inertia * dt;
    if (this.shifting > 0) speed += (Math.max(idle * TURN, box) - speed) * Math.min(1, dt / 0.09);

    // The clutch pulls both sides to one speed, but it can only carry so much, and less while the car pulls away.
    let hold = this.shifting > 0 ? 0 : 1;
    if (hold && boxRpm < idle * 1.15) hold = throttle > 0.02 && !stopping ? Math.min(1, Math.max(0, (speed / TURN - idle * 1.05) / 1100)) : 0;
    const most = hold * 1.7 * Math.max(...data.engine.torque.map(([, nm]) => nm)) * dt, both = 2 * data.wheel.inertia;
    const push = Math.max(-most, Math.min(most, (speed - box) / (1 / inertia + ratio * ratio / both)));
    speed -= push / inertia;
    this.rpm = Math.max(300, speed / TURN);
    const loss = push * ratio * wheels > 0 ? data.efficiency : 1 / data.efficiency;
    return [push * ratio * loss / 2, push * ratio * loss / 2];
  }

  choose(throttle, reverse, wheels) {
    const { data } = this, { idle, limit } = data.engine, at = (gear) => wheels * this.ratio(gear) / TURN;
    if (reverse !== this.gear < 0) {
      if (Math.abs(wheels * data.wheel.radius) < 0.6) this.gear = reverse ? -1 : 1;
      return;
    }
    if (this.gear < 0 || this.since < 1.2) return;
    // A lower gear only when it pulls clearly more, and a higher one only when that one can hold the speed the car has now.
    const now = at(this.gear), top = data.gears.length, pull = (gear) => this.torque(at(gear)) * this.ratio(gear) * throttle;
    const gain = (wheels - this.before) / 0.4 * data.wheel.radius; // m/s² over the last moment
    const spare = (gear) => gain * data.mass - (pull(this.gear) - pull(gear)) * data.efficiency / data.wheel.radius;
    const up = this.gear < top && (now > limit * 0.985 || (now > 1900 + 0.45 * throttle * limit && spare(this.gear + 1) > -0.1 * data.mass && (throttle < 0.7 || pull(this.gear + 1) >= pull(this.gear))));
    const lower = this.gear > 1 ? at(this.gear - 1) : 0;
    const down = this.gear > 1 && (now < idle * 1.25 || (throttle > 0.5 && gain < 0 && lower < limit * 0.8 && pull(this.gear - 1) > 1.12 * pull(this.gear)));
    if (!up && !down) return;
    this.gear += up ? 1 : -1;
    this.shifting = SHIFT;
    this.since = 0;
  }

  /** Before there is a real engine: an even push at the wheels. */
  simple(dt, throttle, reverse, wheels) {
    const { data } = this, fast = Math.abs(wheels * data.wheel.radius);
    this.gear = reverse ? -1 : 1 + Math.min(data.gears.length - 1, Math.floor(fast / 9));
    this.rpm = data.engine.idle + (fast % 9) / 9 * (data.engine.limit - data.engine.idle);
    const push = (reverse ? -0.4 : 1) * throttle * 4.5 * data.mass * data.wheel.radius * Math.max(0, 1 - fast / 40) * dt / 2;
    return [push, push];
  }
}
