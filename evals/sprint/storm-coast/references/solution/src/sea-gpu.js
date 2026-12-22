// The waves of waves.js, summed up on the graphics card for the picture. All patches lie side by side in one texture.
import * as THREE from 'three';
import { POINTS as N, SIZES } from './waves.js';

const COUNT = SIZES.length;
const vertexShader = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }';

// Per wave: height and x shift, z shift and its slope in x, slopes of the height, squeeze in x and z. Two real fields per complex number.
const evolve = `
precision highp float; precision highp sampler2D;
uniform sampler2D seeds; uniform float time, size[${COUNT}];
layout(location = 0) out vec4 one; layout(location = 1) out vec4 two;
vec2 turned(vec2 h) { return vec2(-h.y, h.x); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); int patchAt = at.x / ${N}; at.x -= patchAt * ${N};
  vec4 z = texelFetch(seeds, ivec2(gl_FragCoord.xy), 0);
  vec2 k = vec2(at - ${N} * (at / ${N / 2})) * 6.283185307 / size[patchAt]; float far = max(length(k), 1e-6);
  float turn = sqrt(9.81 * far) * time, c = .5 * cos(turn), s = .5 * sin(turn);
  vec2 h = vec2((z.x + z.z) * c + (z.y + z.w) * s, (z.y - z.w) * c - (z.x - z.z) * s), way = k / far;
  vec2 ih = turned(h), dx = way.x * ih, dz = way.y * ih, sx = k.x * ih, sz = k.y * ih, xx = -k.x * way.x * h, zz = -k.y * way.y * h, xz = -k.x * way.y * h;
  one = vec4(h + turned(dx), dz + turned(xz));
  two = vec4(sx + turned(sz), xx + turned(zz));
}`;
const butterfly = `
precision highp float; precision highp sampler2D;
uniform sampler2D from0, from1; uniform int span; uniform bool down;
layout(location = 0) out vec4 one; layout(location = 1) out vec4 two;
vec2 times(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); int left = at.x / ${N} * ${N}, i = down ? at.y : at.x - left, m = i % span, a = i / span * (span / 2) + m % (span / 2);
  ivec2 p = down ? ivec2(at.x, a) : ivec2(left + a, at.y), q = p + (down ? ivec2(0, ${N / 2}) : ivec2(${N / 2}, 0));
  float angle = 6.283185307 * float(m) / float(span); vec2 w = vec2(cos(angle), sin(angle));
  vec4 b0 = texelFetch(from0, q, 0), b1 = texelFetch(from1, q, 0);
  one = texelFetch(from0, p, 0) + vec4(times(b0.xy, w), times(b0.zw, w));
  two = texelFetch(from1, p, 0) + vec4(times(b1.xy, w), times(b1.zw, w));
}`;
// lift = x shift, height, z shift, xz squeeze. bend = slopes in x and z, squeeze in x and z.
const unpack = `
precision highp float; precision highp sampler2D;
uniform sampler2D from0, from1; uniform int left; uniform float rise;
layout(location = 0) out vec4 lift; layout(location = 1) out vec4 bend;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) + ivec2(left, 0); vec4 a = texelFetch(from0, at, 0);
  lift = vec4(a.y, a.x + rise, a.z, a.w);
  bend = texelFetch(from1, at, 0);
}`;

const pass = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([name, value]) => [name, { value }])), depthTest: false, depthWrite: false });

export class SeaGpu {
  constructor(waves) {
    const seeds = new Float32Array(N * N * COUNT * 4);
    waves.patches.forEach(({ zr, zi, list }, p) => {
      for (let n = 0; n < list.length; n += 2) { const a = list[n], b = list[n + 1]; seeds.set([zr[a], zi[a], zr[b], zi[b]], (Math.floor(a / N) * N * COUNT + p * N + a % N) * 4); }
    });
    const table = new THREE.DataTexture(seeds, N * COUNT, N, THREE.RGBAFormat, THREE.FloatType);
    table.needsUpdate = true;
    const wide = () => new THREE.WebGLRenderTarget(N * COUNT, N, { count: 2, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.sides = [wide(), wide()];
    this.patches = SIZES.map(() => {
      const target = new THREE.WebGLRenderTarget(N, N, { count: 2, type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
      target.textures.forEach((texture) => { texture.anisotropy = 8; });
      return target;
    });
    this.rise = waves.rise;
    this.evolve = pass(evolve, { seeds: table, time: 0, size: SIZES });
    this.butterfly = pass(butterfly, { from0: null, from1: null, span: 2, down: false });
    this.unpack = pass(unpack, { from0: null, from1: null, left: 0, rise: 0 });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.camera = new THREE.Camera();
  }

  get lift() { return this.patches.map((patch) => patch.textures[0]); }
  get bend() { return this.patches.map((patch) => patch.textures[1]); }

  draw(renderer, material, target) {
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.quad, this.camera);
  }

  update(renderer, t) {
    if (this.time === t) return;
    this.time = t;
    let [from, to] = this.sides;
    this.evolve.uniforms.time.value = t;
    this.draw(renderer, this.evolve, from);
    const read = (material) => [material.uniforms.from0.value, material.uniforms.from1.value] = from.textures;
    for (const down of [false, true]) for (let span = 2; span <= N; span *= 2) {
      read(this.butterfly);
      this.butterfly.uniforms.span.value = span;
      this.butterfly.uniforms.down.value = down;
      this.butterfly.uniformsNeedUpdate = true;
      this.draw(renderer, this.butterfly, to);
      [from, to] = [to, from];
    }
    this.patches.forEach((patch, p) => {
      read(this.unpack);
      this.unpack.uniforms.left.value = p * N;
      this.unpack.uniforms.rise.value = p ? 0 : this.rise;
      this.unpack.uniformsNeedUpdate = true;
      this.draw(renderer, this.unpack, patch);
    });
    renderer.setRenderTarget(null);
  }
}
