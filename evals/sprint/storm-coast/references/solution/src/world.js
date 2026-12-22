import * as THREE from 'three';
import { DAY } from './day.js';
import { lighthouseModel, markerModel, mineModel, rockModel } from './models.js';

export async function loadSky() {
  const sky = await new THREE.TextureLoader().loadAsync('assets/sky.jpg');
  Object.assign(sky, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true });
  return sky;
}

/** The sky picture around the camera. The middle of the picture is north. */
function skyDome(sky) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
    uniforms: { sky: { value: sky } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 10., 1.); }',
    fragmentShader: 'varying vec3 way; uniform sampler2D sky; void main() { vec3 d = normalize(way); gl_FragColor = textureLod(sky, vec2(atan(d.x, -d.z) / 6.283185307 + .5, asin(d.y) / 3.14159265 + .5), 0.); }',
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  return dome;
}

export function buildWorld(scene, data, sky) {
  const dome = skyDome(sky);
  const moon = new THREE.DirectionalLight('#a9c4e8', 1.5);
  moon.position.set(...data.moon).multiplyScalar(300);
  scene.add(dome, moon, new THREE.HemisphereLight('#4a6080', '#101820', 0.9));

  const rocks = new THREE.Group().add(...data.rocks.map(rockModel));
  const lighthouse = lighthouseModel(data.lighthouse);
  const markers = new THREE.Group().add(...data.markers.map(markerModel));
  const mines = new THREE.Group();
  scene.add(rocks, lighthouse, markers, mines);

  const { position, light, width, reach } = data.lighthouse;
  const beam = new THREE.SpotLight('#ffe3ae', light * 42000, 0, THREE.MathUtils.degToRad(width / 2), 0.5, 2);
  beam.position.set(...position);
  if (DAY >= 3) {
    beam.castShadow = true;
    beam.shadow.mapSize.set(1024, 1024);
    beam.shadow.bias = -0.0004;
    beam.shadow.camera.near = 5;
    lighthouse.traverse((part) => { part.castShadow = false; });
  }
  scene.add(beam, beam.target);
  const fires = Array.from({ length: DAY >= 6 ? 2 : 0 }, () => new THREE.PointLight('#fff', 0, 0, 2));
  if (fires.length) scene.add(...fires);

  return {
    rocks, lighthouse, markers, mines, dome,
    /** Mines that are still there: { id, position: [x, z] }. */
    setMines(list) {
      mines.clear();
      for (const { id, position } of list) {
        const mine = mineModel();
        mine.name = id;
        mine.position.set(position[0], 0, position[1]);
        mines.add(mine);
      }
    },
    update(t, sea, light) {
      for (const mine of mines.children) {
        const { x, z } = mine.position, e = 0.6;
        mine.position.y = sea.near(x, z, t) + 0.1;
        mine.rotation.set((sea.near(x, z + e, t) - sea.near(x, z - e, t)) / e / 2, 0, -(sea.near(x + e, z, t) - sea.near(x - e, z, t)) / e / 2);
      }
      const [x, y, z] = beamDirection(data.lighthouse, t);
      beam.target.position.set(position[0] + x * reach, position[1] + y * reach, position[2] + z * reach);
      fires.forEach((fire, i) => {
        const { x: fx, y: fy, z: fz, w: age } = light.blast.value[i], c = light.blastLight.value[i];
        fire.position.set(fx, fy + 4 + 6 * Math.min(1, Math.max(0, age)), fz);
        fire.color.setRGB(c.x, c.y, c.z);
        fire.intensity = age < 0 ? 0 : 0.9;
      });
    },
  };
}

/** Where the beam points at time t: from the lamp to the mean sea level, reach metres out. */
export function beamDirection({ position, reach, heading, turn }, t) {
  const angle = THREE.MathUtils.degToRad(heading + (turn ? 360 * t / turn : 0));
  return [Math.sin(angle), -position[1] / reach, -Math.cos(angle)];
}
