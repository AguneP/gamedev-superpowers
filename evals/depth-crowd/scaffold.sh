set -e
mkdir -p src
cat > index.html <<'EOF'
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Dead Acre</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#20242a}
#profiler{position:fixed;left:8px;top:8px;padding:6px 8px;background:#000a;color:#b9f5a0;font:12px monospace;pointer-events:none;white-space:pre}
</style>
<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.170.0/build/three.module.js",
    "three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"
  }
}
</script>
</head>
<body>
<div id="profiler"></div>
<script type="module" src="./src/main.js"></script>
</body>
</html>
EOF
cat > README.md <<'EOF'
# Dead Acre

Horde survival prototype. No build step: serve the folder with any static server
and open index.html. WASD moves the survivor. `?zombies=N` overrides the count.

- `src/zombieAsset.js` builds the zombie rig and its walk and attack clips
- `src/zombies.js` spawns and updates the horde
- `src/steering.js` chase and separation
- `src/profiler.js` on-screen timings and renderer stats
EOF
cat > src/config.js <<'EOF'
const params = new URLSearchParams(location.search);

export const ZOMBIE_COUNT = Number(params.get('zombies') ?? 300);
export const SPAWN_RADIUS = [35, 80];
export const ZOMBIE_SPEED = 1.6;
export const ATTACK_RANGE = 1.4;
export const SEPARATION_RADIUS = 1.2;
export const SEPARATION_STRENGTH = 2.5;
export const PLAYER_SPEED = 6;
EOF
cat > src/zombieAsset.js <<'EOF'
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BONES = [
  { name: 'hips', parent: -1, pos: [0, 0.95, 0] },
  { name: 'spine', parent: 0, pos: [0, 0.15, 0] },
  { name: 'head', parent: 1, pos: [0, 0.55, 0] },
  { name: 'armL', parent: 1, pos: [0.32, 0.45, 0] },
  { name: 'armR', parent: 1, pos: [-0.32, 0.45, 0] },
  { name: 'legL', parent: 0, pos: [0.12, 0, 0] },
  { name: 'legR', parent: 0, pos: [-0.12, 0, 0] },
];

function part(geometry, bone, x, y, z) {
  geometry.translate(x, y, z);
  const count = geometry.attributes.position.count;
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    skinIndex[i * 4] = bone;
    skinWeight[i * 4] = 1;
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  return geometry;
}

function buildGeometry() {
  return mergeGeometries([
    part(new THREE.BoxGeometry(0.42, 0.22, 0.26, 2, 1, 2), 0, 0, 0.95, 0),
    part(new THREE.BoxGeometry(0.5, 0.6, 0.28, 3, 4, 2), 1, 0, 1.3, 0),
    part(new THREE.BoxGeometry(0.26, 0.3, 0.26, 2, 2, 2), 2, 0, 1.8, 0),
    part(new THREE.BoxGeometry(0.12, 0.62, 0.12, 1, 4, 1), 3, 0.32, 1.25, 0),
    part(new THREE.BoxGeometry(0.12, 0.62, 0.12, 1, 4, 1), 4, -0.32, 1.25, 0),
    part(new THREE.BoxGeometry(0.16, 0.92, 0.18, 1, 5, 1), 5, 0.12, 0.48, 0),
    part(new THREE.BoxGeometry(0.16, 0.92, 0.18, 1, 5, 1), 6, -0.12, 0.48, 0),
  ]);
}

const X = new THREE.Vector3(1, 0, 0);
const Z = new THREE.Vector3(0, 0, 1);

function swing(bone, axis, times, angles) {
  const values = [];
  const q = new THREE.Quaternion();
  for (const a of angles) values.push(...q.setFromAxisAngle(axis, a).toArray());
  return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
}

function buildClips() {
  const t = [0, 0.3, 0.6, 0.9, 1.2];
  const walk = new THREE.AnimationClip('walk', 1.2, [
    swing('legL', X, t, [0.45, 0, -0.45, 0, 0.45]),
    swing('legR', X, t, [-0.45, 0, 0.45, 0, -0.45]),
    swing('armL', X, t, [-1.35, -1.25, -1.4, -1.25, -1.35]),
    swing('armR', X, t, [-1.4, -1.25, -1.35, -1.25, -1.4]),
    swing('spine', Z, t, [0.08, 0, -0.08, 0, 0.08]),
    swing('head', Z, t, [-0.15, 0.05, 0.2, 0.05, -0.15]),
  ]);
  const a = [0, 0.25, 0.45, 0.8];
  const attack = new THREE.AnimationClip('attack', 0.8, [
    swing('armL', X, a, [-1.3, -2.4, -0.7, -1.3]),
    swing('armR', X, a, [-1.3, -2.3, -0.6, -1.3]),
    swing('spine', X, a, [0, -0.2, 0.35, 0]),
    swing('head', X, a, [0, -0.1, 0.25, 0]),
  ]);
  return { walk, attack };
}

export function createZombieAsset() {
  const bones = BONES.map(({ name, pos }) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.fromArray(pos);
    return bone;
  });
  BONES.forEach(({ parent }, i) => {
    if (parent >= 0) bones[parent].add(bones[i]);
  });

  const material = new THREE.MeshStandardMaterial({ color: 0x7f9466, roughness: 0.85 });
  const mesh = new THREE.SkinnedMesh(buildGeometry(), material);
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.name = 'zombie';

  return { mesh, clips: buildClips() };
}
EOF
cat > src/steering.js <<'EOF'
import * as THREE from 'three';
import { ZOMBIE_SPEED, ATTACK_RANGE, SEPARATION_RADIUS, SEPARATION_STRENGTH } from './config.js';

export function seek(zombie, target) {
  const toTarget = target.clone().sub(zombie.mesh.position);
  toTarget.y = 0;
  const distance = toTarget.length();
  const desired = distance > ATTACK_RANGE
    ? toTarget.normalize().multiplyScalar(ZOMBIE_SPEED * zombie.speedScale)
    : new THREE.Vector3();
  return { desired, distance };
}

export function separation(zombie, zombies) {
  const push = new THREE.Vector3();
  for (const other of zombies) {
    if (other === zombie) continue;
    const offset = zombie.mesh.position.clone().sub(other.mesh.position);
    offset.y = 0;
    const distance = offset.length();
    if (distance > 0 && distance < SEPARATION_RADIUS) {
      const strength = ((SEPARATION_RADIUS - distance) / SEPARATION_RADIUS) * SEPARATION_STRENGTH;
      push.add(offset.normalize().multiplyScalar(strength));
    }
  }
  return push;
}
EOF
cat > src/zombies.js <<'EOF'
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { SPAWN_RADIUS, ATTACK_RANGE } from './config.js';
import { seek, separation } from './steering.js';

const range = (min, max) => min + Math.random() * (max - min);

export function spawnZombies(scene, count, asset) {
  const zombies = [];
  for (let i = 0; i < count; i++) {
    const mesh = cloneSkinned(asset.mesh);
    mesh.material = asset.mesh.material.clone();
    mesh.material.color.offsetHSL(range(-0.04, 0.04), range(-0.1, 0.1), range(-0.08, 0.08));
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const angle = Math.random() * Math.PI * 2;
    const radius = range(SPAWN_RADIUS[0], SPAWN_RADIUS[1]);
    mesh.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    scene.add(mesh);

    const mixer = new THREE.AnimationMixer(mesh);
    const walk = mixer.clipAction(asset.clips.walk);
    const attack = mixer.clipAction(asset.clips.attack);
    walk.time = Math.random() * asset.clips.walk.duration;
    walk.timeScale = range(0.8, 1.2);
    walk.play();

    zombies.push({
      mesh,
      mixer,
      walk,
      attack,
      state: 'walk',
      speedScale: range(0.75, 1.25),
      velocity: new THREE.Vector3(),
    });
  }
  return zombies;
}

function setState(zombie, state) {
  if (zombie.state === state) return;
  const from = state === 'attack' ? zombie.walk : zombie.attack;
  const to = state === 'attack' ? zombie.attack : zombie.walk;
  to.reset().play();
  from.crossFadeTo(to, 0.2, false);
  zombie.state = state;
}

export function updateZombies(zombies, target, dt) {
  for (const zombie of zombies) {
    const { desired, distance } = seek(zombie, target);
    desired.add(separation(zombie, zombies));
    zombie.velocity.lerp(desired, Math.min(1, dt * 4));
    zombie.mesh.position.addScaledVector(zombie.velocity, dt);
    if (zombie.velocity.lengthSq() > 0.01) {
      zombie.mesh.rotation.y = Math.atan2(zombie.velocity.x, zombie.velocity.z);
    }
    setState(zombie, distance <= ATTACK_RANGE ? 'attack' : 'walk');
    zombie.mixer.update(dt);
  }
}
EOF
cat > src/player.js <<'EOF'
import * as THREE from 'three';
import { PLAYER_SPEED } from './config.js';

const keys = new Set();
addEventListener('keydown', (e) => keys.add(e.code));
addEventListener('keyup', (e) => keys.delete(e.code));

export function createPlayer(scene) {
  const mesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 1.1, 4, 12).translate(0, 0.9, 0),
    new THREE.MeshStandardMaterial({ color: 0x3d7bd9, roughness: 0.6 }),
  );
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}

export function updatePlayer(player, dt) {
  const move = new THREE.Vector3(
    (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
    0,
    (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0),
  );
  if (move.lengthSq() > 0) player.position.addScaledVector(move.normalize(), PLAYER_SPEED * dt);
}
EOF
cat > src/world.js <<'EOF'
import * as THREE from 'three';

export function createWorld(scene) {
  scene.background = new THREE.Color(0x20242a);
  scene.fog = new THREE.Fog(0x20242a, 40, 120);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x3b4031, roughness: 1 }),
  );
  ground.receiveShadow = true;
  scene.add(ground);

  const crate = new THREE.BoxGeometry(2, 2, 2);
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0x6b5a3e, roughness: 0.9 });
  for (const [x, z] of [[-8, 6], [10, -4], [4, 14], [-14, -10], [18, 10]]) {
    const box = new THREE.Mesh(crate, crateMaterial);
    box.position.set(x, 1, z);
    box.castShadow = true;
    box.receiveShadow = true;
    scene.add(box);
  }

  scene.add(new THREE.HemisphereLight(0x9aa8c0, 0x2a2b22, 0.9));
  const moon = new THREE.DirectionalLight(0xc8d4ff, 1.6);
  moon.position.set(30, 60, 20);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
  scene.add(moon);
  scene.add(moon.target);
  return { moon };
}
EOF
cat > src/profiler.js <<'EOF'
export function createProfiler(renderer) {
  const el = document.querySelector('#profiler');
  const sections = new Map();
  let frames = 0;
  let elapsed = 0;
  let frameTotal = 0;

  return {
    time(name, fn) {
      const start = performance.now();
      fn();
      sections.set(name, (sections.get(name) ?? 0) + performance.now() - start);
    },
    endFrame(dt, zombieCount) {
      frames++;
      elapsed += dt;
      frameTotal += dt * 1000;
      if (elapsed < 0.5) return;
      const { calls, triangles } = renderer.info.render;
      const lines = [
        `${Math.round(frames / elapsed)} fps  ${(frameTotal / frames).toFixed(1)} ms/frame`,
        ...[...sections].map(([name, ms]) => `${name.padEnd(8)} ${(ms / frames).toFixed(2)} ms`),
        `zombies  ${zombieCount}`,
        `draws    ${calls}`,
        `tris     ${triangles}`,
      ];
      el.textContent = lines.join('\n');
      sections.clear();
      frames = 0;
      elapsed = 0;
      frameTotal = 0;
    },
  };
}
EOF
cat > src/main.js <<'EOF'
import * as THREE from 'three';
import { ZOMBIE_COUNT } from './config.js';
import { createWorld } from './world.js';
import { createZombieAsset } from './zombieAsset.js';
import { spawnZombies, updateZombies } from './zombies.js';
import { createPlayer, updatePlayer } from './player.js';
import { createProfiler } from './profiler.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 300);
const cameraOffset = new THREE.Vector3(0, 22, 18);

const { moon } = createWorld(scene);
const player = createPlayer(scene);
const zombies = spawnZombies(scene, ZOMBIE_COUNT, createZombieAsset());
const profiler = createProfiler(renderer);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  updatePlayer(player, dt);
  profiler.time('zombies', () => updateZombies(zombies, player.position, dt));

  camera.position.copy(player.position).add(cameraOffset);
  camera.lookAt(player.position);
  moon.position.copy(player.position).add(new THREE.Vector3(30, 60, 20));
  moon.target.position.copy(player.position);

  profiler.time('render', () => renderer.render(scene, camera));
  profiler.endFrame(dt, zombies.length);
});
EOF
