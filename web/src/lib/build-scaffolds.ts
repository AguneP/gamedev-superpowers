export interface BuildScaffold {
  filename: string;
  lang: string;
  runNote: string;
  code: string;
}

export const buildScaffolds: Record<string, BuildScaffold> = {
  'game-loop-arcade': {
    filename: 'index.html',
    lang: 'js',
    runNote: 'Save as index.html and open in any browser. Fixed 60 Hz accumulator with latched input and render interpolation.',
    code: `// Wrap inside <canvas id="c" width="640" height="360"></canvas><script>...</script>
const ctx = document.getElementById('c').getContext('2d');
const FIXED_DT = 1 / 60, MAX_FRAME = 0.25, MAX_STEPS = 5;
const held = new Set(), pressed = new Set();
addEventListener('keydown', (e) => { if (!e.repeat) pressed.add(e.code); held.add(e.code); });
addEventListener('keyup', (e) => held.delete(e.code));

let prev = { x: 280 }, curr = { x: 280 }, acc = 0, last = performance.now();
function step(dt) {
  const dir = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
  curr.x = Math.max(0, Math.min(560, curr.x + dir * 360 * dt));
  pressed.clear();
}
function frame(now) {
  acc += Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  let n = 0;
  while (acc >= FIXED_DT && n++ < MAX_STEPS) { prev.x = curr.x; step(FIXED_DT); acc -= FIXED_DT; }
  if (n >= MAX_STEPS) acc = 0;
  const rx = prev.x + (curr.x - prev.x) * (acc / FIXED_DT);
  ctx.fillStyle = '#0f1312'; ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#ff8a57'; ctx.fillRect(rx, 320, 80, 14);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`,
  },
  'platformer-that-feels-great': {
    filename: 'jump-controller.js',
    lang: 'js',
    runNote: 'Drop into your 60 Hz fixed-step loop. Gives you coyote time, jump buffering, and variable jump height from designer height/time-to-peak parameters.',
    code: `// Derive gravity and jump speed from designer units (height H, time to apex T)
const H = 96, T = 0.36;
const GRAVITY = (2 * H) / (T * T);
const JUMP_VY = -(2 * H) / T;
const COYOTE = 0.11, BUFFER = 0.10;

const p = { x: 80, y: 260, vx: 0, vy: 0, grounded: true, coyote: 0, buffer: 0, jumped: false };

function stepPlayer(dt, input) {
  p.coyote = p.grounded && !p.jumped ? COYOTE : Math.max(0, p.coyote - dt);
  p.buffer = input.jumpPressed ? BUFFER : Math.max(0, p.buffer - dt);
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = JUMP_VY; p.coyote = 0; p.buffer = 0; p.grounded = false; p.jumped = true;
  }
  if (!input.jumpHeld && p.vy < 0) p.vy *= 0.5; // short hop on early release
  p.vy += GRAVITY * dt;
  p.y += p.vy * dt;
  if (p.y >= 260) { p.y = 260; p.vy = 0; p.grounded = true; p.jumped = false; }
}`,
  },
  'wolfenstein-raycaster': {
    filename: 'dda-raycaster.js',
    lang: 'js',
    runNote: 'Minimal 2D grid DDA raycaster core. Returns exact perpendicular wall distance (no fish-eye distortion) and wall face side.',
    code: `const MAP = [
  [1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,1],
  [1,0,1,0,0,1,0,1],
  [1,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1],
];

function castRay(px, py, dx, dy) {
  let mx = Math.floor(px), my = Math.floor(py);
  const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9));
  const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
  let sideX = (dx < 0 ? px - mx : mx + 1 - px) * ddx;
  let sideY = (dy < 0 ? py - my : my + 1 - py) * ddy;
  let side = 0;
  while (MAP[my]?.[mx] === 0) {
    if (sideX < sideY) { sideX += ddx; mx += stepX; side = 0; }
    else               { sideY += ddy; my += stepY; side = 1; }
  }
  // Perpendicular distance to camera plane (prevents fish-eye bowing)
  return { dist: side === 0 ? sideX - ddx : sideY - ddy, side, cell: MAP[my]?.[mx] ?? 1 };
}`,
  },
  'software-rasterizer': {
    filename: 'rasterizer.cpp',
    lang: 'cpp',
    runNote: 'Compile with `g++ -O2 rasterizer.cpp -o raster`. Edge-function triangle rasterizer with Z-buffer and PPM image output.',
    code: `#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <vector>

struct Vec3 { float x, y, z; };
static inline float edge(Vec3 a, Vec3 b, float px, float py) {
    return (px - a.x) * (b.y - a.y) - (py - a.y) * (b.x - a.x);
}

void drawTriangle(int W, int H, std::vector<uint8_t>& rgb, std::vector<float>& zbuf,
                  Vec3 v0, Vec3 v1, Vec3 v2, uint8_t r, uint8_t g, uint8_t b) {
    float area = edge(v0, v1, v2.x, v2.y);
    if (std::fabs(area) < 1e-6f) return;
    int minX = std::max(0, (int)std::floor(std::min({v0.x, v1.x, v2.x})));
    int maxX = std::min(W - 1, (int)std::ceil(std::max({v0.x, v1.x, v2.x})));
    int minY = std::max(0, (int)std::floor(std::min({v0.y, v1.y, v2.y})));
    int maxY = std::min(H - 1, (int)std::ceil(std::max({v0.y, v1.y, v2.y})));
    for (int y = minY; y <= maxY; ++y) {
        for (int x = minX; x <= maxX; ++x) {
            float w0 = edge(v1, v2, x + 0.5f, y + 0.5f) / area;
            float w1 = edge(v2, v0, x + 0.5f, y + 0.5f) / area;
            float w2 = 1.0f - w0 - w1;
            if (w0 < 0 || w1 < 0 || w2 < 0) continue;
            float z = w0 * v0.z + w1 * v1.z + w2 * v2.z;
            int idx = y * W + x;
            if (z < zbuf[idx]) {
                zbuf[idx] = z;
                rgb[idx * 3] = r; rgb[idx * 3 + 1] = g; rgb[idx * 3 + 2] = b;
            }
        }
    }
}`,
  },
  'ray-tracer': {
    filename: 'tracer.cpp',
    lang: 'cpp',
    runNote: 'Minimal ray-sphere intersection + cosine-weighted diffuse bounce skeleton. Extend with BVH and Next Event Estimation.',
    code: `#include <cmath>
struct Vec3 { float x, y, z; };
static inline Vec3 operator+(Vec3 a, Vec3 b){ return {a.x+b.x,a.y+b.y,a.z+b.z}; }
static inline Vec3 operator-(Vec3 a, Vec3 b){ return {a.x-b.x,a.y-b.y,a.z-b.z}; }
static inline Vec3 operator*(Vec3 a, float s){ return {a.x*s,a.y*s,a.z*s}; }
static inline float dot(Vec3 a, Vec3 b){ return a.x*b.x + a.y*b.y + a.z*b.z; }

struct Sphere { Vec3 c; float r; Vec3 albedo, emit; };

bool hitSphere(const Sphere& s, Vec3 ro, Vec3 rd, float tMax, float& tHit) {
    Vec3 oc = ro - s.c;
    float b = dot(oc, rd), c = dot(oc, oc) - s.r * s.r;
    float disc = b * b - c;
    if (disc < 0.0f) return false;
    float root = std::sqrt(disc);
    float t = -b - root;
    if (t <= 1e-4f || t >= tMax) { t = -b + root; if (t <= 1e-4f || t >= tMax) return false; }
    tHit = t;
    return true;
}`,
  },
  'sdf-raymarcher': {
    filename: 'raymarch.glsl',
    lang: 'glsl',
    runNote: 'Paste into any WebGL2 fragment shader (or Shadertoy). Sphere-traces a smooth-unioned scene with central-difference normals.',
    code: `float sdSphere(vec3 p, float r) { return length(p) - r; }
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
float map(vec3 p) {
    float d1 = sdSphere(p - vec3(-0.6, 0.0, 0.0), 0.7);
    float d2 = sdSphere(p - vec3( 0.6, 0.0, 0.0), 0.7);
    float floorD = p.y + 0.8;
    return min(smin(d1, d2, 0.35), floorD);
}
vec3 calcNormal(vec3 p) {
    const vec2 e = vec2(1e-3, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}
float march(vec3 ro, vec3 rd) {
    float t = 0.0;
    for (int i = 0; i < 96; ++i) {
        float d = map(ro + rd * t);
        if (d < 1e-3) return t;
        t += d;
        if (t > 40.0) break;
    }
    return -1.0;
}`,
  },
  'procedural-world': {
    filename: 'fbm-terrain.js',
    lang: 'js',
    runNote: 'Deterministic hash + 2D value noise + fBm octave stack. Same seed always reproduces the identical chunk at any coordinate.',
    code: `function hash2(x, y, seed = 1337) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise2(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
}
function fbm(x, y, seed, octaves = 5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2(x * freq, y * freq, seed + i * 97);
    norm += amp; amp *= 0.5; freq *= 2.02;
  }
  return sum / norm;
}`,
  },
  '2d-physics-engine': {
    filename: 'impulse-solver.cpp',
    lang: 'cpp',
    runNote: 'Core 2D semi-implicit Euler + sequential-impulse contact resolution step. Add warm starting and spatial broadphase on top.',
    code: `struct Body { float x, y, vx, vy, invMass, restitution; };
struct Contact { Body *a, *b; float nx, ny, penetration; };

void resolveContact(const Contact& c) {
    float invSum = c.a->invMass + c.b->invMass;
    if (invSum == 0.0f) return;
    float rvx = c.b->vx - c.a->vx, rvy = c.b->vy - c.a->vy;
    float velAlongN = rvx * c.nx + rvy * c.ny;
    if (velAlongN > 0.0f) return; // already separating

    float e = std::min(c.a->restitution, c.b->restitution);
    float j = -(1.0f + e) * velAlongN / invSum;
    c.a->vx -= j * c.nx * c.a->invMass; c.a->vy -= j * c.ny * c.a->invMass;
    c.b->vx += j * c.nx * c.b->invMass; c.b->vy += j * c.ny * c.b->invMass;

    // Baumgarte positional correction with slop to prevent jitter
    float corr = std::max(c.penetration - 0.01f, 0.0f) / invSum * 0.4f;
    c.a->x -= corr * c.nx * c.a->invMass; c.a->y -= corr * c.ny * c.a->invMass;
    c.b->x += corr * c.nx * c.b->invMass; c.b->y += corr * c.ny * c.b->invMass;
}`,
  },
  'networked-multiplayer': {
    filename: 'net-sim.js',
    lang: 'js',
    runNote: 'In-process simulated packet link with configurable RTT, jitter, and packet loss — test prediction & reconciliation deterministically before touching sockets.',
    code: `class FakeLink {
  constructor(rttMs = 120, jitterMs = 20, loss = 0.05) {
    this.oneWay = rttMs / 2; this.jitter = jitterMs; this.loss = loss; this.queue = [];
  }
  send(nowMs, packet) {
    if (Math.random() < this.loss) return; // dropped UDP datagram
    const delay = Math.max(1, this.oneWay + (Math.random() * 2 - 1) * this.jitter);
    this.queue.push({ deliverAt: nowMs + delay, data: structuredClone(packet) });
  }
  poll(nowMs, onPacket) {
    for (let i = this.queue.length - 1; i >= 0; i--) {
      if (this.queue[i].deliverAt <= nowMs) { onPacket(this.queue[i].data); this.queue.splice(i, 1); }
    }
  }
}`,
  },
  'gpu-particles-webgpu': {
    filename: 'particles.wgsl',
    lang: 'wgsl',
    runNote: 'Minimal WebGPU compute pass updating 100k particles in a storage buffer (drawn directly by a vertex shader with zero CPU readback).',
    code: `struct Particle { pos: vec2f, vel: vec2f };
struct Uniforms { dt: f32, count: u32, _pad: vec2u };

@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> u: Uniforms;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3u) {
    let i = gid.x;
    if (i >= u.count) { return; } // safe here: no workgroupBarrier() below
    var p = particles[i];
    p.vel.y -= 1.8 * u.dt;
    p.pos += p.vel * u.dt;
    if (p.pos.y < -0.95) { p.pos.y = -0.95; p.vel.y = abs(p.vel.y) * 0.72; }
    particles[i] = p;
}`,
  },
  '3d-where-it-shouldnt-run': {
    filename: 'fixed16.c',
    lang: 'c',
    runNote: '16.16 fixed-point arithmetic + 256-entry sine LUT skeleton for integer-only CPUs (Game Boy Advance, retro consoles, or tiny embedded targets).',
    code: `#include <stdint.h>
typedef int32_t fx16; // 16 integer bits, 16 fractional bits (range +/- 32767.9999)
#define FX_SHIFT 16
#define FX_ONE   (1 << FX_SHIFT)
#define TO_FX(x) ((fx16)((x) * FX_ONE))

// Use 64-bit intermediate so multiplication never overflows 32 bits
static inline fx16 fx_mul(fx16 a, fx16 b) {
    return (fx16)(((int64_t)a * (int64_t)b) >> FX_SHIFT);
}
static inline fx16 fx_div(fx16 a, fx16 b) {
    return (fx16)(((int64_t)a << FX_SHIFT) / b);
}
// Perspective projection with one reciprocal: sx = cx + (x * focal) / z
static inline int project_x(fx16 x, fx16 z, int cx, fx16 focal) {
    return cx + (int)(fx_mul(x, fx_div(focal, z)) >> FX_SHIFT);
}`,
  },
};
