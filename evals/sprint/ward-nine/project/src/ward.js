import * as THREE from 'three';
import { bulge, seeded } from './wall.js';

export async function buildWard(scene, data) {
  const { length, height } = data.wall, { width } = data.corridor, random = seeded(data.seed + 1);
  const loader = new THREE.TextureLoader();
  const [tiles, paint, floor] = await Promise.all(['tiles', 'paint', 'floor'].map(async (name) => {
    const maps = await Promise.all([name, `${name}_normal`].map((file) => loader.loadAsync(`assets/${file}.jpg`)));
    maps[0].colorSpace = THREE.SRGBColorSpace;
    for (const map of maps) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; }
    return maps;
  }));
  const surface = ([map, normalMap], wide, high, size, more) => {
    const [a, b] = [map, normalMap].map((texture) => { const own = texture.clone(); own.repeat.set(wide / size, high / size); return own; });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshStandardMaterial({ map: a, normalMap: b, ...more }));
    mesh.receiveShadow = true;
    return mesh;
  };
  const put = (mesh, position, turn = [0, 0, 0]) => { mesh.position.set(...position); mesh.rotation.set(...turn); return mesh; };

  scene.background = new THREE.Color('#000');
  scene.fog = new THREE.FogExp2('#050607', 0.09);
  const shine = { roughness: 0.32, metalness: 0 };
  scene.add(
    put(surface(floor, length, width, 1.6, { roughness: 0.4 }), [length / 2, 0, width / 2], [-Math.PI / 2, 0, 0]),
    put(surface(paint, length, width, 2.4, { roughness: 0.95, color: '#8a8a80' }), [length / 2, height, width / 2], [Math.PI / 2, 0, 0]),
    put(surface(tiles, length, 1.5, 1.5, shine), [length / 2, 0.75, width], [0, Math.PI, 0]),
    put(surface(paint, length, height - 1.5, 1.9, { roughness: 0.85 }), [length / 2, (height + 1.5) / 2, width], [0, Math.PI, 0]),
    put(surface(tiles, width, height, 1.5, shine), [0, height / 2, width / 2], [0, Math.PI / 2, 0]),
    put(surface(tiles, width, height, 1.5, shine), [length, height / 2, width / 2], [0, -Math.PI / 2, 0]),
    brokenTiles(data, random),
  );

  const dark = new THREE.MeshStandardMaterial({ color: '#2a2f2c', roughness: 0.6, metalness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: '#8f9694', roughness: 0.35, metalness: 0.9 });
  const cloth = new THREE.MeshStandardMaterial({ color: '#3a382f', roughness: 1 });
  const box = (size, material, position, turn) => put(new THREE.Mesh(new THREE.BoxGeometry(...size), material), position, turn);
  const rod = (from, to, thick, material = steel) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), mesh = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, a.distanceTo(b), 10), material);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  };

  const props = new THREE.Group();
  props.add(gurney(box, rod, cloth, dark), drip(rod, steel));
  for (const x of [0.03, length - 0.03]) {
    props.add(box([0.06, 2.15, 1.7], dark, [x, 1.075, width / 2]), box([0.075, 0.45, 0.28], new THREE.MeshStandardMaterial({ color: '#0b1414', roughness: 0.08 }), [x, 1.55, width / 2 - 0.36]),
      box([0.075, 0.45, 0.28], new THREE.MeshStandardMaterial({ color: '#0b1414', roughness: 0.08 }), [x, 1.55, width / 2 + 0.36]));
  }
  props.add(rod([0, height - 0.12, width - 0.15], [length, height - 0.12, width - 0.15], 0.045, dark), rod([0, height - 0.2, width - 0.3], [length, height - 0.2, width - 0.3], 0.025, dark));
  props.traverse((thing) => { thing.castShadow = thing.receiveShadow = true; });
  scene.add(props);

  // The sign over the far door still has power.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.18), new THREE.MeshBasicMaterial({ map: lettering('EXIT'), fog: false }));
  const glow = new THREE.PointLight('#ff1c10', 2.2, 11, 1.4);
  put(sign, [length - 0.07, 2.36, width / 2], [0, -Math.PI / 2, 0]);
  glow.position.set(length - 0.4, 2.3, width / 2);
  scene.add(sign, glow, new THREE.AmbientLight('#7f9aa8', 0.09));
  return {
    props,
    update(t) {
      const on = Math.sin(t * 1.7) + Math.sin(t * 4.3) > -1.1 || Math.sin(t * 47) > 0.2 ? 1 : 0.12;
      glow.intensity = 2.2 * on;
      sign.material.color.setScalar(on);
    },
  };
}

/** What is left of the tiles, where the skin broke through. */
function brokenTiles({ wall: { length, height } }, random) {
  const tile = new THREE.BoxGeometry(0.146, 0.072, 0.012), places = [];
  for (let row = 0; row < height / 0.076; row++) for (let i = 0; i < length / 0.15; i++) {
    const x = (i + (row % 2 ? 0.75 : 0.25)) * 0.15, y = (row + 0.5) * 0.076, edge = Math.min(y, height - y);
    const reach = 0.13 + 0.13 * Math.sin(x * 1.9) * Math.sin(x * 0.7 + (y > 1 ? 2 : 0));
    if (edge < reach + (random() - 0.4) * 0.12) places.push([x, y, Math.max(0, edge - reach + 0.1)]);
  }
  const tiles = new THREE.InstancedMesh(tile, new THREE.MeshStandardMaterial({ roughness: 0.25 }), places.length), one = new THREE.Object3D(), color = new THREE.Color();
  places.forEach(([x, y, loose], i) => {
    one.position.set(x, y, bulge(x, y) + 0.012 + loose * 0.08);
    one.rotation.set((random() - 0.5) * loose * 4, (random() - 0.5) * loose * 3, (random() - 0.5) * loose * 2);
    one.updateMatrix();
    tiles.setMatrixAt(i, one.matrix);
    tiles.setColorAt(i, color.set('#b9b59f').multiplyScalar(0.45 + random() * 0.4));
  });
  tiles.castShadow = tiles.receiveShadow = true;
  return tiles;
}

/** A bed on wheels that somebody left in a hurry. */
function gurney(box, rod, cloth, dark) {
  const bed = new THREE.Group();
  bed.add(box([1.9, 0.09, 0.62], cloth, [0, 0.78, 0]), box([0.5, 0.08, 0.6], cloth, [-0.78, 0.92, 0], [0, 0, -0.45]), box([1.95, 0.04, 0.66], dark, [0, 0.71, 0]));
  for (const x of [-0.8, 0.8]) for (const z of [-0.27, 0.27]) {
    bed.add(rod([x, 0.1, z], [x * 0.95, 0.7, z], 0.016), rod([x, 0.06, z - 0.02], [x, 0.06, z + 0.02], 0.06, dark));
  }
  for (const z of [-0.33, 0.33]) bed.add(rod([-0.4, 1.02, z], [0.75, 1.02, z], 0.012), rod([-0.4, 0.72, z], [-0.4, 1.02, z], 0.01), rod([0.75, 0.72, z], [0.75, 1.02, z], 0.01));
  bed.position.set(7.4, 0, 2.05);
  bed.rotation.y = 0.18;
  return bed;
}

function drip(rod, steel) {
  const stand = new THREE.Group();
  stand.add(rod([0, 0.05, 0], [0, 1.95, 0], 0.013), rod([-0.16, 1.93, 0], [0.16, 1.93, 0], 0.008));
  for (let i = 0; i < 5; i++) stand.add(rod([0, 0.09, 0], [Math.cos(i * 1.257) * 0.28, 0.04, Math.sin(i * 1.257) * 0.28], 0.012));
  const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 4, 12).scale(1, 1, 0.45), new THREE.MeshPhysicalMaterial({ color: '#7d2a20', roughness: 0.15, transparent: true, opacity: 0.85 }));
  bag.position.set(0.14, 1.76, 0);
  stand.add(bag);
  stand.position.set(5.9, 0, 2.2);
  return stand;
}

function lettering(text) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [256, 92];
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#5a0400';
  pen.fillRect(0, 0, 256, 92);
  pen.fillStyle = '#ff4a30';
  pen.font = '700 72px Arial';
  pen.textAlign = 'center';
  pen.fillText(text, 128, 72);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
