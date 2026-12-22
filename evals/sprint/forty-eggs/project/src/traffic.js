import * as THREE from 'three';

const COLORS = ['#7c8f9c', '#b9a16b', '#8a3b2e', '#d4cfbd', '#4c6b5a', '#c98a3a', '#5d6f8f', '#a7a9a4'];

/** The other cars. They come round again when the road closes. */
export class Traffic {
  constructor(place, road, data) {
    const { cars = 0, oncoming = 0, speed = 10 } = place.traffic ?? {};
    this.road = road;
    this.speed = speed;
    this.cars = [];
    for (let i = 0; i < cars + oncoming; i++) {
      const way = i < cars ? 1 : -1, of = way > 0 ? cars : oncoming, n = way > 0 ? i : i - cars;
      this.cars.push({
        id: i, way, side: way * road.width / 4, along: ((n + 0.5) / of) * road.length, speed, length: 3.95,
        color: COLORS[i * 5 % COLORS.length], age: 3 + i * 7 % 29, position: new THREE.Vector3(), quaternion: new THREE.Quaternion(),
      });
    }
    this.show();
  }

  step(dt) {
    for (const car of this.cars) car.along = (car.along + car.way * car.speed * dt + this.road.length) % this.road.length;
    this.show();
  }

  /** Puts every car where its place along the road is. */
  show() {
    const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3();
    for (const car of this.cars) {
      const { position, heading } = this.road.at(car.along, car.side);
      car.position.copy(position);
      turn.setFromAxisAngle(up, -THREE.MathUtils.degToRad(heading + (car.way < 0 ? 180 : 0)));
      car.quaternion.setFromUnitVectors(up, this.road.normal(position.x, position.z, normal)).multiply(turn);
    }
  }
}
