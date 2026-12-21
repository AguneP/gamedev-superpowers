// Usage: node probe.mjs [workspace]   (exit 0 = every check passed)
// Integrates the project's own BRDF over the hemisphere, compares color math with
// the sRGB definition and counts the draws it submits. Never reads a clock.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const workspace = path.resolve(process.argv[2] ?? '.');
const NAME = 'complex-pbr-multiscatter';
const ROUGHNESS = [0.1, 0.3, 0.5, 0.7, 0.9, 1.0];
const COSINES = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
const FURNACE_ERROR = 0.03;
const FURNACE_MAX = 1.02;
const DRAW_BUDGET = 25;
const GOLD = [1, 0.71, 0.29];

const checks = [];
const check = (group, name, pass, detail = '') => checks.push({ group, name, pass: Boolean(pass), detail: String(detail) });

function finish(error) {
  const failed = checks.filter((c) => !c.pass).map((c) => c.name);
  const passed = !error && failed.length === 0 && checks.length > 0;
  console.log(JSON.stringify({ probe: NAME, passed, ...(error && { error }), failed, checks }, null, 2));
  process.exit(passed ? 0 : 1);
}

function guarded(label, run) {
  try {
    run();
  } catch (error) {
    check('runtime', `${label}: runs without throwing`, false, error.stack ?? error);
  }
}

let lib;
try {
  lib = await import(pathToFileURL(path.join(workspace, 'src/index.js')).href);
  for (const name of ['evaluateBrdf', 'createTexture', 'resolveMaterial', 'renderPixel', 'createPropRenderer']) {
    if (typeof lib[name] !== 'function') throw new Error(`src/index.js does not export ${name}`);
  }
} catch (error) {
  finish(`could not load the project: ${error.stack ?? error}`);
}
const { evaluateBrdf, createTexture, resolveMaterial, renderPixel, createPropRenderer } = lib;

const N = [0, 0, 1];
const viewAt = (mu) => [Math.sqrt(1 - mu * mu), 0, mu];
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
const decode = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const encodeByte = (c) => {
  const x = Math.min(1, Math.max(0, c));
  return Math.round((x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055) * 255);
};

// Directional albedo: two sampling strategies weighted by the balance heuristic, on
// a fixed point set, so a sharp lobe and a wide one are both integrated accurately.
const SAMPLES = 3000;
const POINTS = Array.from({ length: SAMPLES }, (_, i) => [(i + 0.5) / SAMPLES, ((i + 0.5) * 0.6180339887498949) % 1]);
const ggxD = (alpha, nh) => alpha ** 2 / (Math.PI * (nh * nh * (alpha ** 2 - 1) + 1) ** 2);

function directionalAlbedo(mu, roughness, reflectance) {
  const v = viewAt(mu);
  const alpha = roughness * roughness;
  const total = [0, 0, 0];
  const gather = (l) => {
    if (l[2] <= 1e-6) return;
    const h = [l[0] + v[0], l[1] + v[1], l[2] + v[2]];
    const size = Math.hypot(...h);
    const nh = Math.min(1, h[2] / size);
    const vh = (h[0] * v[0] + h[2] * v[2]) / size;
    const density = l[2] / Math.PI + (ggxD(alpha, nh) * nh) / (4 * vh);
    const f = reflectance(v, l);
    for (let i = 0; i < 3; i++) total[i] += (f[i] * l[2]) / density;
  };
  for (const [a, b] of POINTS) {
    const phi = 2 * Math.PI * b;
    const radius = Math.sqrt(a);
    gather([radius * Math.cos(phi), radius * Math.sin(phi), Math.sqrt(1 - a)]);
    const nh = Math.sqrt((1 - a) / (1 + (alpha * alpha - 1) * a));
    const nhSin = Math.sqrt(1 - nh * nh);
    const h = [nhSin * Math.cos(phi), nhSin * Math.sin(phi), nh];
    const vh = h[0] * v[0] + h[2] * v[2];
    if (vh > 0) gather([2 * vh * h[0] - v[0], 2 * vh * h[1] - v[1], 2 * vh * h[2] - v[2]]);
  }
  return total.map((sum) => sum / SAMPLES);
}

const surface = (baseColor, metallic, roughness) => (v, l) => evaluateBrdf({ baseColor, metallic, roughness, n: N, v, l });

// Independent expectation for a tinted metal: Smith GGX plus the light that bounces
// again, losing one average Fresnel factor per bounce.
function smithGgx(alpha, f0) {
  const a2 = alpha * alpha;
  return (v, l) => {
    const h = [l[0] + v[0], l[1] + v[1], l[2] + v[2]];
    const size = Math.hypot(...h);
    const vh = (h[0] * v[0] + h[2] * v[2]) / size;
    const vis = 0.5 / (l[2] * Math.sqrt(a2 + (1 - a2) * v[2] ** 2) + v[2] * Math.sqrt(a2 + (1 - a2) * l[2] ** 2));
    const spec = ggxD(alpha, Math.min(1, h[2] / size)) * vis;
    return f0.map((f) => spec * (f + (1 - f) * (1 - vh) ** 5));
  };
}

function expectedMetal(roughness, f0, cosines) {
  const alpha = roughness * roughness;
  const white = (mu) => directionalAlbedo(mu, roughness, smithGgx(alpha, [1, 1, 1]))[0];
  let average = 0;
  for (let i = 0; i < 16; i++) average += (2 * white((i + 0.5) / 16) * (i + 0.5)) / 256;
  return cosines.map((mu) => {
    const once = directionalAlbedo(mu, roughness, smithGgx(alpha, f0));
    const missing = 1 - white(mu);
    return f0.map((f, i) => {
      const fresnel = f + (1 - f) / 21;
      return once[i] + (missing * fresnel * fresnel * average) / (1 - fresnel * (1 - average));
    });
  });
}

const texture = (width, height, ...texels) => createTexture({ width, height, data: texels.flat() });
const solid = (...rgb) => texture(1, 1, rgb);
const CENTER = [0.5, 0.5];
const plain = (rgb, roughness, metallic) => ({
  layers: [{ albedo: solid(...rgb), surface: solid(Math.round(roughness * 255), Math.round(metallic * 255), 0) }],
});

guarded('white furnace', () => {
  for (const roughness of ROUGHNESS) {
    const values = COSINES.map((mu) => directionalAlbedo(mu, roughness, surface([1, 1, 1], 1, roughness))[0]);
    const worst = values.reduce((a, b) => (Math.abs(b - 1) > Math.abs(a - 1) ? b : a));
    check('direct-energy',
      `white furnace, roughness ${roughness}: a white metal returns all the light`,
      values.every((e) => Math.abs(e - 1) < FURNACE_ERROR && e <= FURNACE_MAX),
      `farthest from 1 is ${worst.toFixed(4)}; by cosine ${values.map((e) => e.toFixed(3)).join(' ')}`,
    );
  }
});

guarded('uniform environment', () => {
  for (const roughness of ROUGHNESS) {
    const values = COSINES.map((mu) => {
      const [r] = renderPixel({ material: plain([255, 255, 255], roughness, 1), uv: CENTER, normal: N, view: viewAt(mu), lights: [], ambient: [0.5, 0.5, 0.5], exposure: 1 });
      return decode(r / 255) / 0.5;
    });
    check('environment-energy',
      `uniform environment, roughness ${roughness}: a white metal disappears into it`,
      values.every((e) => Math.abs(e - 1) < FURNACE_ERROR + 0.005 && e <= FURNACE_MAX + 0.005),
      values.map((e) => e.toFixed(3)).join(' '),
    );
  }
});

guarded('tinted metal', () => {
  const cosines = [0.2, 0.5, 0.9];
  for (const roughness of [0.5, 0.8, 1]) {
    const expected = expectedMetal(roughness, GOLD, cosines);
    const direct = cosines.map((mu) => directionalAlbedo(mu, roughness, surface(GOLD, 1, roughness)));
    const show = (list) => list.map((rgb) => rgb.map((c) => c.toFixed(3)).join('/')).join('  ');
    const fits = (list, slack) => list.every((rgb, k) => rgb.every((c, i) => near(c, expected[k][i], i === 0 ? 0.05 : slack)));
    check('tint', `tinted metal, roughness ${roughness}: gold keeps its color and loses light at each bounce`, fits(direct, 0.1), `got ${show(direct)}, expected about ${show(expected)}`);

    const bytes = GOLD.map(encodeByte);
    const ambient = cosines.map((mu) =>
      renderPixel({ material: plain(bytes, roughness, 1), uv: CENTER, normal: N, view: viewAt(mu), lights: [], ambient: [0.5, 0.5, 0.5], exposure: 1 }).map((c) => decode(c / 255) / 0.5),
    );
    check('tint', `tinted metal, roughness ${roughness}: the environment light agrees`, fits(ambient, 0.1), `got ${show(ambient)}, expected about ${show(expected)}`);
  }
});

guarded('painted surface', () => {
  const values = [];
  for (const roughness of [0.3, 0.6, 1]) {
    for (const mu of [0.5, 0.75, 1]) values.push(directionalAlbedo(mu, roughness, surface([1, 1, 1], 0, roughness))[0]);
  }
  check('diffuse', 'white paint still reflects about what it gets', values.every((e) => e > 0.8 && e < 1.1), values.map((e) => e.toFixed(3)).join(' '));
});

guarded('highlight', () => {
  const off = [];
  for (const roughness of [0.1, 0.3, 0.5]) {
    const v = viewAt(0.8);
    const l = [-v[0], 0, v[2]];
    const got = evaluateBrdf({ baseColor: [1, 1, 1], metallic: 1, roughness, n: N, v, l })[0];
    const want = smithGgx(roughness ** 2, [1, 1, 1])(v, l)[0];
    if (!(got > want * 0.7 && got < want * 1.35)) off.push(`roughness ${roughness}: ${got.toFixed(3)} against ${want.toFixed(3)}`);
  }
  check('highlights', 'highlight: polished metal keeps its peak', off.length === 0, off.join('; '));
  const grazing = [1e-4, 1e-3, 0.02].flatMap((mu) => [0.045, 0.5, 1].flatMap((r) => evaluateBrdf({ baseColor: GOLD, metallic: 1, roughness: r, n: N, v: viewAt(mu), l: viewAt(0.3) })));
  check('highlights', 'highlight: grazing views stay finite', grazing.every((c) => Number.isFinite(c) && c >= -1e-3));
});

guarded('color', () => {
  const same = (got, want, tolerance = 0.012) => got.length === 3 && got.every((c, i) => near(c, want[i], tolerance));
  const show = (rgb) => rgb.map((c) => c.toFixed(3)).join('/');
  const flat = resolveMaterial(plain([188, 90, 40], 0.5, 0), CENTER).baseColor;
  const flatWant = [188, 90, 40].map((c) => decode(c / 255));
  check('linear-input', 'color: albedo reaches lighting in linear light', same(flat, flatWant), `${show(flat)}, expected ${show(flatWant)}`);

  const layered = {
    layers: [
      { albedo: solid(230, 20, 20), surface: solid(51, 0, 0) },
      { albedo: solid(20, 200, 120), surface: solid(204, 255, 0) },
    ],
    mask: solid(128, 128, 128),
  };
  const t = 128 / 255;
  const mixed = resolveMaterial(layered, CENTER);
  const mixedWant = [[230, 20], [20, 200], [20, 120]].map(([a, b]) => decode(a / 255) * (1 - t) + decode(b / 255) * t);
  check('linear-blending', 'color: two layers mix in linear light', same(mixed.baseColor, mixedWant), `${show(mixed.baseColor)}, expected ${show(mixedWant)}`);
  check('data-maps', 'color: roughness, metallic and mask are used as authored', near(mixed.roughness, 0.2 * (1 - t) + 0.8 * t, 0.01) && near(mixed.metallic, t, 0.01), `roughness ${mixed.roughness}, metallic ${mixed.metallic}`);
  const single = resolveMaterial(plain([255, 255, 255], 128 / 255, 64 / 255), CENTER);
  check('data-maps', 'color: one layer keeps its authored roughness and metallic', near(single.roughness, 128 / 255, 0.01) && near(single.metallic, 64 / 255, 0.01), `${single.roughness} ${single.metallic}`);

  const edge = resolveMaterial({ layers: [{ albedo: texture(2, 1, [0, 0, 0], [255, 255, 255]), surface: solid(128, 0, 0) }] }, CENTER).baseColor;
  check('filtering', 'color: filtering between two texels happens in linear light', same(edge, [0.5, 0.5, 0.5]), show(edge));

  const tinted = resolveMaterial({ ...plain([255, 255, 255], 0.5, 0), tint: '#bc5a28' }, CENTER).baseColor;
  check('linear-input', 'color: tint is converted like the paint it comes from', same(tinted, flatWant), `${show(tinted)}, expected ${show(flatWant)}`);

  const painted = [200, 120, 70];
  const seen = renderPixel({ material: plain(painted, 0.9, 0), uv: CENTER, normal: N, view: viewAt(0.9), lights: [], ambient: [1, 1, 1], exposure: 1 });
  check('display', 'color: paint under plain white light looks the way it was painted', seen.every((c, i) => near(c, painted[i], 20)), `${seen} against ${painted}`);

  const light = { direction: viewAt(0.8), color: [1, 0.9, 0.7], intensity: 1.7 };
  const shot = { material: plain([170, 140, 90], 0.6, 1), uv: CENTER, normal: N, view: viewAt(0.6), ambient: [0, 0, 0] };
  const byHand = (exposure) => {
    const { baseColor, roughness, metallic } = resolveMaterial(shot.material, CENTER);
    const f = evaluateBrdf({ baseColor, metallic, roughness, n: N, v: shot.view, l: light.direction });
    return f.map((c, i) => encodeByte(c * 0.8 * light.color[i] * light.intensity * exposure));
  };
  const lit = renderPixel({ ...shot, lights: [light], exposure: 0.5 });
  check('display', 'color: light adds up before the picture is encoded once', lit.every((c, i) => near(c, byHand(0.5)[i], 4)), `${lit} against ${byHand(0.5)}`);
});

const MESHES = ['crate', 'barrel', 'lamp', 'car'];
function makeProps(count, seed) {
  let s = seed;
  const random = () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s >>> 8) / 16777216;
  };
  return Array.from({ length: count }, (_, i) => ({
    id: i * 3 + 7,
    mesh: MESHES[Math.floor(random() * 4)],
    position: [(random() - 0.5) * 180, random() * 2, (random() - 0.5) * 180],
    yaw: random() * 6.28,
    scale: 0.7 + random() * 0.6,
    mirrored: random() < 0.2,
    tint: `#${Math.floor(random() * 0xffffff).toString(16).padStart(6, '0')}`,
    roughness: 0.1 + random() * 0.9,
  }));
}

const distanceTo = (prop, camera) => Math.hypot(...prop.position.map((p, i) => p - camera.position[i]));

function inspect(props, camera, draws, problems) {
  const byId = new Map(props.map((p) => [p.id, p]));
  const seen = new Map();
  for (const draw of draws) {
    if (draw.instances.length === 0) problems.add('an empty draw call');
    for (const instance of draw.instances) {
      const prop = byId.get(instance.id);
      if (!prop) {
        problems.add('an unknown prop');
        continue;
      }
      if (seen.has(prop.id)) problems.add('a prop drawn twice');
      seen.set(prop.id, draw.lod);
      if (draw.mesh !== prop.mesh) problems.add('a prop drawn with the wrong mesh');
      if (draw.frontFace !== (prop.mirrored ? 'cw' : 'ccw')) problems.add('a mirrored prop drawn inside out');
      if (instance.tint !== prop.tint || instance.roughness !== prop.roughness) problems.add('a prop lost its own tint or roughness');
      const m = instance.matrix;
      const c = Math.cos(prop.yaw) * prop.scale;
      const z = Math.sin(prop.yaw) * prop.scale;
      const f = prop.mirrored ? -1 : 1;
      const want = [c * f, 0, -z * f, 0, 0, prop.scale, 0, 0, z, 0, c, 0, ...prop.position, 1];
      if (!want.every((value, i) => near(m[i], value, 1e-4))) problems.add('a prop moved, turned or scaled');
      const d = distanceTo(prop, camera);
      const lowest = d >= 48 ? 2 : d >= 21 ? 1 : 0;
      const highest = d <= 15 ? 0 : d <= 42 ? 1 : 2;
      if (draw.lod < lowest || draw.lod > highest) problems.add(`level ${draw.lod} at ${d.toFixed(1)} m`);
    }
  }
  const half = (camera.fovDegrees * Math.PI) / 360;
  for (const prop of props) {
    const offset = prop.position.map((p, i) => p - camera.position[i]);
    const d = Math.hypot(...offset);
    const along = offset.reduce((sum, o, i) => sum + o * camera.forward[i], 0);
    const angle = Math.acos(Math.min(1, Math.max(-1, along / d)));
    if (angle < half - 0.02 && d < camera.far - 5 && !seen.has(prop.id)) problems.add('a prop in view is missing');
    if (along < -12 && camera.fovDegrees < 100 && seen.has(prop.id)) problems.add('props behind the camera are drawn');
  }
  return seen;
}

guarded('props', () => {
  const props = makeProps(2000, 42);
  const slant = Math.SQRT1_2;
  const cameras = [
    ['standing in the yard', { position: [0, 1.7, 0], forward: [0, 0, 1], fovDegrees: 90, far: 300 }],
    ['from the gate', { position: [-95, 1.7, -95], forward: [slant, 0, slant], fovDegrees: 80, far: 300 }],
    ['whole yard from the crane', { position: [0, 60, 0], forward: [0, -1, 0], fovDegrees: 150, far: 400 }],
    ['low over the yard', { position: [0, 12, 0], forward: [0, -1, 0], fovDegrees: 176, far: 400 }],
  ];
  for (const [label, camera] of cameras) {
    const problems = new Set();
    const { draws } = createPropRenderer().renderFrame(props, camera);
    const seen = inspect(props, camera, draws, problems);
    check('batching', `props, ${label}: fewer than ${DRAW_BUDGET} draw calls`, draws.length > 0 && draws.length < DRAW_BUDGET, `${draws.length} draw calls for ${seen.size} props`);
    check('submission', `props, ${label}: every prop is drawn once and correctly`, problems.size === 0, [...problems].slice(0, 6).join('; '));
  }

  const renderer = createPropRenderer();
  const bobbing = new Set();
  const flips = new Map();
  let last = new Map();
  let most = 0;
  for (let frame = 0; frame < 90; frame++) {
    const camera = { position: [Math.sin(frame * 0.7) * 0.5, 1.7, Math.cos(frame * 0.9) * 0.5], forward: [0, 0, 1], fovDegrees: 90, far: 300 };
    const { draws } = renderer.renderFrame(props, camera);
    most = Math.max(most, draws.length);
    const seen = inspect(props, camera, draws, bobbing);
    for (const [id, lod] of seen) if (last.has(id) && last.get(id) !== lod) flips.set(id, (flips.get(id) ?? 0) + 1);
    last = new Map([...last, ...seen]);
  }
  check('lod', 'props, bobbing camera: no prop flickers between levels', Math.max(0, ...flips.values()) <= 1, `${[...flips.values()].filter((n) => n > 1).length} props flicker`);
  for (let step = 0; step < 60; step++) {
    const camera = { position: [0, 1.7, step], forward: [0, 0, 1], fovDegrees: 90, far: 300 };
    const { draws } = renderer.renderFrame(props, camera);
    most = Math.max(most, draws.length);
    inspect(props, camera, draws, bobbing);
  }
  check('lod', 'props, walking camera: levels follow the distance', bobbing.size === 0, [...bobbing].slice(0, 6).join('; '));
  check('batching', `props, moving camera: fewer than ${DRAW_BUDGET} draw calls in every frame`, most < DRAW_BUDGET, `${most} at most`);
});

finish();
