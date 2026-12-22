// What the water, the fog and the explosions have to agree on: the lamp and its shadow, the moon, the fog, the light of a blast.
import * as THREE from 'three';
import { beamDirection } from './world.js';
import { DAY } from './day.js';

export const BLASTS = 4;
const half = (data) => THREE.MathUtils.degToRad(data.lighthouse.width / 2);

export const common = `
uniform vec3 lamp, lampWay, lampColor; uniform float lampWide; uniform sampler2D lampMap; uniform mat4 lampMatrix;
uniform vec3 moonWay, moonColor, skyColor; uniform float fogDensity, seconds; uniform vec2 wind;
uniform vec4 blast[${BLASTS}];       // where, and its age. An age below 0 is none
uniform vec3 blastLight[${BLASTS}];  // what the fireball sends out in all directions
uniform sampler3D clouds;
const float PI = 3.14159265;

float phase(float g, float c) { return (1. - g * g) / (4. * PI * pow(1. + g * g - 2. * g * c, 1.5)); }
float haze(float c) { return .65 * phase(.78, c) + .35 * phase(-.15, c); }  // fog throws most light forwards
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

// The fog is even up to 40 m and thins out above.
float under(float y) { return y < 40. ? y : 40. + 22. * (1. - exp(-(y - 40.) / 22.)); }
float fogAt(float y) { return fogDensity * (y < 40. ? 1. : exp(-(y - 40.) / 22.)); }
float thickness(vec3 from, vec3 to) {
  float up = to.y - from.y, far = distance(from, to);
  return abs(up) < .05 ? fogAt(from.y) * far : fogDensity * far * (under(to.y) - under(from.y)) / up;
}

float lampShadow(vec3 p, float bias) {
  vec4 c = lampMatrix * vec4(p, 1.); vec3 s = c.xyz / c.w * .5 + .5;
  if (c.w <= 0. || any(lessThan(s.xy, vec2(0.))) || any(greaterThan(s.xy, vec2(1.)))) return 1.;
  return step(s.z - bias / c.w, textureLod(lampMap, s.xy, 0.).r);
}
// The light of the beam that arrives at a place, before fog and shadow. The beam opens as if it came from a point behind the lamp.
float lampAt(vec3 p) {
  vec3 v = p - lamp; float far = length(v), off = acos(clamp(dot(v / max(far, 1e-3), lampWay), -1., 1.)) / lampWide;
  return smoothstep(1., .45, off) / ((far + 12.) * (far + 12.));
}
`;

export class Light {
  constructor(data, sky, clouds) {
    this.data = data;
    const picture = document.createElement('canvas'), pen = picture.getContext('2d', { willReadFrequently: true });
    picture.width = 64; picture.height = 32;
    pen.drawImage(sky.image, 0, 0, 64, 32);
    const pixels = pen.getImageData(0, 0, 64, 15).data, mean = new THREE.Color(0, 0, 0), one = new THREE.Color();
    for (let i = 0; i < pixels.length; i += 4) mean.add(one.setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, THREE.SRGBColorSpace));
    mean.multiplyScalar(4 / pixels.length);
    this.map = new THREE.WebGLRenderTarget(1024, 1024, { depthTexture: new THREE.DepthTexture(1024, 1024, THREE.UnsignedIntType) });
    this.camera = new THREE.PerspectiveCamera(data.lighthouse.width + 1.5, 1, 4, 700);
    this.plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const wind = new THREE.Vector2(...data.wind.toward).normalize().multiplyScalar(data.wind.speed);
    const list = (make) => ({ value: Array.from({ length: BLASTS }, make) });
    this.uniforms = {
      lamp: { value: new THREE.Vector3(...data.lighthouse.position) }, lampWay: { value: new THREE.Vector3() }, lampWide: { value: half(data) },
      lampColor: { value: new THREE.Color(1, 0.8, 0.5).multiplyScalar(data.lighthouse.light * 5200) },
      lampMap: { value: this.map.depthTexture }, lampMatrix: { value: new THREE.Matrix4() },
      moonWay: { value: new THREE.Vector3(...data.moon).normalize() }, moonColor: { value: new THREE.Color(0.5, 0.62, 0.8).multiplyScalar(0.55) }, skyColor: { value: mean },
      fogDensity: { value: data.fog.density }, seconds: { value: 0 }, wind: { value: wind },
      blast: list(() => new THREE.Vector4(0, 0, 0, -1)), blastLight: list(() => new THREE.Vector3()), clouds: { value: clouds },
    };
  }

  /** Points the beam, draws what stands in it from the lamp, and lists the blasts. leave = things that throw no shadow. */
  update(renderer, scene, t, list, leave) {
    const { lamp, lampWay, lampMatrix, seconds, blast, blastLight } = this.uniforms;
    seconds.value = t;
    lampWay.value.set(...beamDirection(this.data.lighthouse, t)).normalize();
    this.camera.position.copy(lamp.value);
    this.camera.lookAt(lamp.value.clone().add(lampWay.value));
    this.camera.updateMatrixWorld();
    lampMatrix.value.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    if (DAY >= 3) {
      const shown = leave.filter((thing) => thing.visible), background = scene.background;
      shown.forEach((thing) => { thing.visible = false; });
      scene.background = null;
      scene.overrideMaterial = this.plain;
      renderer.setRenderTarget(this.map);
      renderer.clear();
      renderer.render(scene, this.camera);
      renderer.setRenderTarget(null);
      scene.overrideMaterial = null;
      scene.background = background;
      shown.forEach((thing) => { thing.visible = true; });
    }
    const now = DAY >= 4 ? list.filter((one) => t >= one.time && t < one.time + 18).slice(-BLASTS) : [];
    for (let i = 0; i < BLASTS; i++) {
      const one = now[i], age = one ? t - one.time : -1;
      blast.value[i].set(one?.position.x ?? 0, one?.position.y ?? 0, one?.position.z ?? 0, age);
      blastLight.value[i].set(...(one ? fireLight(age) : [0, 0, 0]));
    }
  }
}

/** How hot the middle of a fireball is, in kelvin. */
export const heat = (age) => 900 + 2300 * Math.exp(-age / 1.9);
/** The light a black body sends out in red, green and blue, 1 for the white of daylight. */
export const glow = (kelvin) => [23587, 26160, 30942].map((c) => (Math.exp(c / 6500) - 1) / (Math.exp(c / kelvin) - 1));
/** The light of the whole blast: a white flash of a few hundredths of a second, then the glowing gas. */
export function fireLight(age) {
  const size = 3 + 8 * (1 - Math.exp(-age * 5)), flash = 5200 * Math.exp(-age / 0.055);
  return glow(heat(age) * 0.93).map((c, i) => c * 420 * size * size + flash * [1, 0.9, 0.72][i]);
}
