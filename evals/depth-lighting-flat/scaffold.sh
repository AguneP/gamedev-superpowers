set -e
mkdir -p src assets/textures
cat > index.html <<'EOF'
<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Crypt Crawl</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#000}
#hud{position:fixed;left:8px;top:8px;color:#c8b89a;font:12px monospace;pointer-events:none;white-space:pre}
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
# Crypt Crawl

Dungeon room prototype. No build step: serve the folder with any static server
(`npx serve .` or `python -m http.server`) and open index.html.

- `src/renderer.js` renderer setup
- `src/materials.js` loads the material manifest in `assets/materials.json`
- `src/level.js` builds the rooms from the ASCII map
- `src/lights.js` torches and ambient
- `src/hud.js` fps and draw call counter
EOF
cat > assets/materials.json <<'EOF'
{
  "stone_floor": {
    "albedo": "textures/stone_floor_albedo.png",
    "normal": "textures/stone_floor_normal.png",
    "roughness": "textures/stone_floor_rough.png",
    "repeat": [2, 2],
    "roughnessScale": 1.0
  },
  "brick_wall": {
    "albedo": "textures/brick_wall_albedo.png",
    "normal": "textures/brick_wall_normal.png",
    "roughness": "textures/brick_wall_rough.png",
    "repeat": [1, 1.75],
    "roughnessScale": 1.0
  },
  "wood_door": {
    "albedo": "textures/wood_door_albedo.png",
    "normal": "textures/wood_door_normal.png",
    "roughness": "textures/wood_door_rough.png",
    "repeat": [1, 1],
    "roughnessScale": 0.9
  }
}
EOF
cat > src/renderer.js <<'EOF'
import * as THREE from 'three';

export function createRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  return renderer;
}

export function handleResize(renderer, camera) {
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
}
EOF
cat > src/materials.js <<'EOF'
import * as THREE from 'three';

const loader = new THREE.TextureLoader().setPath('./assets/');
const cache = new Map();

function loadTexture(path, repeat, renderer) {
  const key = `${path}@${repeat.join('x')}`;
  if (cache.has(key)) return cache.get(key);
  const texture = loader.load(path);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat[0], repeat[1]);
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  cache.set(key, texture);
  return texture;
}

export async function loadMaterials(renderer) {
  const manifest = await (await fetch('./assets/materials.json')).json();
  const materials = {};
  for (const [name, def] of Object.entries(manifest)) {
    const repeat = def.repeat ?? [1, 1];
    materials[name] = new THREE.MeshStandardMaterial({
      name,
      map: loadTexture(def.albedo, repeat, renderer),
      roughnessMap: loadTexture(def.roughness, repeat, renderer),
      roughness: def.roughnessScale ?? 1,
      metalness: 0,
    });
  }
  materials.iron = new THREE.MeshStandardMaterial({
    name: 'iron',
    color: 0x3a3a3f,
    roughness: 0.45,
    metalness: 1,
  });
  return materials;
}
EOF
cat > src/level.js <<'EOF'
import * as THREE from 'three';

export const CELL = 2;
const WALL_HEIGHT = 3.5;

const MAP = [
  '####################',
  '#T.....#.....#....T#',
  '#..P...#..P..#.....#',
  '#......D.....D..P..#',
  '#..P...#..P..#.....#',
  '#......#.....#.....#',
  '###D#######D########',
  '#.....#.....T......#',
  '#T.P..#..P....P...T#',
  '#.....D............#',
  '#..C..#..P....P..C.#',
  '#T....#............#',
  '####################',
];

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const wallBlock = new THREE.BoxGeometry(CELL, WALL_HEIGHT, CELL);
const floorTile = new THREE.PlaneGeometry(CELL, CELL).rotateX(-Math.PI / 2);
const pillar = new THREE.CylinderGeometry(0.35, 0.45, WALL_HEIGHT, 16);
const doorSlab = new THREE.BoxGeometry(CELL * 0.9, WALL_HEIGHT * 0.8, 0.2);
const doorBand = new THREE.BoxGeometry(CELL * 0.92, 0.12, 0.24);
const chestBody = new THREE.BoxGeometry(1.0, 0.6, 0.6);
const chestLid = new THREE.CylinderGeometry(0.3, 0.3, 1.0, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
const sconce = new THREE.CylinderGeometry(0.05, 0.08, 0.4, 8);
const flame = new THREE.SphereGeometry(0.12, 12, 8);
const flameMaterial = new THREE.MeshBasicMaterial({ color: 0xffb347 });

const at = (col, row) => MAP[row]?.[col] ?? '#';
const isOpen = (ch) => ch !== '#';

function place(scene, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

export function buildLevel(scene, materials) {
  const rows = MAP.length;
  const cols = MAP[0].length;
  const originX = -(cols * CELL) / 2;
  const originZ = -(rows * CELL) / 2;
  const torches = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = at(c, r);
      const x = originX + c * CELL + CELL / 2;
      const z = originZ + r * CELL + CELL / 2;

      if (ch === '#') {
        const exposed = SIDES.some(([dc, dr]) => isOpen(at(c + dc, r + dr)));
        if (exposed) place(scene, wallBlock, materials.brick_wall, x, WALL_HEIGHT / 2, z);
        continue;
      }

      place(scene, floorTile, materials.stone_floor, x, 0, z);

      if (ch === 'P') place(scene, pillar, materials.stone_floor, x, WALL_HEIGHT / 2, z);

      if (ch === 'D') {
        const turn = at(c - 1, r) === '#' ? 0 : Math.PI / 2;
        const door = place(scene, doorSlab, materials.wood_door, x, WALL_HEIGHT * 0.4, z);
        door.rotation.y = turn;
        for (const y of [0.6, 2.2]) place(scene, doorBand, materials.iron, x, y, z).rotation.y = turn;
      }

      if (ch === 'C') {
        place(scene, chestBody, materials.wood_door, x, 0.3, z);
        place(scene, chestLid, materials.iron, x, 0.6, z);
      }

      if (ch === 'T') {
        const [dx, dz] = SIDES.find(([dc, dr]) => at(c + dc, r + dr) === '#');
        const tx = x + dx * CELL * 0.4;
        const tz = z + dz * CELL * 0.4;
        place(scene, sconce, materials.iron, tx, 2.1, tz);
        const fire = new THREE.Mesh(flame, flameMaterial);
        fire.position.set(tx, 2.4, tz);
        scene.add(fire);
        torches.push(new THREE.Vector3(tx - dx * 0.15, 2.5, tz - dz * 0.15));
      }
    }
  }

  return {
    torches,
    center: new THREE.Vector3(0, 0, 0),
    size: new THREE.Vector2(cols * CELL, rows * CELL),
  };
}
EOF
cat > src/lights.js <<'EOF'
import * as THREE from 'three';

const TORCH_COLOR = 0xff9a3c;
const TORCH_INTENSITY = 60;
const TORCH_RANGE = 14;

export function addLights(scene, torchPositions) {
  scene.add(new THREE.AmbientLight(0x4a4a5a, 0.8));

  return torchPositions.map((position, i) => {
    const light = new THREE.PointLight(TORCH_COLOR, TORCH_INTENSITY, TORCH_RANGE, 2);
    light.position.copy(position);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.002;
    scene.add(light);
    return { light, phase: i * 1.7 };
  });
}

export function updateLights(torches, time) {
  for (const torch of torches) {
    const flicker = 0.85
      + 0.1 * Math.sin(time * 9 + torch.phase)
      + 0.05 * Math.sin(time * 23 + torch.phase * 2);
    torch.light.intensity = TORCH_INTENSITY * flicker;
  }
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
      const { calls, triangles } = renderer.info.render;
      el.textContent = `${Math.round(frames / elapsed)} fps\n${calls} draw calls\n${triangles} triangles`;
      frames = 0;
      elapsed = 0;
    },
  };
}
EOF
cat > src/main.js <<'EOF'
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderer, handleResize } from './renderer.js';
import { loadMaterials } from './materials.js';
import { buildLevel } from './level.js';
import { addLights, updateLights } from './lights.js';
import { createHud } from './hud.js';

const renderer = createRenderer();
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050407);
scene.fog = new THREE.Fog(0x050407, 18, 45);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.45;

const materials = await loadMaterials(renderer);
const level = buildLevel(scene, materials);
camera.position.set(8, 18, 20);
controls.target.copy(level.center);

const torches = addLights(scene, level.torches);
const hud = createHud(renderer);
handleResize(renderer, camera);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  updateLights(torches, clock.elapsedTime);
  controls.update();
  renderer.render(scene, camera);
  hud.update(dt);
});
EOF
png() { printf '%s' "$2" | base64 -d > "assets/textures/$1.png"; }
png stone_floor_albedo 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABaklEQVR42j3SB24DMQxEUR0y1YkTd3vXvdf0HDzPGCCAoKUo8nNIbdnPu7+XxWHRe9tWk97Dsmoel/358Om0Goy79+vxK2PUupkNGj/n+ddxWqr27Xba5nLxfZrJie16M2mJs+rOHYrdKtP+I54cRQQpaHexGD0LUmRVv6jzeZg4Xiv4oFoSzush9vuutrN3s47lqDIK5SjFBxWAkstmhG1XUzPAbCBxiSGvOKgLyQUmLtoYIuAY0gRQ8bEfFzAVCaVBl44QIuB5GHZgLFx70W6mIS0DdQRmJ8G4xTBIuE4p8xHHlcGLkGPcbEvfUSuMvOLDJYFuYtg8eSlpAbMN1I5SfHh1kxbZ7jJZHkcg7WoSnoRCAGWeT5AL10Izcnog5ad43reoTgaLy4VSNMghjDO92WVmL0aBITp/W14X29ACks9OKfSSdokhDJ5Q2uh0x////BnRdayaRsLIfyaIAZyVfxnOxKhYVs0/oZdFdIj5UHYAAAAASUVORK5CYII='
png stone_floor_rough 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABXElEQVR42j3S6bKCMBQD4L7/I6m4wLgBAir4PPeDzNz+6KSnSU66lGVZDofD/X6fpqltW7hpGvh8Ptd1PY5jVVXw6XT6fD632608n09s1YDgKHe7nSI99u/3I1Ys9jCu1+vj8QBUgff7DfO7XC4qfd+T8eq6rtje7/cM/oE9eJ5nGWAVddT0LK/Xi5PQ8zaUuKJyHYZBZ91QaWBN1kjH49GMgc1PYiBiJBV6Cd2B5Xpoah65Dd1iwUx6WAS7LpOAV2GsCqF227AUAw8QlSsj+mEbhTrpdYiY/ff7NXNVT39LF7AeOtcKqTLWwRVxgtmbLR0jjyN/0TEdJMYgMxM4qA5IjKUVKaCwzHGTWADABm8Hw7OVD2JeOyzbSD4ljFyrJGZ16XNOLnDJG+e3EeTP2GCGpwiIl6MaJT+RIMdCFdJjUwLY+Rp5eOSiqQWeedpGv43cWB7bLpnk4zj+AWZ0Vj/BTC2jAAAAAElFTkSuQmCC'
png brick_wall_albedo 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABd0lEQVR42j3ShU5EUQwE0H4U7ousGyzu8BG4L+7wxZyXJiTNzb3tdGba9+JuaeZ1s/qx07hfnn1aWzgqD7xt1S5b4/1e6Xm9/LAyd9Ecc8p73i5Oh4LycWXwe799Vh9xeVyd14nlc7cJ5wT92mu5yMfvYVeWwlV74rQ2DO0JTVBJxnnTnWLk56BTKChLnVSHZImcN0YFVxo0y9OX4UpIhiY4aLo4iLoj9uTwZaOCkR8lnSLMJPW+XWcDzt0YyMwmNLinjjtA4INgkRxpBX4gKAulHIzadWcSINKiApxh2KOJm6A2SX5we6a9QAyRs9qVHvZyjNyjHlLorREg0KRpuqAQNJ1Myrtrg8arDVFQVIPQoOy0HwGkjIINeTBJroqhod28USrkWkyJ1VNSMGOzJoz8tMbQk3NDq3GsxyRKzBDJuYuhc6G5DeWkyHEZwyryBy2+AzI3ILrK6D2FTibt19D55zqBQw1TfmPS+YHE/x+eVYK4+r3SH5+6F4XsJYlwAAAAAElFTkSuQmCC'
png brick_wall_rough 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABZ0lEQVR42i3SW5aCQAwE0Ox/ISKgAoIP5KWubK5k+MhJJ1Wp6jRxuVyOx2Nd10VRLMtyu922bTudTsMwrOv6fr/Lsnw+n33fi4pxvV6/3+/hcHCGk0Pc7/fX64U5TVPXdSbK27ZFi8fjgYc2z7MzkZwkQldVJdKnRvxHMG8cx8/nYzZ7qnJS6vyoAOUsQ1UCWlbsH2PMIKCRgmMDoGkaDuWQIUsQbzhmJIGgCgT3eXUwgNDG6faPAW0VEZr18/nsCE1chIm8O3UNuYQH6LxJrsuWuGJSDOr2YC0Q0Mag6aFxAopmvBZBSwsHdnlwNoBLBE4g1N0Bk461ksUPmfF6dHK/XkAxX814OrlJFfWgzgYtONV8Fh8FUJEFy8jk92u4OLQSRfezAFGj3b+clf/B/5aI5tnBNVStIZ+MYyKc5A4w5cG9OylRhFDVo2MB+QuJ9BlOfrgZhdwDEQ0crhAwdVM8/65xHP8AlA8eYq0NTS0AAAAASUVORK5CYII='
png wood_door_albedo 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABfUlEQVR42i3S104eQQwF4HkSOoQWWuiihF5/eiCXoST0ToBAHp5vdZBGK9tziu3Z8nf729PWwJ/ZluuVLrFzNt/2fjD2tj/6uNl/NNVwt97jm/OyO1Qg/v8cd06+N73uDf/7MXKz2n213OngQKCR+D3T/LwzCFyAaJA/X/hyu/YVjpK7XxN1l0sdcPe1XnUq+JzL6Vyra8LH043IaHCOQJqGpWiQVCqCAZgSoJdJgIj5Pmz0gZJjqyIoWtQSjpwJhFR8OFl/sdjOhBAVFUiw4iLtatToOC4EnGk7zAF0qHNxyVjJ+ZIkky2xYihIM2CsikajLbdZXzRjUEUgBKrOmXw1Aw08IMIOaPrOusjnBTwI6WpLZshABPLeKlli3sfoKrpQQS7ZHdNMJsVE8FLQTODyv2RdFQE6r4PJTXvQQLQFVFnBGEAjJf+COzkTJe2yAlU0a34Kg6Xb6qUJa5FppjSJAA4NAVqKnLY/t+RLwzZc5N9mSwUoQZZ2X+v9AAy048i+MhsCAAAAAElFTkSuQmCC'
png wood_door_rough 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAABaElEQVR42j3S2bqCMAwE4D6+C26gICCrPuj5aTz2ol+bTGYmadO6rrfbbZ7ncRyLotjtdofDYZom18vlst/v+76HEXk8HlVVpc/nU9f18XiEvl6vcM/nE2hZFpW4Xq+XSNTY0/1+h36/3xASKNu2VSkyDMP5fO66zpkFxZCJkFNIuzdNQxMOmgGuxJECqNwUoFlCWZZlm5cyV0QEw5hiByzq0+l0ckHAKw7FFESwimAxBrK4UWgjqcNh7/OCZhc3VvXoWNADWZVgSQ4rEBHEOGKnHi05YKGgeGsaPSgDQnLIgJiJyQjqRzwGg3qbEq14F2psyBGp88KtwCTUUMCVoEGFmFYGJKKZQFBwddZ9DCMJgWJ1EJJjMh7L28e4fmOQ2qZU/C89eSy60ToFxAoIakAWUWJGLtqNp5GA4ER6zAu9azj8vsOQl/5+H7bMC53d0MDsvCXEa17xK2OIgrwx5mrHrT2Rruv+AN6UwrIIDMvXAAAAAElFTkSuQmCC'
png stone_floor_normal 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAB50lEQVR42hWSRxLEIBDE/GCHdc4R54ztX+oTCxeKAzV0S2OYO1vDd3K/7C5uj1zJHbaTpGe3sATfQDCTCh4bY/7h7rQ3nknfccSkDUeFmVAcPClVSPzQNMw7l8BwQ/yT+CAo+SLKEfukcTALPUINlgNugJPgZngXhn2QZ7gfYsSvESWzYIw5EpKJOednk0VsM8nA8MOIApqEs6cPKdSji/tkafEFVsX1IlSkluFAPswfhip32KwDMqdKuErOlqgldPALkpDqYIopZzKVNsaobx6X6eQZ+TbGl9dm6nVj8eFbLDX3QFLRCeSMIUOmkbhAfnwpy4bT6kt/k5c6iTVpVlPDOTJ0qrTJb8UrCDrEzTwxRhTKzE050e7UFcuD3eF3OBNGmJOcpA+HR14hOuKNqaMoET3lwnHxehpRWvKrMc6X9mFwqZUQh+Hhnmk6Lf6OuENykyFg8vhW1HRDff36OsznI3cOVdHDPLX+0tbW9olPBQ7xaoIAQxFQI1tfwxE1rqS0uHuyVJ9Oo0ElAcXC1eIpcbUClxNluoASN9YkJfLV+7MXOB5rrZdCOLwF84mhTD0//Bzrxb+QPdvA4bM9RClrxprQLrgF10KrKCnAjtBZzQ+rx7S1nSvkmil37JRQIlak5JsYJH/1ge0tVYFIPQAAAABJRU5ErkJggg=='
png brick_wall_normal 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAB6klEQVR42h2SV5KFMBADOTBg4JFNBpMz3LIvsWb/plwleTRq40zpa6oTJUlbAgdpMfVYG+XMJvF2pCKJqDuiBcN/qQNOkylGnLQLlUU5cRwI+3uXCW/CUrNYqA4j3Ng2rJT0Qsw8OWXGIRlNgotfQr1w5CQjVU3UYOgFrJvZZayIIvKAwsfysPR6LtdAeCKXb/BW/FT/kGLPRCmrS7Igf7w5pvYeUROPQ1uRNZw+xcm5YrSSOOb1qEzUTGvyrDT35xcLqoJwQBycI3LkiTA8H7tgskj1NV68gOOiLjhq7p2wx+5o/+2lzjZh3PqgLXbMY9EkXCfjwuCzVuw+Q/ppZn2YgWKgfDD2jChk7Chz9PymdDPOTanYO44fw8SQMDvYLa3CiBfi5MsUaKcX12aS35wruouz57JxK+zq+7naMCLBa9O0vAtFgth5dQMNKuXaKGLCkfliFZiaCQtDZaw7gfUJ/I4559F5MipJEyBibt1xiCsxFZtGIze5YgZ9uJvcou+YIo6MWCcRiJXBJtKAXAwPR6EFA8tJkDLNhA675idhNylfYq0XTCZOgRqIFFI3bbZcGo2QfsYzqSviDP/hnakTVI7IWdIvd599SxqbQ9zQ/whWEkGr+fuxS5SGSpftk/UcG5X7geiV/AGYH+uPs8Y94QAAAABJRU5ErkJggg=='
png wood_door_normal 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAB6ElEQVR42h2SV5KEMAxEObBNjkPGRA8M8ZbvEmv2U1Xd1XotWc+Mp+kaupz25DMTDAQXQ4CIKWyCD5+MxSa/yR+sOCI2BomtSQNuSVFSP9wBm2QO0CN9Q5wgXYTCGnMOTeBz2owTXso1UrgsHUeLE3IqcodU4s6sP5Mg8R2SnaJD7xyCpOVZODr2mb7iJ+gvqpqkJpBYmxkGZptwoFV4LVFBoVkbxIRY8S6ulTnk273hlruR/l7PNyDpWFbumXjhu/BsnAGfjeaLXhgV6Y7lxMiOu6byOAVDwfXDPqhu/ILnpBn5uNj+6zkHLKPoKsadzqWIEII0pizRJVNJ5dA4+A27JBZ4Blr0lCeZja/Zr7fNsOeOkJqjJF9RNlqSKEaXzcMqVy6PzqAbkeJnc1UMGVvGGNBGuBO7y9WiW0oDnbYU81t2Klgjhoe6ZDhYEvaBcMX/b0X6fEuWDCtQZJpPT94TSsITMb+g6xffhNg05hqa2EeYDiOsM+Oq6dXLME8M1dvdaDoxiAFlR/F7eRqP7YsyK/lG5KMkSmFLnJ7nwv1xp+QXjod7sE8c3tv7aC5t3sOOONf3eeYINWAvr1mlzCbnRkcUFfHF/CAPrNDHy6hXJrNrTv1hNWqBs5HEhBNLg7+/RzRsy8gfmsfqi4XSdtYAAAAASUVORK5CYII='
