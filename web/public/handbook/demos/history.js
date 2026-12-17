// Origins chapter: each demo rebuilds the technical idea behind an era, not a specific game.
// Numbers on screen are computed from the simulation you are looking at.
(() => {
  const { define, U } = Demo; const { C } = U;
  const range = (k, label, min, max, v, step = 1, unit = '') => ({ k, label, min, max, v, step, unit });
  const toggle = (k, label, v) => ({ k, label, type: 'bool', v });
  const pick = (k, label, options, v) => ({ k, label, type: 'select', options, v });
  const surface = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
  const fmtBytes = (b) => b >= 2 ** 30 ? `${+(b / 2 ** 30).toFixed(1)} GB` : b >= 2 ** 20 ? `${+(b / 2 ** 20).toFixed(1)} MB` : b >= 1024 ? `${+(b / 1024).toFixed(1)} KB` : `${b} B`;

  // ---------- The first video games: a computed ball on a phosphor screen ----------
  const M = (m) => 46 + m * 23, GROUND = 252, Y = (m) => GROUND - m * 46, NET = 0.9;
  function serve(s, P, dir) {
    const g = P.g, vy = Math.sqrt(2 * g * 2.2), t = (vy + Math.sqrt(vy * vy + 2 * g)) / g;
    s.b = { x: dir > 0 ? 1.5 : 22.5, y: 1, vx: (dir * 15) / t, vy, bounces: 0 }; s.acc = 0; s.idle = 0; s.landed = null;
    // Reference flight: the same launch integrated in 1 ms steps.
    const r = { ...s.b }, path = [];
    for (let k = 0; k < 6000 && r.y >= 0; k++) { step(r, 0.001, P); if (k % 8 === 0) path.push([r.x, r.y]); }
    s.ideal = { path, land: r.x };
  }
  function step(b, dt, P) {
    let ax = 0, ay = -P.g;
    if (P.drag) { const v = Math.hypot(b.vx, b.vy), k = 0.02; ax -= k * v * b.vx; ay -= k * v * b.vy; }
    b.vx += ax * dt; b.vy += ay * dt; b.x += b.vx * dt; b.y += b.vy * dt;
  }
  define('first-video-games', {
    h: 320,
    params: [range('g', 'Gravity', 1.6, 20, 9.8, 0.2, ' m/s²'), toggle('drag', 'Air drag', true), pick('rate', 'Update rate', ['Continuous', '60 Hz', '15 Hz'], 'Continuous'), range('glow', 'Phosphor persistence', 0, 95, 85, 5, '%')],
    hint: 'The dashed curve is the flight solved in 1 ms steps. Drop the update rate to 15 Hz and compare the dots with it. Set gravity to 1.6 for a match on the Moon, a variation added to Tennis for Two in 1959.',
    init(P) { const s = { t: 0, scope: surface(640, 320), dir: 1 }; serve(s, P, 1); return s; },
    update(s, dt, P) {
      s.t += dt; const b = s.b, hz = P.rate === '15 Hz' ? 15 : P.rate === '60 Hz' ? 60 : 0, sc = s.scope.getContext('2d');
      sc.fillStyle = `rgba(9,26,20,${1 - (P.glow / 100) ** (dt * 60)})`; sc.fillRect(0, 0, 640, 320);
      sc.fillStyle = '#7dffa8'; sc.shadowColor = '#5dff8f'; sc.shadowBlur = 8;
      const plot = () => { sc.beginPath(); sc.arc(M(b.x), Y(b.y), hz ? 3.2 : 2.4, 0, 7); sc.fill(); };
      const advance = (h) => {
        const was = b.x; step(b, h, P);
        if ((was - 12) * (b.x - 12) < 0 && b.y < NET) { b.x = was; b.vx *= -0.3; }
        if (b.y < 0) { b.y = 0; b.vy = -b.vy * 0.72; b.vx *= 0.9; b.bounces++; if (s.landed == null) s.landed = b.x; }
      };
      if (hz) { s.acc += dt; while (s.acc >= 1 / hz) { s.acc -= 1 / hz; advance(1 / hz); plot(); } }
      else { const n = Math.ceil(dt / 0.001); for (let k = 0; k < n; k++) { advance(dt / n); if (k % 2 === 0) plot(); } }
      sc.shadowBlur = 0;
      if (Math.abs(b.vy) < 0.4 && b.y < 0.02) s.idle += dt;
      const atBase = (b.vx > 0 && b.x > 22.3) || (b.vx < 0 && b.x < 1.7);
      if ((atBase && b.y < 2.4 && b.bounces > 0) || b.x < -1 || b.x > 25 || s.idle > 0.6) { s.dir = b.vx > 0 ? -1 : 1; if (s.landed != null) s.prev = { land: s.landed, ideal: s.ideal.land }; serve(s, P, s.dir); }
    },
    draw(c, s, P, W, H) {
      const shot = s.landed != null ? { land: s.landed, ideal: s.ideal.land } : s.prev, error = shot ? (shot.land - shot.ideal) * 100 : null, good = error == null || Math.abs(error) < 15;
      U.clear(c, H);
      U.lanes(c, H, [{ label: P.rate === 'Continuous' ? 'ball computed continuously' : `ball computed ${P.rate.replace(' Hz', '')} times per second`, good, verdict: error == null ? 'in flight' : `lands ${Math.abs(error).toFixed(0)} cm from the exact flight`,
        caption: `gravity ${P.g.toFixed(1)} m/s²${P.drag ? ' with air drag' : ', no air drag'}; the dashed curve is the exact flight` }], () => {
        c.save();
        c.beginPath(); c.roundRect(16, 36, 608, 264, 24); c.clip();
        c.fillStyle = '#091a14'; c.fillRect(0, 0, W, H);
        c.drawImage(s.scope, 0, 0, W, 320);
        c.fillStyle = '#3f9a66';
        c.fillRect(M(0), GROUND, M(24) - M(0), 2); c.fillRect(M(12) - 1, Y(NET), 2, GROUND - Y(NET));
        c.fillStyle = C.accent;
        s.ideal.path.forEach(([x, y], k) => { if (k % 5 === 0) c.fillRect(M(x) - 1, Y(y) - 1, 2, 2); });
        c.restore();
        c.strokeStyle = C.line; c.lineWidth = 3; c.beginPath(); c.roundRect(16, 36, 608, 264, 24); c.stroke(); c.lineWidth = 1;
      });
    },
  });

  // ---------- Hardwired arcade logic: mirror bounce vs a segmented paddle ----------
  const COURT = { x0: 34, x1: 596, y0: 30, y1: 146 }, PH = 40;
  function launch(L, speed, ang = 0.42) { L.b = { x: COURT.x0 + 30, y: 88, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed }; L.trail = []; L.aim = 0; }
  function predictY(b) {
    let y = b.y, vy = b.vy; const t = (COURT.x1 - b.x) / b.vx; y += vy * t;
    const top = COURT.y0 + 4, span = COURT.y1 - 4 - top; let m = ((y - top) % (2 * span) + 2 * span) % (2 * span); return top + (m > span ? 2 * span - m : m);
  }
  define('arcade-hardware', {
    h: 320,
    params: [range('segs', 'Paddle segments', 1, 8, 8, 1), range('speed', 'Ball speed', 200, 520, 320, 20, ' px/s')],
    tip: 'Move the pointer to steer both paddles', hint: 'Both paddles try to aim. Only the segmented one can. Move the pointer over the demo to steer both paddles yourself.',
    init(P) { const lanes = [0, 1].map(() => { const L = { py: 88, angles: [], miss: 0, hits: 0 }; launch(L, P.speed); return L; }); return { t: 0, lanes }; },
    update(s, dt, P, I) {
      s.t += dt;
      s.lanes.forEach((L, i) => {
        const b = L.b, speed = P.speed, hand = I.mouse.inside;
        const target = hand ? U.clamp((I.mouse.y % 160), COURT.y0 + PH / 2, COURT.y1 - PH / 2) : (b.vx > 0 ? predictY(b) - L.aim : 88);
        L.py += U.clamp(target - L.py, -260 * dt, 260 * dt); L.py = U.clamp(L.py, COURT.y0 + PH / 2, COURT.y1 - PH / 2);
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < COURT.y0 + 4) { b.y = COURT.y0 + 4; b.vy = Math.abs(b.vy); }
        if (b.y > COURT.y1 - 4) { b.y = COURT.y1 - 4; b.vy = -Math.abs(b.vy); }
        if (b.x < COURT.x0 + 4) { b.x = COURT.x0 + 4; b.vx = Math.abs(b.vx); }
        if (b.vx > 0 && b.x >= COURT.x1 - 4 && b.x < COURT.x1 + 6) {
          const off = (b.y - L.py) / (PH / 2);
          if (Math.abs(off) <= 1.1) {
            let a;
            if (i === 0) a = Math.atan2(b.vy, -b.vx) ;
            else { const n = P.segs, seg = Math.min(n - 1, Math.floor(((U.clamp(off, -1, 0.999) + 1) / 2) * n)); a = n === 1 ? 0 : U.lerp(-Math.PI / 3, Math.PI / 3, seg / (n - 1)); a = Math.PI - a; }
            b.vx = Math.cos(a) * speed; b.vy = Math.sin(a) * speed; b.x = COURT.x1 - 5;
            if (b.vx > 0) b.vx = -b.vx;
            L.angles.push(Math.abs(Math.round((Math.atan2(b.vy, -b.vx) * 180) / Math.PI))); if (L.angles.length > 10) L.angles.shift(); L.hits++;
            L.aim = (U.hash(L.hits, i, 9) * 2 - 1) * PH * 0.42;
          }
        }
        if (b.x > COURT.x1 + 20) { L.miss++; launch(L, speed, 0.42 * (L.miss % 2 ? -1 : 1)); }
        L.trail.push([b.x, b.y]); if (L.trail.length > 14) L.trail.shift();
      });
    },
    draw(c, s, P, W, H) {
      U.clear(c, H);
      U.lanes(c, H, s.lanes.map((L, i) => {
        const kinds = new Set(L.angles).size;
        return { label: i ? `paddle with ${P.segs} segment${P.segs > 1 ? 's' : ''}` : 'plain paddle', good: i === 1, verdictGood: kinds > 2,
          verdict: L.angles.length < 3 ? '' : `${kinds} return angle${kinds === 1 ? '' : 's'} in ${L.angles.length} hits`,
          caption: i ? 'the segment that touches the ball picks the angle' : 'the ball leaves at the angle it came in, so the rally repeats' };
      }), (c, w, h, i) => {
        const L = s.lanes[i], segments = i ? P.segs : 1, top = L.py - PH / 2;
        c.fillStyle = '#12312f'; c.fillRect(0, 28, w, h - 40);
        c.fillStyle = '#2c5a55';
        for (let y = 36; y < h - 16; y += 14) c.fillRect(w / 2 - 2, y, 4, 7);
        c.fillStyle = C.ink; c.fillRect(COURT.x0 - 6, 28, 6, h - 40);
        L.trail.forEach(([x, y], k) => { c.globalAlpha = (k / L.trail.length) * 0.35; c.fillStyle = C.accent; c.fillRect(x - 3, y - 3, 6, 6); });
        c.globalAlpha = 1;
        c.fillStyle = C.ink; c.fillRect(L.b.x - 5, L.b.y - 5, 10, 10);
        for (let k = 0; k < segments; k++) {
          c.fillStyle = !i ? C.ink : k % 2 ? C.accent : '#d98d3c';
          c.fillRect(COURT.x1, top + (k * PH) / segments, 8, PH / segments);
        }
      });
    },
  });

  // ---------- Racing the beam: no frame buffer, 76 cycles per line ----------
  const LINES = 262, VIS0 = 40, VIS = 192, CYC = 76, HBL = 68 / 3;
  // One line of the picture: the sky color and the slice of the rocket it crosses, 8 sprite pixels wide.
  const SKY = ['#1b2f4c', '#2f5f78', '#5f9a94', '#e9c48c', '#f0a56f'];
  function scanline(line) {
    const at = U.clamp(line / 160, 0, 0.999) * (SKY.length - 1), index = Math.floor(at), row = line - 52;
    const sky = line >= 168 ? U.mix('#8fae5a', '#3f6b4a', (line - 168) / 24) : U.mix(SKY[index], SKY[index + 1], at - index);
    if (row < 0 || row >= 78) return { sky };
    if (row < 18) { const half = Math.max(0.5, row / 9); return { sky, sprite: { from: -half, size: half * 2, color: '#e0674f' } }; }
    if (row < 48) return { sky, sprite: { from: -2, size: 4, color: row > 25 && row < 33 ? '#3a8f96' : '#f8f6ea' } };
    if (row < 62) { const half = 2 + (row - 48) / 7; return { sky, sprite: { from: -half, size: half * 2, color: '#e0674f' } }; }
    const half = Math.max(0.4, 1.8 - (row - 62) / 10);
    return { sky, sprite: { from: -half, size: half * 2, color: row < 70 ? '#f6d365' : '#e08f3c' } };
  }
  define('racing-the-beam', {
    h: 340, fidelity: 'model',
    modelNote: 'Models the Atari 2600’s 76-cycle scanline budget by quantizing vertical resolution whenever simulated kernel work exceeds one line; it does not emulate a 6502 CPU or TIA chip.',
    params: [range('work', 'Kernel work per line', 30, 230, 60, 2, ' cycles'), pick('speed', 'Beam speed', ['Slow motion', 'Real time'], 'Slow motion')],
    hint: 'The beam paints the picture from top to bottom and the program has 76 cycles to prepare each line. Raise the work per line above 76: the graphics can no longer change on every line and the rocket turns blocky.',
    init: () => ({ t: 0, prev: null }),
    update(s, dt) { s.t += dt; },
    draw(c, s, P, W, H) {
      const live = P.speed === 'Real time', lines = Math.ceil(P.work / CYC), fits = lines === 1;
      const beam = ((s.t % (live ? 1 / 60 : 4)) / (live ? 1 / 60 : 4)) * LINES, row = Math.floor(beam) - VIS0, visible = row >= 0 && row < VIS;
      const x0 = 12, y0 = 40, zoom = 1.45, width = 384, pixel = width / 160, left = x0 + width + 20, room = W - left - 12;
      U.clear(c, H);
      U.lanes(c, H, [{ label: `${P.work} cycles of work per line`, good: fits, verdict: fits ? 'new graphics on every line' : `new graphics only every ${lines} lines`,
        caption: `The console has 128 bytes of memory and even a 1-bit picture needs ${((160 * VIS) / 8).toLocaleString('en-US')}, so each line is prepared just before the beam draws it` }], () => {
        for (let line = 0; line < VIS; line++) {
          const { sky, sprite } = scanline(Math.floor(line / lines) * lines), y = y0 + line * zoom;
          c.globalAlpha = live || line <= row || row >= VIS ? 1 : 0.35;
          c.fillStyle = sky; c.fillRect(x0, y, width, zoom + 0.5);
          if (sprite) { c.fillStyle = sprite.color; c.fillRect(x0 + (80 + sprite.from * 4) * pixel, y, sprite.size * 4 * pixel, zoom + 0.5); }
        }
        c.globalAlpha = 1;
        if (!live && visible) { const y = y0 + row * zoom; c.fillStyle = C.ink; c.fillRect(x0, y, width * (beam % 1), 2); U.glow(c, x0 + width * (beam % 1), y, 22, '#ffffff', 0.8); }
        U.text(c, 'one line of the TV', left, 62, C.mute, 11);
        c.fillStyle = C.grid; c.fillRect(left, 72, room, 18);
        c.fillStyle = C.blue; c.fillRect(left + (HBL / CYC) * room, 72, room * (1 - HBL / CYC), 18);
        if (!live && visible) { c.fillStyle = C.ink; c.fillRect(left + (beam % 1) * room - 1, 68, 3, 26); }
        U.text(c, 'beam returns', left, 108, C.mute, 10.5); U.text(c, 'draws pixels', left + room, 108, C.blue, 10.5, 'right');
        U.text(c, 'the work of your program', left, 156, C.mute, 11);
        for (let k = 0; k < lines; k++) {
          c.fillStyle = C.grid; c.fillRect(left, 166 + k * 24, room, 18);
          c.fillStyle = fits ? C.good : C.bad; c.fillRect(left, 166 + k * 24, (U.clamp(P.work - k * CYC, 0, CYC) / CYC) * room, 18);
        }
      });
    },
  });

  // ---------- Tiles and sprites ----------
  const PAL = { 0: null, 1: '#3d5a80', 2: '#98c1d9', 3: '#e0fbfc', 4: '#6b8f3c', 5: '#a7c957', 6: '#7f5539', 7: '#b08968', 8: '#5c5c66', 9: '#9a9aa6', a: '#ffd166' };
  const TILES = {
    sky: '................................................................',
    star: '...........................a....................................',
    cloudL: '........' + '....222.' + '..223332' + '.2333333' + '23333333' + '23333333' + '.2222222' + '........',
    cloudR: '........' + '.22.....' + '2332....' + '333322..' + '33333332' + '33333332' + '2222222.' + '........',
    stone: '9999999898888889988888899999999998999999988888899888888999999999',
    grass: '5555555554555455444444446666666666767666666666666676666666666666',
    dirt: '6666666666766666666666666666676666666666676666666666666666666676',
    leaves: '..4444...445544.4455554445555544445554444444444..44544....4444...',
    trunk: '...76......76......76......76......76......76......76......76....',
  };
  const TILE_IMG = {};
  const tileCanvas = (name) => TILE_IMG[name] ||= (() => { const cv = surface(8, 8), g = cv.getContext('2d'); [...TILES[name]].forEach((ch, i) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(i % 8, Math.floor(i / 8), 1, 1); } }); return cv; })();
  const MAP = (() => {
    const w = 32, h = 12, m = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let t = 'sky';
      if (y >= 10) t = y === 10 ? 'grass' : 'dirt';
      else if (y === 2 && (x % 9 === 3)) t = 'cloudL'; else if (y === 2 && (x % 9 === 4)) t = 'cloudR';
      else if (y === 1 && (x * 7) % 11 === 2) t = 'star';
      else if ((x % 13 === 6) && y >= 7) t = y === 7 ? 'leaves' : 'trunk';
      else if (y === 9 && (x % 8 === 0 || x % 8 === 1)) t = 'stone';
      else if (y === 6 && x >= 18 && x <= 21) t = 'stone';
      m.push(t);
    }
    return { w, h, m };
  })();
  const CRIT = ['..3333..', '.333333.', '33.33.33', '33333333', '3.3333.3', '.333333.', '.3....3.', '33....33'];
  define('tiles-and-sprites', {
    h: 300, fidelity: 'model',
    modelNote: 'Models 8-bit tilemap memory savings and per-scanline sprite limits with OAM priority rotation in canvas 2D rather than emulating real PPU hardware registers.',
    params: [range('n', 'Sprites', 4, 20, 16, 1), range('limit', 'Sprites per scanline', 4, 16, 8, 1), toggle('rotate', 'Rotate priority each frame', true), toggle('grid', 'Show tile grid', false)],
    tip: 'Point at a tile to light up its copies', hint: 'Left: the background is a grid of tile numbers. Point at a tile to light up every copy of it. Right: a line can only show a few sprites and drops the rest. Turn rotation off and the same sprites stay hidden.',
    init: () => ({ t: 0, frame: 0, acc: 0 }),
    update(s, dt) { s.t += dt; s.acc += dt; while (s.acc >= 1 / 60) { s.acc -= 1 / 60; s.frame++; } },
    draw(c, s, P, W, H, I) {
      const unique = new Set(MAP.m).size, cells = MAP.w * MAP.h, bitmap = (MAP.w * 8 * MAP.h * 8 * 2) / 8, tilemap = cells + unique * 16;
      const zoom = 2, tall = 8, rows = Math.ceil((H - 56) / (8 * zoom)), top = 8;
      const sprites = Array.from({ length: P.n }, (_, i) => ({ i, x: Math.round(8 + ((i * 37 + s.t * (18 + (i % 5) * 7)) % 136)), y: Math.round(58 + Math.sin(s.t * 1.1 + i * 0.5) * 6), color: [C.accent, C.pink, C.info, C.good, C.violet][i % 5] }));
      const start = P.rotate ? s.frame % P.n : 0, order = sprites.map((_, k) => sprites[(start + k) % P.n]), crowded = [], lost = new Set(), spans = [];
      for (let y = 0; y < 122; y++) {
        const on = order.filter((sprite) => y >= sprite.y && y < sprite.y + tall);
        if (on.length > P.limit) crowded.push(y);
        on.forEach((sprite, k) => (k < P.limit ? spans.push([sprite, y]) : lost.add(sprite.i)));
      }
      U.clear(c, H);
      U.pair(c, H, [
        { label: 'background made of tiles', good: true, verdict: `${unique} tiles, ${tilemap} bytes`, caption: `the same picture stored as a bitmap takes ${bitmap.toLocaleString('en-US')} bytes` },
        { label: `sprites, ${P.limit} per line`, good: null, verdict: !lost.size ? 'every sprite is visible' : P.rotate ? `${lost.size} sprites flicker` : `the same ${lost.size} sprites stay hidden`, verdictGood: !lost.size, caption: 'lines with too many sprites drop the rest; rotating the order spreads the loss over time' },
      ], (c, w, y0, y1, i) => {
        c.save(); c.imageSmoothingEnabled = false;
        if (i === 0) {
          const scroll = (s.t * 14) % (MAP.w * 8), first = Math.floor(scroll / 8), shift = scroll - first * 8, size = 8 * zoom, mouse = I?.mouse;
          c.fillStyle = '#24566a'; c.fillRect(0, y0, w, y1 - y0);
          let hover = null;
          const each = (fn) => { for (let ty = 0; ty < rows; ty++) for (let k = 0; k <= 20; k++) fn(MAP.m[Math.max(0, ty - (rows - MAP.h)) * MAP.w + ((first + k) % MAP.w)], (k * 8 - shift) * zoom, y1 - (rows - ty) * size); };
          each((tile, x, y) => { c.drawImage(tileCanvas(tile), x, y, size, size); if (mouse?.inside && mouse.x >= x && mouse.x < Math.min(w, x + size) && mouse.y >= y && mouse.y < y + size) hover = tile; });
          if (P.grid) { c.fillStyle = '#ffffff22'; each((tile, x, y) => { c.fillRect(x, y, size, 1); c.fillRect(x, y, 1, size); }); }
          if (hover) { c.strokeStyle = C.accent; c.lineWidth = 2; each((tile, x, y) => { if (tile === hover) c.strokeRect(x + 1, y + 1, size - 2, size - 2); }); }
        } else {
          U.world(c, 0, y0, w, y1 - y0, { theme: 'space', line: y1 - y0, seed: 3, sun: false });
          c.fillStyle = `${C.bad}40`; crowded.forEach((y) => c.fillRect(0, y0 + y * zoom, w, zoom));
          spans.forEach(([sprite, y]) => { c.fillStyle = sprite.color; [...CRIT[y - sprite.y]].forEach((key, x) => { if (key !== '.') c.fillRect((sprite.x + x) * zoom, y0 + y * zoom, zoom, zoom); }); });
        }
        c.restore();
      });
    },
  });

  // ---------- Raycasting from a grid ----------
  const GRID = [
    '1111111111111111', '1000000000000001', '1022000000330001', '1020000000030001', '1000001100000001', '1000001100000001', '1000000000222001', '1330000000002001',
    '1000000000000001', '1000222000000001', '1000200000110001', '1000000000110001', '1003300000000001', '1000000000000331', '1000000000000001', '1111111111111111',
  ].map((r) => [...r].map(Number));
  const WALL = { 1: '#c98560', 2: '#8d86ad', 3: '#d9b061' };
  function cast(px, py, dx, dy) {
    let mx = Math.floor(px), my = Math.floor(py), steps = 0, side = 0;
    const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    let tx = (dx < 0 ? px - mx : mx + 1 - px) * ddx, ty = (dy < 0 ? py - my : my + 1 - py) * ddy;
    while (steps < 64) { if (tx < ty) { tx += ddx; mx += sx; side = 0; } else { ty += ddy; my += sy; side = 1; } steps++; if (GRID[my]?.[mx]) break; }
    const dist = side === 0 ? tx - ddx : ty - ddy;
    return { dist, side, cell: GRID[my]?.[mx] || 1, steps };
  }
  define('raycast-rendering', {
    h: 320,
    params: [range('cols', 'Screen columns (rays)', 16, 400, 160, 8), range('fov', 'Field of view', 40, 110, 66, 2, '°'), toggle('fix', 'Fisheye correction', true)],
    play: { controls: 'arrow keys or hold a side to walk', tap: 'steer' }, hint: 'The level is the small map in the corner. One ray per screen column walks through it cell by cell and the distance sets the height of the wall. Turn off fisheye correction and face a wall.',
    init: () => ({ t: 0, x: 3.5, y: 8.5, a: 0, turn: 0 }),
    update(s, dt, P, I) {
      s.t += dt; let fwd = 0, rot = 0;
      if (I.auto) {
        const ahead = cast(s.x, s.y, Math.cos(s.a) || 1e-6, Math.sin(s.a) || 1e-6).dist;
        if (ahead < 1.6) s.turn = s.turn || (U.hash(Math.floor(s.t), 3) > 0.5 ? 1 : -1); else if (ahead > 3) s.turn = 0;
        rot = s.turn ? s.turn * 1.6 : Math.sin(s.t * 0.4) * 0.25; fwd = ahead < 1.0 ? 0 : 1.4;
      } else {
        if (I.keys.has('ArrowLeft')) rot = -2; if (I.keys.has('ArrowRight')) rot = 2;
        if (I.keys.has('ArrowUp')) fwd = 2.2; if (I.keys.has('ArrowDown')) fwd = -1.6;
      }
      s.a += rot * dt;
      const nx = s.x + Math.cos(s.a) * fwd * dt, ny = s.y + Math.sin(s.a) * fwd * dt, r = 0.25;
      if (!GRID[Math.floor(s.y)][Math.floor(nx + Math.sign(nx - s.x) * r)]) s.x = nx;
      if (!GRID[Math.floor(ny + Math.sign(ny - s.y) * r)][Math.floor(s.x)]) s.y = ny;
    },
    draw(c, s, P, W, H) {
      const top = 28, tall = H - 40, middle = top + tall / 2, half = Math.tan((P.fov * Math.PI) / 360), count = P.cols, width = W / count;
      const dir = [Math.cos(s.a), Math.sin(s.a)], plane = [-dir[1] * half, dir[0] * half];
      const rays = Array.from({ length: count }, (_, i) => { const k = (2 * (i + 0.5)) / count - 1, dx = dir[0] + plane[0] * k, dy = dir[1] + plane[1] * k; return { dx, dy, ...cast(s.x, s.y, dx || 1e-6, dy || 1e-6) }; });
      U.clear(c, H);
      U.lanes(c, H, [{ label: `${count} rays, one per screen column`, good: P.fix, verdict: P.fix ? 'flat walls look flat' : 'walls bulge at the edges', caption: `each ray crosses ${(rays.reduce((sum, ray) => sum + ray.steps, 0) / count).toFixed(1)} cells on average; the cost follows the width of the screen, not the size of the map` }], () => {
        U.world(c, 0, top, W, tall, { theme: 'dusk', line: tall / 2, camera: s.a * 900 });
        [['#4a5a4c', 0], ['#56684f', 0.3], ['#647852', 0.62]].forEach(([color, from]) => { c.fillStyle = color; c.fillRect(0, middle + (tall / 2) * from, W, (tall / 2) * (1 - from)); });
        rays.forEach((ray, i) => {
          const distance = ray.dist * (P.fix ? 1 : Math.hypot(ray.dx, ray.dy)), height = Math.min(tall * 3, (tall * 0.9) / Math.max(distance, 0.05)), far = U.clamp(distance / 14, 0, 0.6) + (ray.side ? 0.18 : 0);
          c.fillStyle = U.mix(WALL[ray.cell], '#1d3a42', Math.round(far * 12) / 12);
          c.fillRect(Math.floor(i * width), middle - height / 2, Math.ceil(width), height);
          c.fillStyle = U.mix(WALL[ray.cell], '#ffffff', 0.25 * (1 - far));
          c.fillRect(Math.floor(i * width), middle - height / 2, Math.ceil(width), Math.max(1, height * 0.04));
        });
        const cell = 7, x0 = 12, y0 = top + 12;
        c.fillStyle = C.bg; c.fillRect(x0 - 4, y0 - 4, 16 * cell + 8, 16 * cell + 8);
        GRID.forEach((row, y) => row.forEach((value, x) => { if (value) { c.fillStyle = WALL[value]; c.fillRect(x0 + x * cell, y0 + y * cell, cell, cell); } }));
        c.fillStyle = `${C.accent}66`; c.beginPath(); c.moveTo(x0 + s.x * cell, y0 + s.y * cell);
        rays.forEach((ray) => c.lineTo(x0 + (s.x + ray.dx * ray.dist) * cell, y0 + (s.y + ray.dy * ray.dist) * cell)); c.fill();
        U.circle(c, x0 + s.x * cell, y0 + s.y * cell, 3, C.ink);
      });
    },
  });

  // ---------- From bytes to gigabytes ----------
  const HW = [
    ['Atari VCS', 1977, 128, 1.19e6, 1], ['NES', 1983, 2048, 1.79e6, 1], ['SNES', 1990, 128 * 1024, 3.58e6, 1], ['PlayStation', 1994, 2 * 2 ** 20, 33.87e6, 1],
    ['Nintendo 64', 1996, 4 * 2 ** 20, 93.75e6, 1], ['PlayStation 2', 2000, 32 * 2 ** 20, 294.9e6, 1], ['Xbox 360', 2005, 512 * 2 ** 20, 3.2e9, 3],
    ['PlayStation 4', 2013, 8 * 2 ** 30, 1.6e9, 8], ['PlayStation 5', 2020, 16 * 2 ** 30, 3.5e9, 8],
  ];
  const TEX = 64 * 64 * 4;
  const towerX = (i) => 92 + i * 62;
  define('hardware-generations', {
    h: 320, fidelity: 'model',
    modelNote: 'A logarithmic chart of published console main-memory and single-core CPU clock specs from 1977 to 2020, not a live hardware benchmark.',
    params: [pick('metric', 'Show', ['Main memory', 'CPU clock'], 'Main memory'), range('year', 'Highlight year', 1977, 2020, 1994, 1)],
    tip: 'Point at a tower to compare it', hint: 'Each line is 10× (clock) or 1,024× (memory) the one below. Point at a tower or move the year slider to compare a console with the first one.',
    init: () => ({ t: 0, hover: -1 }),
    update(s, dt, P, I) { s.t += dt; s.hover = -1; if (I.mouse.inside) HW.forEach((h, i) => { if (Math.abs(I.mouse.x - towerX(i)) < 24) s.hover = i; }); },
    draw(c, s, P, W, H) {
      const memory = P.metric === 'Main memory', low = memory ? 5 : 5.4, high = memory ? 36 : 10.4, ground = H - 46, level = (value) => ground - ((value - low) / (high - low)) * (ground - 62);
      const value = (h) => (memory ? Math.log2(h[2]) : Math.log10(h[3])), clock = (hz) => (hz >= 1e9 ? `${(hz / 1e9).toFixed(1)} GHz` : `${(hz / 1e6).toFixed(hz < 1e7 ? 1 : 0)} MHz`), amount = (h) => (memory ? fmtBytes(h[2]) : clock(h[3]));
      const chosen = s.hover >= 0 ? s.hover : HW.reduce((best, h, i) => (h[1] <= P.year ? i : best), 0), pick = HW[chosen], times = memory ? pick[2] / HW[0][2] : pick[3] / HW[0][3], grow = U.clamp(s.t / 1.2, 0, 1);
      U.clear(c, H);
      U.lanes(c, H, [{ label: `${pick[0]}, ${pick[1]}: ${amount(pick)}`, good: null, verdict: chosen ? `${Math.round(times).toLocaleString('en-US')}× the Atari VCS` : 'the first one', verdictGood: true,
        caption: memory ? `that is room for ${Math.floor(pick[2] / TEX).toLocaleString('en-US')} textures of 64×64 pixels` : 'clock per core; the count of cores and the work per cycle also grew' }], () => {
        U.world(c, 0, 28, W, H - 28, { theme: 'night', line: ground - 28, ground: true });
        (memory ? [[10, '1 KB'], [20, '1 MB'], [30, '1 GB']] : [[6, '1 MHz'], [7, '10 MHz'], [8, '100 MHz'], [9, '1 GHz']]).forEach(([at, label]) => {
          c.fillStyle = '#ffffff22'; c.fillRect(0, Math.round(level(at)), W, 1); U.text(c, label, 12, level(at) - 5, '#9fb6b8', 10.5);
        });
        HW.forEach((h, i) => {
          const x = towerX(i), top = U.lerp(ground, level(value(h)), grow), on = i === chosen;
          U.wall(c, x - 20, top, 40, ground - top, on ? C.accent : '#6d8f94');
          U.text(c, String(h[1]), x, ground + 20, on ? C.ink : '#a9bcbc', 10.5, 'center');
          if (on) U.hero(c, x, top, { h: 26, color: C.info });
        });
      });
    },
  });
})();
