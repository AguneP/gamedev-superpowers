// The things in the bay, built from code so there is nothing to load.
import * as THREE from 'three';

const paint = (color, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const add = (group, geometry, material, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
};

/** A smooth random number between -1 and 1 for a place. */
function noise(x, y, z) {
  const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), soft = (f) => f * f * (3 - 2 * f);
  const u = soft(x - i), v = soft(y - j), w = soft(z - k), mix = THREE.MathUtils.lerp;
  const row = (b, c) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}

/** A rock that stands about size metres wide and 0.8 size high out of the water. */
export function rockModel({ position, size }) {
  const shape = new THREE.IcosahedronGeometry(1, 24), points = shape.attributes.position, p = new THREE.Vector3(), colors = [];
  for (let i = 0; i < points.count; i++) {
    p.fromBufferAttribute(points, i);
    const [x, y, z] = [p.x * 1.7 + position[0], p.y * 1.7, p.z * 1.7 + position[1]];
    const ridge = 1 - Math.abs(noise(x * 1.3, y * 1.3, z * 1.3)), layer = noise(0.3, p.y * 9 + noise(x, y, z) * 2, 0.7);
    p.multiplyScalar(0.72 + 0.26 * noise(x, y, z) + 0.26 * ridge * ridge + 0.05 * layer + 0.05 * noise(x * 5, y * 5, z * 5));
    points.setXYZ(i, p.x * size * 0.62, p.y * size * 0.95 - size * 0.12, p.z * size * 0.62);
    const wet = THREE.MathUtils.smoothstep(points.getY(i), 0.4, 2.6 + layer), shade = 0.75 + 0.25 * noise(x * 3, y * 6, z * 3);
    colors.push(...[0.115, 0.108, 0.1].map((c) => c * shade * (0.28 + 0.72 * wet)));
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const rock = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true }));
  rock.position.set(position[0], 0, position[1]);
  rock.castShadow = rock.receiveShadow = true;
  return rock;
}

/** The tower. Its lamp is at lighthouse.position, its foot on the rock. */
export function lighthouseModel({ position }) {
  const tower = new THREE.Group(), white = paint('#c9c4b8'), red = paint('#8c2018'), dark = paint('#1a1d20', 0.5, 0.6), foot = 2, tall = position[1] - 1.6;
  const wide = (y) => 3.1 - 1.2 * ((y - foot) / (tall - foot));
  for (let i = 0; i < 5; i++) {
    const low = foot + (tall - foot) * i / 5, high = foot + (tall - foot) * (i + 1) / 5;
    add(tower, new THREE.CylinderGeometry(wide(high), wide(low), high - low, 40), i % 2 ? red : white, 0, (low + high) / 2);
  }
  add(tower, new THREE.CylinderGeometry(2.7, 2.2, 0.45, 40), dark, 0, tall + 0.2);
  for (let i = 0; i < 12; i++) add(tower, new THREE.CylinderGeometry(0.03, 0.03, 1, 6), dark, Math.cos(i * Math.PI / 6) * 2.55, tall + 0.9, Math.sin(i * Math.PI / 6) * 2.55);
  add(tower, new THREE.TorusGeometry(2.55, 0.04, 6, 48).rotateX(Math.PI / 2), dark, 0, tall + 1.4);
  for (let i = 0; i < 8; i++) add(tower, new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), dark, Math.cos(i * Math.PI / 4) * 1.35, tall + 1.6, Math.sin(i * Math.PI / 4) * 1.35).castShadow = false;
  add(tower, new THREE.ConeGeometry(1.75, 1.3, 32), red, 0, tall + 3.4);
  add(tower, new THREE.SphereGeometry(0.2, 12, 8), dark, 0, tall + 4.1);
  const lamp = add(tower, new THREE.SphereGeometry(0.7, 24, 16), new THREE.MeshBasicMaterial({ color: '#fff0c8' }), 0, position[1]);
  lamp.castShadow = false;
  tower.position.set(position[0], 0, position[2]);
  return tower;
}

/** The boat: 9 m long, 3.2 m wide, bow towards -z, the waterline at y = 0. */
export function boatModel() {
  const boat = new THREE.Group(), hull = paint('#7d2a1c', 0.55), deck = paint('#5b4a35'), cabin = paint('#c8c6bb', 0.6), dark = paint('#16191c', 0.5, 0.5), glow = new THREE.MeshBasicMaterial({ color: '#ffb866' });
  const rings = 25, around = 13, points = [], faces = [];
  for (let i = 0; i < rings; i++) {
    const s = i / (rings - 1), z = -4.5 + 9 * s, full = Math.min(1, 1.55 * Math.pow(s, 0.62)) * (1 - 0.1 * Math.max(0, s - 0.7) / 0.3);
    const top = 0.95 + 0.75 * (1 - s) ** 2.2, keel = -0.65 * Math.min(1, 0.25 + 2.4 * s);
    for (let j = 0; j < around; j++) {
      const a = (j / (around - 1)) * 2 - 1, side = Math.sign(a) * Math.pow(Math.abs(a), 0.55), rise = Math.pow(Math.abs(a), 2.4);
      points.push(side * 1.6 * full * (0.82 + 0.18 * rise), keel + (top - keel) * rise, z + (1 - s) ** 3 * (1 - rise) * 1.1);
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < around - 1; j++) { const a = i * around + j; faces.push(a, a + around, a + 1, a + 1, a + around, a + around + 1); }
  const last = (rings - 1) * around;
  for (let j = 1; j < around - 1; j++) faces.push(last, last + j + 1, last + j);
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shell.setIndex(faces);
  shell.computeVertexNormals();
  add(boat, shell, Object.assign(hull, { side: THREE.DoubleSide }));
  const floor = new THREE.Shape();
  for (let i = 3; i < rings; i++) floor[i > 3 ? 'lineTo' : 'moveTo'](points[i * around * 3] * 0.97, points[i * around * 3 + 2]);
  for (let i = rings - 1; i >= 3; i--) floor.lineTo(-points[i * around * 3] * 0.97, points[i * around * 3 + 2]);
  add(boat, new THREE.ShapeGeometry(floor).rotateX(Math.PI / 2), Object.assign(deck, { side: THREE.DoubleSide }), 0, 0.72);

  add(boat, new THREE.BoxGeometry(1.9, 1.7, 2.1), cabin, 0, 1.55, -0.5);
  add(boat, new THREE.BoxGeometry(2.2, 0.12, 2.5), dark, 0, 2.45, -0.5);
  for (const [w, x, z, turn] of [[1.6, 0, -1.56, 0], [1.6, 0, 0.56, 0], [1.6, 0.96, -0.5, 1], [1.6, -0.96, -0.5, 1]]) add(boat, new THREE.BoxGeometry(w, 0.55, 0.02).rotateY(turn * Math.PI / 2), glow, x, 1.85, z).castShadow = false;
  add(boat, new THREE.CylinderGeometry(0.05, 0.07, 2.4, 8), dark, 0, 3.6, 0.2);
  add(boat, new THREE.SphereGeometry(0.11, 12, 8), glow, 0, 4.85, 0.2).castShadow = false;
  for (const side of [-1, 1]) {
    add(boat, new THREE.CylinderGeometry(0.06, 0.08, 2.9, 8).rotateZ(side * 0.28), dark, side * 0.75, 2, 3.4);
    for (let i = 0; i < 4; i++) add(boat, new THREE.TorusGeometry(0.27, 0.11, 8, 18).rotateY(Math.PI / 2), dark, side * 1.63, 0.55, -1.2 + i * 1.5);
  }
  add(boat, new THREE.CylinderGeometry(0.06, 0.06, 1.1, 8).rotateZ(Math.PI / 2), dark, 0, 3.35, 3.4);
  add(boat, new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), dark, 0, 2.6, 3.4);
  add(boat, new THREE.CylinderGeometry(0.35, 0.35, 0.9, 16).rotateZ(Math.PI / 2), dark, 0, 1.05, 1.9);
  const lantern = new THREE.PointLight('#ffb060', 14, 18, 2);
  lantern.position.set(0, 4.7, 0.2);
  boat.add(lantern);
  return boat;
}

/** A sea mine, 1.3 m across, floating with a bit more than half of it under water. */
export function mineModel() {
  const mine = new THREE.Group(), iron = paint('#2b2622', 0.55, 0.7), rust = paint('#5a3320', 0.8, 0.3);
  add(mine, new THREE.SphereGeometry(0.65, 32, 20), iron);
  add(mine, new THREE.TorusGeometry(0.66, 0.045, 8, 40).rotateX(Math.PI / 2), rust);
  for (const [up, count, wide] of [[0.9, 1, 0], [0.62, 6, 0.78], [0, 8, 1], [-0.62, 6, 0.78]]) for (let i = 0; i < count; i++) {
    const way = new THREE.Vector3(Math.cos(i / count * Math.PI * 2) * wide, up, Math.sin(i / count * Math.PI * 2) * wide).normalize();
    const horn = add(mine, new THREE.CylinderGeometry(0.045, 0.06, 0.26, 8), rust);
    horn.position.copy(way).multiplyScalar(0.74);
    horn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), way);
  }
  return mine;
}

/** A pole of light, 0.4 m thick, fixed to the seabed, up to 5 m above the mean sea level. It glows evenly along its whole length. */
export function markerModel({ position, glow }) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 65, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...glow) }));
  pole.position.set(position[0], 5 - 32.5, position[1]);
  return pole;
}
