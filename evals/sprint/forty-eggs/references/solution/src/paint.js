import * as THREE from 'three';
import { DAY } from './day.js';
import { RUST_BOX, rustYears } from './rust.js';

const OLD = new THREE.Color('#6b3a1e');
let years = null, known = '';

/** The rust of this car, worked out once for all cars of the kind. */
export function setBody(shape, data) {
  const now = JSON.stringify([data.scratches, data.seams]);
  if (DAY < 5 || now === known) return;
  known = now;
  years?.dispose();
  years = rustYears(shape, data);
}

/** The paint of one car, or of many when each instance brings its own age. */
export function paintFor(color, age, many = false) {
  const paint = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true });
  paint.userData.age = { value: age };
  if (DAY >= 5) {
    paint.customProgramCacheKey = () => `rust ${many}`;
    paint.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { rustYears: { value: years }, rustAge: paint.userData.age, rustLow: { value: RUST_BOX.low }, rustSize: { value: RUST_BOX.size } });
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
          varying vec3 vBody; varying float vAge, vShade; ${many ? 'attribute float age;' : 'uniform float rustAge;'}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBody = position; vAge = ${many ? 'age' : 'rustAge'}; vShade = color.r;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
          precision highp sampler3D; uniform sampler3D rustYears; uniform vec3 rustLow, rustSize; varying vec3 vBody; varying float vAge, vShade; float rusty = 0.0;
          float rustDot(vec3 p) { p = fract(p * vec3(0.1031, 0.11369, 0.13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
          float rustNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); i += 200.0;
            return mix(mix(mix(rustDot(i), rustDot(i + vec3(1,0,0)), f.x), mix(rustDot(i + vec3(0,1,0)), rustDot(i + vec3(1,1,0)), f.x), f.y),
              mix(mix(rustDot(i + vec3(0,0,1)), rustDot(i + vec3(1,0,1)), f.x), mix(rustDot(i + vec3(0,1,1)), rustDot(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float coarse = rustNoise(vBody * 90.0), fine = rustNoise(vBody * 260.0);
          float since = vAge - texture(rustYears, (vBody - rustLow) / rustSize).r * ${RUST_BOX.last.toFixed(1)} - (coarse - 0.5) * 3.0 - (fine - 0.5) * 2.0;
          rusty = smoothstep(0.0, 0.5, since);
          vec3 fresh = vec3(0.42, 0.135, 0.03), deep = vec3(0.105, 0.036, 0.017);
          vec3 rust = mix(fresh, deep, clamp(since / 14.0 + (coarse - 0.5) * 0.9, 0.0, 1.0)) * (0.7 + 0.6 * fine);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.35 * smoothstep(-1.6, 0.0, since)), rust * vShade, rusty);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.96, rusty);')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - rusty;');
    };
  }
  setAge(paint, color, age);
  return paint;
}

export function setAge(paint, color, age) {
  paint.color.set(color);
  if (DAY < 5) paint.color.lerp(OLD, Math.min(1, age / 40));
  paint.userData.age.value = age;
}
