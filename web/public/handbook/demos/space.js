// 3D chapter. Real GPU rendering through three.js (Demo.GL), story told in stacked lanes: wrong on top, right below.
(() => {
  const { U, define, GL } = window.Demo; const { C } = U; const T = GL.T, D = Demo.Diorama;
  const deg = (r) => (r * 180) / Math.PI;

  // ---------- Z-fighting ----------
  define('z-fighting', {
    h: 340,
    hint: 'Real depth buffer on the GPU. Telephoto view down a 12 km road; the yellow line is a decal lying on the asphalt. The % is counted from the rendered pixels.',
    params: [
      { k: 'near', label: 'Near plane', min: 0.01, max: 1, step: 0.01, v: 0.01, unit: ' m' },
      { k: 'far', label: 'Far plane', min: 500, max: 12000, step: 100, v: 5000, unit: ' m' },
      {
        k: 'depth',
        label: 'Depth buffer',
        type: 'select',
        options: ['16-bit', '24-bit', 'logarithmic (24-bit)'],
        v: '24-bit',
      },
      { k: 'factor', label: 'Polygon offset factor', min: -4, max: 0, step: 0.25, v: -1 },
      { k: 'units', label: 'Polygon offset units', min: -8, max: 0, step: 1, v: -1 },
    ],
    init: () => ({ t: 0, m: [null, null], next: 0 }),
    update(S, dt) {
      S.t += dt;
    },
    scene() {
      if (this._g) return this._g;
      const { scene } = D.stage('desert', 3.5, 140, 520);
      const L = 12000;
      const flat = (w, l, sx, sz, color, y, z) => {
        const m = new T.Mesh(new T.PlaneGeometry(w, l, sx, sz), new T.MeshBasicMaterial({ color, fog: false }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(0, y, z);
        scene.add(m);
        return m;
      };
      flat(3000, L, 1, 1, U.themes.desert.ground[1], -0.4, -L / 2);
      flat(10, L, 1, 1, D.paint.slate, 0, -L / 2);
      const verge = new D.Batch();
      for (const side of [-1, 1]) {
        verge.box(D.paint.snow, 4.65 * side, 0.004, -300, 0.18, 0.01, 600);
        for (let k = 0; k < 42; k++) {
          const z = -k * 12;
          verge.prop(D.lantern(), side * 5.6, -0.4, z, 3.2);
          verge.prop(D.pine(), side * (10 + U.hash(k, side) * 14), -0.4, z, 5 + U.hash(side, k) * 7);
          D.rock(verge, side * (7 + U.hash(k, 8) * 6), -0.4, z - 3, 2 + U.hash(4, k) * 4, U.themes.desert.ground[2]);
        }
      }
      verge.build(scene);
      // decal: same plane as the road, but cut into 900 strips, so the GPU rounds its depth differently
      // depthFunc Less, as most engines use: a tie goes to whatever is already in the buffer
      const mats = [
          new T.MeshBasicMaterial({ color: C.yellow, fog: false, depthFunc: T.LessDepth }),
          new T.MeshBasicMaterial({ color: C.yellow, fog: false, depthFunc: T.LessDepth, polygonOffset: true }),
        ],
        truth = new T.MeshBasicMaterial({ color: C.yellow, fog: false, depthTest: false });
      const decal = flat(0.54, L - 3, 3, 900, C.yellow, 0, -(L - 3) / 2 - 3);
      decal.renderOrder = 1;
      decal.material.dispose();
      const cam = new T.PerspectiveCamera(8, 4, 0.1, 5000);
      return (this._g = { scene, decal, mats, truth, cam });
    },
    stripe(r, rt, pw, ph) {
      // The 54 cm stripe plus camera sway spans under 12 px either side at the bottom edge.
      const width = 2 * Math.ceil((14 * pw) / 640);
      const pixels = new Uint8Array(width * ph * 4);
      r.readRenderTargetPixels(rt, Math.floor((pw - width) / 2), 0, width, ph, pixels);
      return { pixels, width };
    },
    // fraction of decal pixels that survive the depth test, and the distance where it starts breaking up
    measure(truth, actual, pw, ph, cam) {
      const yellow = new T.Color(C.yellow);
      const isY = (b, i) =>
        Math.abs(b[i] - yellow.r * 255) < 2 &&
        Math.abs(b[i + 1] - yellow.g * 255) < 2 &&
        Math.abs(b[i + 2] - yellow.b * 255) < 2;
      let tSum = 0,
        aSum = 0,
        from = null;
      const band = 4,
        ray = new T.Vector3();
      for (let y0 = 0; y0 < ph; y0 += band) {
        let tb = 0,
          ab = 0;
        for (let y = y0; y < Math.min(ph, y0 + band); y++)
          for (let x = 0; x < pw; x++) {
            const i = (y * pw + x) * 4;
            if (isY(truth, i)) {
              tb++;
              if (isY(actual, i)) ab++;
            }
          }
        tSum += tb;
        aSum += ab;
        if (from == null && tb >= 6 && ab / tb < 0.85) {
          ray
            .set(0, ((y0 + band / 2) / ph) * 2 - 1, 0.5)
            .unproject(cam)
            .sub(cam.position)
            .normalize();
          if (ray.y < 0) from = (cam.position.y / -ray.y) * Math.hypot(ray.x, ray.z);
        }
      }
      return { cov: tSum ? aSum / tSum : 1, from };
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const g = this.scene(),
        cam = g.cam,
        kind = P.depth.startsWith('log') ? 'log' : undefined,
        bits = P.depth.startsWith('16') ? 16 : 24;
      g.mats[1].polygonOffsetFactor = P.factor;
      g.mats[1].polygonOffsetUnits = P.units;
      const key = JSON.stringify(P);
      const doMeasure = S.t >= S.next || key !== S.key;
      if (doMeasure) {
        S.key = key;
        S.next = S.t + 0.3;
      }
      const pct = (m) => (m ? `${Math.round(m.cov * 100)}% of the paint` : 'measuring…');
      const lanes = S.m.map((m, i) => ({
        label: i ? 'paint always drawn in front' : 'paint 1 mm above the road',
        good: m ? m.cov >= 0.97 : !!i,
        verdict: pct(m),
        caption: m?.from ? `the stripe starts to flicker about ${Math.round(m.from)} m away` : 'the whole stripe stays solid',
      }));
      U.lanes(ctx, H, lanes, (ctx, w, h, i) => {
        const fovY = (cam.fov * Math.PI) / 180,
          f = h / 2 / Math.tan(fovY / 2),
          pitch = Math.atan((h / 2 - 37) / f);
        cam.near = P.near;
        cam.far = P.far;
        cam.aspect = w / h;
        cam.position.set(Math.sin(S.t * 0.7) * 0.4, 8, -((S.t * 14) % 100)); // a gantry camera 8 m up, looking down the road
        cam.rotation.set(-pitch, 0, 0);
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld();
        g.decal.material = g.mats[i];
        g.decal.position.y = i ? 0 : 0.001;
        g.decal.updateMatrixWorld();
        const res = GL.renderVia(ctx, g.scene, cam, 0, 0, w, h, {
          kind,
          bits,
          key: `zf-${kind}`,
          before: doMeasure
            ? (rt, r, pw, ph) => {
                g.decal.material = g.truth;
                r.setRenderTarget(rt);
                r.render(g.scene, cam);
                const tb = this.stripe(r, rt, pw, ph);
                g.decal.material = g.mats[i];
                return tb;
              }
            : null,
        });
        if (res && res.out) {
          const actual = this.stripe(res.r, res.rt, res.pw, res.ph);
          const m = (S.m[i] = this.measure(res.out.pixels, actual.pixels, actual.width, res.ph, cam));
          lanes[i].verdict = pct(m);
          lanes[i].good = lanes[i].verdictGood = m.cov >= 0.97;
          lanes[i].caption = m.from
            ? `Breaks up from about ${Math.round(m.from)} m`
            : 'No break detected in the visible stripe';
        }
        [100, 250].forEach((d) => {
          const p = GL.toScreen([1.4, 0, cam.position.z - d], cam, 0, 0, w, h);
          if (p && p[1] < h - 22) U.tag(ctx, p[0] + 4, p[1], `${d} m`, C.mute, 'left');
        });
      });
    },
  });

  // ---------- Fragment shader (WebGL) ----------
  const FS = {
    stripes: 'float v = sin((uv.x + uv.y) * uScale * 6.283 + uTime * uSpeed) * 0.5 + 0.5;',
    rings: 'float v = sin(length(uv - 0.5) * uScale * 12.0 - uTime * uSpeed * 2.0) * 0.5 + 0.5;',
    plasma: 'vec2 p = uv * uScale; float v = sin(p.x + uTime * uSpeed) + sin(p.y + uTime * uSpeed * 0.7) + sin(p.x + p.y + uTime * uSpeed * 0.5) + sin(length(p) + uTime); v = v * 0.125 + 0.5;',
    dissolve: 'vec2 p = floor(uv * uScale * 8.0); float n = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); float th = fract(uTime * uSpeed * 0.15); float v = step(th, n) - step(th, n - 0.04) * 0.0; if (n < th + 0.03 && n > th) v = 2.0;',
  };
  const FW = 160, FH = 132, CELLS = 12;
  define('fragment-shader', {
    h: 320, hint: 'This is a real shader running on your GPU. Change the pattern or the scale and follow the small square.',
    params: [{ k: 'pat', label: 'Pattern', type: 'select', options: Object.keys(FS), v: 'stripes' }, { k: 'scale', label: 'Scale', min: 0.5, max: 10, step: 0.1, v: 3 }, { k: 'speed', label: 'Speed', min: 0, max: 5, step: 0.1, v: 1 },
      { k: 'hueA', label: 'First color', min: 0, max: 360, step: 1, v: 35 }, { k: 'hueB', label: 'Second color', min: 0, max: 360, step: 1, v: 178 }],
    init: () => ({ t: 0 }),
    update(S, dt) { S.t += dt; },
    gl(P) {
      if (!this._g) { const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; const gl = cv.getContext('webgl', { preserveDrawingBuffer: true }); this._g = { cv, gl, progs: {} };
        if (gl) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); } }
      const g = this._g, gl = g.gl; if (!gl) return null;
      if (!g.progs[P.pat]) { const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 vUv; void main(){ vUv = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }'));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float; varying vec2 vUv; uniform float uTime, uScale, uSpeed; uniform vec3 uColorA, uColorB;
          void main(){ vec2 uv = vUv; ${FS[P.pat]} vec3 c = v > 1.5 ? vec3(1.0, 0.8, 0.3) : mix(uColorA, uColorB, v); gl_FragColor = vec4(c, 1.0); }`));
        gl.linkProgram(p); g.progs[P.pat] = p; }
      return g;
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H); const g = this.gl(P);
      if (!g) { U.text(ctx, 'WebGL is not available in this browser.', W / 2, H / 2, C.bad, 13, 'center'); return; }
      const gl = g.gl, p = g.progs[P.pat]; gl.viewport(0, 0, FW, FH); gl.useProgram(p);
      const tint = (hue) => [0, 8, 4].map((n) => { const k = (n + hue / 30) % 12; return 0.6 - 0.2 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); });
      gl.uniform1f(gl.getUniformLocation(p, 'uTime'), S.t); gl.uniform1f(gl.getUniformLocation(p, 'uScale'), P.scale); gl.uniform1f(gl.getUniformLocation(p, 'uSpeed'), P.speed);
      gl.uniform3fv(gl.getUniformLocation(p, 'uColorA'), tint(P.hueA)); gl.uniform3fv(gl.getUniformLocation(p, 'uColorB'), tint(P.hueB));
      const loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const px = 96, py = 60;
      U.pair(ctx, H, [
        { label: 'the whole picture', good: null, verdict: `${(FW * FH).toLocaleString('en-US')} pixels, so the program runs ${(FW * FH).toLocaleString('en-US')} times`, caption: 'one small program decides the color of one pixel' },
        { label: 'the small square, enlarged', good: null, verdict: `${CELLS * CELLS} separate runs`, caption: 'each pixel only knows its own position and the time' },
      ], (c, w, top, base, i) => {
        if (!i) { U.blit(c, g.cv, 0, top, w, base - top); c.strokeStyle = C.ink; c.lineWidth = 2; c.strokeRect(px * 2 - 1, top + py * 2 - 1, CELLS * 2 + 2, CELLS * 2 + 2); c.lineWidth = 1; return; }
        const size = 20, left = (w - CELLS * size) / 2, up = top + (base - top - CELLS * size) / 2;
        c.imageSmoothingEnabled = false; c.drawImage(g.cv, px, py, CELLS, CELLS, left, up, CELLS * size, CELLS * size); c.imageSmoothingEnabled = true;
        c.fillStyle = C.bg; for (let k = 0; k <= CELLS; k++) { c.fillRect(left + k * size - 1, up, 2, CELLS * size); c.fillRect(left, up + k * size - 1, CELLS * size, 2); }
      });
    },
  });


  // ---------- Billboarding ----------
  const NPC = [
    ['Pip', 0.8, C.accent],
    ['Brute', 0.45, C.bad],
    ['Mint', 1, C.teal],
  ];
  define('billboarding', {
    h: 420,
    tip: 'Drag to turn the camera', hint: 'Drag to turn the camera. The party stays in formation. Each plate faces +Z until billboarding rotates it.',
    params: [
      {
        k: 'mode',
        label: 'Billboard mode',
        type: 'select',
        options: ['copy camera rotation', 'yaw only (stays upright)'],
        v: 'copy camera rotation',
      },
      { k: 'roll', label: 'Head roll (VR)', min: -40, max: 40, step: 1, v: 0, unit: '°' },
      { k: 'camH', label: 'Camera height', min: 0.5, max: 8, step: 0.1, v: 2.6, unit: ' m' },
    ],
    init: () => ({ t: 0, yaw: 0.2, drag: null }),
    update(S, dt, P, I) {
      S.t += dt;
      const m = I.mouse;
      if (m.down && m.inside) {
        if (S.drag) S.yaw -= (m.x - S.drag) * 0.012;
        S.drag = m.x;
      } else S.drag = null;
      if (I.auto) S.yaw += dt * 0.45;
    },
    scene() {
      if (this._g) return this._g;
      const { scene } = D.stage('dusk', 3, 26, 48);
      const field = new D.Batch();
      D.island(field, 0, 0, 0, 12, 5);
      for (const s of [-1, 1]) {
        field.prop(D.pine(), s * 5, 0, -1, 3.4);
        field.prop(D.pine(), s * 4.1, 0, -1.7, 2.1);
        field.prop(D.lantern(), s * 4, 0, 1, 1.5);
        D.rock(field, s * 4.8, 0, 1, 1);
      }
      const camp = new T.Group();
      scene.add(camp);
      field.build(camp);
      const actors = [];
      const plates = NPC.map(([name, hp, color], k) => {
        const x = (k - 1) * 2.75;
        const actor = D.place(camp, k === 1 ? D.brute() : D.robot(color), x, 0, 0, k === 1 ? 1.62 : 1.42);
        actors.push(actor);
        D.shadow(camp, x, 0, 2, 1.24);
        const tex = GL.canvasTex(256, 96, (c, w, h) => {
          c.fillStyle = C.bg;
          c.fillRect(0, 0, w, h);
          c.font = U.font(46, 700);
          c.fillStyle = C.ink;
          c.textAlign = 'center';
          c.fillText(name, w / 2, 53);
          U.bar(c, 14, 66, w - 28, 15, hp, color);
        });
        return D.place(
          scene,
          new T.PlaneGeometry(2.16, 0.81),
          x,
          2.28,
          0,
          1,
          0,
          new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }),
        );
      });
      return (this._g = { scene, plates, camp, actors, cam: new T.PerspectiveCamera(24, 3, 0.1, 60) });
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const g = this.scene(),
        cam = g.cam,
        roll = (P.roll * Math.PI) / 180,
        spherical = P.mode.startsWith('copy');
      const radius = 11.3 + Math.abs(Math.sin(roll)) * 15;
      cam.position.set(Math.sin(S.yaw) * radius, P.camH, Math.cos(S.yaw) * radius);
      cam.lookAt(0, 1.36, 0);
      g.camp.rotation.y = S.yaw + 0.37 * Math.cos(S.yaw);
      g.camp.updateMatrixWorld();
      g.actors.forEach((actor, k) => {
        actor.rotation.y = 0.28 * (1 - k) + 0.15 * Math.sin(S.t * 1.5 + k);
        actor.scale.y = (k === 1 ? 1.62 : 1.42) + 0.045 * Math.sin(S.t * 3 + k);
        g.plates[k].position.set((k - 1) * 2.75, 2.27, 0).applyMatrix4(g.camp.matrixWorld);
      });
      cam.rotateZ(roll);
      cam.updateMatrixWorld();
      const n = new T.Vector3(),
        toCam = new T.Vector3(),
        states = [[], []];
      [0, 1].forEach((i) =>
        g.plates.forEach((p) => {
          if (!i) p.rotation.set(0, 0, 0);
          else if (spherical) p.quaternion.copy(cam.quaternion);
          else p.rotation.set(0, Math.atan2(cam.position.x - p.position.x, cam.position.z - p.position.z), 0);
          p.updateMatrixWorld();
          n.set(0, 0, 1).applyQuaternion(p.quaternion);
          const d = n.dot(toCam.copy(cam.position).sub(p.position).normalize());
          states[i].push({ d, q: p.quaternion.clone() });
        }),
      );
      const ok = states.map((s) => s.filter((x) => x.d > 0.35).length);
      U.lanes(
        ctx,
        H,
        [
          {
            label: 'fixed name plates',
            good: false,
            verdict: `${ok[0]} of 3 can be read`,
            verdictGood: ok[0] === 3,
            caption: 'From the side the plates disappear. From behind the names read backwards.',
          },
          {
            label: 'plates that turn to you',
            good: true,
            verdict: `${ok[1]} of 3 can be read`,
            caption: P.roll
              ? spherical
                ? 'tilt your head: plates stay level with the screen, tilted against the world'
                : 'tilt your head: plates stay level with the world'
              : 'turned toward the camera every frame',
          },
        ],
        (ctx, w, h, i) => {
          g.plates.forEach((p, k) => p.quaternion.copy(states[i][k].q));
          GL.render(ctx, g.scene, cam, 0, 0, w, h);
        },
      );
    },
  });

  // ---------- Normals ----------
  define('normals', {
    h: 360,
    hint: 'A lit hill with its normals drawn as cyan lines; the bulb circles it. Green faces count as walkable floor (normal.y above the threshold), red ones are too steep.',
    params: [
      { k: 'th', label: 'Walkable if normal.y >', min: 0, max: 1, step: 0.01, v: 0.8 },
      {
        k: 'shade',
        label: 'Normals stored',
        type: 'select',
        options: ['per face (flat)', 'per vertex, averaged (smooth)'],
        v: 'per face (flat)',
      },
      { k: 'lines', label: 'Show normal lines', type: 'bool', v: true },
    ],
    init: () => ({ t: 0 }),
    update(S, dt) {
      S.t += dt;
    },
    hill(smooth, th) {
      const key = `${smooth}|${th}`;
      if (this._hill && this._hill.key === key) return this._hill;
      if (this._hill) this._hill.parts.forEach((o) => o.geometry.dispose());
      let geo = new T.PlaneGeometry(9, 3.4, 26, 10);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const x = pos.getX(k),
          z = pos.getZ(k);
        pos.setY(
          k,
          1.4 * Math.exp(-((x + 1.6) ** 2) / 1.4 - (z * z) / 1.1) +
            0.9 * Math.exp(-((x - 2.4) ** 2) / 0.35 - (z * z) / 0.9) +
            0.12 * U.vnoise(x * 1.7 + 9, z * 1.7, 3),
        );
      }
      if (smooth) {
        geo.computeVertexNormals();
        geo = geo.toNonIndexed();
      } else {
        geo = geo.toNonIndexed();
        geo.computeVertexNormals();
      }
      const mk = (flip) => {
        const g = geo.clone(),
          nr = g.attributes.normal,
          p = g.attributes.position,
          col = [],
          lines = [],
          a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3(),
          nn = new T.Vector3();
        let area = 0,
          walk = 0;
        if (flip) for (let k = 0; k < nr.count; k++) nr.setXYZ(k, -nr.getX(k), -nr.getY(k), -nr.getZ(k));
        for (let t = 0; t < p.count; t += 3) {
          a.fromBufferAttribute(p, t);
          b.fromBufferAttribute(p, t + 1);
          c.fromBufferAttribute(p, t + 2);
          nn.set(0, 0, 0);
          for (let v = 0; v < 3; v++) nn.add(new T.Vector3().fromBufferAttribute(nr, t + v));
          nn.normalize();
          const ar = new T.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).length() / 2,
            ok = nn.y > th;
          area += ar;
          if (ok) walk += ar;
          const rgb = new T.Color(ok ? C.good : D.paint.ember);
          for (let v = 0; v < 3; v++) col.push(rgb.r, rgb.g, rgb.b);
          if ((t / 3) % 5 === 0) {
            const m = a.clone().add(b).add(c).divideScalar(3);
            lines.push(m.x, m.y, m.z, m.x + nn.x * 0.32, m.y + nn.y * 0.32, m.z + nn.z * 0.32);
          }
        }
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        const lg = new T.BufferGeometry();
        lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
        return { mesh: new T.Mesh(g, this._mat), lines: new T.LineSegments(lg, this._lineMat), walk: walk / area };
      };
      this._mat = this._mat || new T.MeshLambertMaterial({ vertexColors: true });
      this._lineMat =
        this._lineMat || new T.LineBasicMaterial({ color: C.info, transparent: true, opacity: 0.7, depthTest: false });
      const v = [mk(true), mk(false)];
      geo.dispose();
      return (this._hill = { key, v, parts: v.flatMap((x) => [x.mesh, x.lines]) });
    },
    scene() {
      if (this._g) return this._g;
      const { scene, sun, fill } = D.stage('night');
      sun.intensity = 0.5;
      fill.intensity = 1.12;
      const b = new D.Batch();
      D.island(b, 0, -0.03, 0, 13, 3.5, 'night');
      for (const s of [-1, 1]) {
        b.prop(D.pine(), 5.6 * s, 0, -0.61, 2.6);
        b.prop(D.pine(), 6.2 * s, 0, -0.94, 1.6);
        b.prop(D.robot(), s * 4.9, 0, 0.64, 0.93, -s * 0.6);
        D.rock(b, 5.9 * s, 0, 0.58, 0.73);
      }
      b.build(scene);
      const light = new T.PointLight(D.paint.key, 3, 0, 0);
      scene.add(light);
      const bulb = D.place(
        scene,
        new T.OctahedronGeometry(0.17),
        0,
        0,
        0,
        1,
        0,
        new T.MeshBasicMaterial({ color: C.yellow }),
      );
      const holder = new T.Group();
      scene.add(holder);
      const cam = new T.PerspectiveCamera(33, 4, 0.1, 100);
      cam.position.set(0, 4.4, 7.4);
      cam.lookAt(0, 0.54, 0);
      return (this._g = { scene, light, bulb, holder, cam });
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const g = this.scene(),
        hill = this.hill(P.shade.includes('smooth'), P.th),
        a = S.t * 0.7;
      g.light.position.set(Math.sin(a) * 3.6, 1.9, Math.cos(a) * 1.8);
      g.bulb.position.copy(g.light.position);
      const pct = hill.v.map((x) => Math.round(x.walk * 100)),
        slope = deg(Math.acos(P.th)).toFixed(0);
      U.lanes(
        ctx,
        H,
        [
          {
            label: 'arrows point inside',
            good: false,
            verdict: `${pct[0]}% can be walked on`,
            caption: 'the side near the lamp goes dark, and the game thinks every floor is a ceiling',
          },
          {
            label: 'arrows point outside',
            good: true,
            verdict: `${pct[1]}% can be walked on`,
            caption: `light is right, and slopes under ${slope}° count as floor`,
          },
        ],
        (ctx, w, h, i) => {
          g.holder.clear();
          g.holder.add(hill.v[i].mesh);
          if (P.lines) g.holder.add(hill.v[i].lines);
          GL.render(ctx, g.scene, g.cam, 0, 0, w, h);
          const b = GL.toScreen(g.bulb.position, g.cam, 0, 0, w, h);
          if (b) U.glow(ctx, b[0], b[1], 23, C.yellow, 0.35);
        },
      );
    },
  });

  // ---------- Quaternions ----------
  const PRESETS = {
    'yaw −170° → +170°': [
      [-170, 0, 0],
      [170, 0, 0],
    ],
    'two axes': [
      [0, 0, 0],
      [120, 70, 0],
    ],
    'through pitch 90° (gimbal)': [
      [0, 80, 0],
      [90, 80, 90],
    ],
  };
  const toQ = (a) => new T.Quaternion(a[0], a[1], a[2], a[3]);
  define('quaternions', {
    h: 340,
    hint: 'Both ships turn between the same start and end orientation. The orange trail is the path of the nose.',
    params: [
      {
        k: 'pre',
        label: 'Rotation',
        type: 'select',
        options: Object.keys(PRESETS),
        v: 'yaw −170° → +170°',
        reset: true,
      },
      { k: 'short', label: 'Negate when dot < 0 (short way)', type: 'bool', v: true, reset: true },
    ],
    init: () => ({ t: 0, last: -1, trail: [[], []], swept: [0, 0], qs: null, b: null }),
    update(S, dt, P) {
      S.t += dt;
      const b = (S.b = U.beat(S.t, [
          ['hold', 0.6],
          ['turn', 2.2],
          ['result', 1.8],
        ])),
        e = b.i === 0 ? 0 : b.i === 2 ? 1 : (1 - Math.cos(b.u * Math.PI)) / 2;
      if (b.i === 0 && S.last !== 0) {
        S.trail = [[], []];
        S.swept = [0, 0];
      }
      S.last = b.i;
      S.qs = this.orient(P, e);
      if (b.i === 1 || (b.i === 2 && S.trail[0].length && S.trail[0].length < 600))
        [0, 1].forEach((i) => {
          const n = new T.Vector3(0, 0, 1.05).applyQuaternion(toQ(S.qs[i])),
            tr = S.trail[i];
          if (tr.length && tr[tr.length - 1].distanceTo(n) < 1e-5) return;
          if (tr.length) S.swept[i] += deg(tr[tr.length - 1].angleTo(n));
          if (tr.length < 600) tr.push(n);
        });
    },
    orient(P, e) {
      const [A, B] = PRESETS[P.pre],
        r = (d) => (d * Math.PI) / 180,
        qa = U.q.euler(r(A[0]), r(A[1]), r(A[2])),
        qb = U.q.euler(r(B[0]), r(B[1]), r(B[2]));
      return [
        U.q.euler(r(U.lerp(A[0], B[0], e)), r(U.lerp(A[1], B[1], e)), r(U.lerp(A[2], B[2], e))),
        U.q.slerp(qa, qb, e, P.short),
        U.q.slerp(qa, qb, e, true),
      ];
    },
    scene() {
      if (this._g) return this._g;
      const { scene } = D.stage('space', 3.5, 6, 16);
      const rocks = new D.Batch();
      for (let i = 0; i < 40; i++) {
        const x = (i % 2 ? 1 : -1) * (2.45 + U.hash(i, 7) * 4);
        D.rock(
          rocks,
          x,
          U.hash(i, 4) * 4 - 2,
          -U.hash(i, 5) * 5,
          0.16 + U.hash(i, 8) * 0.75,
          U.themes.space.ground[i % 5],
        );
      }
      rocks.build(scene);
      const { snow, visor, ember, brass, steel } = D.paint;
      const plane = new D.Batch();
      plane.box(snow, 0, 0, 0.02, 0.4, 0.29, 1.42);
      plane.box(ember, 0, 0, 0.89, 0.27, 0.22, 0.32);
      plane.box(visor, 0, 0.17, 0.2, 0.29, 0.18, 0.48);
      plane.box(C.info, 0, 0.17, 0.46, 0.23, 0.13, 0.05);
      for (const s of [-1, 1]) {
        plane.box(steel, 0.44 * s, 0, -0.1, 0.52, 0.1, 0.57);
        plane.box(snow, 0.78 * s, 0, -0.24, 0.28, 0.11, 0.39);
        plane.box(ember, 0.92 * s, 0, -0.24, 0.13, 0.12, 0.4);
        plane.box(visor, 0.42 * s, 0, -0.58, 0.19, 0.2, 0.54);
        plane.box(brass, 0.42 * s, 0, -0.88, 0.11, 0.11, 0.12);
        plane.box(ember, 0.13 * s, 0.19, -0.54, 0.074, 0.29, 0.28);
      }
      const ship = plane.build(scene);
      const trail = new T.Line(
        new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(600 * 3), 3)),
        new T.LineBasicMaterial({ color: C.accent }),
      );
      scene.add(trail);
      const cam = new T.PerspectiveCamera(30, 4, 0.1, 50);
      cam.position.set(0.6, 3.25, 3.65);
      cam.lookAt(0, 0, 0);
      return (this._g = { scene, ship, trail, cam });
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const g = this.scene();
      if (!S.qs) this.update(S, 0, P);
      const b = S.b,
        qs = S.qs,
        nose = (q) => new T.Vector3(0, 0, 1.05).applyQuaternion(toQ(q));
      if (this._best == null || this._bestKey !== P.pre) {
        let s = 0,
          prev = nose(this.orient(P, 0)[2]);
        for (let k = 1; k <= 120; k++) {
          const n = nose(this.orient(P, k / 120)[2]);
          s += deg(prev.angleTo(n));
          prev = n;
        }
        this._best = s;
        this._bestKey = P.pre;
      }
      const done = b.i === 2,
        good = S.swept.map((s) => s <= this._best * 1.1 + 2);
      const v = (i) =>
        `nose swept ${S.swept[i].toFixed(0)}°` +
        (done ? (good[i] ? ' ✓' : ` (shortest ${this._best.toFixed(0)}°) ✗`) : '');
      U.lanes(
        ctx,
        H,
        [
          {
            label: 'blend three separate angles',
            good: false,
            verdict: v(0),
            verdictGood: done && good[0],
            caption: 'each angle blends on its own, so the nose wanders',
          },
          {
            label: P.short ? 'turn around one axis' : 'one axis, the long way round',
            good: P.short,
            verdict: v(1),
            verdictGood: done && good[1],
            caption: P.short
              ? 'one steady arc on the shortest path'
              : 'the same final pose can be reached from two sides, and this one picks the longer',
          },
        ],
        (ctx, w, h, i) => {
          g.cam.position.x = 0.6 + 0.32 * Math.sin(S.t * 0.45);
          g.cam.lookAt(0, 0, 0);
          g.ship.quaternion.copy(toQ(qs[i]));
          const tr = S.trail[i],
            arr = g.trail.geometry.attributes.position.array;
          tr.forEach((p, k) => arr.set([p.x, p.y, p.z], k * 3));
          g.trail.geometry.attributes.position.needsUpdate = true;
          g.trail.geometry.setDrawRange(0, tr.length);
          GL.render(ctx, g.scene, g.cam, 0, 0, w, h);
          if (tr.length) {
            const p = GL.toScreen(tr[0], g.cam, 0, 0, w, h);
            if (p) U.circle(ctx, ...p, 3, C.ink);
          }
        },
      );
    },
  });
})();
