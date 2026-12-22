// Everything between the surfaces and the eye: fog, the beam in it, the clouds of the explosions, and the water when the
// camera is in it. The beam and the clouds are walked through at a lower resolution, the even parts have a formula.
import * as THREE from 'three';
import { DAY } from './day.js';
import { blastCode } from './explosion.js';
import { BLASTS, common } from './light.js';

const SMALL = DAY >= 5 ? 2 : 1, BEAM = DAY >= 5 ? 20 : 90;
const vertexShader = 'out vec2 uv0; void main() { uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const head = `
precision highp float; precision highp sampler2D; precision highp sampler3D;
${common}
uniform sampler2D depth; uniform mat4 unproject, eyeWorld; uniform vec3 eye; uniform bool wet;
in vec2 uv0; out vec4 result;
float farAt(vec2 uv, out vec3 way) {
  float d = textureLod(depth, uv, 0.).r; vec4 v = unproject * vec4(vec3(uv, d) * 2. - 1., 1.), w = unproject * vec4(uv * 2. - 1., 1., 1.);
  way = normalize((eyeWorld * vec4(w.xyz / w.w, 0.)).xyz); return d >= 1. ? 6000. : length(v.xyz / v.w);
}`;

const walk = `${head}
${DAY >= 4 ? blastCode : ''}
// The part of a ray that lies in the cone of the beam.
bool cone(vec3 from, vec3 way, float far, out float a, out float b) {
  float k = cos(lampWide), dv = dot(way, lampWay); vec3 o = from - lamp; float od = dot(o, lampWay);
  float A = dv * dv - k * k, B = dv * od - k * k * dot(way, o), C = od * od - k * k * dot(o, o), D = B * B - A * C;
  a = 0.; b = far; if (D < 0.) return A > 0.;
  float q = sqrt(D), r0 = (-B - q) / A, r1 = (-B + q) / A; if (r0 > r1) { float r = r0; r0 = r1; r1 = r; }
  bool f0 = od + r0 * dv > 0., f1 = od + r1 * dv > 0.;
  if (A < 0.) { if (!f0 && !f1) return false; a = f0 ? r0 : 0.; b = f1 ? r1 : far; if (!f0) a = r1, b = far; }
  else { if (f0 && f1) { if (C > 0. && od > 0.) { if (r0 > 0.) b = r0; else a = r1; } else a = f1 ? r1 : r0; } else if (f0) { b = r0; } else if (f1) { a = r1; } else return false; }
  a = max(a, 0.); b = min(b, far); return b > a;
}
void main() {
  vec3 way, light = vec3(0.); float far = farAt(uv0, way), clear = 1., deep = 0., dither = ign(gl_FragCoord.xy), a, b;
  if (wet) { result = vec4(0., 0., 0., 1.); return; }
  ${DAY >= 4 ? 'blasts(eye, way, far, dither, light, clear, deep);' : ''}
  if (fogDensity > 0. && cone(eye, way, min(far, 900.), a, b)) {
    // Even steps in the angle seen from the lamp put most of them where the light is.
    float near = dot(lamp - eye, way), off = max(length(eye + way * near - lamp), .5), t0 = atan((a - near) / off), t1 = atan((b - near) / off); vec3 sum = vec3(0.);
    for (int i = 0; i < ${BEAM}; i++) {
      float s = near + off * tan(mix(t0, t1, (float(i) + dither) / ${BEAM}.)); vec3 p = eye + way * s; float r = distance(p, lamp);
      float wisp = .55 + .9 * textureLod(clouds, p * vec3(.011, .025, .011) - vec3(wind.x, 0., wind.y) * seconds * .008, 0.).r;
      float seen = lampAt(p) * lampShadow(p, .3) * fogAt(p.y) * wisp * haze(-dot(way, normalize(p - lamp))) * exp(-thickness(eye, p) - thickness(lamp, p));
      sum += seen * (off * off + (s - near) * (s - near)) / off * (t1 - t0) / ${BEAM}. * (clear < 1. && s > deep ? clear : 1.);
    }
    light += sum * lampColor * 21.;
  }
  if (clear < 1.) light += (1. - clear) * (skyColor * 1.1 + moonColor * .5 * haze(dot(way, moonWay))) * (1. - exp(-thickness(eye, eye + way * deep)));
  result = vec4(light, clear);
}`;

const finish = `${head}
uniform sampler2D scene, small; uniform vec2 smallSize; uniform float surface; uniform sampler2D bend[4];
// The light that fog throws towards the eye from a lamp without a shade, along a ray (Sun and others 2005, without the loss on the way to the lamp).
float halo(vec3 way, float far, vec3 at) { float s = dot(at - eye, way), h = max(length(at - eye - way * s), 1.2); return (atan((far - s) / h) - atan(-s / h)) / h; }
vec4 upsample(vec2 uv, float far) {
  ${SMALL === 1 ? 'return texture(small, uv);' : `vec2 at = uv * smallSize - .5; vec4 sum = vec4(0.); float all = 0.; vec3 none;
  for (int j = -1; j < 3; j++) for (int i = -1; i < 3; i++) {
    vec2 c = (floor(at) + vec2(i, j) + .5) / smallSize, d = (c * smallSize - .5 - at) / 1.6; float other = farAt(c, none);
    float w = exp(-dot(d, d) * 1.6) * (exp(-abs(other - far) / (.03 * far + .4)) + 1e-4); sum += textureLod(small, c, 0.) * w; all += w;
  }
  return sum / all;`}
}
void main() {
  vec3 way, color = texture(scene, uv0).rgb; float far = farAt(uv0, way); vec3 to = eye + way * far;
  if (wet) {
    // Water takes red first (Pope and Fry 1997), and the murk of a coast takes a bit of everything.
    vec3 take = vec3(.36, .085, .075); float depthNow = max(surface - eye.y, 0.); far = min(far, 400.);
    vec3 above = skyColor * 1.1 + moonColor * .5, kept = exp(-take * far);
    float up = way.y; vec3 deep = (take * .55 * vec3(.35, 1., 1.05) / (take + max(-up, 0.) * take + 1e-4)) * above * .3 * exp(-take * depthNow) * exp(1.6 * min(up, .6));
    color = color * kept + deep * (1. - kept);
    // Light that the waves bundle into shafts: how much the surface squeezes the light above each point.
    vec3 bent = normalize(vec3(-moonWay.x / 1.333, -.86, -moonWay.z / 1.333)); float shafts = 0., stride = min(far, 26.) / 24., dither = ign(gl_FragCoord.xy);
    for (int i = 0; i < 24; i++) {
      vec3 p = eye + way * (float(i) + dither) * stride; float down = surface - p.y; if (down < 0.) break;
      vec2 at = p.xz - bent.xz / bent.y * -down; float lens = -textureLod(bend[2], at / 71., 1.).z - textureLod(bend[2], at / 71., 1.).w;
      shafts += pow(clamp(.5 + lens * 2.2, 0., 1.6), 3.) * exp(-down * .13 - (float(i) + dither) * stride * .1) * stride;
    }
    color += moonColor * vec3(.06, .5, .52) * shafts * .05 * (.4 + 6. * phase(.6, -dot(way, bent)));
    for (int i = 0; i < ${BLASTS}; i++) if (blast[i].w >= 0.) color += blastLight[i] * vec3(.25, .9, .95) * halo(way, far, blast[i].xyz - vec3(0., 1., 0.)) * .004 * exp(-take * distance(eye, blast[i].xyz));
  } else {
    ${DAY >= 3 ? `float kept = exp(-thickness(eye, to)); color = color * kept + (skyColor * 1.1 + moonColor * .5 * haze(dot(way, moonWay))) * (1. - kept);
    vec4 air = upsample(uv0, far); color = color * air.a + air.rgb;` : `if (far < 5000.) color = mix(color, vec3(.115, .147, .188), clamp(far * fogDensity / 3., 0., 1.));`}
    ${DAY >= 6 ? `for (int i = 0; i < ${BLASTS}; i++) if (blast[i].w >= 0.) {
      vec3 at = blast[i].xyz + vec3(0., 4. + 6. * min(blast[i].w, 1.), 0.); float reach = min(far, 700.);
      color += blastLight[i] * fogDensity * halo(way, reach, at) * .16 * exp(-fogDensity * distance(eye, at)) * mix(.45, 1., air.a);
    }` : ''}
  }
  gl_FragColor = vec4(max(color, 0.) * 1.5, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (ign(gl_FragCoord.xy + 7.) - .5) / 255.;
}`;

export class Post {
  constructor(light, sea) {
    const shared = { ...light.uniforms, depth: { value: null }, unproject: { value: new THREE.Matrix4() }, eyeWorld: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, wet: { value: false } };
    this.walk = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader: walk, uniforms: shared, depthTest: false, depthWrite: false });
    this.finish = new THREE.ShaderMaterial({ vertexShader: vertexShader.replace('out', 'varying'), fragmentShader: finish.replace('in vec2 uv0; out vec4 result;', 'varying vec2 uv0;'), depthTest: false, depthWrite: false,
      uniforms: { ...shared, scene: { value: null }, small: { value: null }, smallSize: { value: new THREE.Vector2() }, surface: { value: 0 }, bend: { value: sea.gpu.bend } } });
    this.sea = sea;
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.small = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    shared.depth.value = this.scene.depthTexture;
    this.finish.uniforms.scene.value = this.scene.texture;
    this.finish.uniforms.small.value = this.small.texture;
  }

  resize(width, height) {
    this.scene.setSize(width, height);
    this.small.setSize(Math.ceil(width / SMALL), Math.ceil(height / SMALL));
    this.finish.uniforms.smallSize.value.set(this.small.width, this.small.height);
  }

  render(renderer, scene, camera, t) {
    const { unproject, eyeWorld, eye, wet, surface } = this.finish.uniforms;
    unproject.value.copy(camera.projectionMatrixInverse);
    eyeWorld.value.copy(camera.matrixWorld);
    eye.value.setFromMatrixPosition(camera.matrixWorld);
    surface.value = this.sea.near(eye.value.x, eye.value.z, t);
    wet.value = DAY >= 9 && eye.value.y < surface.value;
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);
    if (DAY >= 3) {
      this.quad.material = this.walk;
      renderer.setRenderTarget(this.small);
      renderer.render(this.quad, camera);
    }
    this.quad.material = this.finish;
    renderer.setRenderTarget(null);
    renderer.render(this.quad, camera);
  }
}
