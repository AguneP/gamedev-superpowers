import * as THREE from 'three';
import { buildWorld } from './world.js';
import { Ship } from './ship.js';
import { Hud } from './hud.js';
import { holesOf } from './hole.js';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const level = new URLSearchParams(location.search).get('level') || '1';
const data = await (await fetch(`data/level${level}.json`)).json();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 4000);
const world = await buildWorld(scene, data);
const ship = new Ship(data.ship), hud = new Hud();
scene.add(ship.mesh, ship.trail);

const keys = new Set();
addEventListener('keydown', (event) => { keys.add(event.code); if (event.code === 'KeyR') restart(); });
addEventListener('keyup', (event) => keys.delete(event.code));

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let time = 0, over = '';
const clocks = { ship: 0, station: 0 };
function restart() { ship.reset(data.ship); time = clocks.ship = clocks.station = 0; over = ''; }

function step(dt) {
  if (over) return;
  time += dt;
  clocks.ship += dt;
  clocks.station += ship.step(dt, keys, data);
  for (const hole of holesOf(data)) if (ship.position.distanceTo(new THREE.Vector3(...hole.position)) < hole.radius * 1.05) over = 'The parcel is late. Forever.';
  if (ship.position.distanceTo(new THREE.Vector3(...data.station.position)) < data.station.size * 1.4) over = 'Delivered!';
}

function draw(t) {
  world.update(t, camera);
  renderer.render(scene, camera);
}

const behind = new THREE.Vector3(), look = new THREE.Vector3();
function follow() {
  behind.set(0, 1.6, 7).applyQuaternion(ship.mesh.quaternion).add(ship.position);
  camera.position.lerp(behind, 0.12);
  look.set(0, 0.6, -20).applyQuaternion(ship.mesh.quaternion).add(ship.position);
  camera.up.set(0, 1, 0);
  camera.lookAt(look);
}

let last = performance.now(), paused = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (paused) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  follow();
  hud.show(ship, data, over, clocks);
  draw(time);
}

async function photo({ position, target = [0, 0, 0], fov = 55, t = 0, hud: withHud = false, hide = [] }) {
  paused = true;
  const things = { ship: [ship.mesh, ship.trail], station: [world.station], planet: [world.planet] };
  const hidden = hide.flatMap((name) => things[name] || []).filter((thing) => thing.visible);
  hidden.forEach((thing) => { thing.visible = false; });
  document.getElementById('hud').hidden = !withHud;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(...position);
  camera.up.set(0, 1, 0);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  draw(t);
  hidden.forEach((thing) => { thing.visible = true; });
}

camera.position.set(0, 1.6, 7).add(ship.position);
window.game = { ready: true, clocks, canvas, data, ship, keys, step, restart, photo, get over() { return over; }, resume() { paused = false; last = performance.now(); } };
requestAnimationFrame(loop);
