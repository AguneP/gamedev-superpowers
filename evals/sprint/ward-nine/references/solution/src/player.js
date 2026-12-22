import * as THREE from 'three';

const HEIGHT = 1.62, FOV = 68;

export class Player {
  constructor(data) {
    this.data = data;
    this.eye = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
    this.light = new THREE.SpotLight('#fff', 24, 16, 0.72, 0.6, 1.5);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.bias = -0.002;
    this.light.map = beam();
    this.names = Object.keys(data.filters);
    this.reset();
  }

  reset() {
    Object.assign(this, this.data.player);
    this.walked = 0;
    this.filter = this.names[0];
    this.place();
  }

  nextFilter() { this.filter = this.names[(this.names.indexOf(this.filter) + 1) % this.names.length]; }

  step(dt, keys) {
    const ahead = keys.has('KeyW') - keys.has('KeyS'), side = keys.has('KeyD') - keys.has('KeyA'), pace = 1.3 * dt / Math.max(1, Math.hypot(ahead, side));
    this.x += (side * Math.cos(this.yaw) - ahead * Math.sin(this.yaw)) * pace;
    this.z += (-side * Math.sin(this.yaw) - ahead * Math.cos(this.yaw)) * pace;
    this.x = Math.min(this.data.wall.length - 0.5, Math.max(0.5, this.x));
    this.z = Math.min(this.data.corridor.width - 0.35, Math.max(0.4, this.z));
    if (ahead || side) this.walked += dt;
  }

  look(dx, dy) {
    this.yaw -= dx * 0.0022;
    this.pitch = Math.min(1.4, Math.max(-1.4, this.pitch - dy * 0.0022));
  }

  /** Puts the player's eye where the player is. */
  place() {
    this.eye.position.set(this.x, HEIGHT + Math.sin(this.walked * 9) * 0.018, this.z);
    this.eye.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.eye.aspect = innerWidth / innerHeight;
    this.eye.updateProjectionMatrix();
    this.eye.updateMatrixWorld();
  }

  sees(x, y) { return this.view()(x, y); }

  /** The same question for many places. */
  view() {
    this.place();
    const sight = new THREE.Matrix4().multiplyMatrices(this.eye.projectionMatrix, this.eye.matrixWorldInverse), p = new THREE.Vector3();
    return (x, y) => {
      p.set(x, y, 0).applyMatrix4(sight);
      return Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1;
    };
  }

  /** Holds the flashlight next to a camera. */
  shine(camera, filter = this.filter) {
    this.light.color.set(this.data.filters[filter]);
    this.light.position.set(0.05, -0.04, 0).applyMatrix4(camera.matrixWorld);
    this.light.target.position.set(0, 0, -5).applyMatrix4(camera.matrixWorld);
    this.light.target.updateMatrixWorld();
  }
}

/** The uneven spot of an old flashlight. */
function beam() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d'), glow = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, grey] of [[0, 255], [0.32, 225], [0.45, 150], [0.52, 160], [0.6, 88], [0.82, 48], [1, 0]]) glow.addColorStop(at, `rgb(${grey},${grey},${grey})`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}
