import * as THREE from 'three';
import { Car } from './car.js';
import { CarModel, loadCar } from './models.js';
import { Hud } from './hud.js';
import { Road } from './road.js';
import { Sound } from './sound.js';
import { Traffic } from './traffic.js';
import { World } from './world.js';

const SOFT = 0.1; // seconds over which the crate feels a push

const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 3000);
const hud = new Hud(), read = async (name) => (await fetch(`data/${name}.json`)).json();

const keys = new Set();
addEventListener('keydown', (event) => {
  keys.add(event.code);
  sound?.start();
  if (event.code === 'KeyR') restart();
});
addEventListener('keyup', (event) => keys.delete(event.code));

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let place, data, road, world, car, model, traffic, others = [], sound;
let time = 0, eggs = 0, cracked = 0, over = '', travelled = 0, last = null, hands = null, wheel = 0;
const push = new THREE.Vector3(), was = new THREE.Vector3(), change = new THREE.Vector3();

/** Starts another place or another car. Both are objects like the files in data/. What is left out stays. */
async function open(next = {}) {
  data = next.car ?? data;
  if (next.place) {
    place = next.place;
    road = new Road(place);
    world?.remove();
    world = await World.build(scene, renderer, place, road);
  }
  model?.remove();
  car = new Car(data);
  model = new CarModel(scene, data, { color: data.color, crate: true });
  sound?.stop();
  sound = new Sound(data);
  restart();
}

function restart() {
  time = 0;
  over = '';
  eggs = place.eggs.count;
  cracked = 0;
  travelled = 0;
  wheel = 0;
  const from = place.start;
  let { at, heading = 0 } = from;
  if (from.along !== undefined) {
    const spot = road.at(from.along, from.side);
    at = [spot.position.x, spot.position.z];
    heading = spot.heading;
  }
  car.age = data.age;
  car.put({ at, heading }, road);
  last = road.length ? road.find(...at)?.along : null;
  others.forEach((other) => other.remove());
  traffic = new Traffic(place, road, data);
  others = traffic.cars.map((other) => new CarModel(scene, data, { color: other.color, crate: false }));
  push.set(0, 0, 0);
  was.copy(car.velocity);
}

/** What the keyboard does to the wheel and the pedals. */
function fromKeys(dt) {
  const down = keys.has('ArrowDown'), back = down && car.velocity.dot(ahead()) < 0.5;
  const want = keys.has('ArrowRight') - keys.has('ArrowLeft');
  wheel += THREE.MathUtils.clamp(want * Math.min(1, 9 / Math.max(6, car.velocity.length())) - wheel, -2.6 * dt, 2.6 * dt);
  return { throttle: +(back || keys.has('ArrowUp')), brake: +(down && !back), steer: wheel, handbrake: +keys.has('Space'), reverse: back };
}

const ahead = () => new THREE.Vector3(0, 0, -1).applyQuaternion(car.quaternion);
const STILL = { throttle: 0, brake: 1, steer: 0, handbrake: 1, reverse: false };
let now = STILL;

function step(dt) {
  time += dt;
  now = over ? STILL : hands ? { throttle: 0, brake: 0, steer: 0, handbrake: 0, reverse: false, ...hands } : fromKeys(dt);
  was.copy(car.velocity);
  car.step(dt, now, road, traffic);
  const spot = road.length ? road.find(car.position.x, car.position.z) : null;
  if (spot && place.scenery && Math.abs(spot.side) > road.edge - 0.8) {
    const { heading } = road.at(spot.along), turn = THREE.MathUtils.degToRad(heading), way = -Math.sign(spot.side);
    car.hit(new THREE.Vector3(Math.cos(turn) * way, 0, Math.sin(turn) * way), Math.abs(spot.side) - road.edge + 0.8);
  }
  traffic.step(dt, car, road);
  crate(dt);
  if (spot && last !== null) {
    let gone = spot.along - last;
    if (Math.abs(gone) > road.length / 2) gone -= Math.sign(gone) * road.length;
    travelled += gone;
    last = spot.along;
  }
  if (over || !place.goal) return;
  if (travelled > place.goal.along - place.start.along && car.velocity.length() < 1) over = `The ferry takes ${eggs} of ${place.eggs.count} eggs.`;
  else if (time > place.ferry) over = 'The ferry is gone.';
}

/** The eggs feel how fast the speed of the car changes, softened over a tenth of a second. */
function crate(dt) {
  change.subVectors(car.velocity, was).divideScalar(dt);
  push.lerp(change, 1 - Math.exp(-dt / SOFT));
  cracked += Math.max(0, push.length() - place.eggs.strength) * dt;
  while (cracked >= 1 && eggs > 0) {
    cracked -= 1;
    eggs -= 1;
  }
}

function draw(t, hide = []) {
  model.show(car, car.age);
  traffic.cars.forEach((other, i) => others[i].drive(other, other.age));
  world.update(t, camera, car);
  const things = { car: [model.group], crate: [model.crate], traffic: others.map((other) => other.group), scenery: [world.scenery], ground: [world.ground] };
  const hidden = hide.flatMap((name) => things[name] ?? []).filter((thing) => thing?.visible);
  hidden.forEach((thing) => { thing.visible = false; });
  renderer.render(scene, camera);
  hidden.forEach((thing) => { thing.visible = true; });
}

const seat = new THREE.Vector3(), look = new THREE.Vector3(), flat = new THREE.Quaternion(), upward = new THREE.Vector3(0, 1, 0);
function follow(dt) {
  const way = ahead();
  flat.setFromAxisAngle(upward, Math.atan2(-way.x, -way.z));
  seat.set(0, 1.9, 6.2).applyQuaternion(flat).add(car.position);
  camera.position.lerp(seat, 1 - Math.exp(-7 * dt));
  const ground = road.length && road.find(camera.position.x, camera.position.z);
  if (ground) camera.position.y = Math.max(camera.position.y, ground.y + 0.8);
  camera.lookAt(look.set(0, 0.65, -4).applyQuaternion(flat).add(car.position));
}

let before = performance.now(), paused = false;
function loop(stamp) {
  requestAnimationFrame(loop);
  if (paused) return;
  const dt = Math.min(0.05, Math.max(0.001, (stamp - before) / 1000));
  before = stamp;
  step(dt);
  follow(dt);
  sound.live(car, now.throttle);
  hud.show(car, eggs, place, time, (place.goal?.along ?? 0) - place.start.along - travelled, over);
  draw(time);
}

async function photo({ position, target = [0, 0.7, 0], fov = 50, t = time, hud: withHud = false, hide = [], age }) {
  paused = true;
  document.getElementById('hud').hidden = !withHud;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const own = car.age;
  if (age !== undefined) car.age = age;
  draw(t, hide);
  car.age = own;
}

const [, first] = await Promise.all([loadCar(), read(new URLSearchParams(location.search).get('place') ?? 'pass')]);
await open({ place: first, car: await read('car') });
camera.position.set(0, 2, 7).applyQuaternion(car.quaternion).add(car.position);
window.game = {
  ready: true, canvas, open, step, restart, photo,
  put: (where) => { car.put(where, road); was.copy(car.velocity); push.set(0, 0, 0); },
  get car() { return car; }, get road() { return road; }, get traffic() { return traffic; }, get sound() { return sound; }, get place() { return place; }, get data() { return data; },
  get time() { return time; }, get eggs() { return eggs; }, get over() { return over; },
  get hands() { return hands; }, set hands(value) { hands = value; },
  resume() { paused = false; before = performance.now(); camera.fov = 50; camera.updateProjectionMatrix(); document.getElementById('hud').hidden = false; },
};
requestAnimationFrame(loop);
