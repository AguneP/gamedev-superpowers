// Black holes, traced. Every pixel follows its ray of light through the curved space of a hole.
//
// The space is Kerr in Kerr-Schild coordinates, with the mass as the unit of length. A ray that is followed backwards
// from the camera is a ray that runs forwards near a hole that spins the other way, which is why the spin is negated.
import * as THREE from 'three';

const DAY = 8;
const MOST = 2;

const vertexShader = `
varying vec2 at;
void main() { at = position.xy; gl_Position = vec4(position.xy, 1., 1.); }`;

const fragmentShader = `
precision highp float;
varying vec2 at;
uniform mat4 eyeWorld, clip; uniform mat4 unproject; uniform vec3 eye;
uniform sampler2D sky; uniform vec2 skySize; uniform float time, bright;
uniform int count;
uniform vec4 place[${MOST}];   // position and mass
uniform vec4 look[${MOST}];    // spin, inner and outer edge of the disk in masses, size of the space around the hole
const float PI = 3.14159265;

// f and l of the metric: g = flat + f l l
float space(vec3 p, float a, out vec3 l) {
  float q = dot(p, p) - a * a, rr = .5 * (q + sqrt(q * q + 4. * a * a * p.z * p.z)), r = sqrt(rr);
  l = vec3((r * p.x + a * p.y) / (rr + a * a), (r * p.y - a * p.x) / (rr + a * a), p.z / r);
  return 2. * rr * r / (rr * rr + a * a * p.z * p.z);
}
float height(vec3 p, float a) { float q = dot(p, p) - a * a; return sqrt(.5 * (q + sqrt(q * q + 4. * a * a * p.z * p.z))); }
float pull(vec3 p, vec3 k, float a) { vec3 l; float f = space(p, a, l), s = 1. + dot(l, k); return f * s * s; }

// How place and momentum change. The energy of the ray is 1.
void rates(vec3 p, vec3 k, float a, out vec3 dp, out vec3 dk) {
  vec3 l; float f = space(p, a, l), s = 1. + dot(l, k), e = 1e-3 * length(p), here = f * s * s;
  dp = k - f * s * l;
  dk = .5 / e * (vec3(pull(p + vec3(e, 0, 0), k, a), pull(p + vec3(0, e, 0), k, a), pull(p + vec3(0, 0, e), k, a)) - here);
}

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p, float wrap) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  float a = mod(i.y, wrap), b = mod(i.y + 1., wrap);
  return mix(mix(hash(vec2(i.x, a)), hash(vec2(i.x + 1., a)), f.x), mix(hash(vec2(i.x, b)), hash(vec2(i.x + 1., b)), f.x), f.y);
}
vec3 heat(float t) { // the colour of something that glows at t thousand kelvin
  vec3 c = t < 6.6 ? vec3(1., .39 * log(max(t, .6) * 10.) - .632, t < 1.9 ? 0. : .543 * log(t * 10. - 10.) - 1.196) : vec3(1.293 * pow(t * 10. - 60., -.1332), 1.13 * pow(t * 10. - 60., -.0755), 1.);
  return pow(clamp(c, 0., 1.), vec3(2.2));
}

// Light from the disk where the ray crosses it. turn = angular momentum of the light around the axis, as it really moves.
vec4 disk(vec3 p, vec4 shape, float turn, float a) {
  float r = sqrt(max(dot(p.xy, p.xy) - a * a, 0.));
  if (r < shape.y || r > shape.z) return vec4(0.);
  float speed = 1. / (pow(r, 1.5) + a);
  float rush = (1. + a / pow(r, 1.5)) / sqrt(max(1. - 3. / r + 2. * a / pow(r, 1.5), .02));
  float shift = 1. / (rush * (1. - speed * turn));
  float angle = atan(p.y, p.x), warm = pow(shape.y / r, .75) * pow(max(1. - sqrt(shape.y / r) * .92, 0.), .25);
  // Streaks that shear with the gas. Two copies fade into each other, so they never wind up for ever.
  float streak = 0.;
  for (int i = 0; i < 2; i++) {
    float phase = fract(time * .05 + float(i) * .5), age = (phase - .5) * 260., around = (angle - speed * age) / (2. * PI);
    float n = noise(vec2(r * 1.9, around * 24.), 24.) * .55 + noise(vec2(r * 5.3, around * 60.), 60.) * .3 + noise(vec2(r * 13., around * 90.), 90.) * .15;
    streak += n * (1. - abs(phase * 2. - 1.));
  }
  float edge = smoothstep(shape.y, shape.y * 1.12, r) * smoothstep(shape.z, shape.z * .62, r);
  float glow = pow(warm * 1.9, 3.2) * mix(.25, 1.6, streak * streak * 1.6);
  return vec4(heat(9.5 * warm * shift) * glow * pow(shift, 3.) * 1.5, edge * clamp(.45 + streak * .75, 0., 1.));
}

vec3 stars(vec3 d) {
  vec2 uv = vec2(atan(d.x, -d.z) / (2. * PI) + .5, .5 + asin(clamp(d.y, -1., 1.)) / PI);
  ${DAY < 7 ? 'return textureLod(sky, uv, 0.).rgb;' : `
  // The size of a pixel on the sky, from the direction itself, because uv jumps where the picture closes.
  vec3 dx = dFdx(d), dy = dFdy(d);
  float wide = max(length(dx), length(dy)) * skySize.y / PI;
  return textureLod(sky, uv, log2(max(wide, 1.))).rgb;`}
}

void main() {
  vec4 far = unproject * vec4(at, 1., 1.);
  vec3 way = normalize((eyeWorld * vec4(far.xyz / far.w, 0.)).xyz), from = eye, sum = vec3(0.);
  float clear = 1., depth = 1.;
  bool gone = false;
  for (int turn = 0; turn < ${MOST}; turn++) {
    // The next hole on the way.
    int next = -1; float first = 1e9; vec3 enter = from;
    for (int i = 0; i < count; i++) {
      vec3 to = from - place[i].xyz; float size = look[i].w, b = dot(to, way), c = dot(to, to) - size * size, h = b * b - c;
      if (c < 0. && turn == 0) { if (0. < first) { first = 0.; next = i; enter = from; } continue; }
      if (h < 0. || -b < 0. || c < 1e-2 * size) continue;
      float t = -b - sqrt(h);
      if (t < first) { first = t; next = i; enter = from + way * t; }
    }
    if (next < 0) break;
    vec4 hole = place[next], shape = look[next];
    float a = -shape.x, mass = hole.w, edge = 1. + sqrt(1. - a * a);
    vec3 p = (enter - hole.xyz) / mass; p = vec3(p.x, -p.z, p.y);
    vec3 n = vec3(way.x, -way.z, way.y), l; float f = space(p, a, l);
    // What a camera at rest calls a straight angle is squeezed towards the hole.
    n -= l * dot(l, n) * (1. - sqrt(max(1. - f, 0.)));
    float s = dot(l, n), kt = (f * s + sqrt(f * f * s * s + (1. - f) * (dot(n, n) + f * s * s))) / (1. - f);
    float energy = kt - f * (kt + s);
    vec3 k = (n + f * l * (kt + s)) / energy;
    float spun = -(p.x * k.y - p.y * k.x), start = length(p), leave = max(start * 1.02, min(shape.w / mass, 140.));
    bool shown = false;
    const int STEPS = ${DAY < 3 ? 1400 : 110};
    for (int i = 0; i < STEPS; i++) {
      float r = height(p, a);
      if (r < edge * 1.004) { gone = true; break; }
      float h = ${DAY < 3 ? '.012' : '.16'} * r * mix(.35, 1., smoothstep(edge, edge + 5., r));
      if (abs(p.z) < h * 1.5 && r < shape.z * 1.1) h = min(h, max(abs(p.z) * .9 / max(abs(k.z), .02), .06 * r));
      vec3 p1, k1, p2, k2, p3, k3, p4, k4, old = p;
      rates(p, k, a, p1, k1); rates(p + .5 * h * p1, k + .5 * h * k1, a, p2, k2);
      rates(p + .5 * h * p2, k + .5 * h * k2, a, p3, k3); rates(p + h * p3, k + h * k3, a, p4, k4);
      p += h / 6. * (p1 + 2. * p2 + 2. * p3 + p4); k += h / 6. * (k1 + 2. * k2 + 2. * k3 + k4);
      ${DAY < 2 ? '' : `
      if (old.z * p.z < 0. && shape.z > 0.) {
        vec3 hit = mix(old, p, old.z / (old.z - p.z)); vec4 light = disk(hit, shape, spun, shape.x);
        sum += clear * light.a * light.rgb; clear *= 1. - light.a;
        if (!shown && light.a > .3) { shown = true; vec4 c = clip * vec4(hole.xyz + vec3(hit.x, hit.z, -hit.y) * mass, 1.); depth = min(depth, c.z / c.w * .5 + .5); }
        if (clear < .01) break;
      }`}
      if (length(p) > leave && dot(p, p1) > 0.) break;
    }
    if (gone) { vec4 c = clip * vec4(hole.xyz, 1.); depth = min(depth, c.z / c.w * .5 + .5); break; }
    if (clear < .01) break;
    vec3 dp, dk; rates(p, k, a, dp, dk);
    way = normalize(vec3(dp.x, dp.z, -dp.y)); from = hole.xyz + vec3(p.x, p.z, -p.y) * mass;
  }
  vec3 behind = stars(way);
  if (!gone) sum += clear * behind * bright;
  gl_FragColor = vec4(sum, 1.);
  gl_FragDepth = depth;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const listed = (data) => (DAY >= 8 && data.blackHoles) || (data.blackHole ? [data.blackHole] : data.blackHoles.slice(0, 1));
export const holesOf = listed;

export function makeHoles(data, sky) {
  const holes = listed(data), apart = holes.length > 1 ? new THREE.Vector3(...holes[0].position).distanceTo(new THREE.Vector3(...holes[1].position)) : Infinity;
  sky.generateMipmaps = true;
  sky.minFilter = THREE.LinearMipmapLinearFilter;
  sky.wrapS = THREE.RepeatWrapping;
  sky.anisotropy = 1;
  const pad = (list) => [...list, ...Array(MOST - list.length).fill(new THREE.Vector4(0, 0, 0, 1))];
  const uniforms = {
    eyeWorld: { value: new THREE.Matrix4() }, clip: { value: new THREE.Matrix4() }, unproject: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() },
    sky: { value: sky }, skySize: { value: new THREE.Vector2(sky.image.width, sky.image.height) }, time: { value: 0 }, bright: { value: 1 }, count: { value: holes.length },
    // radius is the horizon. A spinning hole of the same mass has a smaller one, so the mass follows from both.
    place: { value: pad(holes.map((hole) => new THREE.Vector4(...hole.position, hole.radius / (1 + Math.sqrt(1 - spinOf(hole) ** 2))))) },
    look: { value: pad(holes.map((hole) => {
      const edge = 1 + Math.sqrt(1 - spinOf(hole) ** 2);
      return new THREE.Vector4(spinOf(hole), hole.disk && DAY >= 2 ? hole.disk.inner * edge : 0, hole.disk && DAY >= 2 ? hole.disk.outer * edge : 0, holes.length > 1 ? apart * 0.48 : 1e6);
    })) },
  };
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthFunc: THREE.AlwaysDepth });
  const view = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  view.frustumCulled = false;
  view.renderOrder = -1;
  view.userData.update = (t, camera) => {
    camera.updateMatrixWorld();
    uniforms.time.value = t;
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    uniforms.eyeWorld.value.copy(camera.matrixWorld);
    uniforms.unproject.value.copy(camera.projectionMatrixInverse);
    uniforms.clip.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  };
  return view;
}

export const spinOf = (hole) => (DAY >= 5 ? Math.min(0.998, hole.spin || 0) : 0);
