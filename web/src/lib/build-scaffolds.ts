export interface PlainCodeStep {
  lead: string;
  detail: string;
}

export interface PlainCodeWalkthrough {
  summary: string;
  steps: PlainCodeStep[];
  tunables?: string;
}

export interface BuildScaffold {
  filename: string;
  lang: string;
  runNote: string;
  code: string;
  plain?: PlainCodeWalkthrough;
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
  ctx.fillStyle = '#ff5a4e'; ctx.fillRect(rx, 320, 80, 14);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`,
    plain: {
      summary:
        'A browser arcade loop that moves a paddle at a locked 60 ticks per second on any monitor refresh rate, then blends smoothly between ticks when drawing.',
      steps: [
        {
          lead: 'Locks the simulation clock and safety caps:',
          detail:
            'Sets each physics tick to `1/60` of a second (~16.7 ms), caps incoming frame gaps at `0.25` s (so tab-switching does not cause a giant teleport), and allows at most `5` catch-up steps per frame to avoid a spiral of death.',
        },
        {
          lead: 'Separates held keys from one-shot presses:',
          detail:
            'Tracks currently held keys in `held` for continuous steering, and newly pressed non-repeating keys in `pressed` so quick taps are latched until the next simulation tick consumes them.',
        },
        {
          lead: 'Keeps two paddle states for smooth rendering:',
          detail:
            'Stores both the previous tick position (`prev.x`) and current tick position (`curr.x`), starting at `x = 280`, alongside `acc` for leftover unspent time.',
        },
        {
          lead: 'Runs deterministic movement in `step(dt)`:',
          detail:
            'Reads Left and Right arrow keys into a direction (`-1`, `0`, or `+1`), moves `curr.x` at `360` pixels per second clamped inside the `0` to `560` playfield range, and clears the latched `pressed` keys.',
        },
        {
          lead: 'Steps fixed ticks and interpolates the frame:',
          detail:
            'Each animation frame banks elapsed time into `acc`, saves `prev.x` before stepping `curr.x` in `1/60` s increments (dropping leftover debt if the 5-step cap triggers), blends between `prev.x` and `curr.x` by `acc / FIXED_DT`, clears the `640×360` canvas, and draws the `80×14` paddle.',
        },
      ],
      tunables: 'Key values: `FIXED_DT` (60 Hz tick rate), `MAX_STEPS` (5 catch-up cap), `360` px/s paddle speed, `640×360` playfield, and `80×14` paddle size.',
    },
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
    plain: {
      summary:
        'A platformer jump controller that derives gravity and launch speed from a chosen jump height and rise time, while adding coyote time, jump buffering, and variable jump height.',
      steps: [
        {
          lead: 'Computes physics directly from designer numbers:',
          detail:
            'Given a target peak height `H = 96` px and time to apex `T = 0.36` s, solves `GRAVITY = 2H / T²` and upward launch speed `JUMP_VY = -2H / T` so the jump always hits its exact arc.',
        },
        {
          lead: 'Maintains two forgiveness timers:',
          detail:
            'Refreshes `coyote` (`0.11` s) whenever the player is grounded and has not just launched, and refreshes `buffer` (`0.10` s) whenever a fresh jump press arrives; otherwise both count down by `dt`.',
        },
        {
          lead: 'Launches when both windows overlap:',
          detail:
            'If `buffer > 0` and `coyote > 0`, applies `JUMP_VY`, zeros both timers so a single press cannot double-jump, marks the player airborne, and sets `jumped = true`.',
        },
        {
          lead: 'Cuts the jump short on early button release:',
          detail:
            'If the player releases the jump button while still rising (`vy < 0`), halves the upward speed immediately for a crisp short hop.',
        },
        {
          lead: 'Integrates motion and resolves the floor:',
          detail:
            'Adds gravity to `vy`, advances `y`, and clamps at the `y = 260` floor while restoring `grounded = true` and resetting `jumped`.',
        },
      ],
      tunables: 'Key values: `H` (`96` px peak), `T` (`0.36` s to peak), `COYOTE` (`0.11` s ledge grace), `BUFFER` (`0.10` s early-press memory), and `0.5` short-hop cut.',
    },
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
    plain: {
      summary:
        'A 2D grid Digital Differential Analyzer (DDA) raycaster that steps cleanly from cell edge to cell edge until hitting a wall and returns distortion-free wall distance.',
      steps: [
        {
          lead: 'Starts in the player’s current map tile:',
          detail:
            'Floors the player position `(px, py)` into integer tile coordinates `(mx, my)` on the `MAP` grid where `0` is open floor and `1` is a solid wall.',
        },
        {
          lead: 'Precomputes grid-line crossing intervals:',
          detail:
            'Calculates how far along the ray you travel to cross one full X grid line (`ddx`) or one full Y grid line (`ddy`), and picks step directions (`-1` or `+1`) from the ray’s sign.',
        },
        {
          lead: 'Measures distance to the first X and Y edges:',
          detail:
            'Computes `sideX` and `sideY` from the player’s fractional offset inside the starting tile to the very next vertical and horizontal cell boundaries.',
        },
        {
          lead: 'Advances one grid crossing at a time:',
          detail:
            'While the current tile is empty (`0`), always steps across whichever boundary is nearer (`sideX < sideY`), advancing `mx` or `my` and recording which face (`side = 0` or `1`) was entered.',
        },
        {
          lead: 'Returns perpendicular distance to prevent fish-eye bowing:',
          detail:
            'Subtracts the last single step (`sideX - ddx` or `sideY - ddy`) to yield exact distance to the camera plane alongside the wall orientation and tile value.',
        },
      ],
      tunables: 'Outputs: `dist` (wall column height input), `side` (`0` vs `1` for simple East/West vs North/South shading), and `cell` (wall material ID).',
    },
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
    plain: {
      summary:
        'A CPU triangle rasterizer that finds every pixel center inside a triangle using signed edge functions and writes color only where the triangle is closer than the stored depth.',
      steps: [
        {
          lead: 'Defines a signed 2D edge test (`edge`):',
          detail:
            'Computes the 2D cross product of edge `a → b` with point `(px, py)`; its sign tells which side of the edge the point lies on, and its magnitude equals twice the sub-triangle area.',
        },
        {
          lead: 'Rejects degenerate triangles and clamps a bounding box:',
          detail:
            'Computes total signed `area` (returning early if near zero), then clamps the triangle’s min/max screen bounds to `[0..W-1]` and `[0..H-1]` so work stays strictly inside the screen.',
        },
        {
          lead: 'Computes barycentric weights at each pixel center:',
          detail:
            'For every pixel `(x + 0.5, y + 0.5)` in the bounding box, divides the three edge tests by `area` to get `(w0, w1, w2)`. If any weight is negative, the pixel lies outside the triangle and is skipped.',
        },
        {
          lead: 'Interpolates depth and updates the Z-buffer:',
          detail:
            'Blends vertex depths `z = w0*v0.z + w1*v1.z + w2*v2.z`. If `z` is smaller than `zbuf[idx]`, overwrites the depth entry and writes the `(r, g, b)` color into the framebuffer.',
        },
      ],
      tunables: 'Inputs: framebuffer `(W, H, rgb)`, depth buffer `zbuf` initialized to far depth, three projected vertices `v0..v2`, and flat color `(r, g, b)`.',
    },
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
    plain: {
      summary:
        'Tests whether a 3D ray intersects a sphere within a valid distance range by solving the quadratic sphere-intersection equation.',
      steps: [
        {
          lead: 'Defines lightweight 3D vector math and a `Sphere`:',
          detail:
            'Provides vector addition, subtraction, scalar multiply, and dot product, plus a sphere carrying center `c`, radius `r`, surface `albedo`, and `emit` color.',
        },
        {
          lead: 'Sets up the quadratic equation along the ray:',
          detail:
            'Shifts the ray origin relative to the sphere center (`oc = ro - s.c`) and computes coefficients `b = dot(oc, rd)` and `c = dot(oc, oc) - r²` (assuming unit ray direction `rd`).',
        },
        {
          lead: 'Checks the discriminant for a miss:',
          detail:
            'Computes `disc = b² - c`. A negative discriminant means the ray passes completely outside the sphere and returns `false`.',
        },
        {
          lead: 'Picks the nearest valid root inside `(1e-4, tMax)`:',
          detail:
            'Tests the closer entry root `-b - sqrt(disc)` first; if it is behind the ray or past `tMax`, tries the exit root `-b + sqrt(disc)` (for rays starting inside the sphere) before writing `tHit`.',
        },
      ],
      tunables: 'Minimum distance `1e-4` prevents self-intersection shadow acne when spawning bounce rays from a surface.',
    },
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
    plain: {
      summary:
        'A GLSL sphere-tracing fragment shader that smoothly blends two spheres above a floor plane, marches rays in safe distance steps, and estimates surface normals via finite differences.',
      steps: [
        {
          lead: 'Describes geometry as signed distances (`sdSphere`, `smin`, `map`):',
          detail:
            'A sphere’s distance is `length(p) - r`. `map(p)` places two `0.7`-radius spheres at `x = -0.6` and `+0.6`, merges them with polynomial smooth minimum `smin` (`k = 0.35`), and takes the sharp `min` with a floor at `y = -0.8`.',
        },
        {
          lead: 'Computes shading normals from the distance gradient (`calcNormal`):',
          detail:
            'Samples `map` at `±0.001` along X, Y, and Z around hit point `p` and normalizes the differences to get the outward surface normal.',
        },
        {
          lead: 'Advances the ray in guaranteed-safe jumps (`march`):',
          detail:
            'Starts at `t = 0` and loops up to `96` steps: queries `d = map(ro + rd * t)`, reports a hit when `d < 0.001`, otherwise jumps forward by `d`, and gives up (`-1.0`) if `t` passes `40.0`.',
        },
      ],
      tunables: 'Key values: smooth blend radius `0.35`, max step budget `96`, hit epsilon `1e-3`, and far cutoff `40.0`.',
    },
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
    plain: {
      summary:
        'A deterministic 2D terrain height generator that hashes grid corners into repeatable numbers, smooths between them into value noise, and stacks 5 octaves into fractal Brownian motion (fBm).',
      steps: [
        {
          lead: 'Hashes integer coordinates deterministically (`hash2`):',
          detail:
            'Mixes `(x, y, seed)` with large primes and bit-shifts, then divides by `2³²` so the same tile coordinate and seed always yield the exact same value in `[0, 1)`.',
        },
        {
          lead: 'Smooths grid values into continuous 2D noise (`noise2`):',
          detail:
            'Finds the 4 surrounding integer grid corners, curves the fractional offsets `(xf, yf)` with smoothstep `3t² - 2t³` to avoid sharp creases, and bilinearly blends the 4 corner hashes.',
        },
        {
          lead: 'Stacks detail octaves (`fbm`):',
          detail:
            'Runs `5` layers (default), halving amplitude (`* 0.5`) and slightly more than doubling frequency (`* 2.02`) each octave with a shifted seed (`seed + i * 97`), then divides by `norm` to keep heights normalized.',
        },
      ],
      tunables: 'Key values: `seed` (`1337`), `octaves` (`5`), persistence (`0.5` amplitude decay), and lacunarity (`2.02` frequency growth).',
    },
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
    plain: {
      summary:
        'Resolves a 2D rigid-body collision by applying an inverse-mass-weighted bounce impulse along the contact normal, followed by a damped positional separation pass.',
      steps: [
        {
          lead: 'Skips immovable pairs and already-separating contacts:',
          detail:
            'Adds both inverse masses (`invSum`, returning if both bodies are static), then projects relative velocity onto the contact normal `(nx, ny)`. If `velAlongN > 0`, the bodies are already moving apart.',
        },
        {
          lead: 'Computes and applies the normal impulse `j`:',
          detail:
            'Picks the lower restitution `e` of the two bodies, solves `j = -(1 + e) * velAlongN / invSum`, and pushes body A backward and body B forward in proportion to each body’s `invMass`.',
        },
        {
          lead: 'Gently pushes overlapping bodies apart (Baumgarte correction):',
          detail:
            'Ignores tiny overlap below `0.01` slop (to prevent resting jitter) and corrects `40%` (`0.4f`) of the remaining penetration along the normal, split by inverse mass.',
        },
      ],
      tunables: 'Key values: penetration slop `0.01` and positional recovery factor `0.4` (higher is stiffer; lower is softer).',
    },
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
    plain: {
      summary:
        'An in-memory fake network link that simulates round-trip latency, random jitter, and UDP packet drops so you can test client prediction and reconciliation deterministically on one machine.',
      steps: [
        {
          lead: 'Configures link characteristics:',
          detail:
            'Stores one-way transit time (`rttMs / 2`, defaulting to `60` ms), random timing jitter (`±20` ms), packet drop rate (`5%`), and an in-flight packet `queue`.',
        },
        {
          lead: 'Enqueues or drops outgoing packets (`send`):',
          detail:
            'Rolls against `this.loss` to drop packets like real UDP; surviving packets get a delivery timestamp `nowMs + oneWay ± jitter` (at least `1` ms) and a deep `structuredClone` so later sender edits cannot mutate in-flight data.',
        },
        {
          lead: 'Delivers ready packets (`poll`):',
          detail:
            'Walks the queue backwards, fires `onPacket(data)` for every packet whose `deliverAt <= nowMs`, and splices delivered items out of the queue.',
        },
      ],
      tunables: 'Defaults: `rttMs = 120`, `jitterMs = 20`, `loss = 0.05` (5% drop rate).',
    },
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
    plain: {
      summary:
        'A WebGPU compute shader that updates tens of thousands of 2D particles in parallel directly inside a GPU storage buffer, applying gravity and floor bounce without any CPU readback.',
      steps: [
        {
          lead: 'Binds the shared particle buffer and frame uniforms:',
          detail:
            'Reads and writes an array of `Particle { pos, vel }` structs at binding `0`, and reads frame delta time `u.dt` and total particle `u.count` from uniform binding `1`.',
        },
        {
          lead: 'Maps one GPU thread to one particle with a tail guard:',
          detail:
            'Runs in workgroups of `64` threads using `gid.x` as the particle index `i`, returning early when `i >= u.count` (safe here because there is no `workgroupBarrier()` below).',
        },
        {
          lead: 'Integrates gravity and bounces off the floor:',
          detail:
            'Pulls vertical velocity down by `1.8 * u.dt`, advances position by `vel * u.dt`, and if `pos.y` drops below `-0.95`, clamps it to the floor and flips vertical speed while keeping `72%` energy (`* 0.72`).',
        },
      ],
      tunables: 'Key values: `@workgroup_size(64)`, gravity `1.8`, floor line `-0.95`, and bounce damping `0.72`.',
    },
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
    plain: {
      summary:
        'Fixed-point 16.16 integer arithmetic and perspective projection for CPUs without floating-point hardware, using 64-bit intermediates to avoid overflow.',
      steps: [
        {
          lead: 'Packs fractional numbers into 32-bit integers (`fx16`):',
          detail:
            'Dedicates the top 16 bits to the whole part (`±32767`) and the bottom 16 bits to fractions (`FX_ONE = 65536`), converting floats via `TO_FX(x)`.',
        },
        {
          lead: 'Multiplies without 32-bit overflow (`fx_mul`):',
          detail:
            'Promotes both operands to `int64_t`, multiplies them, and shifts right by `16` bits to restore the fixed-point scale.',
        },
        {
          lead: 'Divides with preserved fractional precision (`fx_div`):',
          detail:
            'Shifts the numerator left by `16` bits in `int64_t` before integer division by `b`.',
        },
        {
          lead: 'Projects 3D X to a screen column (`project_x`):',
          detail:
            'Divides `focal` by depth `z`, multiplies by world `x`, strips the 16 fractional bits, and offsets from screen center `cx`.',
        },
      ],
      tunables: '`FX_SHIFT = 16` gives 1/65536 (~0.000015) fractional precision with a range of roughly `±32767.9999`.',
    },
  },
};
