import * as THREE from 'three';

const BLOOD = '#c01020', VEIN = '#2348c8';

export class Wall {
  static async build(scene, data) {
    const normal = await new THREE.TextureLoader().loadAsync('assets/skin_normal.jpg');
    return new Wall(scene, data, normal);
  }

  constructor(scene, data, normal) {
    this.data = data;
    this.random = seeded(data.seed);
    this.beat = { value: 0 };
    scene.add(this.skin(normal));
    this.paint = { artery: this.throbbing(BLOOD), vein: this.throbbing(VEIN) };
    this.list = Array.from({ length: data.vessels }, (_, id) => this.scribble(id));
    for (const vessel of this.list) scene.add(this.tube(vessel));
    this.marks = scene.add(new THREE.Group()).children.at(-1);
    this.reset();
  }

  reset() {
    this.wounds = new Map();
    this.lost = 0;
    this.marks.clear();
  }

  skin(normal) {
    const { length, height } = this.data.wall, plane = new THREE.PlaneGeometry(length, height, 240, 56).translate(length / 2, height / 2, 0);
    const at = plane.attributes.position, colors = [], pink = new THREE.Color('#d99a84'), sore = new THREE.Color('#b8604f'), waxy = new THREE.Color('#d9bd95');
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), blotch = Math.sin(x * 2.1 + 3 * Math.sin(y * 1.7)) * Math.sin(y * 3.3 + 2 * Math.sin(x * 1.3));
      at.setZ(i, bulge(x, y));
      colors.push(...pink.clone().lerp(blotch > 0 ? sore : waxy, Math.abs(blotch) * 0.55));
    }
    plane.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    plane.computeVertexNormals();
    normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
    normal.repeat.set(length / 0.7, height / 0.7);
    normal.anisotropy = 8;
    const skin = new THREE.Mesh(plane, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, normalMap: normal, normalScale: new THREE.Vector2(1.6, 1.6), clearcoat: 0.35, clearcoatRoughness: 0.4 }));
    skin.receiveShadow = true;
    return skin;
  }

  /** A vessel that wanders off somewhere. */
  scribble(id) {
    const { random } = this, { length, height } = this.data.wall;
    let x = random() * length, y = random() * height, way = random() * Math.PI * 2;
    const path = [[x, y]];
    for (let i = 0; i < 9; i++) {
      way += (random() - 0.5) * 1.5;
      x = Math.min(length, Math.max(0, x + Math.cos(way) * 0.09));
      y = Math.min(height, Math.max(0, y + Math.sin(way) * 0.09));
      path.push([x, y]);
    }
    return { id, parent: id && random() < 0.9 ? Math.floor(random() * id) : null, kind: random() < 0.5 ? 'artery' : 'vein', path, radius: 1.5 + random() * 4, depth: 0 };
  }

  /** A colour that swells with the heart, each vessel by its own size. */
  throbbing(color) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.beat = this.beat;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float beat; attribute float size;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position + normal * size * 0.3 * beat;');
    };
    return material;
  }

  tube({ path, radius, kind }) {
    const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, bulge(x, y))));
    const shape = new THREE.TubeGeometry(curve, 24, radius / 1000, 6);
    shape.setAttribute('size', new THREE.Float32BufferAttribute(new Float32Array(shape.attributes.position.count).fill(radius / 1000), 1));
    return new THREE.Mesh(shape, this.paint[kind]);
  }

  /** How far the heart is into its squeeze at time t, 0 to 1. */
  squeeze(t) { return Math.max(0, Math.sin(t * this.data.heart.rate / 60 * Math.PI * 2)) ** 2; }

  vessels() { return this.list; }
  radius(id, t) { return this.list[id].radius * (1 + 0.3 * this.squeeze(t)); }
  flow() { return 1; }
  pressure() { return { from: 90, to: 90 }; }
  supply() { return 1; }
  bleeding(id) { return this.wounds.has(id) ? 1 : 0; }

  /** The vessel under a point, or nothing when there is only skin. */
  nearest(x, y) {
    let best, close = 0.03;
    for (const vessel of this.list) for (const [px, py] of vessel.path) {
      const away = Math.hypot(px - x, py - y);
      if (away < close) [best, close] = [vessel, away];
    }
    return best;
  }

  cut(id) {
    if (this.wounds.has(id)) return;
    const { path } = this.list[id], [x, y] = path[path.length >> 1];
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.02, 24), new THREE.MeshStandardMaterial({ color: '#5a0008', roughness: 0.15 }));
    mark.position.set(x, y, bulge(x, y) + 0.008);
    this.marks.add(mark);
    this.wounds.set(id, mark);
  }

  step(dt) {
    for (const [id, mark] of this.wounds) {
      this.lost += this.bleeding(id) * dt;
      mark.scale.setScalar(Math.min(3, mark.scale.x + dt * 0.2));
    }
  }

  update(t) { this.beat.value = this.squeeze(t); }
}

/** The skin is not flat: metres in front of the plane of the wall. */
export function bulge(x, y) {
  return 0.005 * Math.sin(x * 4.1 + Math.sin(y * 3)) * Math.sin(y * 5.3 + Math.sin(x * 2.2)) + 0.004 * Math.sin(x * 9.7 + y * 4) * Math.sin(y * 11 - x * 3);
}

/** Random numbers that are the same every time. */
export function seeded(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
