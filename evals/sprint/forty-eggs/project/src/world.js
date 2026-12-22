import * as THREE from 'three';
import { boat, bush, cypress, house, pine, rock } from './scenery.js';

const SUN = new THREE.Vector3(0.555, 0.742, 0.377).normalize();
const loader = new THREE.TextureLoader(), textures = new Map();

async function texture(name, repeat = 1, color = true) {
  if (!textures.has(name)) textures.set(name, loader.loadAsync(`assets/${name}.jpg`));
  const map = (await textures.get(name)).clone();
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(repeat);
  map.anisotropy = 8;
  if (color) map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function seeded(seed) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Smooth noise from -1 to 1 over a plane. */
export function noise(x, z) {
  const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(x), k = Math.floor(z), f = x - i, g = z - k, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), mix = THREE.MathUtils.lerp;
  return mix(mix(hash(i, k), hash(i + 1, k), u), mix(hash(i, k + 1), hash(i + 1, k + 1), u), v);
}

const STEP = 4, EAST = 360, SOUTH = 300;

/** Heights of the island on a grid: it passes under the road and falls into the sea around it. */
function island(road) {
  const wide = 2 * EAST / STEP + 1, deep = 2 * SOUTH / STEP + 1, heights = new Float32Array(wide * deep), away = new Float32Array(wide * deep);
  const some = road.points.filter((_, i) => i % 6 === 0);
  for (let k = 0; k < deep; k++) for (let i = 0; i < wide; i++) {
    const x = i * STEP - EAST, z = k * STEP - SOUTH;
    let sum = 0, weights = 0, near = Infinity;
    for (const p of some) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2, w = 1 / (d * d + 400);
      sum += w * p.y;
      weights += w;
      near = Math.min(near, d);
    }
    const spot = road.find(x, z), d = spot ? spot.away : Math.sqrt(near);
    const rough = noise(x / 46, z / 46) * 13 + noise(x / 17, z / 17) * 4 + noise(x / 7, z / 7) * 1.2 + 5;
    const wild = THREE.MathUtils.smoothstep(d, 6, 48);
    const rim = Math.hypot(x / 318, z / 256) + noise(x / 70 + 9, z / 70) * 0.07;
    let y = sum / weights + rough * wild;
    y = THREE.MathUtils.lerp(y, -14, THREE.MathUtils.smoothstep(rim, 0.80, 1.02) * wild);
    if (spot) y = THREE.MathUtils.lerp(spot.y - 0.35, y, THREE.MathUtils.smoothstep(d, 5.5, 15));
    heights[k * wide + i] = y;
    away[k * wide + i] = d;
  }
  const at = (grid, x, z) => {
    const u = THREE.MathUtils.clamp((x + EAST) / STEP, 0, wide - 1.001), v = THREE.MathUtils.clamp((z + SOUTH) / STEP, 0, deep - 1.001), i = Math.floor(u), k = Math.floor(v), f = u - i, g = v - k;
    const n = k * wide + i;
    return (grid[n] * (1 - f) + grid[n + 1] * f) * (1 - g) + (grid[n + wide] * (1 - f) + grid[n + wide + 1] * f) * g;
  };
  return { wide, deep, heights, height: (x, z) => at(heights, x, z), away: (x, z) => at(away, x, z) };
}

async function landMesh(land) {
  const shape = new THREE.PlaneGeometry(2 * EAST, 2 * SOUTH, land.wide - 1, land.deep - 1).rotateX(-Math.PI / 2);
  land.heights.forEach((y, i) => shape.attributes.position.setY(i, y));
  shape.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ map: await texture('grass', 90), roughness: 1 });
  const cliff = await texture('rock');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.cliff = { value: cliff };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 place; varying vec3 slope;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nplace = position; slope = normal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D cliff; varying vec3 place; varying vec3 slope;')
      .replace('#include <map_fragment>', `
        vec3 n = normalize(slope);
        vec3 green = texture2D(map, vMapUv).rgb * mix(vec3(1.15, 1.75, 0.8), vec3(1.9, 1.85, 1.1), texture2D(map, vMapUv * 0.031).g * 1.6);
        green *= 0.7 + 0.8 * texture2D(map, vMapUv * 0.13).g;
        vec3 weight = pow(abs(n), vec3(4.0)); weight /= weight.x + weight.y + weight.z;
        vec3 stone = texture2D(cliff, place.zy * 0.09).rgb * weight.x + texture2D(cliff, place.xz * 0.09).rgb * weight.y + texture2D(cliff, place.xy * 0.09).rgb * weight.z;
        float steep = smoothstep(0.86, 0.72, n.y + 0.12 * (texture2D(cliff, place.xz * 0.03).r - 0.4));
        steep = max(steep, smoothstep(2.6, 0.9, place.y));
        diffuseColor.rgb *= mix(green, stone * 1.15, steep);`);
  };
  const mesh = new THREE.Mesh(shape, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** A band along the road from one side to another, lifted off the ground. */
function band(road, from, to, lift, every = 1, wide = 1) {
  const position = [], uv = [], index = [], n = road.count, across = Math.max(1, Math.round((to - from) / 1.75));
  for (let i = 0; i <= n; i++) for (let k = 0; k <= across; k++) {
    const side = from + (to - from) * k / across, { position: p } = road.at(i * road.spacing, side);
    position.push(p.x, p.y + lift, p.z);
    uv.push(side / wide, i * road.spacing / every);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < across; k++) {
    const a = i * (across + 1) + k, b = a + across + 1;
    index.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

function stripes(road) {
  const group = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: '#cfc9b8', roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
  const edge = road.width / 2 - 0.22;
  for (const side of [-edge, edge]) group.add(new THREE.Mesh(band(road, side - 0.06, side + 0.06, 0.012), white));
  const dash = band(road, -0.06, 0.06, 0.012), index = dash.index.array, kept = [];
  for (let i = 0; i < road.count; i++) if (i % 9 < 3) for (let k = 0; k < 6; k++) kept.push(index[i * 6 + k]);
  dash.setIndex(kept);
  group.add(new THREE.Mesh(dash, white));
  group.children.forEach((mesh) => { mesh.receiveShadow = true; });
  return group;
}

/** The low stone wall on both sides, with a flat top. */
async function walls(road) {
  const map = await texture('wall'), group = new THREE.Group(), material = new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  for (const way of [-1, 1]) {
    const inner = way * (road.edge + 0.05), outer = way * (road.edge + 0.45), high = 0.62;
    const line = [[inner, -0.5], [inner, high], [outer, high], [outer, -1.6]], position = [], uv = [], index = [];
    for (let i = 0; i <= road.count; i++) {
      const s = i * road.spacing;
      let run = 0;
      for (let k = 0; k < 3; k++) for (const [n, [side, y]] of [line[k], line[k + 1]].entries()) {
        if (n) run += Math.hypot(side - line[k][0], y - line[k][1]);
        const { position: p } = road.at(s, side);
        position.push(p.x, p.y + y + 0.05 * noise(s * 0.9, side * 3), p.z);
        uv.push(s / 2.2, run / 2.2);
      }
    }
    for (let i = 0; i < road.count; i++) for (let k = 0; k < 3; k++) {
      const a = i * 6 + k * 2, b = a + 6, quad = [a, b, a + 1, a + 1, b, b + 1];
      index.push(...(way > 0 ? quad : quad.reverse()));
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    shape.setIndex(index);
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** Many copies of one shape. spots = [{ x, y, z, size, turn }]. */
function many(shape, spots, material) {
  const mesh = new THREE.InstancedMesh(shape, material, spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
  spots.forEach(({ x, y, z, size, turn }, i) => {
    mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(size, size * (0.9 + (turn % 1) * 0.25), size)));
    mesh.setColorAt(i, tint.setHSL(0.2 + (turn % 1) * 0.06, 0.15, 0.78 + (turn * 3 % 1) * 0.22));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

async function plants(road, land) {
  const random = seeded(11), group = new THREE.Group(), spots = { cypress: [], pine: [], bush: [], rock: [], tuft: [] };
  const place = (kind, count, near, far, size) => {
    for (let tries = 0; spots[kind].length < count && tries < count * 12; tries++) {
      const beside = random() < 0.6, turn = random() * 6.28;
      let x = (random() * 2 - 1) * EAST * 0.9, z = (random() * 2 - 1) * SOUTH * 0.9;
      if (beside) {
        const way = random() < 0.5 ? -1 : 1, { position } = road.at(random() * road.length, way * (near + (far - near) * random() ** 2));
        [x, z] = [position.x, position.z];
      }
      const y = land.height(x, z);
      if (land.away(x, z) < near - 0.5 || y < 2.2) continue;
      if (kind !== 'tuft' && kind !== 'rock' && noise(x / 38, z / 38) < -0.25) continue;
      spots[kind].push({ x, y: y - 0.12, z, turn, size: size * (0.7 + 0.6 * random()) });
    }
  };
  place('cypress', 170, 9, 60, 1);
  place('pine', 240, 11, 90, 1);
  place('bush', 900, 6.4, 40, 1);
  place('rock', 260, 6.6, 50, 1);
  place('tuft', 9000, 5.3, 22, 1);
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  group.add(many(cypress(), spots.cypress, leaf), many(pine(), spots.pine, leaf), many(bush(), spots.bush, leaf), many(rock(), spots.rock, leaf));
  const blade = new THREE.BufferGeometry(), position = [], color = [], tint = seeded(5);
  for (let i = 0; i < 9; i++) {
    const a = tint() * 6.28, r = tint() * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, b = tint() * 6.28, h = 0.2 + tint() * 0.32, w = 0.02;
    position.push(x - Math.cos(b) * w, 0, z - Math.sin(b) * w, x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + Math.sin(b) * h * 0.4, h, z - Math.cos(b) * h * 0.4);
    color.push(0.09, 0.1, 0.03, 0.09, 0.1, 0.03, 0.36, 0.33, 0.13);
  }
  blade.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  const tufts = many(blade, spots.tuft, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
  tufts.castShadow = false;
  group.add(tufts);
  return group;
}

/** The harbor village, the farm and the ferry. */
async function buildings(place, road, land) {
  const group = new THREE.Group(), plaster = await texture('plaster'), tiles = await texture('roof'), random = seeded(3);
  const put = (along, side, turn, size) => {
    const { position, heading } = road.at(along, side), one = house(plaster, tiles, size, random);
    const y = Math.min(...[[0, 0], [4, 4], [-4, 4], [4, -4], [-4, -4]].map(([a, b]) => land.height(position.x + a, position.z + b)));
    one.position.set(position.x, Math.max(1, y) - 0.2, position.z);
    one.rotation.y = -THREE.MathUtils.degToRad(heading + turn);
    group.add(one);
  };
  put(place.start.along + 22, -13, 90, [9, 4.2, 7]);
  put(place.start.along + 8, -14.5, 90, [6, 3, 5]);
  const { along } = place.goal ?? { along: road.length / 2 };
  for (let i = 0; i < 9; i++) put(along - 66 + i * 14.5, (i % 2 ? 1 : -1) * (11 + random() * 2.5), 90, [7 + random() * 3, 4 + random() * 3.4, 6 + random() * 2]);
  for (let i = 0; i < 6; i++) put(along - 50 + i * 20, (i % 2 ? 1 : -1) * 23, 90, [7 + random() * 3, 5 + random() * 3, 6 + random() * 2]);
  const ferry = boat(), out = road.at(along + 12, 0).position, away = Math.hypot(out.x, out.z);
  ferry.position.set(out.x * (1 + 78 / away), 0, out.z * (1 + 78 / away));
  ferry.rotation.y = 0.9;
  group.add(ferry);
  return group;
}

export class World {
  static async build(scene, renderer, place, road) {
    const world = new World();
    world.all = new THREE.Group();
    world.scene = scene;
    const sky = await texture('sky');
    sky.repeat.setScalar(1);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = sky;
    scene.backgroundRotation.y = scene.environmentRotation.y = 0;
    if (!scene.environment) {
      const maker = new THREE.PMREMGenerator(renderer);
      scene.environment = maker.fromEquirectangular(sky).texture;
      maker.dispose();
    }
    scene.environmentIntensity = 1.15;
    scene.fog = new THREE.Fog('#b9c9d2', 180, 1500);

    const sun = new THREE.DirectionalLight('#ffe3b8', 4.2);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(2048);
    Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 260 });
    sun.shadow.bias = -0.00004;
    sun.shadow.normalBias = 0.02;
    world.sun = sun;
    world.all.add(sun, sun.target);

    world.scenery = new THREE.Group();
    world.ground = new THREE.Group();
    const asphalt = new THREE.MeshStandardMaterial({ map: await texture('asphalt'), normalMap: await texture('asphalt_normal', 1, false), roughness: 0.93 });
    if (road.length) {
      const top = new THREE.Mesh(band(road, -road.width / 2 - 0.5, road.width / 2 + 0.5, 0, 3.4, 3.4), asphalt);
      top.receiveShadow = true;
      world.ground.add(top, stripes(road));
    }
    if (place.scenery) {
      const land = island(road);
      world.ground.add(await landMesh(land));
      world.scenery.add(await walls(road), await plants(road, land), await buildings(place, road, land));
      const waves = await texture('sea_normal', 260, false);
      const sea = new THREE.Mesh(new THREE.CircleGeometry(2600, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0d3a4a', roughness: 0.16, metalness: 0.1, normalMap: waves, normalScale: new THREE.Vector2(0.55, 0.55) }));
      world.waves = waves;
      world.ground.add(sea);
    } else {
      const [a, b] = place.plane ?? [0, 0], flat = new THREE.PlaneGeometry(1600, 1600, 1, 1).rotateX(-Math.PI / 2), at = flat.attributes.position;
      for (let i = 0; i < at.count; i++) at.setY(i, a * at.getX(i) + b * at.getZ(i) - (road.length ? 0.06 : 0));
      flat.computeVertexNormals();
      const mat = road.length ? new THREE.MeshStandardMaterial({ map: await texture('grass', 300), roughness: 1 }) : asphalt.clone();
      if (!road.length) for (const map of [mat.map = mat.map.clone(), mat.normalMap = mat.normalMap.clone()]) map.repeat.setScalar(1600 / 3.4);
      const field = new THREE.Mesh(flat, mat);
      field.receiveShadow = true;
      world.ground.add(field);
    }
    world.all.add(world.scenery, world.ground);
    scene.add(world.all);
    return world;
  }

  update(t, camera, car) {
    const middle = car.position.distanceTo(camera.position) < 60 ? car.position : camera.position;
    this.sun.target.position.copy(middle);
    this.sun.position.copy(middle).addScaledVector(SUN, 120);
    this.waves?.offset.set(t * 0.12, t * 0.07);
  }

  remove() {
    this.scene.remove(this.all);
    this.all.traverse((thing) => { thing.geometry?.dispose(); thing.material?.dispose(); });
    this.sun.dispose();
  }
}
