import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { DAY } from './day.js';
import { paintFor, setAge, setBody } from './paint.js';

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
    setBody(parts.body.find(({ name }) => name === 'paint').geometry, data);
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
      hub.position.y = data.wheel.radius + (car.wheels[i].lift ?? 0);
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

const NEAR = 32, CLOSE = 0.055;

/** The same shape with far fewer triangles: all corners in one small cube become one. */
function coarse(shape, size) {
  const at = shape.attributes.position, color = shape.attributes.color, index = shape.index.array, cubes = new Map(), of = new Uint32Array(at.count), sums = [];
  for (let i = 0; i < at.count; i++) {
    const p = [at.getX(i), at.getY(i), at.getZ(i)], key = p.map((v) => Math.round(v / size)).join();
    if (!cubes.has(key)) { cubes.set(key, sums.length); sums.push([0, 0, 0, 0, 0, 0, 0]); }
    of[i] = cubes.get(key);
    const sum = sums[of[i]];
    p.forEach((v, k) => { sum[k] += v; sum[k + 3] += color ? color.getComponent(i, k) : 1; });
    sum[6]++;
  }
  const kept = [], seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [of[index[i]], of[index[i + 1]], of[index[i + 2]]], key = [a, b, c].sort((x, y) => x - y).join();
    if (a === b || b === c || a === c || seen.has(key)) continue;
    seen.add(key);
    kept.push(a, b, c);
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.Float32BufferAttribute(sums.flatMap((s) => [s[0] / s[6], s[1] / s[6], s[2] / s[6]]), 3));
  result.setAttribute('color', new THREE.Float32BufferAttribute(sums.flatMap((s) => [s[3] / s[6], s[4] / s[6], s[5] / s[6]]), 3));
  result.setIndex(kept);
  result.computeVertexNormals();
  return result;
}

/** A part with its color in the corners, so that many parts can share one material. */
function tinted({ geometry, material, name }, at) {
  const shape = new THREE.BufferGeometry(), old = geometry.attributes, n = old.position.count, colors = new Float32Array(n * 3), tint = name === 'glass' ? new THREE.Color('#10171a') : material.color;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) colors[i * 3 + k] = [tint.r, tint.g, tint.b][k] * (old.color ? old.color.getComponent(i, k) : 1);
  shape.setAttribute('position', old.position.clone());
  shape.setAttribute('normal', old.normal.clone());
  shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shape.setIndex(geometry.index.clone());
  return at ? shape.applyMatrix4(at) : shape;
}

/** All other cars. Close ones have every detail, far ones a simple shape, and all of a kind are drawn at once. */
export class Fleet {
  constructor(scene, data, cars) {
    this.cars = cars;
    this.scene = scene;
    this.data = data;
    this.group = new THREE.Group();
    scene.add(this.group);
    if (DAY < 9) {
      this.models = cars.map((car) => new CarModel(this.group, data, { color: car.color, crate: false }));
      return;
    }
    if (!cars.length) return;
    const paint = parts.body.find(({ name }) => name === 'paint');
    setBody(paint.geometry, data);
    const place = [0, 1, 2, 3].map((i) => new THREE.Matrix4().compose(new THREE.Vector3((i % 2 ? 1 : -1) * data.track / 2, data.wheel.radius, (i < 2 ? -1 : 1) * data.wheelbase / 2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 ? 0 : Math.PI), new THREE.Vector3(1, 1, 1)));
    const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
    this.ages = new THREE.InstancedBufferAttribute(new Float32Array(cars.length), 1);
    this.farAges = this.ages.clone();
    this.near = parts.body.map((part) => this.many(part.geometry, part === paint ? paintFor('#ffffff', 0, true) : part.material.clone(), cars.length, part === paint && this.ages, part.name !== 'glass'));
    this.wheels = parts.wheel.map((part) => this.many(part.geometry, part.material.clone(), cars.length * 4, null, true));
    const rest = mergeGeometries([...parts.body.filter((part) => part !== paint && part.name !== 'seat').map((part) => tinted(part)), ...place.flatMap((at) => parts.wheel.filter(({ name }) => name !== 'dark').map((part) => tinted(part, at)))]);
    this.far = [this.many(coarse(paint.geometry, CLOSE), paintFor('#ffffff', 0, true), cars.length, this.farAges, true), this.many(coarse(rest, CLOSE), plain, cars.length, null, true)];
    this.places = place;
  }

  many(geometry, material, count, ages, shadow) {
    const shape = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(geometry.attributes)) shape.setAttribute(name, attribute);
    shape.setIndex(geometry.index);
    if (ages) shape.setAttribute('age', ages);
    const mesh = new THREE.InstancedMesh(shape, material, count);
    if (ages) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.group.add(mesh);
    return mesh;
  }

  show(camera) {
    if (this.models) return this.models.forEach((model, i) => model.drive(this.cars[i], this.cars[i].age));
    if (!this.cars.length) return;
    let near = 0, far = 0;
    view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const detail = NEAR * 0.47 / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    for (const car of this.cars) {
      const away = car.position.distanceTo(camera.position), here = away < detail;
      if (away > 60 && !view.intersectsSphere(ball.set(car.position, 3))) continue;
      m.compose(car.position, car.quaternion, one);
      tint.set(car.color);
      const [body] = here ? this.near : this.far, i = here ? near++ : far++;
      for (const mesh of here ? this.near : this.far) {
        mesh.setMatrixAt(i, m);
        if (mesh.instanceColor) mesh.setColorAt(i, tint);
      }
      (here ? this.ages : this.farAges).setX(i, car.age);
      if (!here || !body) continue;
      turn.makeRotationX(-car.along * car.way / this.data.wheel.radius);
      this.places.forEach((at, k) => {
        wheel.copy(m).multiply(hub.makeTranslation(place.setFromMatrixPosition(at))).multiply(turn).multiply(flip.extractRotation(at));
        for (const mesh of this.wheels) mesh.setMatrixAt(i * 4 + k, wheel);
      });
    }
    for (const [list, count] of [[this.near, near], [this.wheels, near * 4], [this.far, far]]) for (const mesh of list) {
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this.ages.needsUpdate = this.farAges.needsUpdate = true;
  }

  remove() {
    this.scene.remove(this.group);
    this.models?.forEach((model) => model.remove());
    this.group.traverse((thing) => { thing.dispose?.(); thing.material?.dispose(); });
  }
}

const m = new THREE.Matrix4(), wheel = new THREE.Matrix4(), hub = new THREE.Matrix4(), turn = new THREE.Matrix4(), flip = new THREE.Matrix4(), view = new THREE.Frustum(), ball = new THREE.Sphere();
const one = new THREE.Vector3(1, 1, 1), place = new THREE.Vector3(), tint = new THREE.Color();
