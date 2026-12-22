import * as THREE from 'three';
import { bulge } from './skin.js';
import { seeded } from './random.js';

const DROPS = 2600, STAMPS = 6000, FALL = 9.81;

/** Blood that lies on a surface: a picture of how thick it is, drawn drop by drop. */
class Film {
  constructor(wide, high, across) {
    Object.assign(this, { wide, high });
    this.target = new THREE.WebGLRenderTarget(across, Math.round(across * high / wide), { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
    const shape = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2));
    this.spots = new THREE.InstancedBufferAttribute(new Float32Array(STAMPS * 4), 4);
    shape.setAttribute('spot', this.spots);
    this.mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      uniforms: { size: { value: new THREE.Vector2(wide, high) } }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 spot; uniform vec2 size; varying vec2 at; varying float much; void main() { at = position.xy; much = spot.w; gl_Position = vec4((spot.xy + position.xy * spot.z) / size * 2. - 1., 0., 1.); }',
      fragmentShader: 'varying vec2 at; varying float much; void main() { float d = dot(at, at); if (d > 1.) discard; gl_FragColor = vec4(vec3(much * (1. - d)), 1.); }',
    }));
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene().add(this.mesh);
    this.camera = new THREE.Camera();
    this.clear();
  }

  clear() { this.count = 0; this.wipe = true; }
  stamp(x, y, size, much) { if (this.count < STAMPS) this.spots.set([x, y, size, much], this.count++ * 4); }

  flush(renderer) {
    if (!this.count && !this.wipe) return;
    renderer.setRenderTarget(this.target);
    if (this.wipe) renderer.clear();
    renderer.autoClear = false;
    this.mesh.geometry.instanceCount = this.count;
    this.spots.needsUpdate = true;
    if (this.count) renderer.render(this.scene, this.camera);
    renderer.autoClear = true;
    renderer.setRenderTarget(null);
    this.count = 0;
    this.wipe = false;
  }

  /** A sheet that shows the blood on top of something else. */
  sheet() {
    const material = new THREE.MeshPhysicalMaterial({ color: '#6e0507', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.film = { value: this.target.texture };
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 spotUv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nspotUv = uv;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 spotUv; uniform sampler2D film;')
        .replace('#include <color_fragment>', 'float wet = texture2D(film, spotUv).r; diffuseColor.a *= smoothstep(.08, .3, wet); diffuseColor.rgb *= mix(1.7, .55, wet);');
    };
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(this.wide, this.high), material);
    sheet.receiveShadow = true;
    return sheet;
  }
}

/** Everything that comes out of a wound: the jet, the drops, what runs down the wall and what lies on the floor. */
export class Gore {
  constructor(scene, { wall: { length, height }, corridor: { width }, seed }) {
    Object.assign(this, { length, height, width, seed });
    this.wall = new Film(length, height, 4096);
    this.floor = new Film(length, width, 2048);
    this.across = new Film(length, height, 2048);
    const floor = this.floor.sheet(), across = this.across.sheet();
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(length / 2, 0.002, width / 2);
    across.rotation.y = Math.PI;
    across.position.set(length / 2, height / 2, width - 0.002);
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ color: '#8c0408', emissive: '#3a0004', roughness: 0.12, clearcoat: 1 }), DROPS);
    this.drops.frustumCulled = false;
    this.drops.castShadow = true;
    this.gashes = new THREE.Group();
    scene.add(floor, across, this.drops, this.gashes);
    this.reset();
  }

  reset() {
    this.random = seeded(this.seed + 7);
    this.flying = [];
    this.running = [];
    this.wounds = [];
    this.drops.count = 0;
    this.gashes.clear();
    for (const film of [this.wall, this.floor, this.across]) film.clear();
  }

  open({ id, path, radius, kind }) {
    const at = path[path.length >> 1], next = path[Math.min(path.length - 1, (path.length >> 1) + 1)], before = path[(path.length >> 1) - 1] || path[0];
    const turn = Math.atan2(next[1] - before[1], next[0] - before[0]) + 1.3, long = 0.009 + radius * 0.0035;
    const lens = (wide, high) => new THREE.ShapeGeometry(new THREE.Shape().moveTo(-wide, 0).quadraticCurveTo(0, high, wide, 0).quadraticCurveTo(0, -high, -wide, 0), 16);
    const lip = new THREE.Mesh(lens(long * 1.15, long * 0.62), new THREE.MeshPhysicalMaterial({ color: '#7d1712', roughness: 0.3, clearcoat: 1 }));
    const hole = new THREE.Mesh(lens(long, long * 0.36), new THREE.MeshPhysicalMaterial({ color: '#120001', roughness: 0.1, clearcoat: 1 }));
    hole.position.z = 0.0006;
    const gash = new THREE.Group().add(lip, hole);
    gash.position.set(at[0], at[1], bulge(...at) + 0.0025);
    gash.rotation.z = turn;
    this.gashes.add(gash);
    const { random } = this;
    this.wounds.push({ id, at, radius, spurts: kind === 'artery' && radius > 1.1, side: (random() - 0.5) * 0.7, lift: 0.12 + random() * 0.3, air: 0, wall: 0 });
  }

  step(dt, bleeding) {
    const { random } = this;
    for (const wound of this.wounds) {
      const rate = bleeding(wound.id), [x, y] = wound.at, z = bulge(x, y) + 0.004;
      if (rate <= 0) continue;
      // Metres per second through a hole of this size. A big artery reaches the other side of the corridor.
      const fast = Math.min(4.6, rate / (Math.PI * wound.radius ** 2)), jet = wound.spurts ? Math.min(1, fast / 1.2) : 0;
      wound.air += Math.min(1100, 130 + rate * 9) * jet * dt;
      for (; wound.air > 1; wound.air--) {
        const loose = 0.05 + random() ** 4 * 0.5, spread = () => (random() - 0.5) * loose, early = random() * dt;
        const push = fast * (0.82 + random() * 0.3), v = [(wound.side + spread()) * push, (wound.lift + spread()) * push, (1 + spread() * 0.4) * push];
        this.flying.push({ p: [x + v[0] * early, y + v[1] * early, z + v[2] * early], v, size: 0.0014 + random() ** 3 * 0.0042 });
      }
      wound.wall += rate * (1 - jet * 0.75) * dt;
      const portion = Math.max(0.09, rate * 0.16);
      for (; wound.wall > portion; wound.wall -= portion) if (this.running.length < 160) {
        this.running.push({ x: x + (random() - 0.5) * 0.02 * Math.min(1.5, rate * 0.5 + 0.1), y: y - 0.002, left: portion, wide: Math.min(0.0075, 0.0014 + Math.cbrt(portion) * 0.003) * (0.45 + 0.75 * random()), sway: random() * 99, bend: random() ** 2 * 1.6 });
      }
    }
    this.fly(dt);
    this.run(dt);
  }

  fly(dt) {
    const { random } = this;
    this.flying = this.flying.filter((drop) => {
      drop.v[1] -= FALL * dt;
      for (let k = 0; k < 3; k++) drop.p[k] += drop.v[k] * dt;
      const [x, y, z] = drop.p, splash = (film, a, b, more = 1) => {
        film.stamp(a, b, drop.size * (1.6 + random() * 2.2) * more, 0.5);
        film.stamp(a, b, drop.size * 7 * more, 0.012 * more);
        if (random() < 0.3) film.stamp(a + (random() - 0.5) * 0.07, b + (random() - 0.5) * 0.07, drop.size * 0.8, 0.5);
      };
      if (y <= 0) { splash(this.floor, x, this.width - z, 2); return false; }
      if (z >= this.width) { splash(this.across, this.length - x, y, 1.6); if (random() < 0.05) this.running.push({ film: this.across, x: this.length - x, y, left: 0.25, wide: 0.003, sway: random() * 99, bend: 0.4 }); return false; }
      return x > 0 && x < this.length;
    });
    if (this.flying.length > DROPS) this.flying.splice(0, this.flying.length - DROPS);
  }

  run(dt) {
    this.running = this.running.filter((stream) => {
      const film = stream.film || this.wall;
      let go = (0.03 + 0.17 * Math.min(1, stream.left)) * dt;
      for (; go > 0 && stream.left > 0 && stream.y > 0; go -= 0.0016) {
        stream.y -= 0.0016;
        stream.x += (0.0003 * Math.sin(stream.y * 23 + stream.sway) + 0.00045 * Math.sin(stream.y * 9 + stream.sway * 1.7) + 0.0002 * Math.sin(stream.y * 71)) * stream.bend;
        film.stamp(stream.x, stream.y, stream.wide * (0.75 + 0.25 * Math.sin(stream.sway + stream.y * 60)), 0.1);
        stream.left -= 0.00022 + stream.wide * 0.02;
      }
      if (stream.y <= 0 && stream.left > 0) {
        const near = this.random() ** 2 * 0.28;
        if (film === this.wall) this.floor.stamp(stream.x + (this.random() - 0.5) * 0.35, this.width - 0.01 - near, 0.03 + this.random() * 0.07, 0.09);
        return false;
      }
      return stream.left > 0;
    });
  }

  /** Puts the blood of this moment on the surfaces and into the air. */
  update(renderer) {
    for (const film of [this.wall, this.floor, this.across]) film.flush(renderer);
    const one = new THREE.Object3D(), ahead = new THREE.Vector3();
    this.flying.forEach(({ p, v, size }, i) => {
      const fast = Math.hypot(...v);
      one.position.set(...p);
      one.lookAt(ahead.set(p[0] + v[0], p[1] + v[1], p[2] + v[2]));
      one.scale.set(size, size, size * (1 + fast * 1.3));
      one.updateMatrix();
      this.drops.setMatrixAt(i, one.matrix);
    });
    this.drops.count = this.flying.length;
    this.drops.instanceMatrix.needsUpdate = true;
  }
}
