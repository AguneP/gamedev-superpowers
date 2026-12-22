import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const PULL = 4.5, STOP = 12, HAND = 7, FADE = 0.11, TURN = 0.62;

/** The car the player drives. */
export class Car {
  constructor(data) {
    this.data = data;
    this.position = new THREE.Vector3();
    this.quaternion = new THREE.Quaternion();
    this.velocity = new THREE.Vector3();
    this.wheels = [0, 1, 2, 3].map(() => ({ angle: 0, turning: 0, turned: 0, load: data.mass * 9.81 / 4 }));
    this.age = data.age;
    this.speed = 0;
    this.heading = 0;
    this.gear = 1;
    this.rpm = data.engine.idle;
  }

  /** Sets the car down. heading in degrees, speed in m/s, lift in metres above where it stands. */
  put({ at, heading, speed = 0, lift = 0 }, road) {
    this.heading = heading;
    this.speed = speed;
    this.position.set(at[0], road.height(at[0], at[1]) + this.data.height + lift, at[1]);
    this.settle(road);
  }

  settle(road) {
    const { x, z } = this.position, up = road.normal(x, z);
    this.quaternion.setFromUnitVectors(UP, up).multiply(new THREE.Quaternion().setFromAxisAngle(UP, -THREE.MathUtils.degToRad(this.heading)));
    this.velocity.set(0, 0, -this.speed).applyQuaternion(this.quaternion);
  }

  step(dt, hands, road) {
    const { throttle, brake, steer, handbrake, reverse } = hands, { data } = this;
    this.speed += ((reverse ? -0.4 : 1) * throttle * PULL - this.speed * FADE) * dt;
    const stop = (brake * STOP + handbrake * HAND) * dt;
    this.speed = Math.abs(this.speed) <= stop ? 0 : this.speed - Math.sign(this.speed) * stop;
    this.heading += THREE.MathUtils.radToDeg(steer * TURN * this.speed / (4 + Math.abs(this.speed) * 0.45)) * dt;
    this.settle(road);
    this.position.addScaledVector(this.velocity, dt);
    this.position.y = road.height(this.position.x, this.position.z) + data.height;

    const fast = Math.abs(this.speed);
    this.gear = reverse ? -1 : 1 + Math.min(data.gears.length - 1, Math.floor(fast / 9));
    this.rpm = data.engine.idle + (fast % 9) / 9 * (data.engine.limit - data.engine.idle);
    this.wheels.forEach((wheel, i) => {
      wheel.angle = i < 2 ? steer * data.steering : 0;
      wheel.turning = this.speed / data.wheel.radius;
      wheel.turned += wheel.turning * dt;
    });
  }

  /** The road ends in a wall. depth is how far the car is behind it, out points back to the road. */
  hit(out, depth) {
    this.position.addScaledVector(out, depth);
    this.speed *= 0.5;
    this.velocity.multiplyScalar(0.5);
  }
}
