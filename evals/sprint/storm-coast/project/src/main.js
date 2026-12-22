import * as THREE from 'three';
import { Boat } from './boat.js';
import { Explosions } from './explosion.js';
import { Hud } from './hud.js';
import { Sea } from './sea.js';
import { buildWorld } from './world.js';

const REACH = 45, TOUCH = 3.2, DAMAGE = 34;

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const data = await (await fetch('data/coast.json')).json();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 4000);
const sea = new Sea(data), boat = new Boat(data.boat), blasts = new Explosions(data), hud = new Hud();
const world = await buildWorld(scene, data);
scene.add(sea.mesh, boat.mesh, blasts.group);

const keys = new Set();
addEventListener('keydown', (event) => {
  keys.add(event.code);
  if (event.code === 'KeyR') restart();
  if (event.code === 'Space') shoot();
});
addEventListener('keyup', (event) => keys.delete(event.code));

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let time = 0, over = '', mines = [];
const explosions = [];
function restart() {
  time = 0;
  over = '';
  mines = data.mines.map((mine) => ({ ...mine }));
  explosions.length = 0;
  world.setMines(mines);
  boat.reset(data.boat);
}

/** The mine with this id goes off now. */
function detonate(id) {
  const mine = mines.find((one) => one.id === id);
  if (!mine) return false;
  mines = mines.filter((one) => one !== mine);
  world.setMines(mines);
  const [x, z] = mine.position;
  explosions.push({ position: new THREE.Vector3(x, sea.height(x, z, time), z), time });
  if (!mines.length && !over) over = 'The bay is clear.';
  return true;
}

const away = (mine) => Math.hypot(mine.position[0] - boat.position.x, mine.position[1] - boat.position.z);
function shoot() {
  const near = mines.filter((mine) => away(mine) < REACH).sort((a, b) => away(a) - away(b))[0];
  if (near && !over) detonate(near.id);
}

function step(dt) {
  time += dt;
  boat.step(dt, over ? new Set() : keys, sea, time);
  for (const mine of mines) if (away(mine) < TOUCH) {
    boat.hull = Math.max(0, boat.hull - DAMAGE);
    detonate(mine.id);
  }
  if (boat.hull <= 0) over = 'The boat is gone.';
}

function draw(t, list = explosions) {
  sea.update(t, camera);
  world.update(t, sea);
  blasts.update(t, list);
  renderer.render(scene, camera);
}

const behind = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
function follow(dt) {
  const turn = -THREE.MathUtils.degToRad(boat.heading);
  behind.set(0, 6, 17).applyAxisAngle(up, turn).add(boat.position);
  camera.position.lerp(behind, 1 - Math.exp(-3 * dt));
  look.set(0, 2, -14).applyAxisAngle(up, turn).add(boat.position);
  camera.lookAt(look);
}

let last = performance.now(), paused = false;
function loop(now) {
  requestAnimationFrame(loop);
  if (paused) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  follow(dt);
  hud.show(boat, mines, data, over);
  draw(time);
}

async function photo({ position, target = [0, 0, 0], fov = 55, t = time, hud: withHud = false, hide = [], explosions: list }) {
  paused = true;
  const things = { boat: boat.mesh, rocks: world.rocks, lighthouse: world.lighthouse, mines: world.mines, markers: world.markers };
  const hidden = hide.map((name) => things[name]).filter((thing) => thing?.visible);
  hidden.forEach((thing) => { thing.visible = false; });
  document.getElementById('hud').hidden = !withHud;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  draw(t, list?.map((one) => ({ position: new THREE.Vector3(...one.position), time: one.time })));
  hidden.forEach((thing) => { thing.visible = true; });
}

restart();
camera.position.set(0, 6, 17).add(boat.position);
window.game = {
  ready: true, canvas, data, sea, boat, explosions, keys, step, restart, detonate, photo,
  get time() { return time; }, get mines() { return mines; }, get over() { return over; },
  resume() { paused = false; last = performance.now(); },
};
requestAnimationFrame(loop);
