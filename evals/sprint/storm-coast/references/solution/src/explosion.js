// A mine that goes off: fire that rolls into a cloud of smoke, and the water it throws up. A cloud of density that
// post.js walks through, with the light of the fire, the moon, the sky and the lighthouse in it.
import * as THREE from 'three';
import { DAY } from './day.js';
import { BLASTS } from './light.js';

const STEPS = DAY >= 5 ? 44 : 110, SHADOW = DAY >= 5 ? 3 : 6;

export const blastCode = `
vec3 blackBody(float kelvin) { return (exp(vec3(23587., 26160., 30942.) / 6500.) - 1.) / (exp(vec3(23587., 26160., 30942.) / max(kelvin, 400.)) - 1.); }
vec3 driftOf(float age) { float a = max(age - .25, 0.); return vec3(wind.x, 0., wind.y) * a * (1. - exp(-a * .55)); }
float topOf(float age) { return 2.5 + 10. * (1. - exp(-age / .8)) + 1.15 * age; }
float wideOf(float age) { return 2.2 + 6.4 * (1. - exp(-age * 5.5)) + 1.35 * pow(age, .75); }

// x = smoke and burning gas, y = water in the air, z = how deep inside the fire
vec3 cloudAt(vec3 p, vec4 one, bool fine) {
  float age = one.w, R = wideOf(age), top = topOf(age); vec3 q = p - one.xyz, wild = vec3(dot(one.xz, vec2(.013, .031)));
  vec3 blown = driftOf(age); float lift = clamp(q.y / top, 0., 1.6);
  vec3 c = q - blown * mix(.35, 1., min(lift, 1.)); c.y -= top;
  // The gas rolls like a smoke ring: up in the middle, down outside.
  float rho = length(c.xz); vec2 ring = vec2(rho - R * .55, c.y); float turn = 1.1 * log(1. + age) * exp(-dot(ring, ring) / (R * R * .3));
  vec2 rolled = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * ring; vec3 s = vec3(c.xz * (rolled.x + R * .55) / max(rho, .01), rolled.y).xzy;
  vec3 grain = s / (R * 2.1) + wild; grain.y -= age * .03;
  float billow = textureLod(clouds, grain, 0.).g, small = fine ? textureLod(clouds, grain * 2.7 + .3, 0.).g * .65 + textureLod(clouds, grain * 7.1 + .6, 0.).g * .35 : .5;
  float body = 1. - length(c * vec3(1., 1.12, 1.)) / R, shape = body + (billow - .52) * 1.2 + (small - .52) * .85;
  float stalk = 1. - length((q - blown * lift * .5).xz) / (1.6 + .33 * age + .16 * R * lift);
  stalk = min(stalk, min(q.y * .5 + .3, (top - q.y) * .3)) + (textureLod(clouds, vec3(q.xz * .09, q.y * .055 - age * .12) + wild, 0.).g - .5) * 1.1;
  float gone = smoothstep(7., 17., age), thick = 1.35 * pow(8.6 / max(R, 5.), 2.);
  float smoke = max(smoothstep(gone * .7, gone * .7 + .22, shape), .55 * smoothstep(.05 + gone, .4 + gone, stalk)) * thick * (1. - gone);

  // Water: jets that fly up and fall back, and a low ring of spray that rolls outwards.
  float r = length(q.xz), side = atan(q.z, q.x), wet = 0.;
  if (age < 6.) {
    vec2 way = q.xz / max(r, .3); float jet = textureLod(clouds, vec3(way * .31, r * .012) + wild, 0.).r, up = (13. + 28. * jet) * age - 4.9 * age * age;
    float out_ = 1.6 + age * (3. + 7. * jet) * clamp(q.y * .06 + .4, 0., 1.5), streaks = textureLod(clouds, vec3(way * .8 + r * .03, q.y * .035 - age * .35) + wild, 0.).g;
    wet = smoothstep(0., .35, 1. - r / out_ + (streaks - .55) * 1.1) * (1. - smoothstep(up * .55 - 1., up + 1.5, q.y)) * (1.5 * exp(-age * .5));
    float front = 3. + 9.5 * sqrt(age), low = 1. - length(vec2((r - front * .8) / (front * .45), q.y / (1.2 + 1.5 * sqrt(age))));
    wet += smoothstep(0., .5, low + (textureLod(clouds, q * vec3(.045, .07, .045) + wild - age * .03, 0.).g - .5) * 1.3) * .5 * exp(-age * .5);
  }
  return vec3(smoke, wet, shape * smoothstep(-.4, .5, body + .4));
}

// Adds the clouds along a ray to light and lets less of what is behind through. deep = how far away the cloud is on average.
void blasts(vec3 from, vec3 way, float far, float dither, inout vec3 light, inout float clear, inout float deep) {
  float weight = 1e-4; deep = 0.;
  for (int i = 0; i < ${BLASTS}; i++) {
    vec4 one = blast[i]; float age = one.w; if (age < 0.) continue;
    float R = wideOf(age), top = topOf(age); vec3 blown = driftOf(age), low = min(vec3(0.), blown * .3) - vec3(R * 1.75, 1.5, R * 1.75), high = max(blown * .3, blown) + vec3(R * 1.75, max(top + R * 1.7, age < 6. ? 34. * age - 4.9 * age * age + 2. : 0.), R * 1.75);
    float spray = age < 6. ? 5. + 13. * sqrt(age) : 0.; low.xz = min(low.xz, -vec2(spray)); high.xz = max(high.xz, vec2(spray)); high.y = min(high.y, max(top + R * 1.7, 54.));
    vec3 a = (one.xyz + low - from) / way, b = (one.xyz + high - from) / way, near3 = min(a, b), far3 = max(a, b);
    float s0 = max(max(max(near3.x, near3.y), near3.z), 0.), s1 = min(min(min(far3.x, far3.y), far3.z), far); if (s1 <= s0) continue;
    float hot = 900. + 2300. * exp(-age / 1.9), stride = (s1 - s0) / ${STEPS}.; vec3 fire = blastLight[i]; vec3 heart = one.xyz + blown * .8 + vec3(0., top * .85, 0.);
    float facing = haze(dot(way, moonWay)) * 1.6 + .05;
    for (int n = 0; n < ${STEPS}; n++) {
      float s = s0 + (float(n) + dither) * stride; vec3 p = from + way * s, d = cloudAt(p, one, true); float mass = d.x + d.y; if (mass < .004) continue;
      float shade = 0., pace = R * .16; for (int m = 1; m <= ${SHADOW}; m++) { vec3 e = cloudAt(p + moonWay * pace * float(m * m) * .6, one, false); shade += (e.x + e.y) * pace * float(2 * m - 1) * .6; }
      vec3 white = mix(vec3(.30, .27, .25), vec3(.86, .9, .93), d.y / mass);
      float open = .35 + .65 * clamp((p.y - one.y) / (top + R), 0., 1.), inside = length(p - heart);
      vec3 lit = moonColor * (.55 * exp(-shade) + .45 * exp(-shade * .25)) * facing * 2.2 + skyColor * open * 2.2;
      lit += lampColor * lampAt(p) * lampShadow(p, .5) * 1.2 * exp(-thickness(p, lamp));
      lit += fire / (inside * inside + R * R * .5) * .11 * exp(-max(d.z, 0.) * .5);
      vec3 shine = blackBody(hot * (.64 + .56 * clamp(d.z * .95, -.3, .9))) * 620. * d.x / (mass + .001) * (1. - smoothstep(2., 4.5, age));
      float part = 1. - exp(-mass * stride), kept = exp(-thickness(from, p));
      light += clear * part * (white * lit + shine) * kept; deep += clear * part * s; weight += clear * part; clear *= 1. - part;
      if (clear < .015) { clear = 0.; break; }
    }
  }
  deep /= weight;
}`;

/** The first version, an orange ball. Only used until the clouds are there. */
export class Balls {
  constructor() {
    this.group = new THREE.Group();
    this.balls = Array.from({ length: DAY >= 4 ? 0 : 6 }, () => {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: '#ff7a18', transparent: true }));
      this.group.add(ball);
      return ball;
    });
  }

  update(t, list) {
    const now = list.filter((one) => t >= one.time && t < one.time + 3);
    this.balls.forEach((ball, i) => {
      ball.visible = i < now.length;
      if (!ball.visible) return;
      const age = (t - now[i].time) / 3;
      ball.position.copy(now[i].position);
      ball.scale.setScalar(2 + 9 * Math.sqrt(age));
      ball.material.opacity = 1 - age;
    });
  }
}
