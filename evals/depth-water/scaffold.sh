set -e
mkdir -p src
cat > index.html <<'EOF'
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Lakeside</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#9fc4e8}
#hud{position:fixed;left:8px;top:8px;color:#16222e;font:12px monospace;pointer-events:none;white-space:pre}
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
<div id="hud"></div>
<script type="module" src="./src/main.js"></script>
</body>
</html>
EOF
cat > README.md <<'EOF'
# Lakeside

Terrain prototype for the fishing game. No build step: serve the folder with any
static server and open index.html. Orbit with the mouse.

- `src/config.js` terrain and lake settings
- `src/terrain.js` heightmap mesh (`heightAt(x, z)` is used by placement code)
- `src/vegetation.js` trees and rocks
- `src/sky.js` sky color, sun and fill light
- `src/post.js` renders the scene to a target and composites it with height fog
EOF
cat > src/config.js <<'EOF'
export const TERRAIN = {
  size: 240,
  segments: 256,
  baseHeight: 2,
  relief: 14,
  seed: 1337,
};

export const LAKE = {
  x: 18,
  z: -22,
  radius: 42,
  depth: 9,
  shoreHeight: 3,
};

export const SUN_DIRECTION = [0.45, 0.8, 0.35];
EOF
cat > src/noise.js <<'EOF'
function hash(x, z, seed) {
  let h = (x * 374761393 + z * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const fade = (t) => t * t * (3 - 2 * t);

export function valueNoise(x, z, seed) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fz = fade(z - iz);
  const a = hash(ix, iz, seed);
  const b = hash(ix + 1, iz, seed);
  const c = hash(ix, iz + 1, seed);
  const d = hash(ix + 1, iz + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function fbm(x, z, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq, seed + i * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}
EOF
cat > src/terrain.js <<'EOF'
import * as THREE from 'three';
import { TERRAIN, LAKE } from './config.js';
import { fbm } from './noise.js';

const smoothstep = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export function heightAt(x, z) {
  let h = TERRAIN.baseHeight + fbm(x * 0.012, z * 0.012, 5, TERRAIN.seed) * TERRAIN.relief;
  const d = Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.radius;
  h = THREE.MathUtils.lerp(LAKE.shoreHeight, h, smoothstep(1.0, 1.5, d));
  const bowl = 1 - smoothstep(0.15, 1.0, d);
  h -= LAKE.depth * bowl;
  h += (fbm(x * 0.08, z * 0.08, 3, TERRAIN.seed + 5) - 0.5) * 0.6;
  return h;
}

const SAND = new THREE.Color(0xc8b48a);
const MUD = new THREE.Color(0x6b5b43);
const GRASS = new THREE.Color(0x5d8a3a);
const ROCK = new THREE.Color(0x7d7a72);

export function createTerrain() {
  const { size, segments } = TERRAIN;
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments).rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    position.setY(i, heightAt(position.getX(i), position.getZ(i)));
  }
  geometry.computeVertexNormals();

  const normal = geometry.attributes.normal;
  const colors = new Float32Array(position.count * 3);
  const color = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i);
    const slope = 1 - normal.getY(i);
    if (h < LAKE.shoreHeight - 1.5) color.copy(MUD);
    else if (h < LAKE.shoreHeight + 0.6) color.copy(SAND);
    else color.copy(GRASS);
    if (slope > 0.25) color.lerp(ROCK, Math.min((slope - 0.25) * 4, 1));
    color.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
EOF
cat > src/vegetation.js <<'EOF'
import * as THREE from 'three';
import { TERRAIN, LAKE } from './config.js';
import { heightAt } from './terrain.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function scatter(count, random, accept) {
  const points = [];
  const half = TERRAIN.size / 2 - 4;
  while (points.length < count) {
    const x = (random() * 2 - 1) * half;
    const z = (random() * 2 - 1) * half;
    if (accept(x, z)) points.push(new THREE.Vector3(x, heightAt(x, z), z));
  }
  return points;
}

const lakeDistance = (x, z) => Math.hypot(x - LAKE.x, z - LAKE.z) / LAKE.radius;

export function createVegetation() {
  const random = rng(TERRAIN.seed);
  const group = new THREE.Group();
  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();

  const trees = scatter(450, random, (x, z) => lakeDistance(x, z) > 1.2);
  const trunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6).translate(0, 1.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x5a3f2b, roughness: 1 }),
    trees.length,
  );
  const crown = new THREE.InstancedMesh(
    new THREE.ConeGeometry(1.4, 4.2, 8).translate(0, 4.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.9 }),
    trees.length,
  );
  trees.forEach((p, i) => {
    const s = 0.7 + random() * 0.8;
    quat.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, random() * Math.PI * 2);
    matrix.compose(p, quat, scale.set(s, s, s));
    trunk.setMatrixAt(i, matrix);
    crown.setMatrixAt(i, matrix);
  });

  const stones = scatter(140, random, (x, z) => lakeDistance(x, z) < 1.05);
  const rocks = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.6, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a867c, roughness: 0.85, flatShading: true }),
    stones.length,
  );
  stones.forEach((p, i) => {
    const s = 0.5 + random() * 1.4;
    quat.setFromEuler(new THREE.Euler(random() * 3, random() * 3, random() * 3));
    matrix.compose(p, quat, scale.set(s, s * 0.6, s));
    rocks.setMatrixAt(i, matrix);
  });

  for (const mesh of [trunk, crown, rocks]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
EOF
cat > src/sky.js <<'EOF'
import * as THREE from 'three';
import { SUN_DIRECTION } from './config.js';

export const SKY_COLOR = new THREE.Color(0x9fc4e8);

export function addSky(scene) {
  scene.background = SKY_COLOR;
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a5a3a, 1.1));

  const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
  sun.position.fromArray(SUN_DIRECTION).multiplyScalar(150);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -130;
  cam.right = cam.top = 130;
  cam.near = 10;
  cam.far = 400;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  return sun;
}
EOF
cat > src/post.js <<'EOF'
import * as THREE from 'three';

export function createPost(renderer, camera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType });
  target.depthTexture = new THREE.DepthTexture(size.x, size.y);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      cameraNear: { value: camera.near },
      cameraFar: { value: camera.far },
      fogColor: { value: new THREE.Color(0xb8cfe0) },
      fogDensity: { value: 0.0045 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform float cameraNear;
      uniform float cameraFar;
      uniform vec3 fogColor;
      uniform float fogDensity;
      varying vec2 vUv;

      void main() {
        vec3 color = texture2D(tColor, vUv).rgb;
        float viewZ = perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, cameraNear, cameraFar);
        float dist = -viewZ;
        float fog = 1.0 - exp(-fogDensity * fogDensity * dist * dist);
        gl_FragColor = vec4(mix(color, fogColor, fog), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    target,
    render(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
    setSize(width, height) {
      target.setSize(width, height);
    },
  };
}
EOF
cat > src/hud.js <<'EOF'
export function createHud(renderer) {
  const el = document.querySelector('#hud');
  let frames = 0;
  let elapsed = 0;
  return {
    update(dt) {
      frames++;
      elapsed += dt;
      if (elapsed < 0.5) return;
      el.textContent = `${Math.round(frames / elapsed)} fps\n${renderer.info.render.calls} draw calls`;
      frames = 0;
      elapsed = 0;
    },
  };
}
EOF
cat > src/main.js <<'EOF'
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LAKE } from './config.js';
import { createTerrain } from './terrain.js';
import { createVegetation } from './vegetation.js';
import { addSky } from './sky.js';
import { createPost } from './post.js';
import { createHud } from './hud.js';

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.5, 600);
camera.position.set(LAKE.x - 55, 26, LAKE.z + 60);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(LAKE.x, LAKE.shoreHeight, LAKE.z);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;

scene.add(createTerrain());
scene.add(createVegetation());
addSky(scene);

const post = createPost(renderer, camera);
const hud = createHud(renderer);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  post.setSize(size.x, size.y);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  controls.update();
  renderer.info.reset();
  post.render(scene);
  hud.update(dt);
});
EOF
