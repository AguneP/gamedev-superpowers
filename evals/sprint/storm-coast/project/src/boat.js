import * as THREE from 'three';
import { boatModel } from './models.js';

const PUSH = 3.2, DRAG = 0.4, TURN = 0.7;

export class Boat {
  constructor(start) {
    this.mesh = boatModel();
    this.position = this.mesh.position;
    this.quaternion = this.mesh.quaternion;
    this.speed = new THREE.Vector3();
    this.reset(start);
  }

  reset({ position, heading }) {
    this.position.set(position[0], 0, position[1]);
    this.speed.set(0, 0, 0);
    this.heading = heading;
    this.hull = 100;
    this.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -THREE.MathUtils.degToRad(heading));
  }

  step(dt, keys, sea, t) {
    const gas = keys.has('ArrowUp') - 0.5 * keys.has('ArrowDown'), wheel = keys.has('ArrowRight') - keys.has('ArrowLeft');
    this.heading += THREE.MathUtils.radToDeg(wheel * TURN * dt);
    this.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -THREE.MathUtils.degToRad(this.heading));
    const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(this.quaternion);
    const speed = this.speed.dot(ahead);
    this.speed.copy(ahead).multiplyScalar(speed + (gas * PUSH - speed * DRAG) * dt);
    this.position.addScaledVector(this.speed, dt);
  }
}
