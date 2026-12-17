set -e
mkdir -p src
cat > package.json <<'EOF'
{
  "name": "swarm-sandbox",
  "version": "0.1.0",
  "type": "module",
  "scripts": { "dev": "vite" },
  "dependencies": { "three": "^0.170.0" },
  "devDependencies": { "vite": "^6.0.0" }
}
EOF
cat > index.html <<'EOF'
<!doctype html>
<meta charset="utf-8">
<title>Swarm Sandbox</title>
<style>html,body{margin:0;overflow:hidden;background:#0b0f14}#hud{position:fixed;left:8px;top:8px;color:#9fb3c8;font:12px monospace}</style>
<div id="hud"></div>
<script type="module" src="/src/main.js"></script>
EOF
cat > src/config.js <<'EOF'
export const UNIT_COUNT = 200;
export const WORLD_SIZE = 120;
export const MAX_SPEED = 9;
export const MAX_FORCE = 14;

export const RADII = {
  separation: 2.5,
  alignment: 7,
  cohesion: 9,
  threat: 12,
};

export const WEIGHTS = {
  separation: 1.8,
  alignment: 1.0,
  cohesion: 0.9,
  flee: 2.2,
  bounds: 1.5,
};
EOF
cat > src/neighbors.js <<'EOF'
export function findNeighbors(unit, units, radius) {
  const found = [];
  for (const other of units) {
    if (other === unit) continue;
    const distance = unit.position.clone().sub(other.position).length();
    if (distance < radius) found.push({ unit: other, distance });
  }
  return found.sort((a, b) => a.distance - b.distance);
}
EOF
cat > src/flocking.js <<'EOF'
import * as THREE from 'three';
import { RADII, WEIGHTS, MAX_SPEED, MAX_FORCE, WORLD_SIZE } from './config.js';
import { findNeighbors } from './neighbors.js';

function steerToward(unit, desired) {
  return desired.setLength(MAX_SPEED).sub(unit.velocity).clampLength(0, MAX_FORCE);
}

function separation(unit, units) {
  const push = new THREE.Vector3();
  for (const { unit: other, distance } of findNeighbors(unit, units, RADII.separation)) {
    push.add(unit.position.clone().sub(other.position).divideScalar(distance * distance));
  }
  return push.lengthSq() > 0 ? steerToward(unit, push) : push;
}

function alignment(unit, units) {
  const near = findNeighbors(unit, units, RADII.alignment);
  if (!near.length) return new THREE.Vector3();
  const avg = new THREE.Vector3();
  for (const { unit: other } of near) avg.add(other.velocity);
  return steerToward(unit, avg.divideScalar(near.length));
}

function cohesion(unit, units) {
  const near = findNeighbors(unit, units, RADII.cohesion);
  if (!near.length) return new THREE.Vector3();
  const center = new THREE.Vector3();
  for (const { unit: other } of near) center.add(other.position);
  center.divideScalar(near.length);
  return steerToward(unit, center.sub(unit.position));
}

function flee(unit, units) {
  const threats = findNeighbors(unit, units, RADII.threat).filter(({ unit: o }) => o.kind === 'hunter');
  if (!threats.length) return new THREE.Vector3();
  const away = new THREE.Vector3();
  for (const { unit: o, distance } of threats) away.add(unit.position.clone().sub(o.position).divideScalar(distance));
  return steerToward(unit, away);
}

function bounds(unit) {
  const limit = WORLD_SIZE / 2;
  const push = new THREE.Vector3();
  for (const axis of ['x', 'z']) {
    if (unit.position[axis] > limit) push[axis] = -1;
    if (unit.position[axis] < -limit) push[axis] = 1;
  }
  return push.lengthSq() > 0 ? steerToward(unit, push) : push;
}

export function computeSteering(unit, units) {
  const total = new THREE.Vector3();
  total.add(separation(unit, units).multiplyScalar(WEIGHTS.separation));
  total.add(alignment(unit, units).multiplyScalar(WEIGHTS.alignment));
  total.add(cohesion(unit, units).multiplyScalar(WEIGHTS.cohesion));
  total.add(flee(unit, units).multiplyScalar(WEIGHTS.flee));
  total.add(bounds(unit).multiplyScalar(WEIGHTS.bounds));
  return total;
}
EOF
cat > src/units.js <<'EOF'
import * as THREE from 'three';
import { UNIT_COUNT, WORLD_SIZE, MAX_SPEED } from './config.js';
import { computeSteering } from './flocking.js';

const geometry = new THREE.ConeGeometry(0.5, 1.6, 8).rotateX(Math.PI / 2);
const prey = new THREE.MeshStandardMaterial({ color: 0x6fc3ff });
const hunter = new THREE.MeshStandardMaterial({ color: 0xff7a59 });

export function createUnits(scene) {
  const units = [];
  for (let i = 0; i < UNIT_COUNT; i++) {
    const kind = i % 25 === 0 ? 'hunter' : 'prey';
    const mesh = new THREE.Mesh(geometry, kind === 'hunter' ? hunter : prey);
    mesh.position.set((Math.random() - 0.5) * WORLD_SIZE, 0, (Math.random() - 0.5) * WORLD_SIZE);
    scene.add(mesh);
    units.push({
      kind,
      mesh,
      position: mesh.position,
      velocity: new THREE.Vector3((Math.random() - 0.5) * MAX_SPEED, 0, (Math.random() - 0.5) * MAX_SPEED),
    });
  }
  return units;
}

export function updateUnits(units, dt) {
  const forces = units.map((unit) => computeSteering(unit, units));
  units.forEach((unit, i) => {
    unit.velocity.addScaledVector(forces[i], dt).clampLength(0, MAX_SPEED);
    unit.position.addScaledVector(unit.velocity, dt);
    if (unit.velocity.lengthSq() > 0.01) unit.mesh.lookAt(unit.position.clone().add(unit.velocity));
  });
}
EOF
cat > src/hud.js <<'EOF'
const el = document.querySelector('#hud');
let frames = 0;
let acc = 0;

export function updateHud(dt, unitCount) {
  frames++;
  acc += dt;
  if (acc >= 0.5) {
    el.textContent = `${Math.round(frames / acc)} fps | ${unitCount} units`;
    frames = 0;
    acc = 0;
  }
}
EOF
cat > src/main.js <<'EOF'
import * as THREE from 'three';
import { createUnits, updateUnits } from './units.js';
import { updateHud } from './hud.js';
import { WORLD_SIZE } from './config.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, WORLD_SIZE * 0.8, WORLD_SIZE * 0.6);
camera.lookAt(0, 0, 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.2));

const units = createUnits(scene);
const clock = new THREE.Clock();

function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  updateUnits(units, dt);
  updateHud(dt, units.length);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();
EOF
