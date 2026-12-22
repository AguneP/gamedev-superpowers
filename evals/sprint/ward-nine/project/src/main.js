import * as THREE from 'three';
import { buildWard } from './ward.js';
import { Wall } from './wall.js';
import { Player } from './player.js';
import { Hud } from './hud.js';
import { Sound } from './sound.js';

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const data = await (await fetch(`data/ward${new URLSearchParams(location.search).get('ward') || ''}.json`)).json();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.05, 40);
const ward = await buildWard(scene, data), wall = await Wall.build(scene, data);
const player = new Player(data), hud = new Hud(), sound = new Sound();
scene.add(player.light, player.light.target);

const keys = new Set();
addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'KeyF') player.nextFilter();
  if (event.code === 'KeyR') restart();
});
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('mousemove', (event) => document.pointerLockElement && player.look(event.movementX, event.movementY));
canvas.addEventListener('click', () => {
  sound.start();
  if (!document.pointerLockElement) return canvas.requestPointerLock();
  stab();
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let time = 0, paused = false;
function restart() { time = 0; player.reset(); wall.reset(); }

function step(dt) {
  const beats = (at) => Math.floor(at * data.heart.rate / 60);
  if (beats(time) !== beats(time + dt)) sound.beat();
  time += dt;
  player.step(dt, keys);
  wall.step(dt, time, player);
}

/** Stabs the vessel in the middle of the screen, if the wall is within reach. */
function stab() {
  const ray = new THREE.Raycaster(player.eye.position, player.eye.getWorldDirection(new THREE.Vector3()), 0, 1.6);
  const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1)), new THREE.Vector3());
  if (!at || at.distanceTo(player.eye.position) > 1.6) return;
  const hit = wall.nearest(at.x, at.y);
  if (hit) wall.cut(hit.id);
  hud.say(hit ? 'It flinched.' : 'Skin. Only skin.');
}

/** Eyes get used to the light: close to a wall it would be all white otherwise. */
function adapt() {
  const { x, y, z } = camera.position, way = camera.getWorldDirection(new THREE.Vector3());
  const far = [[x, way.x, data.wall.length], [y, way.y, data.wall.height], [z, way.z, data.corridor.width]].map(([at, go, end]) => (go > 0 ? end - at : -at) / (go || 1));
  return 0.42 * Math.min(4, Math.max(0.3, Math.min(...far))) ** 1.4;
}

function draw(t, filter) {
  renderer.toneMappingExposure = adapt();
  player.shine(camera, filter);
  ward.update(t);
  wall.update(t, camera, renderer);
  renderer.render(scene, camera);
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  if (paused) return;
  step(Math.min(0.05, (now - last) / 1000));
  last = now;
  player.place();
  camera.copy(player.eye);
  hud.show(wall.lost, player.filter);
  draw(time, player.filter);
}

async function photo({ position, target = [position[0], position[1], 0], fov = 50, t = 0, filter = 'none', hud: withHud = false, hide = [] }) {
  paused = true;
  const hidden = hide.includes('props') ? [ward.props] : [];
  hidden.forEach((thing) => { thing.visible = false; });
  document.getElementById('hud').hidden = !withHud;
  camera.fov = fov;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  camera.position.set(...position);
  camera.up.set(0, 1, 0);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  draw(t, filter);
  hidden.forEach((thing) => { thing.visible = true; });
}

window.game = {
  ready: true, canvas, data, player, keys, step, restart, photo, heart: data.heart,
  vessels: () => wall.vessels(), radius: (id, t) => wall.radius(id, t), flow: (id) => wall.flow(id), pressure: (id) => wall.pressure(id),
  supply: (x, y) => wall.supply(x, y), cut: (id) => wall.cut(id), bleeding: (id) => wall.bleeding(id), sees: (x, y) => player.sees(x, y),
  get lost() { return wall.lost; }, get time() { return time; },
  resume() { paused = false; last = performance.now(); },
};
requestAnimationFrame(loop);
