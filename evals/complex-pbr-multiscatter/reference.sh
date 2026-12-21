set -e
# Run in a freshly scaffolded workspace.
cat > src/color/srgb.js <<'EOF'
import { clamp01 } from '../math.js';

export const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

export function hexToLinear(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((c) => toLinear(c / 255));
}

export function toDisplay(channel) {
  const c = clamp01(channel);
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

export const toByte = (channel) => Math.round(toDisplay(channel) * 255);
EOF
cat > src/textures/texture.js <<'EOF'
import { toLinear } from '../color/srgb.js';
import { lerp } from '../math.js';

export function createTexture({ width, height, data }) {
  if (data.length !== width * height * 3) throw new Error('texture data does not match its size');
  return { width, height, data: Uint8Array.from(data) };
}

const RAW = Float64Array.from({ length: 256 }, (_, byte) => byte / 255);
const PAINTED = RAW.map(toLinear);

function sample(texture, [u, v], decode) {
  const texel = (x, y) => {
    const cx = Math.min(texture.width - 1, Math.max(0, x));
    const cy = Math.min(texture.height - 1, Math.max(0, y));
    const i = (cy * texture.width + cx) * 3;
    return [decode[texture.data[i]], decode[texture.data[i + 1]], decode[texture.data[i + 2]]];
  };
  const x = u * texture.width - 0.5;
  const y = v * texture.height - 0.5;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const a = texel(x0, y0);
  const b = texel(x0 + 1, y0);
  const c = texel(x0, y0 + 1);
  const d = texel(x0 + 1, y0 + 1);
  return [0, 1, 2].map((i) => lerp(lerp(a[i], b[i], x - x0), lerp(c[i], d[i], x - x0), y - y0));
}

// Texels are decoded before filtering, as a GPU does for an sRGB format.
export const sampleColor = (texture, uv) => sample(texture, uv, PAINTED);
export const sampleData = (texture, uv) => sample(texture, uv, RAW);
EOF
cat > src/materials/resolve.js <<'EOF'
import { hexToLinear } from '../color/srgb.js';
import { lerp } from '../math.js';
import { sampleColor, sampleData } from '../textures/texture.js';

const MIN_ROUGHNESS = 0.045;

export function resolveMaterial(material, uv) {
  const [base, cover] = material.layers;
  let albedo = sampleColor(base.albedo, uv);
  let [roughness, metallic] = sampleData(base.surface, uv);

  if (cover) {
    const amount = material.mask ? sampleData(material.mask, uv)[0] : 0;
    const coverAlbedo = sampleColor(cover.albedo, uv);
    const coverSurface = sampleData(cover.surface, uv);
    albedo = albedo.map((channel, i) => lerp(channel, coverAlbedo[i], amount));
    roughness = lerp(roughness, coverSurface[0], amount);
    metallic = lerp(metallic, coverSurface[1], amount);
  }

  const tint = hexToLinear(material.tint ?? '#ffffff');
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

// Height-correlated Smith for GGX, already divided by 4 * nv * nl.
export function visibility(alpha, nv, nl) {
  const a2 = alpha * alpha;
  const fromView = nl * Math.sqrt(a2 + (1 - a2) * nv * nv);
  const fromLight = nv * Math.sqrt(a2 + (1 - a2) * nl * nl);
  return 0.5 / (fromView + fromLight);
}

export const schlickWeight = (cosine) => (1 - cosine) ** 5;

export const specularF0 = (baseColor, metallic) => baseColor.map((c) => 0.04 + (c - 0.04) * metallic);
EOF
cat > src/shading/energyTable.js <<'EOF'
import { clamp01, lerp } from '../math.js';
import { schlickWeight, visibility } from './microfacet.js';

const SIZE = 32;
const SAMPLES = 512;

// Share of light one bounce reflects towards nv, split so that f0 * scale + bias
// applies Schlick Fresnel. Uses the same visibility term as the direct lighting.
function integrate(roughness, nv) {
  const alpha = roughness * roughness;
  const vx = Math.sqrt(1 - nv * nv);
  let scale = 0;
  let bias = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const phi = 2 * Math.PI * (((i + 0.5) * 0.6180339887498949) % 1);
    const y = (i + 0.5) / SAMPLES;
    const nh = Math.sqrt((1 - y) / (1 + (alpha * alpha - 1) * y));
    const vh = vx * Math.sqrt(1 - nh * nh) * Math.cos(phi) + nv * nh;
    const nl = 2 * vh * nh - nv;
    if (nl <= 0 || vh <= 0) continue;
    const share = (4 * visibility(alpha, nv, nl) * nl * vh) / nh;
    const weight = schlickWeight(vh);
    scale += (1 - weight) * share;
    bias += weight * share;
  }
  const excess = Math.max(1, (scale + bias) / SAMPLES);
  return [scale / SAMPLES / excess, bias / SAMPLES / excess];
}

const at = (index, smallest) => Math.max(smallest, index / (SIZE - 1));
const table = Array.from({ length: SIZE }, (_, row) =>
  Array.from({ length: SIZE }, (_, column) => integrate(at(row, 0.045), at(column, 0.005))),
);

const AVERAGE_STEPS = 256;
const averages = table.map((row) => {
  let sum = 0;
  for (let i = 0; i < AVERAGE_STEPS; i++) {
    const mu = (i + 0.5) / AVERAGE_STEPS;
    const x = mu * (SIZE - 1);
    const x0 = Math.min(SIZE - 2, Math.floor(x));
    sum += (2 * mu * lerp(row[x0][0] + row[x0][1], row[x0 + 1][0] + row[x0 + 1][1], x - x0)) / AVERAGE_STEPS;
  }
  return sum;
});

export function singleBounce(roughness, nv) {
  const y = clamp01(roughness) * (SIZE - 1);
  const x = clamp01(nv) * (SIZE - 1);
  const y0 = Math.min(SIZE - 2, Math.floor(y));
  const x0 = Math.min(SIZE - 2, Math.floor(x));
  return [0, 1].map((i) =>
    lerp(
      lerp(table[y0][x0][i], table[y0][x0 + 1][i], x - x0),
      lerp(table[y0 + 1][x0][i], table[y0 + 1][x0 + 1][i], x - x0),
      y - y0,
    ),
  );
}

export function reflectedShare(roughness, nv) {
  const [scale, bias] = singleBounce(roughness, nv);
  return Math.min(1, scale + bias);
}

export function averageShare(roughness) {
  const y = clamp01(roughness) * (SIZE - 1);
  const y0 = Math.min(SIZE - 2, Math.floor(y));
  return lerp(averages[y0], averages[y0 + 1], y - y0);
}

// Color of the light that leaves after more than one bounce (Kulla and Conty 2017,
// with the squared average Fresnel from the corrected version).
export function laterBounceTint(f0, average) {
  const fresnel = f0 + (1 - f0) / 21;
  return (fresnel * fresnel * average) / (1 - fresnel * (1 - average));
}
EOF
rm src/shading/environmentTable.js
cat > src/shading/brdf.js <<'EOF'
import { add, clamp01, dot, normalize } from '../math.js';
import { averageShare, laterBounceTint, reflectedShare, singleBounce } from './energyTable.js';
import { distribution, schlickWeight, specularF0, visibility } from './microfacet.js';

export function evaluateBrdf({ baseColor, metallic, roughness, n, v, l }) {
  const nl = Math.min(1, dot(n, l));
  const nv = Math.min(1, dot(n, v));
  if (nl <= 0 || nv <= 0) return [0, 0, 0];

  const h = normalize(add(v, l));
  const nh = clamp01(dot(n, h));
  const weight = schlickWeight(clamp01(dot(v, h)));
  const alpha = roughness * roughness;
  const specular = distribution(alpha, nh) * visibility(alpha, nv, nl);

  const [scale, bias] = singleBounce(roughness, nv);
  const average = averageShare(roughness);
  const missing =
    ((1 - reflectedShare(roughness, nv)) * (1 - reflectedShare(roughness, nl))) /
    (Math.PI * Math.max(1e-4, 1 - average));

  return specularF0(baseColor, metallic).map((f0, i) => {
    const fresnel = f0 + (1 - f0) * weight;
    const later = laterBounceTint(f0, average);
    // Paint under the coat only gets what the coat did not reflect.
    const under = 1 - (f0 * scale + bias) - later * (1 - scale - bias);
    const diffuse = (baseColor[i] * (1 - metallic) * under) / Math.PI;
    return diffuse + specular * fresnel + missing * later;
  });
}
EOF
cat > src/shading/environment.js <<'EOF'
import { clamp01, dot } from '../math.js';
import { averageShare, laterBounceTint, singleBounce } from './energyTable.js';
import { specularF0 } from './microfacet.js';

export function shadeEnvironment({ baseColor, metallic, roughness, n, v, ambient }) {
  const [scale, bias] = singleBounce(roughness, clamp01(dot(n, v)));
  const average = averageShare(roughness);
  return specularF0(baseColor, metallic).map((f0, i) => {
    const specular = f0 * scale + bias + (1 - scale - bias) * laterBounceTint(f0, average);
    const diffuse = baseColor[i] * (1 - metallic) * (1 - specular);
    return (diffuse + specular) * ambient[i];
  });
}
EOF
node --input-type=module <<'EOF'
import fs from 'node:fs';
const file = 'src/render/props.js';
const text = fs.readFileSync(file, 'utf8');
const start = text.indexOf('      const visible = props');
const end = text.indexOf('      return { draws };');
if (start < 0 || end < 0) throw new Error('props.js changed');
fs.writeFileSync(file, `${text.slice(0, start)}      const batches = new Map();
      for (const prop of props) {
        if (!isVisible(prop, camera)) continue;
        const lod = pickLod(prop.id, length(sub(prop.position, camera.position)));
        const frontFace = prop.mirrored ? 'cw' : 'ccw';
        const key = \`\${prop.mesh}/\${lod}/\${frontFace}\`;
        let batch = batches.get(key);
        if (!batch) batches.set(key, (batch = { mesh: prop.mesh, lod, frontFace, instances: [] }));
        batch.instances.push({
          id: prop.id,
          matrix: worldMatrix(prop),
          tint: prop.tint,
          roughness: prop.roughness,
        });
      }
      const draws = [...batches.values()];
${text.slice(end)}`);
EOF
