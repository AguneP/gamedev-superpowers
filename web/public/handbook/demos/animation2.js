// Ragdolls and physical animation: two 12-body robots run the same clip, jump, and are hit from behind
// at the top of the jump. From then on a 2D position-based rigid-body solver (XPBD-style substeps, rigid
// constraints) moves every bone: point joints, angle limits, floor contact with Coulomb friction, and
// stable PD motors that pull each joint toward the clip. Fixed 60 Hz step, deterministic.
(() => {
  const { U, define } = window.Demo;
  const { C } = U;
  const PI = Math.PI, TAU = 2 * PI;
  const wrap = (a) => a - TAU * Math.round(a / TAU);

  // ---------------------------------------------------------------- skeleton
  // Each body is a capsule along its local x axis, from -hl (joint with its parent) to +hl.
  // [name, parent, attach x on parent, rest angle to parent, hl, r, limit lo, limit hi, mass (good rig)]
  const D = PI / 180;
  const SPEC = [
    ['pelvis', -1, 0, 0, 5, 6.5, 0, 0, 11],
    ['belly', 0, 5, 0, 4, 6, -25 * D, 25 * D, 8],
    ['chest', 1, 4, 0, 6, 7.5, -25 * D, 25 * D, 12],
    ['head', 2, 6, 0, 6, 7, -45 * D, 45 * D, 5],
    ['arm', 2, 4, PI, 8, 3.5, -160 * D, 60 * D, 2.2],
    ['forearm', 4, 8, 0, 7.5, 3, -140 * D, 0, 1.6],
    ['arm', 2, 4, PI, 8, 3.5, -160 * D, 60 * D, 2.2],
    ['forearm', 6, 8, 0, 7.5, 3, -140 * D, 0, 1.6],
    ['thigh', 0, -5, PI, 9, 4.5, -110 * D, 25 * D, 7],
    ['shin', 8, 9, 0, 9, 3.5, 0, 140 * D, 4],
    ['thigh', 0, -5, PI, 9, 4.5, -110 * D, 25 * D, 7],
    ['shin', 10, 9, 0, 9, 3.5, 0, 140 * D, 4],
  ];
  const K = 1.3; // figure scale
  for (const s of SPEC) { s[2] *= K; s[4] *= K; s[5] *= K; }
  const N = SPEC.length, TOTAL = 70;
  const FAR = new Set([4, 5, 8, 9]);
  // the broken rig alternates heavy and light bodies, so every connected pair differs by the full ratio
  const HEAVY = new Set([0, 2, 5, 7, 9, 11]);
  const SHINS = [9, 11];
  // collision points per body in local coords: [x, y, radius]
  const POINTS = SPEC.map(([name, , , , hl, r]) => name === 'head' ? [[K, 0, 8 * K]] : name === 'shin' ? [[-hl, 0, r], [hl, 0, r], [hl - K, -6 * K, 2 * K]] : [[-hl, 0, r], [hl, 0, r]]);

  // ---------------------------------------------------------------- the animation clip
  const X0 = 22, VR = 90, TJ = 0.75, VJ = 330, G = 900, TL = TJ + (2 * VJ) / G, TS = 1.1, FLOOR = 238;
  const smooth = (u) => { u = U.clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  function poseRun(t, th) {
    const f = TAU * t * 2.2;
    th[1] = 0.1; th[2] = 0.08; th[3] = -0.12;
    [[8, 9, 4, 5, f], [10, 11, 6, 7, f + PI]].forEach(([hip, knee, sh, el, p]) => {
      th[hip] = -0.3 - 0.7 * Math.sin(p); th[knee] = 0.3 + 1.3 * Math.max(0, Math.cos(p));
      th[sh] = -0.2 + 0.9 * Math.sin(p); th[el] = -1.5;
    });
    return 0.14;
  }
  function poseReach(t, th) {
    th[1] = 0.04; th[2] = 0.02; th[3] = -0.1;
    th[8] = -0.55; th[9] = 0.12; th[10] = 0.12; th[11] = 0.04;
    th[4] = -2.3; th[5] = -0.35; th[6] = -1.9; th[7] = -0.5;
    return 0.08;
  }
  function poseWalk(t, th) {
    const f = TAU * t * 0.95;
    th[1] = 0.02; th[2] = 0.02; th[3] = 0;
    [[8, 9, 4, 5, f], [10, 11, 6, 7, f + PI]].forEach(([hip, knee, sh, el, p]) => {
      th[hip] = -0.12 - 0.42 * Math.sin(p); th[knee] = 0.12 + 0.75 * Math.max(0, Math.cos(p));
      th[sh] = 0.38 * Math.sin(p); th[el] = -0.35;
    });
    return 0.03;
  }
  const tmpA = new Float64Array(N), tmpB = new Float64Array(N);
  function blendPose(fa, fb, u, t, th) {
    const la = fa(t, tmpA), lb = fb(t, tmpB);
    for (let j = 1; j < N; j++) th[j] = U.lerp(tmpA[j], tmpB[j], u);
    return U.lerp(la, lb, u);
  }
  // forward kinematics: root pose + relative angles -> body centers and angles
  function fk(rx, ry, ra, th, out) {
    out.x[0] = rx; out.y[0] = ry; out.a[0] = ra;
    for (let j = 1; j < N; j++) {
      const [, p, ax, ref, hl] = SPEC[j], pa = out.a[p];
      const jx = out.x[p] + Math.cos(pa) * ax, jy = out.y[p] + Math.sin(pa) * ax, a = pa + ref + th[j];
      out.x[j] = jx + Math.cos(a) * hl; out.y[j] = jy + Math.sin(a) * hl; out.a[j] = a;
    }
    return out;
  }
  const FKT = { x: new Float64Array(N), y: new Float64Array(N), a: new Float64Array(N) };
  // root height that puts the lowest foot point on the floor
  function standY(ra, th) {
    fk(0, 0, ra, th, FKT);
    let low = -1e9;
    for (const j of SHINS) for (const [lx, ly, r] of POINTS[j]) {
      const a = FKT.a[j]; low = Math.max(low, FKT.y[j] + Math.sin(a) * lx + Math.cos(a) * ly + r);
    }
    return FLOOR - low;
  }
  // clip(t) -> {x, y, a, th, stand}: what the animation wants at time t
  function clip(t, out) {
    const th = out.th;
    let lean;
    if (t < TJ) lean = poseRun(t, th);
    else if (t < TL) lean = blendPose(poseRun, poseReach, smooth((t - TJ) / 0.12), t, th);
    else lean = blendPose(poseReach, poseWalk, smooth((t - TL) / 0.35), t - TL, th);
    const a = -PI / 2 + lean, stand = standY(a, th), tau = t - TJ;
    const lift = t > TJ && t < TL ? VJ * tau - (G / 2) * tau * tau : 0;
    let x = X0 + VR * Math.min(t, TL);
    if (t > TL) { const s = t - TL; x += 22 * s + (VR - 22) * 0.12 * (1 - Math.exp(-s / 0.12)); }
    out.x = Math.min(x, 276); out.y = stand - Math.max(0, lift); out.a = a; out.stand = stand;
    return out;
  }
  const newClip = () => ({ x: 0, y: 0, a: 0, stand: 0, th: new Float64Array(N) });

  // ---------------------------------------------------------------- the rig
  function rig(ratio, limits) {
    const m = SPEC.map((s, j) => (ratio ? (HEAVY.has(j) ? ratio : 1) : s[8]));
    const sum = m.reduce((a, b) => a + b, 0);
    const b = { limits, x: new Float64Array(N), y: new Float64Array(N), a: new Float64Array(N), vx: new Float64Array(N), vy: new Float64Array(N), w: new Float64Array(N),
      px: new Float64Array(N), py: new Float64Array(N), pa: new Float64Array(N), m: new Float64Array(N), iM: new Float64Array(N), I: new Float64Array(N), iI: new Float64Array(N),
      Isub: new Float64Array(N), contacts: [], support: 0, ratio: 0 };
    for (let j = 0; j < N; j++) {
      const [, , , , hl, r] = SPEC[j];
      b.m[j] = (m[j] * TOTAL) / sum; b.iM[j] = 1 / b.m[j];
      b.I[j] = (b.m[j] * ((2 * hl) ** 2 + (2 * r) ** 2)) / 12; b.iI[j] = 1 / b.I[j];
    }
    for (let j = 1; j < N; j++) { const p = SPEC[j][1]; b.ratio = Math.max(b.ratio, b.m[j] / b.m[p], b.m[p] / b.m[j]); }
    // inertia of each joint's subtree about the joint, in the rest pose: sets the motor gains
    fk(0, 0, -PI / 2, new Float64Array(N), FKT);
    const kids = (j) => [j, ...SPEC.map((s, k) => k).filter((k) => SPEC[k][1] === j).flatMap(kids)];
    for (let j = 0; j < N; j++) {
      const [, , , , hl] = SPEC[j], jx = FKT.x[j] - Math.cos(FKT.a[j]) * hl, jy = FKT.y[j] - Math.sin(FKT.a[j]) * hl;
      for (const k of kids(j)) b.Isub[j] += b.I[k] + b.m[k] * ((FKT.x[k] - jx) ** 2 + (FKT.y[k] - jy) ** 2);
    }
    b.Isub[0] = 0; for (let k = 0; k < N; k++) b.Isub[0] += b.I[k] + b.m[k] * ((FKT.x[k] - FKT.x[0]) ** 2 + (FKT.y[k] - FKT.y[0]) ** 2);
    return b;
  }
  const SLACK = 0.25; // a joint counts as bent past its limit beyond this (rad)
  const relAngle = (b, j) => wrap(b.a[j] - b.a[SPEC[j][1]] - SPEC[j][3]);

  function setFromClip(b, c) { fk(c.x, c.y, c.a, c.th, b); }

  // impulse p at world offset (rx, ry) from body j's center
  function impulse(b, j, rx, ry, px, py) {
    b.vx[j] += px * b.iM[j]; b.vy[j] += py * b.iM[j]; b.w[j] += b.iI[j] * (rx * py - ry * px);
  }
  // position correction p (already divided by the generalized mass) at offset (rx, ry)
  function nudge(b, j, rx, ry, px, py) {
    b.x[j] += px * b.iM[j]; b.y[j] += py * b.iM[j]; b.a[j] += b.iI[j] * (rx * py - ry * px);
  }
  const wGen = (b, j, rx, ry, nx, ny) => b.iM[j] + b.iI[j] * (rx * ny - ry * nx) ** 2;

  // stable PD (Tan, Liu, Turk 2011): uses the next step's velocity, so stiff gains cannot explode
  function stablePD(v, err, kp, kd, h, w) { return (v + h * w * kp * err) / (1 + h * w * (kp * h + kd)) - v; }

  // point joints: move the two attach points together, split by generalized inverse mass
  function joints(b) {
    for (let j = 1; j < N; j++) {
      const [, p, ax, , hl] = SPEC[j];
      const rax = Math.cos(b.a[p]) * ax, ray = Math.sin(b.a[p]) * ax, rbx = -Math.cos(b.a[j]) * hl, rby = -Math.sin(b.a[j]) * hl;
      const dx = b.x[j] + rbx - b.x[p] - rax, dy = b.y[j] + rby - b.y[p] - ray, d = Math.hypot(dx, dy);
      if (d < 1e-9) continue;
      const nx = dx / d, ny = dy / d, lam = d / (wGen(b, p, rax, ray, nx, ny) + wGen(b, j, rbx, rby, nx, ny));
      nudge(b, p, rax, ray, nx * lam, ny * lam); nudge(b, j, rbx, rby, -nx * lam, -ny * lam);
    }
  }

  function substep(b, h, c, strength) {
    // 1. motors: torque = kp * error - kd * angular velocity, +torque on the child, -torque on the parent
    if (strength > 0) {
      const om = TAU * 7;
      for (let j = 1; j < N; j++) {
        const p = SPEC[j][1], wsum = b.iI[j] + b.iI[p];
        const kp = strength * b.Isub[j] * om * om, kd = strength * 2 * b.Isub[j] * om;
        const dv = stablePD(b.w[j] - b.w[p], wrap(c.th[j] - relAngle(b, j)), kp, kd, h, wsum) / wsum;
        b.w[j] += b.iI[j] * dv; b.w[p] -= b.iI[p] * dv;
      }
      // the pelvis is held upright and at standing height while a foot is (or just was) on the floor
      if (b.support > 0) {
        const s = strength, M = TOTAL, oy = TAU * 2.5, ox = TAU * 0.8, oa = TAU * 2.5;
        b.vy[0] -= (s * M * G * h) / b.m[0];
        b.vy[0] += stablePD(b.vy[0], c.stand - b.y[0], s * M * oy * oy, s * 2 * M * oy, h, b.iM[0]);
        b.vx[0] += stablePD(b.vx[0], c.x - b.x[0], s * M * ox * ox, s * 2 * M * ox, h, b.iM[0]);
        b.w[0] += stablePD(b.w[0], wrap(c.a - b.a[0]), s * b.Isub[0] * oa * oa, s * 2 * b.Isub[0] * oa, h, b.iI[0]);
      }
    }
    // 2. integrate
    for (let j = 0; j < N; j++) {
      b.px[j] = b.x[j]; b.py[j] = b.y[j]; b.pa[j] = b.a[j];
      b.vy[j] += G * h;
      b.x[j] += b.vx[j] * h; b.y[j] += b.vy[j] * h; b.a[j] += b.w[j] * h;
    }
    // 3. angle limits: an equal and opposite turn on parent and child, split by inverse inertia
    if (b.limits) for (let j = 1; j < N; j++) {
      const [, p, , , , , lo, hi] = SPEC[j], th = relAngle(b, j);
      const err = th < lo ? th - lo : th > hi ? th - hi : 0;
      if (!err) continue;
      const k = err / (b.iI[p] + b.iI[j]);
      b.a[p] += b.iI[p] * k; b.a[j] -= b.iI[j] * k;
    }
    // 4. joints: attach points meet (one Gauss-Seidel pass)
    joints(b);
    // 5. floor contact with static friction
    b.contacts.length = 0; b.support -= h;
    for (let j = 0; j < N; j++) for (const [lx, ly, r] of POINTS[j]) {
      const ca = Math.cos(b.a[j]), sa = Math.sin(b.a[j]), rx = ca * lx - sa * ly, ry = sa * lx + ca * ly;
      const pen = b.y[j] + ry + r - FLOOR;
      if (pen <= 0) continue;
      const lam = pen / wGen(b, j, rx, ry, 0, -1);
      nudge(b, j, rx, ry, 0, -lam);
      const cp = Math.cos(b.pa[j]), sp = Math.sin(b.pa[j]);
      const ca2 = Math.cos(b.a[j]), sa2 = Math.sin(b.a[j]), rx2 = ca2 * lx - sa2 * ly, ry2 = sa2 * lx + ca2 * ly;
      const slide = b.x[j] + rx2 - (b.px[j] + cp * lx - sp * ly);
      if (Math.abs(slide) < 0.9 * pen) nudge(b, j, rx2, ry2, -slide / wGen(b, j, rx2, ry2, 1, 0), 0);
      b.contacts.push([j, lx, ly, lam]);
      if (j === 9 || j === 11) b.support = 0.2;
    }
    // 6. velocities from positions, then dynamic friction
    for (let j = 0; j < N; j++) {
      b.vx[j] = (b.x[j] - b.px[j]) / h; b.vy[j] = (b.y[j] - b.py[j]) / h; b.w[j] = wrap(b.a[j] - b.pa[j]) / h;
    }
    for (const [j, lx, ly, lam] of b.contacts) {
      const ca = Math.cos(b.a[j]), sa = Math.sin(b.a[j]), rx = ca * lx - sa * ly, ry = sa * lx + ca * ly;
      const vt = b.vx[j] - b.w[j] * ry, wt = wGen(b, j, rx, ry, 1, 0);
      const dv = -Math.sign(vt) * Math.min(Math.abs(vt), (0.7 * lam) / h);
      impulse(b, j, rx, ry, dv / wt, 0);
      const vn = b.vy[j] + b.w[j] * rx;
      if (vn > 0) impulse(b, j, rx, ry, 0, -vn / wGen(b, j, rx, ry, 0, 1));
    }
  }

  function measure(b, c) {
    let gap = 0, bent = 0, speed = 0, err = 0;
    for (let j = 1; j < N; j++) {
      const [, p, ax, , hl, , lo, hi] = SPEC[j];
      const gx = b.x[j] - Math.cos(b.a[j]) * hl - b.x[p] - Math.cos(b.a[p]) * ax, gy = b.y[j] - Math.sin(b.a[j]) * hl - b.y[p] - Math.sin(b.a[p]) * ax;
      gap = Math.max(gap, Math.hypot(gx, gy));
      const th = relAngle(b, j);
      if (th < lo - SLACK || th > hi + SLACK) bent++;
      err += Math.abs(wrap(c.th[j] - th));
    }
    for (let j = 0; j < N; j++) speed = Math.max(speed, Math.hypot(b.vx[j], b.vy[j]) + Math.abs(b.w[j]) * (SPEC[j][4] + SPEC[j][5]));
    err += Math.abs(wrap(c.a - b.a[0])); // the pelvis counts too: a body lying flat is not in the pose
    return { gap, bent, speed, err: err / N / D };
  }

  // ---------------------------------------------------------------- drawing
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const px32 = (h) => { const [r, g, b] = hexRGB(h); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };
  const INK = '#1b2226';
  const HEAD = ['..wwwwwwww..', '.wwwwwwwwws.', '.wkkkkkkkks.', '.wkkkkokkos.', '.wkkkkokkos.', '.wkkkkkkkks.', '.wwwwwwwwss.', '..ssssssss..'];
  const paletteCache = {};
  function palette(tint) {
    if (paletteCache[tint]) return paletteCache[tint];
    const set = (base, far) => { const c = far ? U.mix(base, INK, 0.38) : base; return [px32(c), px32(U.mix(c, '#ffffff', 0.32)), px32(U.mix(c, INK, 0.3))]; };
    const p = { ink: px32(INK) };
    for (const far of [false, true]) {
      p[far ? 'far' : 'near'] = {
        tint: set(tint, far), dark: set(U.mix(tint, INK, 0.32), far), gray: set('#c9cdbf', far), foot: set('#52606a', far),
      };
    }
    p.head = { w: px32('#f8f6ea'), s: px32('#c9cdbf'), k: px32(INK), o: px32(tint) };
    return (paletteCache[tint] = p);
  }
  const ROLE = ['dark', 'tint', 'tint', null, 'gray', 'tint', 'gray', 'tint', 'gray', 'tint', 'gray', 'tint'];
  const ORDER = [4, 5, 8, 9, 0, 1, 10, 11, 2, 3, 6, 7];

  function capsule(L, x0, y0, x1, y1, r, cols, ink, top) {
    const { u32, w, h } = L, dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1e-9, R = r + 2;
    const hx0 = Math.max(0, Math.floor((Math.min(x0, x1) - R) / 2)), hx1 = Math.min(w - 1, Math.ceil((Math.max(x0, x1) + R) / 2));
    const hy0 = Math.max(0, Math.floor((Math.min(y0, y1) - R - top) / 2)), hy1 = Math.min(h - 1, Math.ceil((Math.max(y0, y1) + R - top) / 2));
    for (let py = hy0; py <= hy1; py++) for (let px = hx0; px <= hx1; px++) {
      const cx = px * 2 + 1, cy = top + py * 2 + 1;
      const t = U.clamp(((cx - x0) * dx + (cy - y0) * dy) / len2, 0, 1), ex = cx - x0 - dx * t, ey = cy - y0 - dy * t, d = Math.hypot(ex, ey);
      if (d > R) continue;
      const i = py * w + px;
      if (d > r) { u32[i] = ink; continue; }
      const rim = d > r - 2.6;
      u32[i] = rim && ey < -0.4 * d ? cols[1] : rim && ey > 0.4 * d ? cols[2] : cols[0];
    }
  }
  const mask = new Uint8Array(24 * 24);
  function head(L, x, y, ang, pal, top) {
    const { u32, w, h } = L, ca = Math.cos(-ang), sa = Math.sin(-ang), hx = x / 2, hy = (y - top) / 2;
    const bx = Math.floor(hx) - 12, by = Math.floor(hy) - 12;
    mask.fill(0);
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
      const ox = bx + i + 0.5 - hx, oy = by + j + 0.5 - hy, lx = (ca * ox - sa * oy) / K + 6, ly = (sa * ox + ca * oy) / K + 4;
      const ch = HEAD[Math.floor(ly)]?.[Math.floor(lx)];
      if (ch && ch !== '.') mask[j * 24 + i] = ch.charCodeAt(0);
    }
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) {
      const X = bx + i, Y = by + j;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const m = mask[j * 24 + i];
      if (m) u32[Y * w + X] = pal.head[String.fromCharCode(m)];
      else if ((i > 0 && mask[j * 24 + i - 1]) || (i < 23 && mask[j * 24 + i + 1]) || (j > 0 && mask[j * 24 + i - 24]) || (j < 23 && mask[j * 24 + i + 24])) u32[Y * w + X] = pal.ink;
    }
  }
  function paintBody(L, b, tint, top) {
    const pal = palette(tint);
    for (const j of ORDER) {
      const [, , , , hl, r] = SPEC[j], ca = Math.cos(b.a[j]), sa = Math.sin(b.a[j]);
      if (j === 3) { head(L, b.x[j] + ca * K, b.y[j] + sa * K, b.a[j] + PI / 2, pal, top); continue; }
      const side = FAR.has(j) ? pal.far : pal.near;
      if (j === 9 || j === 11) {
        const fx = b.x[j] + ca * (hl - K), fy = b.y[j] + sa * (hl - K);
        capsule(L, fx, fy, fx + sa * 6 * K, fy - ca * 6 * K, 2.5 * K, side.foot, pal.ink, top);
      }
      capsule(L, b.x[j] - ca * hl, b.y[j] - sa * hl, b.x[j] + ca * hl, b.y[j] + sa * hl, r, side[ROLE[j]], pal.ink, top);
    }
  }
  const layers = [];
  function layer(i, w, h) {
    let L = layers[i];
    if (!L || L.w !== w || L.h !== h) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const img = new ImageData(w, h);
      L = layers[i] = { cv, img, u32: new Uint32Array(img.data.buffer), w, h };
    }
    L.u32.fill(0);
    return L;
  }

  // ---------------------------------------------------------------- the demo
  const STEP = 1 / 60;
  const REST = 0.3 * 62; // the get-up check: 0.3 m/s, with the 1.8 m robot about 112 px tall
  function figure(ratio, limits) {
    return { b: rig(ratio, limits), trail: [], gapPk: 0, rest: 0, restAt: null, m: { gap: 0, bent: 0, speed: 0, err: 0 }, shove: null };
  }
  function shove(S, f, J, dir) {
    const b = f.b, a = b.a[2], rx = Math.cos(a) * 3, ry = Math.sin(a) * 3;
    impulse(b, 2, rx, ry, dir * J, -0.25 * J);
    f.shove = { t: S.t, x: b.x[2] + rx, y: b.y[2] + ry, dir };
  }

  define('ragdolls', {
    h: 300,
    fidelity: 'playable',
    play: { controls: 'Space or tap to shove', tap: 'Space' },
    hint: 'Both robots run the same clip, jump, and are hit from behind at the top of the jump. At that moment the pose, and the velocity if ticked, is copied into a 2D rigid-body solver: 12 capsules, point joints, floor contact with friction, one pass per substep at 60 Hz, the same work on both sides. Left: every connected pair differs by the mass ratio, and no joint has limits. Right: neighbours stay within 5:1, and knees, elbows, hips, spine and neck have limits. The faint skeleton is what the clip still wants. Strength pulls each joint toward it with a stable PD motor (torque = kp × error − kd × angular velocity) and holds the pelvis up while a foot is down. Yellow marks joints pulled apart or bent past their limit.',
    params: [
      { k: 'strength', label: 'Strength (limp → animated)', min: 0, max: 1, step: 0.05, v: 0 },
      { k: 'ratio', label: 'Left mass ratio', min: 1, max: 40, step: 1, v: 20, unit: ':1', reset: true },
      { k: 'sub', label: 'Substeps per 60 Hz step', min: 1, max: 8, step: 1, v: 3, reset: true },
      { k: 'carry', label: 'Copy velocity at the switch', type: 'bool', v: true, reset: true },
    ],
    init(P) {
      const S = { t: 0, acc: 0, live: false, liveAt: TS, end: 6.4, clip: newClip(), prev: newClip(), figs: [figure(P.ratio, false), figure(0, true)], frame: 0 };
      clip(TS, S.clip); fk(S.clip.x, S.clip.y, S.clip.a, S.clip.th, FKT);
      S.ball = { x: FKT.x[2], y: FKT.y[2] };
      for (const f of S.figs) setFromClip(f.b, clip(0, S.clip));
      return S;
    },
    update(S, dt, P, I) {
      if (S.t > S.end) Object.assign(S, this.init(P));
      const manual = I.pressed.has('Space') || (I.mouse.clicked && I.mouse.inside);
      S.acc += Math.min(dt, 0.1);
      let pend = manual;
      while (S.acc >= STEP) {
        S.acc -= STEP;
        const t = S.t;
        if (!S.live && (t >= TS || pend)) {
          // the switch: copy the pose, and the velocity if asked (finite difference of the clip)
          clip(t, S.clip); clip(t - STEP, S.prev);
          const now = fk(S.clip.x, S.clip.y, S.clip.a, S.clip.th, { x: new Float64Array(N), y: new Float64Array(N), a: new Float64Array(N) });
          const was = fk(S.prev.x, S.prev.y, S.prev.a, S.prev.th, { x: new Float64Array(N), y: new Float64Array(N), a: new Float64Array(N) });
          for (const f of S.figs) for (let j = 0; j < N; j++) {
            const b = f.b; b.x[j] = now.x[j]; b.y[j] = now.y[j]; b.a[j] = now.a[j];
            b.vx[j] = P.carry ? (now.x[j] - was.x[j]) / STEP : 0; b.vy[j] = P.carry ? (now.y[j] - was.y[j]) / STEP : 0; b.w[j] = P.carry ? wrap(now.a[j] - was.a[j]) / STEP : 0;
          }
          S.live = true; S.liveAt = t;
          if (!pend) for (const f of S.figs) shove(S, f, 2400, 1);
        }
        if (pend && S.live) {
          const mx = I.mouse.clicked && I.mouse.inside ? I.mouse.x % 320 : null;
          for (const f of S.figs) shove(S, f, 4200, mx == null ? -1 : mx > f.b.x[2] ? -1 : 1);
          S.end = Math.max(S.end, t + 3.2);
          pend = false;
        }
        if (S.live && I.auto && P.strength > 0 && Math.abs(t - 3.4) < STEP / 2) for (const f of S.figs) shove(S, f, 4200, -1);
        clip(t, S.clip);
        for (const f of S.figs) {
          const b = f.b;
          if (!S.live) setFromClip(b, S.clip);
          else for (let k = 0; k < P.sub; k++) substep(b, STEP / P.sub, S.clip, P.strength);
          f.m = measure(b, S.clip);
          if (S.live) {
            f.gapPk = Math.max(f.m.gap, f.gapPk - STEP * 8);
            f.rest = f.m.speed < REST ? f.rest + STEP : 0;
            if (f.rest >= 0.5 && f.restAt == null) f.restAt = t - 0.5 - S.liveAt;
            if (f.m.speed > 40) f.restAt = null;
          }
          if (S.frame % 3 === 0) { f.trail.push([b.x[0], b.y[0], S.live]); if (f.trail.length > 140) f.trail.shift(); }
        }
        S.frame++;
        S.t += STEP;
      }
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const top = 28, base = H - 28, lh = (base - top) / 2;
      const ghost = S.live && S.t - S.liveAt > 0.05 && (P.strength > 0 || S.t - S.liveAt < 0.7);
      const after = S.t - S.liveAt;
      const panels = S.figs.map((f, i) => {
        const good = i === 1, m = f.m, gap = Math.round(f.gapPk);
        let verdict, vgood = good;
        if (!S.live) verdict = 'animated: following the clip';
        else if (!P.carry && after < 1.1) { verdict = 'velocity dropped: it stops dead'; vgood = false; }
        else {
          const bent = m.bent ? ` · ${m.bent} joint${m.bent > 1 ? 's' : ''} past limit` : '';
          const rest = P.strength > 0 ? ` · pose error ${Math.round(m.err)}°` : f.restAt != null ? ` · at rest in ${f.restAt.toFixed(1)} s` : after > 2.5 ? ' · never rests' : '';
          verdict = `gap ${gap} px${bent}${rest}`;
          vgood = gap < 5 && m.bent === 0 && (P.strength > 0 ? m.err < 25 : f.restAt != null || after <= 2.5);
        }
        return {
          label: good ? `${Math.round(f.b.ratio)}:1 at most · joint limits` : `${P.ratio}:1 neighbours · no limits`, good, verdict, verdictGood: vgood,
          caption: !P.carry && good ? 'The switch kept the pose but not the velocity: the body stops dead in the air and drops straight down, while the clip (faint skeleton) flies on.'
            : P.strength > 0 ? (good ? 'Each joint motor pulls toward the walk clip and gives way under a shove; the pelvis hold lets the body stand up again and walk on.'
              : 'The motors fight the mass mismatch: light bodies between heavy ones overshoot, and the body never gets back into the pose.')
            : good ? 'Neighbours within 10:1 and real angle limits: the same solver keeps every joint closed, knees bend the right way, and the body passes the rest check.'
              : 'A light body between two heavy ones cannot pass the correction on in one pass: joints open on impact and the body never stops buzzing. With no limits, knees and elbows fold backward.',
        };
      });
      U.pair(ctx, H, panels, (c, w, t, b, i) => {
        const f = S.figs[i], body = f.b, tint = i ? C.good : C.bad;
        U.world(c, 0, t, w, b - t, { theme: 'castle', ground: true, line: FLOOR - t, seed: 2 });
        U.torch(c, 40, 118, S.t + i); U.torch(c, 280, 118, S.t + i + 1.7);
        // pelvis trail: gray while animated, tinted once the solver owns it
        for (const [x, y, live] of f.trail) { c.fillStyle = live ? U.mix(tint, C.bg, 0.35) : C.line; c.fillRect(Math.round(x / 2) * 2 - 1, Math.round(y / 2) * 2 - 1, 2, 2); }
        // what the animation wants
        if (ghost) {
          const g = fk(S.clip.x, S.clip.y, S.clip.a, S.clip.th, FKT);
          c.globalAlpha = 0.45;
          for (let j = 0; j < N; j++) {
            const [, , , , hl] = SPEC[j], ca = Math.cos(g.a[j]), sa = Math.sin(g.a[j]);
            U.pixelLine(c, g.x[j] - ca * hl, g.y[j] - sa * hl, g.x[j] + ca * hl, g.y[j] + sa * hl, C.ink, 2);
          }
          U.planet(c, g.x[3], g.y[3], 6, C.ink);
          c.globalAlpha = 1;
        }
        U.shadow(c, body.x[0], FLOOR, FLOOR - body.y[0] - 30, 26);
        const L = layer(i, 160, Math.round(lh));
        paintBody(L, body, tint, t);
        L.cv.getContext('2d').putImageData(L.img, 0, 0);
        U.blit(c, L.cv, 0, t, 320, L.h * 2);
        // the incoming hit
        if (!S.live && S.t > TS - 0.22) {
          const u = (S.t - (TS - 0.22)) / 0.22;
          U.planet(c, U.lerp(-10, S.ball.x - 10, u), U.lerp(S.ball.y - 30, S.ball.y, u), 6, C.accent);
        }
        if (f.shove && S.t - f.shove.t < 0.25) {
          const sh = f.shove, k = S.t - sh.t;
          U.burst(c, sh.x - sh.dir * 10, sh.y, 10 + k * 30, C.accent, 7, sh.t);
          U.arrow(c, sh.x - sh.dir * 40, sh.y - 6, sh.x - sh.dir * 14, sh.y, C.accent, 3);
        }
        // debug: joints pulled apart, joints bent past their limit
        for (let j = 1; j < N; j++) {
          const [, p, ax, , hl, , lo, hi] = SPEC[j];
          const bx = body.x[j] - Math.cos(body.a[j]) * hl, by = body.y[j] - Math.sin(body.a[j]) * hl;
          const qx = body.x[p] + Math.cos(body.a[p]) * ax, qy = body.y[p] + Math.sin(body.a[p]) * ax, th = relAngle(body, j);
          if (Math.hypot(bx - qx, by - qy) > 2.5) { U.pixelLine(c, qx, qy, bx, by, C.yellow, 2); c.fillStyle = C.yellow; c.fillRect(Math.round(qx) - 2, Math.round(qy) - 2, 4, 4); }
          if (S.live && (th < lo - SLACK || th > hi + SLACK)) { c.fillStyle = C.yellow; const X = Math.round(bx / 2) * 2, Y = Math.round(by / 2) * 2; c.fillRect(X - 6, Y - 6, 4, 2); c.fillRect(X - 6, Y - 6, 2, 4); c.fillRect(X + 2, Y + 4, 4, 2); c.fillRect(X + 4, Y + 2, 2, 4); }
        }
        // name the worst offender: a knee or elbow folded the wrong way, or a head turned around
        if (S.live && after > 0.5) {
          const j = [9, 11, 3, 5, 7].find((k) => { const th = relAngle(body, k); return th < SPEC[k][6] - SLACK || th > SPEC[k][7] + SLACK; });
          if (j != null) {
            const [, p, ax] = SPEC[j], qx = body.x[p] + Math.cos(body.a[p]) * ax, qy = body.y[p] + Math.sin(body.a[p]) * ax;
            U.tag(c, U.clamp(qx, 60, 260), Math.min(qy, body.y[0]) - 34, j === 3 ? 'neck turned around' : j > 8 ? 'knee folds backward' : 'elbow folds backward', C.yellow);
            U.pixelLine(c, qx, Math.min(qy, body.y[0]) - 25, qx, qy - 6, C.yellow, 2);
          }
        }
        if (!S.live) U.tag(c, body.x[3], body.y[3] - 20, 'animated', C.mute);
        else if (after < 1.2) U.tag(c, f.trail.find((p) => p[2])?.[0] ?? body.x[0], 60, P.carry ? 'ragdoll · velocity copied' : 'ragdoll · velocity lost', P.carry ? C.ink : C.bad);
        else if (P.strength > 0) U.tag(c, U.clamp(body.x[3], 50, 270), 60, `powered ${Math.round(P.strength * 100)}%`, C.info);
      });
    },
  });
})();
