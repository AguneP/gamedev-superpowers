import * as THREE from 'three';

const LASTS = 3;

/** Draws the explosions. Each one is { position: Vector3, time: seconds when it went off }. */
export class Explosions {
  constructor() {
    this.group = new THREE.Group();
    this.balls = Array.from({ length: 6 }, () => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: '#ff7a18', transparent: true }));
      this.group.add(ball);
      return ball;
    });
  }

  update(t, list) {
    const now = list.filter((one) => t >= one.time && t < one.time + LASTS).slice(-this.balls.length);
    this.balls.forEach((ball, i) => {
      ball.visible = i < now.length;
      if (!ball.visible) return;
      const age = (t - now[i].time) / LASTS;
      ball.position.copy(now[i].position);
      ball.scale.setScalar(2 + 9 * Math.sqrt(age));
      ball.material.opacity = 1 - age;
    });
  }
}
