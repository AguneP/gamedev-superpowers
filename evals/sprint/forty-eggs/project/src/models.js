import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { paintFor, setAge } from './paint.js';

const parts = { body: [], wheel: [], crate: [] };

/** The car comes in three groups: the body, one wheel with its outside to +x, and the crate of eggs. */
export async function loadCar() {
  const { scene } = await new GLTFLoader().loadAsync('assets/car.glb');
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const group = mesh.name.split('_')[0], { name } = mesh.material;
    mesh.material.vertexColors = group !== 'wheel' && name !== 'glass';
    if (name === 'glass') Object.assign(mesh.material, { transparent: true, opacity: 0.42, depthWrite: false });
    parts[group].push({ name, geometry: mesh.geometry, material: mesh.material });
  });
}

function build(group, paint) {
  const all = new THREE.Group();
  for (const { name, geometry, material } of parts[group]) {
    const mesh = new THREE.Mesh(geometry, name === 'paint' ? paint : material.clone());
    mesh.castShadow = name !== 'glass';
    mesh.receiveShadow = true;
    all.add(mesh);
  }
  return all;
}

/** One car in the scene. */
export class CarModel {
  constructor(scene, data, { color, crate }) {
    this.scene = scene;
    this.data = data;
    this.color = color;
    this.paint = paintFor(color, 0);
    this.group = new THREE.Group();
    this.body = build('body', this.paint);
    this.group.add(this.body);
    if (crate) {
      this.crate = build('crate');
      this.body.add(this.crate);
    }
    this.wheels = [0, 1, 2, 3].map((i) => {
      const hub = new THREE.Group(), wheel = build('wheel');
      if (i % 2 === 0) wheel.rotation.y = Math.PI;
      hub.rotation.order = 'YXZ';
      hub.position.set((i % 2 ? 1 : -1) * data.track / 2, data.wheel.radius, (i < 2 ? -1 : 1) * data.wheelbase / 2);
      hub.add(wheel);
      this.group.add(hub);
      return hub;
    });
    scene.add(this.group);
  }

  /** The player's car: its position is the center of mass. */
  show(car, age) {
    const { data } = this, offset = (data.front - 0.5) * data.wheelbase;
    this.group.quaternion.copy(car.quaternion);
    this.group.position.set(0, -data.height, offset).applyQuaternion(car.quaternion).add(car.position);
    this.wheels.forEach((hub, i) => {
      hub.rotation.y = -THREE.MathUtils.degToRad(car.wheels[i].angle);
      hub.rotation.x = -car.wheels[i].turned;
    });
    setAge(this.paint, this.color, age);
  }

  /** Another car: its position is on the ground. */
  drive(car, age) {
    this.group.position.copy(car.position);
    this.group.quaternion.copy(car.quaternion);
    this.wheels.forEach((hub) => { hub.rotation.x = -car.along * car.way / this.data.wheel.radius; });
    setAge(this.paint, this.color, age);
  }

  remove() {
    this.scene.remove(this.group);
    this.group.traverse((thing) => thing.material?.dispose());
  }
}
