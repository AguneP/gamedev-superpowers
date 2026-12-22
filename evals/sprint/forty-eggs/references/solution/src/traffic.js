import * as THREE from 'three';
import { DAY } from './day.js';

const COLORS = ['#7c8f9c', '#b9a16b', '#8a3b2e', '#d4cfbd', '#4c6b5a', '#c98a3a', '#5d6f8f', '#a7a9a4'];
const TICK = 1 / 50, LANE = 1.7;
// How people follow each other: Intelligent Driver Model (Treiber 2000) with the calmer reaction of Kesting 2010 when somebody cuts in.
const PULL = 0.7, BRAKE = 1.7, GAP = 1.6, HEADWAY = 1.0, COOL = 0.99, HARDEST = 8, SIDEWAYS = 2.6;

/** What a driver does with the pedals, in m/s². gap in metres to the bumper ahead, its speed and what it is doing. */
function follow(speed, wish, headway, gap, other, pull) {
  const free = 1 - (speed / wish) ** 4;
  if (gap === Infinity) return PULL * Math.max(-3, free);
  const space = Math.max(gap, 0.05), want = GAP + Math.max(0, speed * headway + speed * (speed - other) / (2 * Math.sqrt(PULL * BRAKE)));
  const idm = PULL * (free - (want / space) ** 2);
  const lead = Math.min(pull, PULL), closing = speed - other;
  const calm = other * closing <= -2 * space * lead && other * other - 2 * space * lead > 1e-6
    ? speed * speed * lead / (other * other - 2 * space * lead)
    : lead - (closing > 0 ? closing * closing / (2 * space) : 0);
  const both = idm >= calm ? idm : (1 - COOL) * idm + COOL * (calm + BRAKE * Math.tanh((idm - calm) / BRAKE));
  return Math.max(-HARDEST, both);
}

/** The other cars. They come round again when the road closes. */
export class Traffic {
  constructor(place, road, data) {
    const { cars = 0, oncoming = 0, speed = 10 } = place.traffic ?? {};
    this.road = road;
    this.speed = speed;
    this.left = 0;
    this.ticks = 0;
    this.cars = [];
    for (let i = 0; i < cars + oncoming; i++) {
      const way = i < cars ? 1 : -1, of = way > 0 ? cars : oncoming, n = way > 0 ? i : i - cars;
      this.cars.push({
        id: i, way, side: way * road.width / 4, along: ((n + 0.5) / of) * road.length, speed, length: 3.95, pull: 0,
        headway: HEADWAY * (1 + 0.12 * Math.sin(i * 2.4 + 1)), color: COLORS[i * 5 % COLORS.length], age: 3 + i * 7 % 29, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(),
      });
    }
    this.bends = this.cars.length ? this.limits() : [];
    this.show();
  }

  /** How fast a bend can be taken, for every metre of the road, seen from a little before it. */
  limits() {
    const { road } = this, n = Math.floor(road.length), turn = (i) => road.at(i).heading;
    const own = Array.from({ length: n }, (_, i) => {
      const change = Math.abs(THREE.MathUtils.euclideanModulo(turn(i + 4) - turn(i - 4) + 180, 360) - 180) * Math.PI / 180 / 8;
      return Math.sqrt(SIDEWAYS / Math.max(change, 1e-4));
    });
    for (const way of [1, -1]) for (let k = 0; k < 2 * n; k++) {
      const i = way > 0 ? (2 * n - 1 - k) % n : k % n, next = (i + way + n) % n;
      own[i] = Math.min(own[i], Math.sqrt(own[next] ** 2 + 2 * 1.2));
    }
    return own;
  }

  step(dt, player, road) {
    if (!this.cars.length) return;
    if (DAY < 6) {
      for (const car of this.cars) car.along = (car.along + car.way * car.speed * dt + road.length) % road.length;
      return this.show();
    }
    this.left += dt;
    while (this.left >= TICK) {
      this.left -= TICK;
      this.tick(player, road);
    }
    this.show();
  }

  /** Everybody looks ahead, then everybody moves. */
  tick(player, road) {
    const spot = player && road.find(player.position.x, player.position.z);
    let own = null;
    this.ticks++;
    if (spot) {
      const turn = THREE.MathUtils.degToRad(road.at(spot.along).heading), speed = player.velocity.x * Math.sin(turn) - player.velocity.z * Math.cos(turn);
      const pull = this.known === undefined || Math.abs(speed - this.known) > 1 ? 0 : THREE.MathUtils.clamp((speed - this.known) / TICK, -8, 8);
      own = { along: spot.along, side: spot.side, speed, pull: this.calm = (this.calm ?? 0) * 0.9 + pull * 0.1, length: 3.95 };
      this.known = speed;
    }
    for (const way of [1, -1]) {
      const lane = this.cars.filter((car) => car.way === way).sort((a, b) => (a.along - b.along) * way);
      lane.forEach((car, i) => {
        const wish = Math.max(1, Math.min(this.speed, this.bends[Math.floor(car.along) % this.bends.length]));
        const next = lane[(i + 1) % lane.length], far = (to) => ((to - car.along) * way % road.length + road.length) % road.length;
        let gap = next === car ? Infinity : far(next.along) - (car.length + next.length) / 2, other = next.speed, pull = next.pull;
        if (own && Math.abs(own.side - car.side) < LANE) {
          const ahead = far(own.along) - (car.length + own.length) / 2;
          if (ahead < gap && ahead < road.length - own.length * 2) [gap, other, pull] = [ahead, Math.max(0, own.speed * way), own.pull * way];
        }
        // Nobody holds the pedal perfectly still. In dense traffic this is what a jam grows from.
        const foot = 0.06 * Math.sin(this.ticks * TICK * (0.5 + car.id * 0.13 % 0.4) + car.id * 1.7) * Math.min(1, car.speed);
        car.want = follow(car.speed, wish, car.headway, gap, other, pull) + foot;
      });
    }
    for (const car of this.cars) {
      const before = car.speed;
      car.speed = Math.max(0, car.speed + car.want * TICK);
      car.pull = (car.speed - before) / TICK;
      car.along = (car.along + car.way * (before + car.speed) / 2 * TICK + road.length) % road.length;
    }
  }

  /** Puts every car where its place along the road is. */
  show() {
    const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3();
    for (const car of this.cars) {
      const { position, heading } = this.road.at(car.along + car.way * car.speed * this.left, car.side);
      car.position.copy(position);
      turn.setFromAxisAngle(up, -THREE.MathUtils.degToRad(heading + (car.way < 0 ? 180 : 0)));
      car.quaternion.setFromUnitVectors(up, this.road.normal(position.x, position.z, normal)).multiply(turn);
    }
  }
}
