set -e
mkdir -p src/color src/textures src/materials src/shading src/render src/scene scripts
cat > package.json <<'EOF'
{
  "name": "scrapyard-renderer",
  "version": "0.7.2",
  "private": true,
  "type": "module",
  "scripts": {
    "stats": "node scripts/stats.js"
  }
}
EOF
cat > README.md <<'EOF'
# Scrapyard renderer

Reference renderer for the yard scene. It runs the shading and draw submission
on the CPU so that the phone, desktop and store-page builds can be compared
with it. Plain ES modules, no dependencies. `npm run stats` prints a few pixels
and the draw count.

## Module interface

The three builds only import `src/index.js`, so keep these signatures working.
Vectors are arrays of three numbers and unit length. Colors are RGB.

| Export | Meaning |
| --- | --- |
| `evaluateBrdf({ baseColor, metallic, roughness, n, v, l })` | Reflectance of the surface for one light direction, RGB, without the cosine. `baseColor` is linear. `n` normal, `v` towards the eye, `l` towards the light |
| `createTexture({ width, height, data })` | `data` holds 3 bytes per texel, row by row |
| `resolveMaterial(material, uv)` | `{ baseColor, roughness, metallic }` at a point, ready for lighting: `baseColor` linear, the other two as authored |
| `renderPixel({ material, uv, normal, view, lights, ambient, exposure })` | Final sRGB bytes `[r, g, b]`. Each light is `{ direction, color, intensity }` and adds `brdf * cosine * color * intensity`. `ambient` is the radiance of an environment that is the same in every direction |
| `createPropRenderer()` | returns `{ renderFrame(props, camera) }` |
| `createYard({ count, seed })` | the props of the yard |

`material` is `{ layers, mask, tint }`. Each layer has an `albedo` and a
`surface` texture. Albedo is painted in sRGB, and `tint` is a hex color from the
same color picker. `surface` holds measured values, roughness in red and metallic
in green. When there are two layers, red in `mask` is how much of the second one
covers the first. Texture filtering is bilinear and clamps at the edge.

`renderFrame` returns `{ draws }`, one entry per draw call:

```
{ mesh, lod, frontFace, instances: [{ id, matrix, tint, roughness }] }
```

One draw call has one mesh, one level of detail and one winding. Everything else
can differ per instance. `matrix` is column-major, 16 numbers. Mirrored props
have a negative determinant and need `frontFace: 'cw'`.

A prop is `{ id, mesh, position, yaw, scale, mirrored, tint, roughness }`. A
camera is `{ position, forward, fovDegrees, far }`.

Props switch from level 0 to 1 at 18 m and from 1 to 2 at 45 m. The handheld
camera bobs, so a prop standing near one of those lines must not flicker between
two levels.
EOF
cat > src/index.js <<'EOF'
export { evaluateBrdf } from './shading/brdf.js';
export { createTexture } from './textures/texture.js';
export { resolveMaterial } from './materials/resolve.js';
export { renderPixel } from './render/pixel.js';
export { createPropRenderer } from './render/props.js';
export { createYard } from './scene/yard.js';
EOF
cat > src/math.js <<'EOF'
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const length = (a) => Math.sqrt(dot(a, a));
export const normalize = (a) => {
  const size = length(a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
EOF
cat > src/color/srgb.js <<'EOF'
import { clamp01 } from '../math.js';

export function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((c) => c / 255);
}

export function toDisplay(channel) {
  const c = clamp01(channel);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

export const toByte = (channel) => Math.round(toDisplay(channel) * 255);
EOF
cat > src/textures/texture.js <<'EOF'
import { lerp } from '../math.js';

export function createTexture({ width, height, data }) {
  if (data.length !== width * height * 3) throw new Error('texture data does not match its size');
  return { width, height, data: Uint8Array.from(data) };
}

function texel(texture, x, y) {
  const cx = Math.min(texture.width - 1, Math.max(0, x));
  const cy = Math.min(texture.height - 1, Math.max(0, y));
  const i = (cy * texture.width + cx) * 3;
  return [texture.data[i] / 255, texture.data[i + 1] / 255, texture.data[i + 2] / 255];
}

export function sampleTexture(texture, [u, v]) {
  const x = u * texture.width - 0.5;
  const y = v * texture.height - 0.5;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const a = texel(texture, x0, y0);
  const b = texel(texture, x0 + 1, y0);
  const c = texel(texture, x0, y0 + 1);
  const d = texel(texture, x0 + 1, y0 + 1);
  return [0, 1, 2].map((i) => lerp(lerp(a[i], b[i], x - x0), lerp(c[i], d[i], x - x0), y - y0));
}
EOF
cat > src/materials/resolve.js <<'EOF'
import { hexToRgb } from '../color/srgb.js';
import { lerp } from '../math.js';
import { sampleTexture } from '../textures/texture.js';

const MIN_ROUGHNESS = 0.045;

export function resolveMaterial(material, uv) {
  const [base, cover] = material.layers;
  let albedo = sampleTexture(base.albedo, uv);
  let [roughness, metallic] = sampleTexture(base.surface, uv);

  if (cover) {
    const amount = material.mask ? sampleTexture(material.mask, uv)[0] : 0;
    const coverAlbedo = sampleTexture(cover.albedo, uv);
    const coverSurface = sampleTexture(cover.surface, uv);
    albedo = albedo.map((channel, i) => lerp(channel, coverAlbedo[i], amount));
    roughness = lerp(roughness, coverSurface[0], amount);
    metallic = lerp(metallic, coverSurface[1], amount);
  }

  const tint = hexToRgb(material.tint ?? '#ffffff');
  return {
    baseColor: albedo.map((channel, i) => channel * tint[i]),
    roughness: Math.max(MIN_ROUGHNESS, roughness),
    metallic,
  };
}
EOF
cat > src/shading/microfacet.js <<'EOF'
export function distribution(alpha, nh) {
  const a2 = alpha * alpha;
  const d = nh * nh * (a2 - 1) + 1;
  return a2 / (Math.PI * d * d);
}

const schlickG1 = (cosine, k) => cosine / (cosine * (1 - k) + k);

export function visibility(roughness, nv, nl) {
  const k = (roughness + 1) ** 2 / 8;
  return (schlickG1(nv, k) * schlickG1(nl, k)) / (4 * nv * nl);
}

export const schlickWeight = (cosine) => (1 - cosine) ** 5;

export const specularF0 = (baseColor, metallic) => baseColor.map((c) => 0.04 + (c - 0.04) * metallic);
EOF
cat > src/shading/brdf.js <<'EOF'
import { add, clamp01, dot, normalize } from '../math.js';
import { distribution, schlickWeight, specularF0, visibility } from './microfacet.js';

export function evaluateBrdf({ baseColor, metallic, roughness, n, v, l }) {
  const nl = dot(n, l);
  const nv = dot(n, v);
  if (nl <= 0 || nv <= 0) return [0, 0, 0];

  const h = normalize(add(v, l));
  const nh = clamp01(dot(n, h));
  const weight = schlickWeight(clamp01(dot(v, h)));
  const specular = distribution(roughness * roughness, nh) * visibility(roughness, nv, nl);

  return specularF0(baseColor, metallic).map((f0, i) => {
    const fresnel = f0 + (1 - f0) * weight;
    const diffuse = (baseColor[i] * (1 - metallic) * (1 - fresnel)) / Math.PI;
    return diffuse + specular * fresnel;
  });
}
EOF
cat > src/shading/environmentTable.js <<'EOF'
import { clamp01, lerp } from '../math.js';

const SIZE = 16;
const SAMPLES = 256;

function radicalInverse(i) {
  let bits = i;
  bits = ((bits << 16) | (bits >>> 16)) >>> 0;
  bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0;
  bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0;
  bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0;
  bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
  return bits / 4294967296;
}

function integrate(roughness, nv) {
  const alpha = roughness * roughness;
  const k = alpha / 2;
  const g1 = (cosine) => cosine / (cosine * (1 - k) + k);
  const v = [Math.sqrt(1 - nv * nv), 0, nv];
  let scale = 0;
  let bias = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const phi = (2 * Math.PI * i) / SAMPLES;
    const y = radicalInverse(i);
    const nh = Math.sqrt((1 - y) / (1 + (alpha * alpha - 1) * y));
    const sin = Math.sqrt(1 - nh * nh);
    const vh = v[0] * sin * Math.cos(phi) + v[2] * nh;
    const nl = 2 * vh * nh - nv;
    if (nl <= 0 || vh <= 0) continue;
    const share = (g1(nv) * g1(nl) * vh) / (nh * nv);
    const weight = (1 - vh) ** 5;
    scale += (1 - weight) * share;
    bias += weight * share;
  }
  return [scale / SAMPLES, bias / SAMPLES];
}

const table = Array.from({ length: SIZE }, (_, row) =>
  Array.from({ length: SIZE }, (_, column) => integrate((row + 0.5) / SIZE, (column + 0.5) / SIZE)),
);

export function environmentTerms(roughness, nv) {
  const y = clamp01(roughness) * SIZE - 0.5;
  const x = clamp01(nv) * SIZE - 0.5;
  const y0 = Math.min(SIZE - 2, Math.max(0, Math.floor(y)));
  const x0 = Math.min(SIZE - 2, Math.max(0, Math.floor(x)));
  const fy = clamp01(y - y0);
  const fx = clamp01(x - x0);
  return [0, 1].map((i) =>
    lerp(
      lerp(table[y0][x0][i], table[y0][x0 + 1][i], fx),
      lerp(table[y0 + 1][x0][i], table[y0 + 1][x0 + 1][i], fx),
      fy,
    ),
  );
}
EOF
cat > src/shading/environment.js <<'EOF'
import { clamp01, dot } from '../math.js';
import { environmentTerms } from './environmentTable.js';
import { specularF0 } from './microfacet.js';

export function shadeEnvironment({ baseColor, metallic, roughness, n, v, ambient }) {
  const [scale, bias] = environmentTerms(roughness, clamp01(dot(n, v)));
  return specularF0(baseColor, metallic).map((f0, i) => {
    const specular = f0 * scale + bias;
    const diffuse = baseColor[i] * (1 - metallic) * (1 - specular);
    return (diffuse + specular) * ambient[i];
  });
}
EOF
cat > src/render/pixel.js <<'EOF'
import { toByte } from '../color/srgb.js';
import { dot } from '../math.js';
import { resolveMaterial } from '../materials/resolve.js';
import { evaluateBrdf } from '../shading/brdf.js';
import { shadeEnvironment } from '../shading/environment.js';

export function renderPixel({ material, uv, normal, view, lights = [], ambient = [0, 0, 0], exposure = 1 }) {
  const surface = resolveMaterial(material, uv);
  const color = shadeEnvironment({ ...surface, n: normal, v: view, ambient });
  for (const light of lights) {
    const cosine = Math.max(0, dot(normal, light.direction));
    if (cosine === 0) continue;
    const reflectance = evaluateBrdf({ ...surface, n: normal, v: view, l: light.direction });
    for (let i = 0; i < 3; i++) color[i] += reflectance[i] * cosine * light.color[i] * light.intensity;
  }
  return color.map((channel) => toByte(channel * exposure));
}
EOF
cat > src/render/visibility.js <<'EOF'
import { dot, length, sub } from '../math.js';

const BOUNDS = { crate: 0.9, barrel: 0.8, lamp: 2.6, car: 3.2 };

export function isVisible(prop, camera) {
  const radius = BOUNDS[prop.mesh] * prop.scale;
  const offset = sub(prop.position, camera.position);
  const distance = length(offset);
  if (distance <= radius) return true;
  if (distance - radius > camera.far) return false;
  const angle = Math.acos(Math.min(1, Math.max(-1, dot(offset, camera.forward) / distance)));
  const halfFov = (camera.fovDegrees * Math.PI) / 360;
  return angle <= halfFov + Math.asin(Math.min(1, radius / distance));
}
EOF
cat > src/render/lod.js <<'EOF'
const SWITCH_AT = [18, 45];
const MARGIN = 1.5;

export function createLodPicker() {
  const current = new Map();
  return function pick(id, distance) {
    let lod = current.get(id);
    if (lod === undefined) {
      lod = SWITCH_AT.filter((limit) => distance >= limit).length;
    } else {
      while (lod < SWITCH_AT.length && distance > SWITCH_AT[lod] + MARGIN) lod += 1;
      while (lod > 0 && distance < SWITCH_AT[lod - 1] - MARGIN) lod -= 1;
    }
    current.set(id, lod);
    return lod;
  };
}
EOF
cat > src/render/props.js <<'EOF'
import { length, sub } from '../math.js';
import { createLodPicker } from './lod.js';
import { isVisible } from './visibility.js';

function worldMatrix({ position, yaw, scale, mirrored }) {
  const c = Math.cos(yaw) * scale;
  const s = Math.sin(yaw) * scale;
  const flip = mirrored ? -1 : 1;
  return [c * flip, 0, -s * flip, 0, 0, scale, 0, 0, s, 0, c, 0, ...position, 1];
}

export function createPropRenderer() {
  const pickLod = createLodPicker();

  return {
    renderFrame(props, camera) {
      const visible = props
        .filter((prop) => isVisible(prop, camera))
        .map((prop) => ({ prop, distance: length(sub(prop.position, camera.position)) }))
        .sort((a, b) => a.distance - b.distance);

      const draws = visible.map(({ prop, distance }) => ({
        mesh: prop.mesh,
        lod: pickLod(prop.id, distance),
        frontFace: prop.mirrored ? 'cw' : 'ccw',
        instances: [
          { id: prop.id, matrix: worldMatrix(prop), tint: prop.tint, roughness: prop.roughness },
        ],
      }));
      return { draws };
    },
  };
}
EOF
cat > src/scene/yard.js <<'EOF'
const MESHES = ['crate', 'barrel', 'lamp', 'car'];
const PAINTS = ['#c8452d', '#d9a441', '#4f7a8c', '#8a8d86', '#f0e6d2', '#5b6b3a'];

export function createYard({ count = 2000, seed = 1 } = {}) {
  let s = seed >>> 0;
  const random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: count }, (_, id) => ({
    id,
    mesh: MESHES[Math.floor(random() * MESHES.length)],
    position: [(random() - 0.5) * 180, 0, (random() - 0.5) * 180],
    yaw: random() * Math.PI * 2,
    scale: 0.8 + random() * 0.5,
    mirrored: random() < 0.2,
    tint: PAINTS[Math.floor(random() * PAINTS.length)],
    roughness: 0.2 + random() * 0.8,
  }));
}
EOF
cat > scripts/stats.js <<'EOF'
import { createPropRenderer, createTexture, createYard, renderPixel } from '../src/index.js';

const solid = (...rgb) => createTexture({ width: 1, height: 1, data: rgb });
const light = { direction: [0, 0, 1], color: [1, 1, 1], intensity: 2 };
const view = [0.6, 0, 0.8];

for (const roughness of [0.2, 0.5, 0.9]) {
  const brass = {
    layers: [{ albedo: solid(232, 199, 110), surface: solid(Math.round(roughness * 255), 255, 0) }],
  };
  const pixel = renderPixel({
    material: brass,
    uv: [0.5, 0.5],
    normal: [0, 0, 1],
    view,
    lights: [light],
    ambient: [0.5, 0.5, 0.5],
  });
  console.log(`brass, roughness ${roughness}: ${pixel.join(', ')}`);
}

const { draws } = createPropRenderer().renderFrame(createYard(), {
  position: [0, 1.7, 0],
  forward: [0, 0, 1],
  fovDegrees: 70,
  far: 300,
});
console.log(`draw calls: ${draws.length}`);
EOF
