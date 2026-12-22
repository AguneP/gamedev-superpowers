import * as THREE from 'three';

const SIZE = 700, CELLS = 175;

export class Sea {
  constructor() {
    const near = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS).rotateX(-Math.PI / 2);
    const water = new THREE.MeshStandardMaterial({ color: '#1d4a73', roughness: 0.35 });
    this.near = new THREE.Mesh(near, water);
    this.far = new THREE.Mesh(new THREE.RingGeometry(SIZE / 2 - 8, 3500, 64).rotateX(-Math.PI / 2), water);
    this.far.position.y = -0.6;
    this.mesh = new THREE.Group().add(this.near, this.far);
  }

  /** Metres above the mean sea level at a place (metres) and a time (seconds). */
  height(x, z, t) {
    return 0.5 * Math.sin((x * 0.8 + z * 0.6) * 0.25 - t * 0.9);
  }

  update(t, camera) {
    const step = SIZE / CELLS, points = this.near.geometry.attributes.position;
    this.near.position.set(Math.round(camera.position.x / step) * step, 0, Math.round(camera.position.z / step) * step);
    this.far.position.x = camera.position.x;
    this.far.position.z = camera.position.z;
    for (let i = 0; i < points.count; i++) points.setY(i, this.height(points.getX(i) + this.near.position.x, points.getZ(i) + this.near.position.z, t));
    points.needsUpdate = true;
    this.near.geometry.computeVertexNormals();
  }
}
