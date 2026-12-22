import * as THREE from 'three';

const TRAIL = 80;

export class Ship {
  constructor(start) {
    this.mesh = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.5, flatShading: true }));
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.7), new THREE.MeshStandardMaterial({ color: '#e0563b', roughness: 0.6 }));
    wings.position.z = 0.5;
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 8).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fd6ff' }));
    this.flame.position.z = 1.6;
    this.mesh.add(hull, wings, this.flame);
    this.trail = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3)), new THREE.LineBasicMaterial({ color: '#8fd6ff', transparent: true, opacity: 0.4 }));
    this.trail.frustumCulled = false;
    this.position = this.mesh.position;
    this.speed = new THREE.Vector3();
    this.reset(start);
  }

  reset(start) {
    this.position.set(...start.position);
    this.speed.set(...start.speed);
    this.mesh.rotation.set(0, 0, 0);
    this.fuel = 100;
    const points = this.trail.geometry.attributes.position;
    for (let i = 0; i < TRAIL; i++) points.setXYZ(i, ...start.position);
    points.needsUpdate = true;
  }

  step(dt, keys, data) {
    const turn = 1.4 * dt, burn = keys.has('Space') && this.fuel > 0;
    if (keys.has('ArrowLeft')) this.mesh.rotateY(turn);
    if (keys.has('ArrowRight')) this.mesh.rotateY(-turn);
    if (keys.has('ArrowUp')) this.mesh.rotateX(turn);
    if (keys.has('ArrowDown')) this.mesh.rotateX(-turn);
    if (burn) {
      this.speed.add(new THREE.Vector3(0, 0, -9 * dt).applyQuaternion(this.mesh.quaternion));
      this.fuel = Math.max(0, this.fuel - 6 * dt);
    }
    this.flame.visible = burn;
    // Plain Newton is enough for flying.
    const pull = new THREE.Vector3(...data.blackHole.position).sub(this.position), far = Math.max(1, pull.length());
    this.speed.addScaledVector(pull.normalize(), data.blackHole.pull / far ** 2 * dt);
    this.position.addScaledVector(this.speed, dt);
    const points = this.trail.geometry.attributes.position;
    points.array.copyWithin(3, 0, (TRAIL - 1) * 3);
    points.setXYZ(0, this.position.x, this.position.y, this.position.z);
    points.needsUpdate = true;
  }
}
