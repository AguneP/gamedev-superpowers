// GPU programming: compute shaders, GPU-driven rendering and a live WebGPU check.
(() => {
  const { U, define } = window.Demo;
  const { C } = U;

  // ---------- Compute shaders: a parallel reduction ----------
  const N = 16, rounds = Math.log2(N);
  const piles = [3, 5, 2, 6, 4, 3, 1, 5, 2, 4, 6, 2, 3, 1, 4, 5];
  const total = piles.reduce((a, b) => a + b, 0);
  // A teaching model of a reduction. Each new row depends on the previous row.
  // With barriers off, one worker per group gets its partner's old value.
  function reduce(group, barriers) {
    const rows = [piles], errors = [piles.map(() => false)];
    for (let k = 1; k <= rounds; k++) {
      const row = [], bad = [];
      for (let i = 0; i < rows[k - 1].length; i += 2) {
        const stale = !barriers && k === 2 && (2 * i) % group === 0;
        row.push(rows[k - 1][i] + (stale ? rows[0][2 * i + 2] : rows[k - 1][i + 1]));
        bad.push(stale || errors[k - 1][i] || errors[k - 1][i + 1]);
      }
      rows.push(row); errors.push(bad);
    }
    return { rows, errors };
  }
  define('compute-shaders', {
    h: 400,
    hint: 'Count the same 16 piles. The robot visits one pile per step. In the model below, threads add pairs at the same time. Each colored box is a workgroup. A second dispatch combines the group totals. Turn off barriers to see what happens if a thread reads an old value. Steps show dependencies, not elapsed GPU time.',
    params: [
      { k: 'group', label: 'Workgroup size', type: 'select', options: ['4', '8', '16'], v: '4' },
      { k: 'barriers', label: 'Barriers between steps', type: 'bool', v: true },
      { k: 'rate', label: 'Steps per second', min: 1, max: 8, step: 1, v: 3 },
    ],
    init: () => ({ t: 0 }),
    update(S, dt, P) { S.t = (S.t + dt * P.rate) % (N + 4); },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const group = +P.group, groupSteps = Math.log2(group);
      const { rows, errors } = reduce(group, P.barriers);
      const cpu = Math.min(Math.floor(S.t), N), gpu = Math.min(cpu, rounds);
      const sum = piles.slice(0, cpu).reduce((a, b) => a + b, 0), answer = rows[rounds][0];
      const lanes = [
        { label: 'CPU loop · one pile at a time', verdict: `${cpu} of ${N} steps · ${sum} coins`,
          caption: 'One running total needs every pile in turn.' },
        { label: `parallel sum · ${N / group} workgroup${group === N ? '' : 's'} × ${group} threads`,
          good: gpu === rounds ? answer === total : null,
          verdict: gpu < rounds ? `step ${gpu} · ${rows[gpu].length} numbers left` :
            `${rounds} steps · ${answer} coins${answer === total ? '' : ` · expected ${total}`}`,
          caption: P.barriers ? 'Each row waits for the one above it. Every step halves the number of sums.' :
            'Red totals include an early read. The missing coins never make it into the final sum.' },
      ];
      U.lanes(ctx, H, lanes, (c, w, h, i) => {
        const cell = 38, X = j => 16 + (j + .5) * cell;
        if (!i) {
          const ground = 149;
          U.world(c, 0, 28, w, h - 28, { theme: 'dawn', line: ground - 28, ground: true });
          piles.forEach((v, j) => {
            for (let k = 0; k < v; k++) U.prop(c, 'coin', X(j), ground - 5 - 7 * k, 16, { alpha: j < cpu ? .14 : 1 });
            U.text(c, String(v), X(j), ground + 24, j < cpu ? C.good : C.ink, 13, 'center', U.MONO);
          });
          const x = X(Math.min(N - 1, Math.max(0, S.t - 1)));
          const hop = cpu < N ? Math.abs(Math.sin(S.t * Math.PI)) : 0;
          U.shadow(c, x, ground, 0, 24);
          U.hero(c, x, ground - 42 * hop, { h: 36, run: S.t * 6, air: hop > .15, color: C.accent });
          U.tag(c, x, ground - 51 - 42 * hop, String(sum), C.yellow);
          return;
        }
        const y0 = 48, dy = 31;
        for (let j = 0; j < N / group; j++) {
          const color = j % 2 ? C.violet : C.info;
          U.zone(c, 17 + j * group * cell, y0 - 15, group * cell - 2, dy * groupSteps + 30, '', color, .07);
        }
        rows.forEach((row, k) => {
          const y = y0 + dy * k, span = 2 ** k;
          row.forEach((v, j) => {
            const x = X(j * span + (span - 1) / 2);
            const color = errors[k][j] ? C.bad : k === rounds ? C.good : k > groupSteps ? C.ink :
              Math.floor(j * span / group) % 2 ? C.violet : C.info;
            if (k) {
              const dx = span * cell / 4;
              c.strokeStyle = k <= gpu ? color : C.line;
              c.beginPath(); c.moveTo(x - dx, y - dy + 9); c.lineTo(x, y - 6); c.lineTo(x + dx, y - dy + 9); c.stroke();
            }
            if (k > gpu) { U.circle(c, x, y, 3, C.line); return; }
            U.shape(c, x - 14, y - 10, 28, 20, k === gpu ? color : C.grid);
            U.text(c, String(v), x, y + 4, k === gpu ? C.bg : k === 0 ? C.yellow : color, 12, 'center', U.MONO);
          });
        });
      });
    },
  });

  // ---------- GPU-driven rendering ----------
  // One common visibility test drives both command lists. The diagram models
  // indirect submission without inventing CPU or GPU timings for this browser.
  const walls = [[116, 124, 98, 18], [266, 95, 112, 18], [414, 152, 86, 18]];
  const camera = [320, 236];
  function crowd(n) {
    const points = [], r = U.rng(16);
    const cols = Math.ceil(Math.sqrt(n * 3.2)), rows = Math.ceil(n / cols);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const px = Math.round(12 + (x + .24 + r() * .5) * 616 / cols);
      const py = Math.round(36 + (y + .24 + r() * .5) * 178 / rows);
      if (!walls.some(([a, b, w, h]) => px > a - 6 && px < a + w + 6 && py > b - 6 && py < b + h + 6)) points.push([px, py]);
    }
    // Fill any gaps left by the walls from the open strip at the back.
    while (points.length < n) points.push([12 + Math.floor(616 * r()), 38 + Math.floor(r() * 19)]);
    return points.slice(0, n);
  }
  // Nearest wall along a unit ray. The same distance clips the light cone.
  function reach(dx, dy, occlusion) {
    let far = 376;
    if (!occlusion) return far;
    for (const [x, y, w, h] of walls) {
      const t0 = (x - camera[0]) / (dx || .00001), t1 = (x + w - camera[0]) / (dx || .00001);
      const near = Math.max(Math.min(t0, t1), (y + h - camera[1]) / dy);
      if (near <= Math.min(Math.max(t0, t1), (y - camera[1]) / dy)) far = Math.min(far, near);
    }
    return far;
  }
  define('gpu-driven-rendering', {
    h: 374,
    tip: 'Drag over the map to aim the camera',
    hint: 'The camera sees the gold enemies. Both paths draw the same set. In the top row the CPU sends one command per enemy. In the bottom row a compute pass packs the visible IDs and writes the instance count. One indirect command reads it on the GPU. This models the command lists, with walls as a simple visibility test.',
    params: [
      { k: 'count', label: 'Enemies', min: 48, max: 384, step: 24, v: 144, reset: true },
      { k: 'occlusion', label: 'Cull behind walls', type: 'bool', v: true },
      { k: 'angle', label: 'Field of view', min: 20, max: 90, step: 1, v: 64, unit: '°' },
    ],
    init: P => ({ t: 0, pts: crowd(P.count) }),
    update(S, dt, P, I) {
      S.t += dt;
      if (I.mouse.down && I.mouse.inside) S.aim = Math.atan2(I.mouse.x - camera[0], Math.max(1, camera[1] - I.mouse.y));
      else if (I.auto) S.aim = null;
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const half = P.angle * Math.PI / 360, limit = 1.54 - half;
      const yaw = U.clamp(S.aim ?? .84 * Math.sin(S.t * 1.06), -limit, limit);
      const [cx, cy] = camera, ids = [];
      const seen = S.pts.map(([x, y], id) => {
        const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy);
        if (Math.abs(Math.atan2(dx, -dy) - yaw) > half) return false;
        if (dist > reach(dx / dist, dy / dist, P.occlusion)) return false;
        ids.push(id); return true;
      });
      const n = ids.length;
      U.lanes(ctx, H, [{
        label: 'camera visibility', verdict: `${n} of ${P.count} enemies visible`,
        caption: 'Each gold enemy needs its own CPU command in the first row. In the second, the GPU writes a list and the CPU issues one indirect draw.',
      }], (c, w) => {
        c.save(); c.beginPath(); c.rect(0, 28, w, 228); c.clip();
        U.field(c, 0, 28, w, 228, { kind: 'stone' });
        c.fillStyle = C.bg + '8c'; c.fillRect(0, 28, w, 228);
        c.fillStyle = C.yellow + '35'; c.strokeStyle = C.yellow + 'aa';
        c.beginPath(); c.moveTo(cx, cy);
        for (let k = 0; k <= 160; k++) {
          const a = yaw - half + 2 * half * k / 160, dx = Math.sin(a), dy = -Math.cos(a);
          const d = reach(dx, dy, P.occlusion);
          c.lineTo(cx + d * dx, cy + d * dy);
        }
        c.closePath(); c.fill(); c.stroke();
        S.pts.forEach(([x, y], i) => U.hero(c, x, y + 7, {
          kind: 'brute', h: P.count > 192 ? 11 : 16, color: seen[i] ? C.yellow : C.mute, alpha: seen[i] ? 1 : .36,
        }));
        for (const wall of walls) U.wall(c, ...wall, U.themes.castle.ground[1]);
        U.hero(c, cx, cy + 14, { h: 28, color: C.info, face: yaw > 0 ? 1 : -1 });
        c.restore();
        // One tile per command above, one packed list of instance IDs below.
        const step = Math.min(17, 400 / Math.max(1, n));
        [false, true].forEach((indirect, i) => {
          const y = 282 + i * 48, color = indirect ? C.good : C.bad;
          U.circle(c, 16, y, 3.5, color);
          U.text(c, indirect ? 'GPU list' : 'CPU loop', 28, y + 4, C.ink, 12);
          U.text(c, indirect ? '1 indirect draw' : `${n} draw${n === 1 ? '' : 's'}`, w - 12, y + 4, color, 12, 'right');
          if (indirect) U.shape(c, 100, y - 13, Math.max(8, n * step + 4), 26, C.grid, C.good);
          ids.forEach((id, j) => {
            const x = 102 + j * step;
            if (!indirect) {
              if (step >= 7) U.shape(c, x, y - 12, step - 2, 24, C.grid, color);
              else { c.fillStyle = color; c.fillRect(x, y - 10, step - 1, 20); }
            }
            if (step >= 12) U.hero(c, x + step / 2 - 1, y + 6, { kind: 'brute', color: C.yellow, h: 12 });
            else if (indirect || step >= 7) { c.fillStyle = C.yellow; c.fillRect(x + 1, y - 5, Math.max(1, step - 4), 10); }
          });
        });
      });
    },
  });

  // ---------- WebGPU: a live check plus compute particles ----------
  const GPU = { started: false, failed: false };
  const CPU_CAP = 4000, MAX = 400000, GROUP = 64;
  const formatCount = n => n.toLocaleString('en-US');
  function failGPU(reason) {
    console.warn('[webgpu]', reason);
    GPU.failed = true;
  }
  async function startGPU() {
    if (GPU.started) return;
    GPU.started = true;
    if (!navigator.gpu) { GPU.failed = true; return; }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) { GPU.failed = true; return; }
      GPU.adapter = adapter;
      GPU.info = adapter.info || {};
      const device = await adapter.requestDevice();
      device.lost.then(info => failGPU(info.message));
      device.addEventListener('uncapturederror', e => failGPU(e.error.message));
      const canvas = document.createElement('canvas'), context = canvas.getContext('webgpu');
      canvas.width = 410; canvas.height = 280;
      const format = navigator.gpu.getPreferredCanvasFormat();
      context.configure({ device, format, alphaMode: 'premultiplied' });
      const sim = await gpuSim(device, format);
      Object.assign(GPU, { device, canvas, context, sim });
    } catch (e) { failGPU(e); }
  }
  // Two streams winding into a gravity well. Keep the radial phase and
  // angular offset alongside each position so the same particles can respawn.
  const WGSL = `
struct Particle { pos: vec2f, radius: f32, spread: f32 };
struct Params { time: f32, dt: f32, count: f32, padding: f32, center: vec2f };
@group(0) @binding(0) var<storage, read_write> ps: array<Particle>;
@group(0) @binding(1) var<uniform> u: Params;
@compute @workgroup_size(64)
fn step(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= u32(u.count)) { return; }
  var p = ps[i];
  p.radius = fract(p.radius - u.dt * .085);
  let r = p.radius;
  let a = f32(i % 2u) * 3.141593 + u.time * .62 - r * 6.8 + p.spread;
  let d = (.105 + r * .85) * (1. + p.spread * .14);
  let x = cos(a) * d;
  p.pos = u.center + vec2f(x, sin(a) * d * .83 + x * .24);
  ps[i] = p;
}`;
  const colorVec = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(',');
  // The vertex stage sees the same storage buffer with a read-only binding.
  const WGSL_DRAW = `
struct Particle { pos: vec2f, radius: f32, spread: f32 };
@group(0) @binding(0) var<storage, read> ps: array<Particle>;
struct VOut { @builtin(position) pos: vec4f, @location(0) color: vec4f };
@vertex
fn vs(@builtin(vertex_index) i: u32) -> VOut {
  let p = ps[i];
  var o: VOut;
  o.pos = vec4f(p.pos, 0., 1.);
  let hue = select(vec3f(${colorVec(C.info)}), vec3f(${colorVec(C.accent)}), (i % 2u) == 1u);
  let energy = (.12 + .28 * p.radius) * min(1., 100000. / f32(arrayLength(&ps)));
  o.color = vec4f(hue * hue * energy, energy);
  return o;
}
@fragment
fn fs(v: VOut) -> @location(0) vec4f { return v.color; }`;
  function seedParticles(count) {
    const data = new Float32Array(count * 4), r = U.rng(5);
    for (let i = 0; i < count; i++) {
      data[i * 4 + 2] = r();
      data[i * 4 + 3] = (r() + r() + r() - 1.5) * .72;
    }
    return data;
  }
  async function gpuSim(d, format) {
    const module = d.createShaderModule({ code: WGSL }), draw = d.createShaderModule({ code: WGSL_DRAW });
    const buffer = d.createBuffer({ size: MAX * 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    d.queue.writeBuffer(buffer, 0, seedParticles(MAX));
    const uniform = d.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const add = { srcFactor: 'one', dstFactor: 'one', operation: 'add' };
    const [compute, render] = await Promise.all([
      d.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'step' } }),
      d.createRenderPipelineAsync({
        layout: 'auto', vertex: { module: draw, entryPoint: 'vs' },
        fragment: { module: draw, entryPoint: 'fs', targets: [{ format, blend: { color: add, alpha: add } }] },
        primitive: { topology: 'point-list' },
      }),
    ]);
    const cg = d.createBindGroup({ layout: compute.getBindGroupLayout(0), entries: [
      { binding: 0, resource: { buffer } }, { binding: 1, resource: { buffer: uniform } },
    ] });
    return { buffer, uniform, compute, render, cg };
  }
  function gpuFrame(c, S, count, top) {
    const { sim, device, canvas, context } = GPU;
    if (sim.count !== count) {
      sim.count = count;
      sim.rg = device.createBindGroup({ layout: sim.render.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: sim.buffer, size: count * 16 } },
      ] });
    }
    device.queue.writeBuffer(sim.uniform, 0, new Float32Array([S.t, S.dt, count, 0, S.x, S.y, 0, 0]));
    const enc = device.createCommandEncoder();
    const cp = enc.beginComputePass();
    cp.setPipeline(sim.compute); cp.setBindGroup(0, sim.cg); cp.dispatchWorkgroups(Math.ceil(count / GROUP)); cp.end();
    const rp = enc.beginRenderPass({ colorAttachments: [{
      view: context.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store',
    }] });
    rp.setPipeline(sim.render); rp.setBindGroup(0, sim.rg); rp.draw(count); rp.end();
    device.queue.submit([enc.finish()]);
    U.blit(c, canvas, 0, top, 410, 280);
  }
  function cpuFrame(c, S, top) {
    const p = S.cpu;
    c.globalAlpha = .53;
    for (let arm = 0; arm < 2; arm++) {
      c.fillStyle = arm ? C.accent : C.info;
      for (let i = arm; i < CPU_CAP; i += 2) {
        const k = i * 4, r = p[k + 2] = (p[k + 2] + 1 - S.dt * .085) % 1, spread = p[k + 3];
        const a = arm * Math.PI + S.t * .62 - r * 6.8 + spread, d = (.105 + r * .85) * (1 + spread * .14);
        const x = Math.cos(a) * d, y = Math.sin(a) * d * .83 + x * .24;
        c.fillRect(Math.round((1 + S.x + x) * 205), top + Math.round((1 - S.y - y) * 140), 2, 2);
      }
    }
    c.globalAlpha = 1;
  }
  function capabilities(c, pending) {
    const left = 424, right = 626;
    let y = 53;
    U.text(c, 'this browser reports', left, y, C.ink, 12);
    const line = (k, v, color = C.ink) => {
      y += 23;
      U.text(c, k, left, y, C.mute, 10);
      U.text(c, String(v), right, y, color, 11, 'right');
    };
    line('navigator.gpu', navigator.gpu ? 'present' : 'missing', navigator.gpu ? C.good : C.bad);
    if (GPU.adapter) {
      const L = GPU.adapter.limits, f = GPU.adapter.features;
      line('vendor', GPU.info.vendor || 'hidden');
      line('architecture', GPU.info.architecture || 'hidden');
      line('max workgroup size X', L.maxComputeWorkgroupSizeX);
      line('threads per workgroup', L.maxComputeInvocationsPerWorkgroup);
      line('storage buffer', `${Math.round(L.maxStorageBufferBindingSize / 1048576)} MiB`);
      line('bind groups', L.maxBindGroups);
      line('timestamp-query', f.has('timestamp-query') ? 'yes' : 'no', f.has('timestamp-query') ? C.good : C.mute);
      line('shader-f16', f.has('shader-f16') ? 'yes' : 'no', f.has('shader-f16') ? C.good : C.mute);
    } else {
      line('adapter', pending ? 'requesting…' : 'none', pending ? C.mute : C.bad);
      line('fallback', 'JavaScript', C.accent);
      line('demo particle cap', formatCount(CPU_CAP));
    }
  }
  define('webgpu', {
    h: 320,
    tip: 'Drag to move the center of the spiral',
    hint: 'One WebGPU thread advances each particle. A draw reads the same storage buffer without copying positions to JavaScript. Switch to the CPU to try the fallback. This demo caps the JavaScript loop at 4,000 particles. The panel reports the adapter limits, which can exceed the limits requested by the demo.',
    params: [
      { k: 'count', label: 'Particles', min: 10000, max: MAX, step: 10000, v: 100000 },
      { k: 'cpu', label: 'Force JavaScript fallback', type: 'bool', v: false },
    ],
    init() {
      startGPU();
      return { t: 0, dt: 0, x: 0, y: 0, cpu: seedParticles(CPU_CAP) };
    },
    update(S, dt, P, I) {
      S.t += dt; S.dt = dt;
      const m = I.mouse;
      if (m?.down && m.inside && m.x < 410) {
        S.x = U.clamp(m.x / 205 - 1, -.55, .55);
        S.y = U.clamp(1 - (m.y - 28) / 140, -.55, .55);
      }
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const ready = !!GPU.device && !GPU.failed && !P.cpu, pending = !GPU.device && !GPU.failed;
      const count = ready ? P.count : CPU_CAP;
      const verdict = ready ? `${formatCount(count)} particles · ${formatCount(Math.ceil(count / GROUP))} workgroups` :
        `${formatCount(count)} of ${formatCount(P.count)} particles`;
      U.lanes(ctx, H, [{
        label: ready ? 'WebGPU compute shader' : pending && !P.cpu ? 'JavaScript while WebGPU starts' : 'JavaScript fallback',
        good: ready ? true : null, verdict,
        caption: ready ? 'Groups of 64 threads update the same buffer the draw reads. No particle data comes back to the CPU.' :
          'JavaScript updates a smaller swarm one particle at a time.',
      }], c => {
        c.save(); c.beginPath(); c.rect(0, 28, 410, 280); c.clip();
        U.world(c, 0, 28, 410, 280, { theme: 'space', sun: false, line: 280 });
        const x = (1 + S.x) * 205, y = 28 + (1 - S.y) * 140;
        U.glow(c, x, y, 100, C.violet, .44);
        c.globalCompositeOperation = 'lighter';
        if (ready) gpuFrame(c, S, count, 28);
        else cpuFrame(c, S, 28);
        c.globalCompositeOperation = 'source-over';
        U.glow(c, x, y, 28, C.ink, .8);
        U.planet(c, x, y, 12, C.bg);
        const shipY = 260 + 9 * Math.sin(S.t * 2);
        U.glow(c, 39, shipY - 12, 18, C.accent, .8);
        U.prop(c, 'ship', 54, shipY, 27, { rot: -.36 });
        c.restore();
        capabilities(c, pending);
      });
    },
  });
})();
