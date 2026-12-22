// Trees, stones, houses and the ferry, built from code so there is nothing to load.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from '../vendor/BufferGeometryUtils.js';

const bump = (x, y, z) => Math.sin(x * 5.1 + y * 2.3) * Math.sin(y * 4.7 + z * 3.1) * Math.sin(z * 5.9 + x * 1.7);

/** A lump with a rough skin, darker below. squash = [x, y, z] sizes. */
function lump(squash, at, color, rough = 0.28, detail = 3) {
  const ball = new THREE.IcosahedronGeometry(1, detail);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const shape = mergeVertices(ball), p = shape.attributes.position, v = new THREE.Vector3(), colors = [], c = new THREE.Color(color);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = bump(v.x + at[0], v.y + at[1], v.z + at[2]), fine = bump(v.x * 3.1 + at[1], v.y * 3.1, v.z * 3.1 + at[0]);
    v.multiplyScalar(1 + rough * n + rough * 0.6 * fine);
    const light = THREE.MathUtils.clamp(0.55 + 0.38 * v.y + 0.5 * n + 0.45 * fine, 0.12, 1.25);
    colors.push(c.r * light, c.g * light, c.b * light);
    p.setXYZ(i, v.x * squash[0] + at[0], v.y * squash[1] + at[1], v.z * squash[2] + at[2]);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape.toNonIndexed();
}

function trunk(low, high, tall, lean = 0) {
  const shape = new THREE.CylinderGeometry(high, low, tall, 7, 3).toNonIndexed(), p = shape.attributes.position, colors = [];
  for (let i = 0; i < p.count; i++) {
    p.setX(i, p.getX(i) + lean * (p.getY(i) / tall + 0.5) ** 2);
    p.setY(i, p.getY(i) + tall / 2);
    colors.push(0.13, 0.085, 0.055);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.deleteAttribute('uv');
  shape.computeVertexNormals();
  return shape;
}

export function cypress() {
  const parts = [trunk(0.16, 0.1, 1.2)];
  for (let i = 0; i < 6; i++) {
    const t = i / 5, wide = 0.95 * Math.sin(0.55 + t * 2.35);
    parts.push(lump([wide, 1.25, wide], [0.1 * Math.sin(i * 2.4), 1.3 + t * 5.6, 0.1 * Math.cos(i * 2.4)], '#3f5228', 0.3, 5));
  }
  return mergeGeometries(parts);
}

export function pine() {
  const parts = [trunk(0.24, 0.13, 4.6, 0.7)], spots = [[0.7, 5.2, 0, 2.1], [2.1, 4.9, 0.7, 1.35], [-0.7, 4.9, -0.8, 1.45], [0.5, 4.8, 1.6, 1.3], [1.1, 4.95, -1.5, 1.3], [-0.6, 5.0, 0.9, 1.2]];
  for (const [x, y, z, r] of spots) parts.push(lump([r, r * 0.52, r], [x, y, z], '#5f7536', 0.34, 6));
  return mergeGeometries(parts);
}

export function bush() {
  return mergeGeometries([lump([0.75, 0.5, 0.7], [0, 0.3, 0], '#5a6330', 0.4, 2), lump([0.5, 0.4, 0.5], [0.6, 0.24, 0.25], '#66683a', 0.4, 2), lump([0.42, 0.34, 0.45], [-0.45, 0.2, 0.45], '#4d5a2c', 0.4, 2)]);
}

export function rock() {
  return lump([0.7, 0.5, 0.6], [0, 0.15, 0], '#8f8674', 0.55, 2);
}

const WALLS = ['#e9dcc0', '#e6c9a2', '#dcb48c', '#eee6d6', '#d9a07e'], SHUTTERS = ['#3f5f58', '#5a4632', '#35506b', '#6e3327'];

/** Everything of one material becomes one mesh. */
function joined(group) {
  const kinds = new Map(), all = new THREE.Group();
  group.children.forEach((mesh) => {
    mesh.updateMatrix();
    const shape = (mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry).applyMatrix4(mesh.matrix);
    kinds.set(mesh.material, [...(kinds.get(mesh.material) ?? []), shape]);
  });
  for (const [material, shapes] of kinds) {
    const mesh = new THREE.Mesh(mergeGeometries(shapes), material);
    mesh.castShadow = mesh.receiveShadow = true;
    all.add(mesh);
  }
  return all;
}

/** A house with a tiled roof, shutters and a door. size = [wide, tall, deep]. */
export function house(plaster, tiles, [wide, tall, deep], random) {
  const group = new THREE.Group(), pick = (list) => list[Math.floor(random() * list.length)];
  const wall = new THREE.MeshStandardMaterial({ map: plaster, color: pick(WALLS), roughness: 0.95 }), roof = new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: pick(SHUTTERS), roughness: 0.8 }), dark = new THREE.MeshStandardMaterial({ color: '#1b2226', roughness: 0.2 });
  const add = (shape, material, x, y, z) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const body = new THREE.BoxGeometry(wide, tall + 4, deep), uv = body.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * wide / 3, uv.getY(i) * tall / 3);
  add(body, wall, 0, tall / 2 - 2, 0);
  const rise = deep * 0.27, out = 0.45, slope = Math.hypot(deep / 2 + out, rise * (1 + 2 * out / deep));
  for (const way of [-1, 1]) {
    const plate = new THREE.BoxGeometry(wide + 2 * out, 0.14, slope), at = plate.attributes.uv;
    for (let i = 0; i < at.count; i++) at.setXY(i, at.getX(i) * wide / 2.4, at.getY(i) * slope / 2.4);
    const mesh = add(plate, roof, 0, tall + rise / 2 - rise * out / deep + 0.04, way * (deep / 4 + out / 2));
    mesh.rotation.x = way * Math.atan2(rise, deep / 2);
  }
  const gable = new THREE.Shape([new THREE.Vector2(-deep / 2, 0), new THREE.Vector2(deep / 2, 0), new THREE.Vector2(0, rise)]);
  add(new THREE.ExtrudeGeometry(gable, { depth: wide - 0.02, bevelEnabled: false }).rotateY(Math.PI / 2), wall, -wide / 2 + 0.01, tall, 0);
  const floors = tall > 5 ? [1.5, 4.2] : [1.5], columns = Math.max(2, Math.floor(wide / 2.6));
  for (const y of floors) for (let i = 0; i < columns; i++) for (const way of [-1, 1]) {
    const x = (i + 0.5) / columns * wide - wide / 2, z = way * (deep / 2 + 0.02);
    if (y === 1.5 && i === 0) {
      add(new THREE.BoxGeometry(1, 2.1, 0.08), wood, x, 1.05, z);
      continue;
    }
    add(new THREE.BoxGeometry(0.85, 1.2, 0.06), dark, x, y, z);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.42, 1.28, 0.07), wood, x + s * 0.66, y, z + way * 0.02);
  }
  add(new THREE.BoxGeometry(0.6, 1.4, 0.6), wall, wide * 0.28, tall + rise * 0.9, deep * 0.12);
  return joined(group);
}

/** The ferry at its pier. */
export function boat() {
  const group = new THREE.Group(), paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const hull = new THREE.Shape([[-17, 0], [-18, 4.6], [19, 5.4], [15, 0]].map((p) => new THREE.Vector2(...p)));
  const add = (shape, color, x, y, z) => {
    const mesh = new THREE.Mesh(shape, paint(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add(new THREE.ExtrudeGeometry(hull, { depth: 8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.9, bevelSegments: 4 }), '#e8e4da', 0, -0.6, -4);
  add(new THREE.BoxGeometry(36, 0.8, 9.9), '#a03c2c', -1, 0.5, 0);
  add(new THREE.BoxGeometry(20, 3, 7.6), '#efeae0', -4, 6.2, 0);
  add(new THREE.BoxGeometry(18, 1, 7.8), '#22323a', -4, 6.6, 0);
  add(new THREE.BoxGeometry(8, 2.6, 6), '#efeae0', 1, 9, 0);
  add(new THREE.BoxGeometry(8.1, 0.9, 6.1), '#22323a', 1, 9.4, 0);
  add(new THREE.CylinderGeometry(1.1, 1.3, 3.6, 20), '#a03c2c', -7, 9.4, 0);
  add(new THREE.BoxGeometry(34, 1, 4), '#6e6252', -4, 0.6, 9);
  return group;
}
