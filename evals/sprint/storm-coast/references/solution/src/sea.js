import * as THREE from 'three';
import { DAY } from './day.js';
import { BLASTS, common } from './light.js';
import { SeaGpu } from './sea-gpu.js';
import { HIGH, POINTS, SIZES, Waves } from './waves.js';

const TICK = 1 / 12, FAR = 3600, RINGS = 300, AROUND = 256, POLES = 8, ROCKS = 12;

const vertexShader = `
precision highp float; precision highp sampler2D; precision highp sampler3D;
uniform sampler2D lift[${SIZES.length}]; uniform vec2 middle;
out vec3 place; out vec2 rest;
// The same curve through the points as in waves.js.
vec3 smoothed(sampler2D map, vec2 p) {
  vec2 i = floor(p), f = p - i, a = ((2. - f) * f - 1.) * f * .5, b = ((3. * f - 5.) * f * f + 2.) * .5, c = ((4. - 3. * f) * f + 1.) * f * .5, d = (f - 1.) * f * f * .5;
  vec4 x = vec4(a.x, b.x, c.x, d.x), y = vec4(a.y, b.y, c.y, d.y); ivec2 at = ivec2(i); vec3 sum = vec3(0.);
  for (int r = 0; r < 4; r++) for (int s = 0; s < 4; s++) sum += y[r] * x[s] * texelFetch(map, (at + ivec2(s - 1, r - 1)) & ${POINTS - 1}, 0).xyz;
  return sum;
}
void main() {
  rest = position.xz + middle; vec3 move = vec3(0.); float far = length(position.xz);
  ${SIZES.slice(0, HIGH).map((size, p) => `${p === 2 ? `if (far < 220.) move += (1. - smoothstep(140., 220., far)) *` : 'move +='} smoothed(lift[${p}], rest * ${(POINTS / size).toFixed(8)});`).join('\n  ')}
  place = vec3(rest.x + move.x, move.y, rest.y + move.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.);
}`;

const fragmentShader = `
precision highp float; precision highp sampler2D; precision highp sampler3D;
${common}
uniform sampler2D bend[${SIZES.length}], lift[${SIZES.length}], sky; uniform float steep[${SIZES.length}], foamy[2]; uniform mat4 boat; uniform bool boatThere;
uniform vec3 poleAt[${POLES}], poleGlow[${POLES}], rockAt[${ROCKS}]; uniform vec4 wake[16];
in vec3 place; in vec2 rest; out vec4 result;

vec3 skyAt(vec3 d, float blur) { return textureLod(sky, vec2(atan(d.x, -d.z) / (2. * PI) + .5, asin(clamp(d.y, -1., 1.)) / PI + .5), blur).rgb; }
float shine(vec3 n, vec3 v, vec3 l, float rough2) { // GGX with the usual short form of the shadowing
  vec3 h = normalize(v + l); float nh = max(dot(n, h), 0.), nl = max(dot(n, l), 0.), lh = max(dot(l, h), .05), q = nh * nh * (rough2 - 1.) + 1.;
  return nl * rough2 / (4. * PI * q * q * lh * lh * (sqrt(rough2) + .5)) * 2.;
}
void main() {
  vec3 toEye = cameraPosition - place; float far = length(toEye); vec3 v = toEye / far;
  if (boatThere) { vec3 b = (boat * vec4(place, 1.)).xyz; if (abs(b.x) < 1.35 * min(1., 1.5 * pow(clamp((b.z + 4.4) / 9., 0., 1.), .62)) && b.z < 4.45 && b.y > -.7 && b.y < 1.2) discard; }

  // Slopes of all patches. What is smaller than a pixel turns into roughness.
  vec2 slope = vec2(0.); vec3 squeeze = vec3(0.); float lost = .0035, pixel = max(length(dFdx(rest)), length(dFdy(rest)));
  ${SIZES.map((size, p) => `{ vec2 at = (rest + ${(size / POINTS / 2).toFixed(5)}) * ${(1 / size).toFixed(8)}; vec4 b = texture(bend[${p}], at); slope += b.xy; squeeze += vec3(b.zw, texture(lift[${p}], at).w); lost += steep[${p}] * smoothstep(-1., 4.5, log2(pixel * ${(POINTS / size).toFixed(5)})); }`).join('\n  ')}
  float close = smoothstep(60., 6., far);
  if (close > 0.) { vec2 p = mat2(.8, .6, -.6, .8) * rest * .27; slope += close * .55 * texture(bend[3], p + seconds * .004).xy; }

  // A blast leaves a boiling white patch and a ring that runs outwards.
  float churn = 0.;
  for (int i = 0; i < ${BLASTS}; i++) if (blast[i].w >= 0.) {
    vec2 d = place.xz - blast[i].xz; float r = length(d), a = blast[i].w, edge = 4. + 7. * sqrt(a), front = 4. + 13. * a;
    float ring = exp(-pow((r - front) / (1.5 + a), 2.)) * exp(-a * .55);
    slope += d / max(r, .1) * cos((r - front) * 1.4) * ring * .5;
    churn = max(churn, smoothstep(edge, edge * .35, r) * exp(-a * .12) + ring * .5);
  }
  float under = gl_FrontFacing ? 1. : -1.;
  vec3 n = normalize(vec3(-slope.x / max(1. + squeeze.x, .3), 1., -slope.y / max(1. + squeeze.y, .3)));
  if (dot(n, v) * under < .02) n = normalize(n + v * under * (.02 - dot(n, v) * under) * 1.02);

  // Whitecaps: where the crests are squeezed most. How much of the sea that is comes from the wind.
  float fold = (1. + squeeze.x) * (1. + squeeze.y) - squeeze.z * squeeze.z;
  vec2 along = normalize(wind + 1e-4), streak = vec2(dot(rest, along), dot(rest, vec2(-along.y, along.x)));
  float lace = textureLod(clouds, vec3(streak * vec2(.10, .16), seconds * .03), 0.).g * .6 + textureLod(clouds, vec3(streak * vec2(.43, .6), seconds * .05 + .4), 0.).g * .55;
  float foam = smoothstep(foamy[0] + .05, foamy[0] - foamy[1], fold + (.55 - lace) * foamy[1] * 1.4);
  float trail = smoothstep(.62, .75, textureLod(clouds, vec3(streak * vec2(.012, .085), .3), 0.).g + lace * .25) * foamy[1] * .5;
  foam = max(foam, trail * step(.005, foamy[1]));
  for (int i = 0; i < ${ROCKS}; i++) if (rockAt[i].z > 0.) {
    float d = distance(place.xz, rockAt[i].xy) / (rockAt[i].z * .62);
    if (d < 1.9) foam = max(foam, smoothstep(1.35 + .2 * sin(seconds * .7 + place.x * .2) + lace * .35, .8, d) * smoothstep(.35, .75, lace + place.y * .15));
  }
  ${DAY >= 2 ? `for (int i = 0; i < 15; i++) if (wake[i + 1].w > 0.) {
    vec2 a = wake[i].xy, b = wake[i + 1].xy - a, p = place.xz - a; float h = clamp(dot(p, b) / max(dot(b, b), 1e-3), 0., 1.), age = mix(wake[i].z, wake[i + 1].z, h), d = length(p - b * h), w = .9 + age * .55;
    foam = max(foam, wake[i + 1].w * exp(-age * .45) * smoothstep(w, w * .5, d) * smoothstep(.45, .7, lace + .25 * smoothstep(.5, .95, d / w)));
  }` : ''}
  // Foam is bubbles: thick where it is fresh, a net with holes where it is old. From far away only the average is left.
  float net = textureLod(clouds, vec3(rest * .55, .7), 0.).g * .6 + textureLod(clouds, vec3(rest * 1.7, .2 + seconds * .02), 0.).g * .4;
  foam *= mix(.62, smoothstep(.62 - foam * .42, .86 - foam * .36, net + .12), smoothstep(90., 25., far));
  foam = clamp(max(foam, churn * smoothstep(.25, .6, lace + churn * .4)), 0., 1.);

  // Light on the surface.
  float cosine = max(dot(n, v) * under, .001), rough = sqrt(lost), shade = 1.;
  vec3 lampLight = vec3(0.), toLamp = normalize(lamp - place), light = skyColor * 1.1 + moonColor * max(moonWay.y, 0.) * .32;
  ${DAY >= 3 ? 'lampLight = lampColor * lampAt(place) * lampShadow(place + vec3(0., .25, 0.), .4) * exp(-thickness(place, lamp));' : 'lampLight = lampColor * lampAt(place);'}
  vec3 bounce = skyColor * vec3(.03, .10, .11) + (moonColor * .02 + lampLight * .06) * vec3(.12, .55, .5);
  bounce += moonColor * vec3(.02, .10, .085) * clamp(place.y * .45 + .12, 0., 1.) * pow(max(dot(-v, moonWay), 0.), 3.) * 1.5;
  vec3 color;
  if (under > 0.) {
    float mirror = .02 + .98 * pow(1. - cosine, 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5));
    vec3 r = reflect(-v, n); r.y = abs(r.y) + rough * .12; r = normalize(r);
    color = mix(bounce, skyAt(r, clamp(log2(rough * 420.), 0., 7.)), mirror);
    color += moonColor * shine(n, v, moonWay, max(lost, .0025)) * .13 + lampLight * shine(n, v, toLamp, max(lost, .004)) * .02;
    for (int i = 0; i < ${POLES}; i++) if (dot(poleGlow[i], vec3(1.)) > 0.) { // a pole is a line of light: how close does the mirrored ray pass it?
      vec2 d = poleAt[i].xy - place.xz, w = r.xz; float s = max(dot(d, w) / max(dot(w, w), 1e-4), 0.), off = length(d - w * s), wide = .2 + s * rough * .5, y = place.y + r.y * s;
      color += poleGlow[i] * mirror * exp(-off * off / (wide * wide)) * (.2 / wide) * smoothstep(5.2 + wide, 5. - wide, y);
    }
    ${DAY >= 6 ? `for (int i = 0; i < ${BLASTS}; i++) if (blast[i].w >= 0.) {
      vec3 l = blast[i].xyz + vec3(0., 5. + 6. * min(blast[i].w, 1.), 0.) - place; float d2 = dot(l, l) + 16.; l = normalize(l); vec3 in_ = blastLight[i] / d2 * exp(-fogDensity * sqrt(d2));
      color += in_ * (shine(n, v, l, max(lost, .02)) * .16 + vec3(.004, .016, .014)); light += in_ * .32 * max(dot(n, l), 0.);
    }` : ''}
    color = mix(color, (light + lampLight * .32 * max(dot(n, toLamp), .15)) * .72, foam * .92);
  } else {
    // From below: the sky shows through a round window, everything outside mirrors the deep.
    vec3 r = refract(-v, -n, 1.333), deep = skyColor * vec3(.03, .12, .14) + moonColor * vec3(.004, .02, .022);
    float s = dot(r, r) > 0. ? 1. - r.y : 1., mirror = dot(r, r) > 0. ? .02 + .98 * pow(clamp(s, 0., 1.), 5.) : 1.;
    vec3 above = dot(r, r) > 0. ? skyAt(normalize(r), 1.5) * 1.1 + moonColor * 14. * pow(max(dot(normalize(r), moonWay), 0.), 900.) + lampLight * .05 : vec3(0.);
    color = mix(above, deep, mirror) * (1. - .75 * foam) + deep * foam;
    ${DAY >= 6 ? `for (int i = 0; i < ${BLASTS}; i++) if (blast[i].w >= 0.) { float d = distance(place.xz, blast[i].xz); color += blastLight[i] / (d * d + 60.) * .05 * vec3(.5, .9, .8); }` : ''}
  }
  result = vec4(color, 1.);
}`;

function grid() {
  const points = [0, 0, 0], faces = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
    const r = 0.35 * (FAR / 0.35) ** (i / (RINGS - 1)), a = (j + (i % 2) / 2) / AROUND * 2 * Math.PI, at = 1 + i * AROUND + j, right = 1 + i * AROUND + (j + 1) % AROUND;
    points.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    if (!i) faces.push(0, right, at);
    else { const low = at - AROUND, lowRight = right - AROUND; if (i % 2) faces.push(low, lowRight, at, lowRight, right, at); else faces.push(low, right, at, low, lowRight, right); }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  return shape;
}

export class Sea {
  constructor(data, light, sky) {
    const wind = DAY >= 7 ? data.wind : { speed: 8.5, toward: [1, 0.4] };
    this.waves = new Waves(wind);
    this.gpu = new SeaGpu(this.waves);
    const fill = (list, count, make, none) => Array.from({ length: count }, (_, i) => (list[i] ? make(list[i]) : none));
    this.uniforms = {
      ...light.uniforms, lift: { value: this.gpu.lift }, bend: { value: this.gpu.bend }, steep: { value: this.waves.steep }, sky: { value: sky }, middle: { value: new THREE.Vector2() },
      foamy: { value: DAY >= 7 ? this.caps(wind.speed) : [-9, 0.001] }, boat: { value: new THREE.Matrix4() }, boatThere: { value: true },
      poleAt: { value: fill(data.markers, POLES, ({ position }) => new THREE.Vector3(...position, 0), new THREE.Vector3()) },
      poleGlow: { value: fill(data.markers, POLES, ({ glow }) => new THREE.Vector3(...glow), new THREE.Vector3()) },
      rockAt: { value: fill(data.rocks, ROCKS, ({ position, size }) => new THREE.Vector3(...position, size), new THREE.Vector3()) },
      wake: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
    };
    this.mesh = new THREE.Mesh(grid(), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: this.uniforms, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
  }

  /** Where the sea turns white: the squeeze that only the right part of it goes below. Measured at sea: 3.84e-6 U^3.41 of the surface. */
  caps(speed) {
    const part = Math.min(0.5, 3.84e-6 * speed ** 3.41 * 1.6), found = [], a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], state = this.waves.at(0), e = 0.6;
    for (let i = 0; i < 6000; i++) {
      const x = i * 7.31, z = i * i * 0.377 % 2000;
      this.waves.lift(x, z, state, a); this.waves.lift(x + e, z, state, b); this.waves.lift(x, z + e, state, c);
      found.push((1 + (b[0] - a[0]) / e) * (1 + (c[2] - a[2]) / e) - ((c[0] - a[0]) / e) ** 2);
    }
    found.sort((p, q) => p - q);
    const middle = found[3000];
    return speed < 4 ? [-9, 0.001] : [found[Math.floor(part * found.length)], Math.max(0.02, (middle - found[Math.floor(part * found.length)]) * 0.35)];
  }

  /** Metres above the mean sea level at a place (metres) and a time (seconds). */
  height(x, z, t) {
    return this.waves.height(x, z, t);
  }

  /** The same for things that ask every frame. It works out the sea twelve times a second and goes evenly from one to the next. */
  near(x, z, t) {
    const n = Math.floor(t / TICK), f = t / TICK - n, a = this.waves.height(x, z, n * TICK), b = this.waves.height(x, z, (n + 1) * TICK);
    this.rising = (b - a) / TICK;
    return a + (b - a) * f;
  }

  update(renderer, t, camera, boat) {
    this.gpu.update(renderer, t);
    this.uniforms.middle.value.set(camera.position.x, camera.position.z);
    this.uniforms.boatThere.value = boat.mesh.visible;
    boat.mesh.updateMatrixWorld();
    this.uniforms.boat.value.copy(boat.mesh.matrixWorld).invert();
    boat.wake?.forEach((one, i) => this.uniforms.wake.value[i].copy(one));
  }
}
