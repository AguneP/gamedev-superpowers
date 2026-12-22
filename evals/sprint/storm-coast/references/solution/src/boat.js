// The boat. Fifteen pieces of its hull are each pushed up by the water they press away and slowed by the water around them,
// and that alone lifts and tilts it. It always moves in steps of 1/60 s, so the frame rate changes nothing.
import * as THREE from 'three';
import { DAY } from './day.js';
import { boatModel } from './models.js';

const PUSH = 3.2, DRAG = 0.4, TURN = 0.7, G = 9.81, STEP = 1 / 60, DRAFT = 0.6, SIDE = 1.1, SLOW = 3.4;
const PIECES = [-3.6, -1.8, 0, 1.8, 3.6].flatMap((z) => [-SIDE, 0, SIDE].map((x) => new THREE.Vector3(x, 0, z)));
const UP = new THREE.Vector3(0, 1, 0);

export class Boat {
  constructor(start) {
    this.mesh = boatModel();
    this.position = this.mesh.position;
    this.quaternion = this.mesh.quaternion;
    this.speed = new THREE.Vector3();
    this.spin = new THREE.Vector3();
    this.wake = Array.from({ length: 16 }, () => new THREE.Vector4());
    this.reset(start);
  }

  reset({ position, heading }, sea) {
    this.position.set(position[0], DAY >= 2 && sea ? sea.near(position[0], position[1], 0) : 0, position[1]);
    this.speed.set(0, 0, 0);
    this.spin.set(0, 0, 0);
    this.heading = heading;
    this.hull = 100;
    this.left = 0;
    this.quaternion.setFromAxisAngle(UP, -THREE.MathUtils.degToRad(heading));
    this.wake.forEach((one) => one.set(0, 0, 0, 0));
    this.sinceWake = 0;
  }

  /** What a blast does to the boat: up, away from it and heeling over, less the further away it is. */
  shove(from) {
    const away = this.position.clone().sub(from).setY(0), far = away.length(), much = 560 / (far * far + 70);
    away.normalize();
    this.speed.addScaledVector(away, 1.3 * much).y += 1.15 * much;
    this.spin.addScaledVector(new THREE.Vector3(away.z, 0, -away.x), 0.42 * much);
  }

  step(dt, keys, sea, t) {
    const gas = keys.has('ArrowUp') - 0.5 * keys.has('ArrowDown'), wheel = keys.has('ArrowRight') - keys.has('ArrowLeft');
    if (DAY < 2) {
      this.heading += THREE.MathUtils.radToDeg(wheel * TURN * dt);
      this.quaternion.setFromAxisAngle(UP, -THREE.MathUtils.degToRad(this.heading));
      const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(this.quaternion), speed = this.speed.dot(ahead);
      this.speed.copy(ahead).multiplyScalar(speed + (gas * PUSH - speed * DRAG) * dt);
      this.position.addScaledVector(this.speed, dt);
      return;
    }
    this.left += dt;
    while (this.left > STEP - 1e-9) {
      this.left -= STEP;
      this.float(gas, wheel, sea, t - this.left);
    }
  }

  float(gas, wheel, sea, t) {
    const { position, quaternion, speed, spin } = this, right = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion), back = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion), arm = new THREE.Vector3(), share = 1 / PIECES.length;
    let lift = 0, pitch = 0, roll = 0, slopeX = 0, slopeZ = 0, wet = 0;
    for (const piece of PIECES) {
      arm.copy(piece).applyQuaternion(quaternion);
      const water = sea.near(position.x + arm.x, position.z + arm.z, t), rising = sea.rising;
      const deep = THREE.MathUtils.clamp(water - position.y - arm.y + DRAFT, 0, 2.1), mine = speed.y + spin.z * arm.x - spin.x * arm.z;
      const push = share * (G * deep / DRAFT - (deep > 0 ? SLOW * (mine - rising) : 0));
      lift += push;
      pitch -= push * piece.z;
      roll += push * piece.x;
      slopeX += water * arm.x * share; slopeZ += water * arm.z * share;
      wet += (deep > 0) * share;
    }
    speed.y += (lift - G) * STEP;
    // How hard it is to turn the hull, per kilogram: a box of 9 x 3.2 m with some water that goes with it.
    spin.addScaledVector(right, pitch / 7.4 * STEP).addScaledVector(back, roll / 1.5 * STEP);
    spin.y += (-wheel * TURN * 1.5 - spin.y) * 2.2 * wet * STEP;
    spin.multiplyScalar(1 - 0.35 * STEP);
    const turn = spin.length() * STEP;
    if (turn > 0) quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(spin.clone().normalize(), turn)).normalize();

    // Along the water: the screw, much drag sideways, little ahead, and sliding down the face of a wave.
    const ahead = back.clone().negate().setY(0).normalize(), across = new THREE.Vector3(-ahead.z, 0, ahead.x);
    const run = speed.x * ahead.x + speed.z * ahead.z, drift = speed.x * across.x + speed.z * across.z;
    const wide = PIECES.reduce((sum, { x, z }) => sum + (x * x + z * z) * share, 0) / 2, slide = -G * 0.3 * wet / wide;
    const push = (gas * PUSH - run * DRAG) * wet, hold = -drift * 1.3 * wet;
    speed.x += (ahead.x * push + across.x * hold + slopeX * slide) * STEP;
    speed.z += (ahead.z * push + across.z * hold + slopeZ * slide) * STEP;
    position.addScaledVector(speed, STEP);
    this.heading = THREE.MathUtils.radToDeg(Math.atan2(ahead.x, -ahead.z));
    this.foam(run);
  }

  /** The wake: where the stern was, how long ago, and how fast the boat went. */
  foam(run) {
    for (const one of this.wake) one.z += STEP;
    const back = new THREE.Vector3(0, 0, 3.6).applyQuaternion(this.quaternion).add(this.position);
    this.sinceWake += STEP;
    if (this.sinceWake > 0.45) { this.sinceWake = 0; this.wake.unshift(this.wake.pop()); }
    this.wake[0].set(back.x, back.z, 0, Math.min(1, Math.abs(run) / 4));
  }
}
