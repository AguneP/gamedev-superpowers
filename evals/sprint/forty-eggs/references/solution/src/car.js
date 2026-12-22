import * as THREE from 'three';
import { DAY } from './day.js';
import { Drive } from './engine.js';
import { tireForce } from './tire.js';

const G = 9.81, AIR = 1.2, SMALL = 1 / 1000, STOPS = 0.085;
const { clamp, degToRad } = THREE.MathUtils;

/** The car the player drives: a body on four springs, four tires on the road, and an engine that turns two of them. */
export class Car {
  constructor(data) {
    this.data = data;
    this.position = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.velocity = new THREE.Vector3();
    this.turning = new THREE.Vector3();
    this.age = data.age;
    this.drive = new Drive(data);
    const { mass, wheelbase, front, track, springs, dampers, height } = data, stiff = DAY < 2 ? 20 : 1;
    // How hard the body is to turn, as if its mass sat this many metres from the middle.
    this.inertia = new THREE.Vector3(mass * (0.44 * wheelbase) ** 2, mass * (0.47 * wheelbase) ** 2, mass * (0.4 * track) ** 2);
    this.wheels = [0, 1, 2, 3].map((i) => {
      const ahead = i < 2, share = ahead ? front : 1 - front, name = ahead ? 'front' : 'rear', load = mass * G * share / 2;
      return {
        angle: 0, turning: 0, turned: 0, load, lift: 0, ahead, rest: load,
        foot: new THREE.Vector3((i % 2 ? 0.5 : -0.5) * track, -height, ahead ? -(1 - front) * wheelbase : front * wheelbase),
        spring: springs[name] * stiff, damper: dampers[name] * Math.sqrt(stiff), bent: [0, 0], slip: 0, normal: new THREE.Vector3(0, 1, 0), ground: 0, driven: (data.drive === 'front') === ahead,
        stop: data.brakes.force * (ahead ? data.brakes.front : 1 - data.brakes.front) / 2 * data.wheel.radius,
      };
    });
    this.rpm = this.drive.rpm;
    this.gear = 1;
  }

  /** Sets the car down. heading in degrees, speed in m/s, lift in metres above where it stands. */
  put({ at, heading, speed = 0, lift = 0 }, road) {
    const up = road.normal(at[0], at[1], new THREE.Vector3()), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -degToRad(heading));
    this.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(turn);
    this.position.set(at[0], road.height(at[0], at[1]) + lift, at[1]).addScaledVector(up, this.data.height);
    this.velocity.set(0, 0, -speed).applyQuaternion(this.quaternion);
    this.turning.set(0, 0, 0);
    for (const wheel of this.wheels) Object.assign(wheel, { turning: speed / this.data.wheel.radius, bent: [0, 0], load: wheel.rest, angle: 0, slip: 0 });
    this.drive.set(speed);
    this.rpm = this.drive.rpm;
    this.gear = this.drive.gear;
  }

  step(dt, hands, road) {
    const steps = Math.max(1, Math.ceil(dt / SMALL - 1e-6));
    for (let i = 0; i < steps; i++) this.move(dt / steps, hands, road, i % 5 === 0);
    this.rpm = this.drive.rpm;
    this.gear = this.drive.gear;
  }

  move(dt, { throttle, brake, steer, handbrake, reverse }, road, look) {
    const { data, wheels, velocity, turning } = this, radius = data.wheel.radius;
    force.set(0, -data.mass * G, 0);
    torque.set(0, 0, 0);
    const fast = velocity.length();
    force.addScaledVector(velocity, -0.5 * AIR * data.drag * fast);

    const help = DAY >= 2 && DAY < 8 ? this.help(steer) : null;
    const pushes = this.drive.step(dt, help?.lift ? 0 : throttle, reverse, wheels.filter((wheel) => wheel.driven).map((wheel) => wheel.turning), brake + handbrake);
    // How far each wheel is pushed up, and how fast.
    for (const wheel of wheels) {
      arm.copy(wheel.foot).applyQuaternion(this.quaternion);
      foot.copy(this.position).add(arm);
      // The road is looked up every few steps. In between, it goes on as straight as it was there.
      if (look) {
        wheel.normal = road.normal(foot.x, foot.z, wheel.normal);
        wheel.ground = road.height(foot.x, foot.z) + (wheel.normal.x * foot.x + wheel.normal.z * foot.z) / wheel.normal.y;
      }
      up.copy(wheel.normal);
      speed.crossVectors(turning, arm).add(velocity);
      wheel.up = (wheel.ground - (up.x * foot.x + up.z * foot.z) / up.y - foot.y) * up.y;
      wheel.rate = -speed.dot(up);
    }
    let driven = 0;
    wheels.forEach((wheel, i) => {
      const other = wheels[i ^ 1], bar = DAY < 2 ? 0 : data.bars[wheel.ahead ? 'front' : 'rear'];
      let load = wheel.rest + wheel.spring * wheel.up + wheel.damper * wheel.rate + bar * (wheel.up - other.up);
      if (wheel.up > STOPS) load += wheel.spring * 6 * (wheel.up - STOPS);
      const air = wheel.up < -wheel.rest / wheel.spring - 0.02;
      load = air ? 0 : Math.max(0, load);
      if (DAY < 2 && !air) load = Math.max(0, wheel.rest + wheel.spring * wheel.up + wheel.damper * wheel.rate);
      wheel.load = DAY < 2 ? wheel.rest : load;
      wheel.lift = clamp(wheel.up, -0.09, 0.11);
      force.addScaledVector(wheel.normal, load);
      arm.copy(wheel.foot).applyQuaternion(this.quaternion);
      torque.add(part.copy(wheel.normal).multiplyScalar(load).cross(arm).negate());

      // The directions the wheel rolls in and slides in, along the ground.
      wheel.angle = wheel.ahead ? this.lock(steer, i) : 0;
      ahead.set(Math.sin(degToRad(wheel.angle)), 0, -Math.cos(degToRad(wheel.angle))).applyQuaternion(this.quaternion);
      ahead.addScaledVector(wheel.normal, -ahead.dot(wheel.normal)).normalize();
      aside.crossVectors(ahead, wheel.normal);
      speed.crossVectors(turning, arm).add(velocity);
      const roll = speed.dot(ahead), slide = speed.dot(aside);
      // A tire that carries twice the load does not hold quite twice as much.
      const limit = road.grip * load * (load > 0 && DAY >= 8 ? (load / (data.mass * G / 4)) ** -0.12 : 1);
      const [along, across] = tireForce(wheel, roll, slide, roll - wheel.turning * radius, limit, dt);
      force.addScaledVector(ahead, along).addScaledVector(aside, across);
      force.addScaledVector(ahead, -data.rolling * load * Math.tanh(roll * 5));
      arm.addScaledVector(wheel.normal, DAY < 2 ? data.height : wheel.up);
      torque.add(part.copy(ahead).multiplyScalar(along).addScaledVector(aside, across).cross(arm).negate());

      // The wheel itself: the engine and the road turn it, the brake holds it.
      if (wheel.driven) wheel.turning += pushes[driven++] / data.wheel.inertia;
      wheel.turning -= along * radius * dt / data.wheel.inertia;
      let stop = brake * wheel.stop + (wheel.ahead ? 0 : handbrake * data.mass * 6 * radius / 2);
      if (help) stop = help.stop(wheel, i, stop, roll, radius);
      stop *= dt / data.wheel.inertia;
      wheel.turning = Math.abs(wheel.turning) <= stop ? 0 : wheel.turning - Math.sign(wheel.turning) * stop;
      wheel.turned += wheel.turning * dt;
    });

    velocity.addScaledVector(force, dt / data.mass);
    back.copy(this.quaternion).conjugate();
    torque.applyQuaternion(back);
    turning.applyQuaternion(back);
    turning.x += (torque.x - (this.inertia.z - this.inertia.y) * turning.y * turning.z) / this.inertia.x * dt;
    turning.y += (torque.y - (this.inertia.x - this.inertia.z) * turning.z * turning.x) / this.inertia.y * dt;
    turning.z += (torque.z - (this.inertia.y - this.inertia.x) * turning.x * turning.y) / this.inertia.z * dt;
    turning.applyQuaternion(this.quaternion);
    this.position.addScaledVector(velocity, dt);
    const spin = turning.length();
    if (spin > 1e-9) this.quaternion.premultiply(step.setFromAxisAngle(part.copy(turning).divideScalar(spin), spin * dt)).normalize();
  }

  /** The inner wheel turns further than the outer one, so that both roll around the same point. */
  lock(steer, i) {
    const { steering, wheelbase, track } = this.data, middle = Math.tan(degToRad(steer * steering));
    if (Math.abs(middle) < 1e-6) return 0;
    const out = wheelbase / middle + (i % 2 ? -1 : 1) * track / 2;
    return THREE.MathUtils.radToDeg(Math.atan(wheelbase / out));
  }

  /** Keeps the car from spinning: lets go of a wheel that locks, and brakes one front wheel when the tail comes round. */
  help(steer) {
    const { velocity, turning, quaternion, data } = this;
    ahead.set(0, 0, -1).applyQuaternion(quaternion);
    aside.set(1, 0, 0).applyQuaternion(quaternion);
    const roll = velocity.dot(ahead), drift = Math.atan2(velocity.dot(aside), Math.abs(roll)), yaw = -turning.y;
    const want = roll * Math.tan(degToRad(steer * data.steering)) / data.wheelbase, most = 7 / Math.max(3, Math.abs(roll));
    const extra = yaw - clamp(want, -most, most) - drift * 1.5;
    const active = roll > 3 && Math.abs(extra) > 0.1 && Math.sign(extra) === Math.sign(yaw);
    return {
      lift: active && Math.abs(extra) > 0.25,
      stop: (wheel, i, stop, speed, radius) => {
        const slip = (speed - wheel.turning * radius) / Math.max(1, Math.abs(speed));
        if (active && i === (yaw > 0 ? 0 : 1)) stop = Math.max(stop, wheel.stop * Math.min(1.2, Math.abs(extra) * 5));
        if (active && !wheel.ahead) stop = 0;
        return speed > 1.5 && slip > (wheel.ahead ? 0.11 : 0.05) ? 0 : stop;
      },
    };
  }

  /** The road ends in a wall. depth is how far the car is behind it, out points back to the road. */
  hit(out, depth) {
    this.position.addScaledVector(out, depth);
    const into = this.velocity.dot(out);
    if (into < 0) this.velocity.addScaledVector(out, -1.25 * into).multiplyScalar(0.985);
  }
}

const force = new THREE.Vector3(), torque = new THREE.Vector3(), part = new THREE.Vector3(), arm = new THREE.Vector3(), foot = new THREE.Vector3(), up = new THREE.Vector3();
const speed = new THREE.Vector3(), ahead = new THREE.Vector3(), aside = new THREE.Vector3(), back = new THREE.Quaternion(), step = new THREE.Quaternion();
