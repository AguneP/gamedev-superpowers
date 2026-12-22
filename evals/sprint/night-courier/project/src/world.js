import * as THREE from 'three';

export async function buildWorld(scene, data) {
  const sky = await new THREE.TextureLoader().loadAsync('assets/sky.jpg');
  sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;

  const sun = new THREE.DirectionalLight('#fff1d8', 2.6);
  sun.position.set(...data.sun);
  scene.add(sun, new THREE.AmbientLight('#5a6a9a', 0.5));

  const planet = new THREE.Mesh(new THREE.SphereGeometry(data.planet.radius, 64, 40), new THREE.MeshStandardMaterial({ color: data.planet.color, roughness: 0.9 }));
  planet.position.set(...data.planet.position);

  const station = makeStation(data.station);
  const hole = makeBlackHole(data.blackHole);
  scene.add(planet, station, hole);

  return {
    planet, station, hole,
    update(t) {
      planet.rotation.y = t * 0.02;
      station.rotation.z = t * 0.25;
      if (hole.userData.disk) hole.userData.disk.rotation.z = t * 0.6;
    },
  };
}

function makeStation({ position, size }) {
  const station = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: '#c9d2e4', roughness: 0.45, metalness: 0.6 });
  station.add(new THREE.Mesh(new THREE.TorusGeometry(size, size * 0.12, 16, 64), metal));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(size * 2, size * 0.08, size * 0.08), metal);
    arm.rotation.z = i * Math.PI / 4;
    station.add(arm);
  }
  station.add(new THREE.Mesh(new THREE.CylinderGeometry(size * 0.2, size * 0.2, size * 0.7, 24).rotateX(Math.PI / 2), metal));
  station.position.set(...position);
  return station;
}

function makeBlackHole({ position, radius, disk }) {
  const hole = new THREE.Group();
  hole.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), new THREE.MeshBasicMaterial({ color: '#000' })));
  if (disk) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * disk.inner, radius * disk.outer, 96, 4), new THREE.MeshBasicMaterial({ color: '#ff9a3c', side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    const flat = new THREE.Group();
    flat.rotation.x = -Math.PI / 2;
    flat.add(ring);
    hole.add(flat);
    hole.userData.disk = ring;
  }
  hole.position.set(...position);
  return hole;
}
