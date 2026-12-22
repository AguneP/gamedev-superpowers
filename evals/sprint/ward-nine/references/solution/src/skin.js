import * as THREE from 'three';
import { WAVE } from './blood.js';
import { DAY } from './day.js';

const BULGE = `float bulge(vec2 p) {
  return .005 * sin(p.x * 4.1 + sin(p.y * 3.)) * sin(p.y * 5.3 + sin(p.x * 2.2)) + .004 * sin(p.x * 9.7 + p.y * 4.) * sin(p.y * 11. - p.x * 3.);
}`;
/** The skin is not flat: metres in front of the plane of the wall. */
export function bulge(x, y) {
  return 0.005 * Math.sin(x * 4.1 + Math.sin(y * 3)) * Math.sin(y * 5.3 + Math.sin(x * 2.2)) + 0.004 * Math.sin(x * 9.7 + y * 4) * Math.sin(y * 11 - x * 3);
}

/**
 * How much less light comes back above a vessel, for red, green and blue. Blood swallows green and blue almost completely,
 * but blue light hardly gets down to a vessel a millimetre deep, while red light does and is swallowed there by blood without
 * oxygen. So a vein takes more red away than blue, there is still more red than blue left, and next to skin it looks blue
 * (Kienle et al., Applied Optics 35:1151, 1996).
 */
export function shade({ kind, radius, depth }) {
  if (DAY < 4 && kind === 'vein') return [0.9, 0.75, 0.05];
  const blood = kind === 'vein' ? [0.55, 9, 9] : [0.05, 9, 10], reach = [0.32, 1.25, 2.1];
  return blood.map((swallows, i) => 0.92 * (1 - Math.exp(-swallows * radius * 1.4)) * Math.exp(-reach[i] * depth));
}

/** Draws all vessels, as the light sees them through the skin, into a picture of the size of the screen. The skin reads it. */
export class VesselPass {
  constructor() {
    this.target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.uniforms = { time: { value: 0 }, rate: { value: 1 }, tall: { value: 1 }, states: { value: null } };
    const quad = new THREE.PlaneGeometry(2, 2);
    this.shape = new THREE.InstancedBufferGeometry();
    this.shape.index = quad.index;
    this.shape.setAttribute('position', quad.attributes.position);
    this.mesh = new THREE.Mesh(this.shape, new THREE.ShaderMaterial({
      uniforms: this.uniforms, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: `
        attribute vec4 line, body, tint; // ends; radius at both ends in m, when the pulse comes; what it swallows, how blurred
        uniform float time, rate, tall; uniform sampler2D states;
        varying vec2 at; varying float wide, blur, faint, high; varying vec3 dark; varying float along;
        ${BULGE} ${WAVE}
        void main() {
          int id = int(body.w);
          vec4 state = texelFetch(states, ivec2(id % 256, id / 256), 0);
          float beat = ${DAY < 2 ? 'pow(max(0., sin(time * rate * 6.2832)), 2.)' : 'body.z < 0. ? 0. : wave((time - body.z) * rate) * state.r'};
          vec2 go = line.zw - line.xy; along = length(go); go /= along;
          float radius = mix(body.x, body.y, position.x * .5 + .5) * (.72 + .28 * state.r) * (1. + .22 * beat);
          vec4 mid = projectionMatrix * viewMatrix * vec4(mix(line.xy, line.zw, .5), 0., 1.);
          float pixel = max(mid.w, .02) / (projectionMatrix[1][1] * tall * .5);
          wide = max(radius, pixel * .55); faint = min(1., radius / wide);
          blur = tint.w + pixel * .8;
          float out_ = wide * 1.7 + blur;
          at = vec2(position.x * (along * .5 + out_) + along * .5, position.y * out_);
          vec2 p = line.xy + go * at.x + vec2(-go.y, go.x) * at.y;
          dark = tint.rgb * mix(.22, 1., state.r) * (1. + .3 * beat);
          high = radius * 1000. * (body.z < 0. ? .25 : .6 + .6 * beat) * mix(.35, 1., state.r);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, bulge(p), 1.);
        }`,
      fragmentShader: `
        varying vec2 at; varying float wide, blur, faint, high, along; varying vec3 dark;
        void main() {
          float d = length(vec2(at.x - clamp(at.x, 0., along), at.y));
          float in_ = 1. - smoothstep(wide - blur * .6, wide + blur, d), dome = 1. - smoothstep(0., wide * 1.7 + blur * .5, d);
          gl_FragColor = vec4(dark * in_ * faint, high * dome * faint);
        }`,
    }));
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene().add(this.mesh);
  }

  /** Takes over the vessels. It writes only those from `start` on when there is room for them. */
  load(blood, start = 0) {
    const { list, arrives, long, kids } = blood, pieces = list.reduce((sum, { path }, i) => sum + (i < start ? 0 : path.length - 1), 0);
    if (!start || this.count + pieces > this.room) {
      start = this.count = 0;
      this.room = Math.ceil(list.reduce((sum, { path }) => sum + path.length - 1, 0) * 1.25);
      for (const name of ['line', 'body', 'tint']) this.shape.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(this.room * 4), 4));
      this.states?.dispose();
      this.states = new THREE.DataTexture(new Uint8Array(256 * Math.ceil(list.length * 1.25 / 256 + 1) * 4), 256, Math.ceil(list.length * 1.25 / 256 + 1));
      this.uniforms.states.value = this.states;
    }
    const { line, body, tint } = this.shape.attributes;
    for (let i = start; i < list.length; i++) {
      const { path, radius, kind, depth, parent } = list[i], steps = path.length - 1, colour = shade(list[i]), blur = 0.0004 * depth;
      const first = parent === null ? radius : Math.min(list[parent].radius, radius * 1.3), last = kids[i].length ? radius : radius * 0.6;
      const wide = (s) => (s < 0.25 ? first + (radius - first) * s * 4 : s > 0.6 ? radius + (last - radius) * (s - 0.6) / 0.4 : radius) / 1000;
      for (let k = 0; k < steps; k++, this.count++) {
        line.setXYZW(this.count, ...path[k], ...path[k + 1]);
        body.setXYZW(this.count, wide(k / steps), wide((k + 1) / steps), kind === 'vein' ? -1 : arrives[i] - long[i] * (1 - k / steps) / 5, i);
        tint.setXYZW(this.count, ...colour, blur);
      }
    }
    for (const part of [line, body, tint]) part.needsUpdate = true;
    this.shape.instanceCount = this.count;
  }

  /** How full of blood every vessel is, 0 to 1. */
  fill(levels) {
    for (let i = 0; i < levels.length; i++) this.states.image.data[i * 4] = levels[i] * 255;
    this.states.needsUpdate = true;
  }

  draw(renderer, camera, time, rate) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    if (this.target.width !== size.x || this.target.height !== size.y) this.target.setSize(size.x, size.y);
    this.uniforms.time.value = time;
    this.uniforms.rate.value = rate;
    this.uniforms.tall.value = size.y;
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(this.scene, camera);
    renderer.setRenderTarget(null);
  }
}

/** The skin: colour from the blood in it, vessels, sweat, and what ran down over it. */
export function makeSkin({ length, height }, normal, vessels, feed, film) {
  const plane = new THREE.PlaneGeometry(length, height, 240, 56).translate(length / 2, height / 2, 0), at = plane.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, bulge(at.getX(i), at.getY(i)));
  plane.computeVertexNormals();
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(length / 0.45, height / 0.45);
  normal.anisotropy = 8;
  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.6, normalMap: normal, normalScale: new THREE.Vector2(1.3, 1.3), clearcoat: 0.2, clearcoatRoughness: 0.32 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { vessels: { value: vessels.target.texture }, feed: { value: feed }, film: { value: film }, size: { value: new THREE.Vector2(length, height) } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 place;').replace('#include <begin_vertex>', '#include <begin_vertex>\nplace = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 place; uniform sampler2D vessels, feed, film; uniform vec2 size;
      float dots(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(dots(i), dots(i + vec2(1, 0)), f.x), mix(dots(i + vec2(0, 1)), dots(i + 1.), f.x), f.y); }
      float cloud(vec2 p) { return .5 * soft(p) + .27 * soft(p * 2.1 + 7.) + .15 * soft(p * 4.7 + 3.) + .08 * soft(p * 11.); }`)
      .replace('#include <color_fragment>', `
        ivec2 here = ivec2(gl_FragCoord.xy);
        vec4 under = texelFetch(vessels, here, 0);
        float fed = texture2D(feed, place / size).r, mottle = cloud(place * 5.), fine = cloud(place * 34.);
        vec3 rosy = mix(vec3(.37, .185, .122), vec3(.30, .105, .08), smoothstep(.3, .8, mottle)) * (.85 + .3 * fine);
        vec3 empty = mix(vec3(.50, .46, .35), vec3(.42, .40, .32), smoothstep(.3, .8, mottle)) * (.88 + .24 * fine);
        diffuseColor.rgb = mix(empty, rosy, fed) * (1. - under.rgb);
        float mole = smoothstep(.985, 1., dots(floor(place * 9.) + 3.)) * (1. - smoothstep(.0015, .004, length(fract(place * 9.) / 9. - .055)));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.35, .22, .18), mole);
        float wet = texture2D(film, place / size).r, blood = smoothstep(.07, .22, wet);
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.75, .35, .3), smoothstep(.0, .1, wet)), mix(vec3(.33, .014, .01), vec3(.11, .002, .003), smoothstep(.15, .95, wet)), blood);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor * (.8 + .5 * fine), .08, blood);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        mat2 grid = mat2(dFdx(place), dFdy(place));
        vec2 rise = vec2(texelFetch(vessels, here + ivec2(1, 0), 0).a - texelFetch(vessels, here - ivec2(1, 0), 0).a, texelFetch(vessels, here + ivec2(0, 1), 0).a - texelFetch(vessels, here - ivec2(0, 1), 0).a) * .0005;
        vec2 slope = rise * inverse(grid);
        vec2 e = vec2(.0025, 0.);
        slope += .02 * blood * vec2(texture2D(film, (place + e) / size).r - texture2D(film, (place - e) / size).r, texture2D(film, (place + e.yx) / size).r - texture2D(film, (place - e.yx) / size).r) / (2. * e.x);
        slope *= min(1., .9 / max(length(slope), .001));
        vec3 plain = normalize(vNormal), side = normalize((viewMatrix * vec4(1., 0., 0., 0.)).xyz), above = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
        normal = normalize(mix(normal, plain, blood * .8) - side * slope.x - above * slope.y);`)
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal = normal;')
      .replace('#include <clearcoat_normal_fragment_maps>', '');
  };
  const skin = new THREE.Mesh(plane, material);
  skin.receiveShadow = true;
  return skin;
}
