import * as THREE from 'three';

const mod = (a, n) => ((a % n) + n) % n;
const square = (x, z, a = 0, b = 0) => (Math.floor(x / 16) + a + 4096) * 8192 + Math.floor(z / 16) + b + 4096;

/** The ground of a place: a closed road through points, or an even plane. */
export class Road {
  constructor(place) {
    this.width = place.road?.width ?? 7;
    this.edge = this.width / 2 + 1;
    this.grip = place.grip ?? 1;
    this.plane = place.plane ?? [0, 0];
    this.length = 0;
    if (place.road) this.build(place.road.points);
  }

  build(points) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), true, 'centripetal');
    curve.arcLengthDivisions = points.length * 60;
    this.length = curve.getLength();
    this.count = Math.round(this.length);
    this.spacing = this.length / this.count;
    this.points = curve.getSpacedPoints(this.count).slice(0, this.count);
    for (let pass = 0; pass < 8; pass++) {
      const y = this.points.map((p) => p.y);
      this.points.forEach((p, i) => { p.y = (y[mod(i - 2, this.count)] + y[mod(i - 1, this.count)] + 2 * y[i] + y[(i + 1) % this.count] + y[(i + 2) % this.count]) / 6; });
    }
    // Which points are near a place, by squares of 16 m.
    this.squares = new Map();
    this.points.forEach((p, i) => {
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const key = square(p.x, p.z, a, b);
        if (!this.squares.has(key)) this.squares.set(key, []);
        this.squares.get(key).push(i);
      }
    });
  }

  /** Where a point is along the road, and how far to the right of its middle. Null when there is no road near. */
  find(x, z) {
    const near = this.squares?.get(square(x, z));
    if (!near) return null;
    let best = 0, least = Infinity;
    for (const i of near) {
      const p = this.points[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < least) { least = d; best = i; }
    }
    let found = null;
    for (const i of [mod(best - 1, this.count), best]) {
      const a = this.points[i], b = this.points[(i + 1) % this.count], dx = b.x - a.x, dz = b.z - a.z, long = dx * dx + dz * dz;
      const t = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / long, 0, 1);
      const ox = x - a.x - dx * t, oz = z - a.z - dz * t, d = Math.hypot(ox, oz);
      if (!found || d < found.away) found = { away: d, along: (i + t) * this.spacing, side: d * Math.sign(-ox * dz + oz * dx || 1), y: a.y + (b.y - a.y) * t };
    }
    return found;
  }

  /** The place on the road: { position, heading }, heading in degrees, 0 is -z and 90 is +x. */
  at(along, side = 0) {
    const s = mod(along, this.length) / this.spacing, i = Math.floor(s) % this.count, t = s - Math.floor(s);
    const [o, a, b, c] = [-1, 0, 1, 2].map((k) => this.points[mod(i + k, this.count)]);
    const dx = THREE.MathUtils.lerp(b.x - o.x, c.x - a.x, t), dz = THREE.MathUtils.lerp(b.z - o.z, c.z - a.z, t), long = Math.hypot(dx, dz);
    const position = new THREE.Vector3().lerpVectors(a, b, t);
    position.x -= dz / long * side;
    position.z += dx / long * side;
    return { position, heading: THREE.MathUtils.radToDeg(Math.atan2(dx, -dz)) };
  }

  /** The height of the ground a wheel stands on. */
  height(x, z) {
    return this.length ? this.find(x, z)?.y ?? 0 : this.plane[0] * x + this.plane[1] * z;
  }

  /** The direction straight out of the ground. */
  normal(x, z, target = new THREE.Vector3()) {
    const d = 0.4;
    return target.set((this.height(x - d, z) - this.height(x + d, z)) / (2 * d), 1, (this.height(x, z - d) - this.height(x, z + d)) / (2 * d)).normalize();
  }
}
