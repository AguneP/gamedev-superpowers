import * as THREE from 'three';
import { lighthouseModel, markerModel, mineModel, rockModel } from './models.js';

export async function buildWorld(scene, data) {
  const sky = await new THREE.TextureLoader().loadAsync('assets/sky.jpg');
  sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
  scene.backgroundRotation.y = Math.PI / 2;
  scene.fog = new THREE.Fog('#5f6b78', 0, 3 / Math.max(1e-6, data.fog.density));

  const moon = new THREE.DirectionalLight('#a9c4e8', 0.9);
  moon.position.set(...data.moon).multiplyScalar(300);
  scene.add(moon, new THREE.HemisphereLight('#4a6080', '#101820', 0.7));

  const rocks = new THREE.Group().add(...data.rocks.map(rockModel));
  const lighthouse = lighthouseModel(data.lighthouse);
  const markers = new THREE.Group().add(...data.markers.map(markerModel));
  const mines = new THREE.Group();
  scene.add(rocks, lighthouse, markers, mines);

  const { position, light, width, reach } = data.lighthouse;
  const beam = new THREE.SpotLight('#ffe9b8', light * 30000, 0, THREE.MathUtils.degToRad(width / 2), 0.4, 2);
  beam.position.set(...position);
  scene.add(beam, beam.target);

  return {
    rocks, lighthouse, markers, mines,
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
    update(t, sea) {
      for (const mine of mines.children) {
        const { x, z } = mine.position;
        mine.position.y = sea.height(x, z, t) + 0.1;
      }
      const [x, y, z] = beamDirection(data.lighthouse, t);
      beam.target.position.set(position[0] + x * reach, position[1] + y * reach, position[2] + z * reach);
    },
  };
}

/** Where the beam points at time t: from the lamp to the mean sea level, reach metres out. */
export function beamDirection({ position, reach, heading, turn }, t) {
  const angle = THREE.MathUtils.degToRad(heading + (turn ? 360 * t / turn : 0));
  return [Math.sin(angle), -position[1] / reach, -Math.cos(angle)];
}
