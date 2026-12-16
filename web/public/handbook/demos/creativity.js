// Creative craft & ideation chapter: interactive toys and models for human game-development creativity.
(() => {
  const { define, U } = window.Demo; const { C } = U;

  // ---------- 1. Creative constraints: blank page vs 1-button playable toy ----------
  const PALETTES = {
    '4-color GameBoy': ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
    '4-color Sunset': ['#1a1423', '#683b68', '#d96b43', '#f4d35e'],
    '2-color 1-Bit': ['#111217', '#111217', C.ink, C.ink],
  };
  define('creative-constraints', {
    h: 380,
    hint: 'Top: every open choice multiplies the options and the designer keeps walking between them. Bottom: one button, one rule and four colors are already a toy you can play. Click or press Space to play it.',
    params: [
      { k: 'rule', label: '1-button rule', type: 'select', options: ['Gravity flip', 'Flap impulse', 'Wall-bounce dash'], v: 'Gravity flip' },
      { k: 'pal', label: 'Palette limit', type: 'select', options: Object.keys(PALETTES), v: '4-color Sunset' },
      { k: 'opts', label: 'Top: open choices', min: 3, max: 12, step: 1, v: 8 },
    ],
    init: () => ({
      t: 0, px: 110, py: 72, vy: 0, dir: 1, grav: 1, coins: [], score: 0, sparks: [], cd: 0,
      wand: { x: 160, y: 80, vx: 30, vy: 20, picks: 0 },
    }),
    update(S, dt, P, I) {
      S.t += dt; S.cd = Math.max(0, S.cd - dt);
      // Spawn coins in bottom constrained arena
      if (S.coins.length < 4) {
        const idx = S.score + S.coins.length + 1;
        S.coins.push({ x: 560 + U.hash(idx, 3) * 80, y: 42 + U.hash(idx, 7) * 90, r: 7 });
      }
      // Auto-player or human 1-button press
      const next = S.coins[0];
      let act = false;
      if (!I.auto) act = I.pressed.has('Space') || I.mouse.clicked;
      else if (next && S.cd <= 0) {
        if (P.rule === 'Gravity flip') act = (S.grav > 0 && S.py > next.y + 12) || (S.grav < 0 && S.py < next.y - 12);
        else if (P.rule === 'Flap impulse') act = S.py > next.y + 8 && S.vy > -20;
        else act = Math.abs(S.py - next.y) > 28 && S.cd <= 0;
      }
      if (act) {
        S.cd = 0.24;
        if (P.rule === 'Gravity flip') { S.grav *= -1; S.vy = S.grav * 50; }
        else if (P.rule === 'Flap impulse') { S.vy = -195; }
        else { S.dir *= -1; S.vy = S.dir * 165; }
        U.fx.add(S.sparks, S.px, S.py, 7, { speed: 90, spread: 3.1, life: 0.3, color: C.accent });
      }
      if (P.rule === 'Gravity flip') { S.vy += S.grav * 460 * dt; }
      else if (P.rule === 'Flap impulse') { S.vy += 460 * dt; }
      else { S.vy += (S.dir * 130 - S.vy) * Math.min(1, dt * 4); }
      S.py = U.clamp(S.py + S.vy * dt, 34, 146);
      if (S.py === 34 || S.py === 146) S.vy = 0;
      // Move coins left and check collection
      for (let k = S.coins.length - 1; k >= 0; k--) {
        const c = S.coins[k]; c.x -= 130 * dt;
        if (Math.hypot(c.x - S.px, c.y - S.py) < 18) {
          S.score++; U.fx.add(S.sparks, c.x, c.y, 12, { speed: 140, spread: 6.2, life: 0.4, color: C.good }); S.coins.splice(k, 1);
        } else if (c.x < 16) S.coins.splice(k, 1);
      }
      U.fx.step(S.sparks, dt);
      // Top lane indecisive cursor wandering across unconstrained options
      S.wand.x = 320 + Math.sin(S.t * 1.9) * 210 + Math.cos(S.t * 4.3) * 45;
      S.wand.y = 94 + Math.cos(S.t * 2.4) * 34;
    },
    draw(ctx, S, P, W, H) {
      const [dark, deep, warm, light] = PALETTES[P.pal];
      const IDEAS = ['sword', 'ship', 'tree', 'door', 'key', 'flask', 'shield', 'chest', 'bolt', 'heart', 'crate', 'flag'];
      U.clear(ctx, H);
      U.lanes(ctx, H, [
        { label: `${P.opts} open choices`, good: false, verdict: `${Math.pow(3, P.opts).toLocaleString('en-US')} possible games, none started`, caption: 'with no limits, every choice opens more choices and nothing gets tested' },
        { label: 'one button, one rule, four colors', good: true, verdict: `playable now, score ${S.score}`, caption: `${P.rule.toLowerCase()} is the whole game, so every press tests the idea` },
      ], (c, w, h, i) => {
        if (i === 0) {
          const ground = h - 34, gap = (w - 80) / Math.max(1, P.opts - 1), walk = 40 + (0.5 + 0.5 * Math.sin(S.t * 0.9) * Math.cos(S.t * 0.37)) * (w - 80), near = Math.round((walk - 40) / gap);
          U.world(c, 0, 28, w, h - 28, { theme: 'lab', line: ground - 28, ground: true });
          for (let k = 0; k < P.opts; k++) {
            const x = 40 + k * gap, on = k === near;
            U.prop(c, IDEAS[k], x, 92 + Math.sin(S.t * 2 + k) * 3, 26, { alpha: on ? 1 : 0.45 });
            U.text(c, '?', x, 58 + Math.sin(S.t * 2 + k) * 3, on ? C.accent : C.mute, 13, 'center', U.MONO);
          }
          U.shadow(c, walk, ground, 0, 22);
          U.hero(c, walk, ground, { h: 34, color: C.bad, run: S.t * 10, face: Math.cos(S.t * 0.9) >= 0 ? 1 : -1 });
          return;
        }
        const top = 28, bottom = h - 12, step = (x) => Math.round(x / 2) * 2;
        c.fillStyle = dark; c.fillRect(0, top, w, bottom - top);
        U.planet(c, w * 0.78, top + 48, 26, light);
        c.fillStyle = deep;
        const shift = (S.t * 36) % 128;
        for (let x = -shift; x < w; x += 4) { const peak = 26 + Math.abs(((x + shift) % 128) - 64) * 0.55; c.fillRect(step(x), bottom - peak, 4, peak); }
        c.fillStyle = warm; c.fillRect(0, top, w, 6); c.fillRect(0, bottom - 6, w, 6);
        S.coins.forEach((coin) => { c.fillStyle = light; c.fillRect(step(coin.x) - 6, step(coin.y) - 8, 12, 16); c.fillRect(step(coin.x) - 8, step(coin.y) - 6, 16, 12); c.fillStyle = warm; c.fillRect(step(coin.x) - 2, step(coin.y) - 4, 4, 8); });
        S.sparks.forEach((spark) => { c.fillStyle = light; c.fillRect(step(spark.x) - 2, step(spark.y) - 2, 4, 4); });
        const x = step(S.px), y = step(S.py);
        for (let k = 1; k <= 3; k++) { c.globalAlpha = 0.4 - k * 0.1; c.fillStyle = warm; c.fillRect(x - 10 - k * 10, y - 8, 8, 16); }
        c.globalAlpha = 1;
        c.fillStyle = light; c.fillRect(x - 12, y - 12, 24, 24); c.fillStyle = warm; c.fillRect(x - 10, y - 10, 20, 20);
        c.fillStyle = dark; c.fillRect(x + 1, y - 4, 4, 6); c.fillRect(x + 7, y - 4, 3, 6);
      });
    },
  });

  // ---------- 2. Rapid graybox prototyping vs premature polish ----------
  define('rapid-prototyping', {
    h: 400,
    hint: 'Four weeks of work. Top: weeks of art go into the first idea before anybody plays it. Bottom: plain gray prototypes take days, weak ones are dropped, and only the most fun one gets art. Click to run another project.',
    params: [
      { k: 'days', label: 'Days per graybox prototype', min: 1, max: 6, step: 1, v: 2, unit: ' d' },
      { k: 'polish', label: 'Art/polish time before testing (top)', min: 5, max: 24, step: 1, v: 18, unit: ' d' },
      { k: 'keep', label: 'Keep prototype if fun ≥', min: 50, max: 90, step: 5, v: 75, unit: '%' },
    ],
    init: () => ({ t: 0, seed: 12 }),
    sim(P, seed) {
      const r = U.rng(seed * 97 + 13);
      const firstFun = 36 + Math.round(r() * 26); // first idea is rarely the best
      const boxes = [];
      let day = 0, best = 0, winner = null;
      while (day + P.days <= 20) {
        const fun = Math.min(97, Math.round(28 + r() * 68));
        const kept = fun >= P.keep && !winner;
        boxes.push({ d0: day, d1: day + P.days, fun, kept, cut: !kept && fun < P.keep });
        if (fun > best) best = fun;
        if (kept) { winner = { d0: day, fun }; day += P.days; break; }
        day += P.days;
      }
      if (!winner && boxes.length) {
        let bi = 0; boxes.forEach((b, k) => { if (b.fun > boxes[bi].fun) bi = k; });
        boxes[bi].kept = true; boxes[bi].cut = false; winner = boxes[bi];
      }
      return { firstFun, boxes, winnerDay: day, bestFun: winner ? winner.fun : best };
    },
    update(S, dt, P, I) {
      S.t += dt;
      if (I.mouse.clicked) { S.seed++; S.t = 0; }
      if (S.t > 12) { S.t = 0; S.seed++; }
    },
    draw(ctx, S, P, W, H) {
      const plan = this.sim(P, S.seed), day = U.clamp((S.t / 9.5) * 28, 0, 28), left = 24, right = W - 24, at = (d) => left + (d / 28) * (right - left);
      const tested = plan.boxes.filter((box) => day >= box.d1), best = tested.reduce((high, box) => Math.max(high, box.fun), 0), played = day > P.polish;
      U.clear(ctx, H);
      U.lanes(ctx, H, [
        { label: `${P.polish} days of art on the first idea`, good: false, verdict: played ? `1 idea tested, ${plan.firstFun}% fun` : 'nobody has played it yet', caption: 'by the first playtest there is too much art to throw away' },
        { label: `a gray prototype every ${P.days} days`, good: true, verdict: tested.length ? `${tested.length} ideas tested, best is ${best}% fun` : 'building the first one', verdictGood: best >= P.keep, caption: 'a gray box costs days to drop, so art waits for a proven idea' },
      ], (c, w, h, i) => {
        const ground = h - 36, tall = ground - 62;
        U.world(c, 0, 28, w, h - 28, { theme: 'dusk', line: ground - 28, ground: true, seed: 2 });
        for (let week = 0; week < 4; week++) U.text(c, `week ${week + 1}`, at(week * 7 + 3.5), h - 17, '#d9c9b4', 10.5, 'center');
        if (i === 0) {
          const built = Math.min(day, P.polish) / P.polish, height = built * 92, x0 = at(0), width = at(P.polish) - x0;
          U.wall(c, x0, ground - height, Math.max(8, width * Math.min(1, built * 1.4)), height, C.violet);
          if (built > 0.5) for (let k = 0; k < 4; k++) U.prop(c, 'flag', x0 + 24 + k * ((width - 40) / 3) * Math.min(1, built), ground - height, 22, { color: [C.pink, C.yellow, C.info, C.accent][k] });
        } else {
          plan.boxes.forEach((box) => {
            if (day < box.d0) return;
            const done = U.clamp((day - box.d0) / (box.d1 - box.d0), 0, 1), width = at(box.d1) - at(box.d0) - 6, height = (box.fun / 100) * tall * done, polished = box.kept && day > plan.winnerDay;
            U.wall(c, at(box.d0) + 3, ground - height, width, height, polished ? C.good : '#a7b3b0');
            if (done === 1) U.text(c, `${box.fun}%`, at(box.d0) + 3 + width / 2, ground - height - 6, box.kept ? '#f8f6ea' : '#1b3a3c', 11, 'center');
            if (polished) U.prop(c, 'flag', at(box.d1) + 14, ground, 18 + U.clamp((day - plan.winnerDay) / 6, 0, 1) * 30, { color: C.accent });
          });
          const line = ground - (P.keep / 100) * tall;
          c.fillStyle = '#f8f6ea'; for (let x = left; x < right; x += 10) c.fillRect(x, line, 5, 1);
          U.tag(c, right, line - 1, `keep above ${P.keep}%`, C.ink, 'right');
        }
        const x = at(day);
        U.shadow(c, x, ground, 0, 18);
        U.hero(c, x, ground, { h: 28, color: i ? C.good : C.bad, ...(day < 28 && { run: S.t * 10 }) });
      });
    },
  });

  // ---------- 3. Combinatorial ideation: Verb x Genre x Twist remix wheel ----------
  const VERBS = [
    ['Rewind time', 0.72], ['Grapple & swing', 0.85], ['Swap bodies', 0.58], ['Build bridges', 0.80],
    ['Draft cards', 0.84], ['Echo sonar', 0.52], ['Merge slimes', 0.70], ['Steal gravity', 0.60],
  ];
  const SPACES = [
    ['Platformer', 0.92], ['Roguelike', 0.88], ['Puzzle box', 0.82], ['Tactics grid', 0.78],
    ['Pinball table', 0.55], ['Cozy shop', 0.68], ['Stealth mansion', 0.74], ['Rhythm track', 0.64],
  ];
  const TWISTS = [
    ['Ammo is your HP', 0.74], ['No text tutorial', 0.66], ['10-second loop', 0.78], ['Enemies share your inputs', 0.58],
    ['World melts in sunlight', 0.68], ['You are the dungeon', 0.72], ['Sound draws monsters', 0.80], ['Only one room', 0.76],
  ];
  const CARD = (index) => [12, 44 + index * 82, 292, 64];
  define('combinatorial-ideation', {
    h: 320,
    hint: 'A pitch is a verb, a place and a twist. Strong ones mix something familiar with one surprise, which is the green area of the map. Click a card to lock it. Click anywhere else or press Space to draw again.',
    params: [
      { k: 'novelty', label: 'Target novelty bias', min: 0, max: 1, step: 0.05, v: 0.65 },
      { k: 'autoSpin', label: 'Auto-remix every 3 s', type: 'bool', v: true },
    ],
    init: () => ({ t: 0, next: 2.8, idx: [1, 4, 0], lock: [false, false, false], hist: [], spinAnim: 0, k: 3 }),
    score(idx) {
      const f = (VERBS[idx[0]][1] + SPACES[idx[1]][1]) * 0.5;
      // Atypicality: cross-domain surprise when verb & space aren't already clichés
      const clash = U.hash(idx[0] * 13 + idx[1], idx[2] * 7, 19);
      const fam = U.clamp(f * 0.85 + 0.1 - clash * 0.22, 0.15, 0.95);
      const nov = U.clamp(0.32 + (1 - TWISTS[idx[2]][1]) * 0.55 + clash * 0.42, 0.15, 0.95);
      // Sweet spot: high familiarity (~0.68-0.85) + strong novelty (~0.58-0.88)
      const dist = Math.hypot((fam - 0.72) * 1.2, (nov - 0.74) * 1.1);
      const hook = Math.round(U.clamp((1 - dist) * 100, 18, 98));
      const zone = fam > 0.72 && nov < 0.45 ? 'too familiar' : fam < 0.42 && nov > 0.65 ? 'too strange' : hook >= 68 ? 'strong pitch' : 'worth a prototype';
      return { fam, nov, hook, zone };
    },
    spin(S, P) {
      S.k++;
      const pick = (arr, salt, bias) => {
        let best = Math.floor(U.hash(S.k, salt, 3) * arr.length);
        if (bias > 0.5 && U.hash(S.k, salt, 9) < bias) best = (best + 1 + Math.floor(U.hash(S.k, salt, 5) * (arr.length - 1))) % arr.length;
        return best;
      };
      if (!S.lock[0]) S.idx[0] = pick(VERBS, 1, P.novelty);
      if (!S.lock[1]) S.idx[1] = pick(SPACES, 2, P.novelty);
      if (!S.lock[2]) S.idx[2] = pick(TWISTS, 3, P.novelty);
      S.spinAnim = 0.28;
      S.hist.push({ idx: [...S.idx], ...this.score(S.idx) });
      if (S.hist.length > 24) S.hist.shift();
    },
    update(S, dt, P, I) {
      S.t += dt; S.spinAnim = Math.max(0, S.spinAnim - dt);
      if (!S.hist.length) S.hist.push({ idx: [...S.idx], ...this.score(S.idx) });
      if (I.pressed.has('Space')) { this.spin(S, P); return; }
      if (I.mouse.clicked) {
        const m = I.mouse;
        // Check if clicking one of the 3 reel cards to toggle lock
        for (let r = 0; r < 3; r++) {
          const [rx, ry, rw, rh] = CARD(r);
          if (m.x >= rx && m.x <= rx + rw && m.y >= ry && m.y <= ry + rh) { S.lock[r] = !S.lock[r]; return; }
        }
        this.spin(S, P); return;
      }
      if (P.autoSpin && I.auto && S.t >= S.next) { S.next = S.t + 3.0; this.spin(S, P); }
    },
    draw(ctx, S, P, W, H) {
      const result = this.score(S.idx), good = result.hook >= 68, color = good ? C.good : C.accent;
      const cards = [['verb', VERBS, C.info], ['place', SPACES, C.violet], ['twist', TWISTS, C.accent]];
      U.clear(ctx, H);
      U.lanes(ctx, H, [{ label: 'draw three cards, get a pitch', good: null, verdict: `${result.hook} of 100, ${result.zone}`, verdictGood: good, caption: 'the green area is familiar enough to understand and new enough to notice' }], (c) => {
        cards.forEach(([name, list, tint], k) => {
          const [x, y, w, h] = CARD(k), hop = !S.lock[k] && S.spinAnim > 0 ? Math.round(Math.sin((S.spinAnim / 0.28) * Math.PI) * 4) * 2 : 0;
          c.fillStyle = U.mix(tint, C.bg, 0.55); c.fillRect(x, y + 5, w, h);
          U.shape(c, x, y - hop, w, h, U.mix(tint, C.bg, S.lock[k] ? 0.5 : 0.78), S.lock[k] ? tint : null);
          U.text(c, S.lock[k] ? `${name}, locked` : name, x + 16, y + 24 - hop, tint, 11);
          U.text(c, list[S.idx[k]][0], x + 16, y + 48 - hop, C.ink, 16);
        });
        const left = 328, top = 40, size = [300, 238], X = (value) => left + value * size[0], Y = (value) => top + size[1] - value * size[1], cell = 12;
        for (let y = 0; y * cell < size[1]; y++) for (let x = 0; x * cell < size[0]; x++) {
          const near = Math.hypot(((x + 0.5) * cell) / size[0] - 0.72, (1 - ((y + 0.5) * cell) / size[1] - 0.74) * 1.1);
          c.fillStyle = near < 0.14 ? '#4f7a3f' : near < 0.24 ? '#33563a' : '#17211f';
          c.fillRect(left + x * cell, top + y * cell, cell - 1, cell - 1);
        }
        S.hist.slice(0, -1).forEach((old) => { c.fillStyle = C.mute; c.fillRect(X(old.fam) - 3, Y(old.nov) - 3, 6, 6); });
        U.glow(c, X(result.fam), Y(result.nov), 30, color, 0.6);
        U.hero(c, X(result.fam), Y(result.nov) + 14, { h: 28, color });
        U.text(c, 'familiar →', left + size[0], H - 18, C.mute, 11, 'right'); U.text(c, '↑ new', left, H - 18, C.mute, 11);
      });
    },
  });

  // ---------- 4. Emergent play systems: scripted trigger vs live elemental chemistry ----------
  const CW = 96, CH = 26; // high-res cellular alchemy grid filling the bottom lane
  // Cell values: 0 air, 1 wood, 2 water, 3 metal, 4 fire, 5 spark, 6 steam, 7 stone. Colors are [body, exposed top].
  const ELEMENTS = { 1: ['#a06a40', '#c48a56'], 2: ['#3f8fae', '#a9dcec'], 3: ['#8a9ba0', '#c9d4d2'], 5: ['#fff3b0', '#fff3b0'], 6: ['#8fa5b0', '#8fa5b0'], 7: ['#3b4456', '#5b667a'] };
  const BRUSHES = ['Fire', 'Water', 'Wood', 'Spark'];
  define('emergent-play-systems', {
    h: 400,
    hint: 'Top: the door only answers to one key, so nothing else in the room matters. Bottom: wood burns, water boils into steam, and water and metal carry sparks. Drag in the bottom room to paint an element.',
    params: [
      { k: 'brush', label: 'Paint brush (bottom)', type: 'select', options: BRUSHES, v: 'Fire' },
      { k: 'wind', label: 'Wind direction', min: -1, max: 1, step: 1, v: 1 },
    ],
    makeGrid() {
      const g = new Uint8Array(CW * CH);
      const set = (x, y, v) => { if (x >= 0 && x < CW && y >= 0 && y < CH) g[y * CW + x] = v; };
      const box = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, v); };
      // Stone cavern floor & side ledges
      box(0, 23, 95, 25, 7);
      box(0, 17, 13, 22, 7);
      box(77, 18, 95, 22, 7);
      // Overhead stone aqueduct spout feeding the central waterfall
      box(43, 0, 52, 2, 7); box(44, 3, 45, 5, 7); box(50, 3, 51, 5, 7);
      // Left tiered wooden scaffold & bridge spanning toward the basin
      box(14, 17, 36, 18, 1); // main deck
      box(16, 19, 17, 22, 1); box(26, 19, 27, 22, 1); box(34, 19, 35, 22, 1); // support pilings
      box(6, 12, 20, 16, 1); // wooden watch-crates on left stone ledge
      box(22, 11, 33, 12, 1); box(23, 13, 24, 16, 1); box(31, 13, 32, 16, 1); // upper wooden gantry
      // Deep central water basin + active waterfall stream
      box(37, 17, 63, 22, 2);
      box(46, 3, 49, 16, 2);
      // Hanging iron chain & metal conduit dipping into water and leading to right wooden fortress
      box(59, 12, 60, 17, 3);
      box(60, 12, 75, 13, 3);
      box(74, 14, 75, 17, 3);
      // Right wooden supply stack / fortress
      box(76, 12, 91, 17, 1);
      box(79, 8, 88, 11, 1);
      // Initial blaze on the left scaffold so frame 1 is immediately vibrant
      box(9, 11, 13, 12, 4);
      set(18, 16, 4); set(19, 16, 4);
      return g;
    },
    init() { return { t: 0, acc: 0, grid: this.makeGrid(), rxns: 14, cycle: 0 }; },
    update(S, dt, P, I) {
      S.t += dt; S.acc += dt;
      // Human painting in bottom lane
      const m = I.mouse;
      if (m.down && m.inside && m.y > 200) {
        const ox = 0, oy = 200 + 28, cw = 640 / CW, ch = 160 / CH;
        const gx = Math.floor((m.x - ox) / cw), gy = Math.floor((m.y - oy) / ch);
        const val = { Fire: 4, Water: 2, Wood: 1, Spark: 5 }[P.brush];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx, ny = gy + dy;
          if (nx >= 0 && nx < CW && ny >= 0 && ny < CH && S.grid[ny * CW + nx] !== 7) S.grid[ny * CW + nx] = val;
        }
      }
      // Periodic waterfall inflow, electric spark strikes & reset during autoplay
      if (I.auto) {
        S.cycle += dt;
        if ((S.cycle > 1.8 && S.cycle - dt <= 1.8) || (S.cycle > 4.6 && S.cycle - dt <= 4.6)) {
          S.grid[18 * CW + 48] = 5; S.grid[18 * CW + 49] = 5;
        }
        if (S.cycle > 9.5) { S.cycle = 0; S.grid = this.makeGrid(); }
      }
      if (S.acc < 0.065) return;
      S.acc = 0;
      const g = S.grid, n = g.slice(), idx = (x, y) => y * CW + x, tick = Math.floor(S.t * 18);
      // Keep the aqueduct waterfall flowing gently
      for (let x = 46; x <= 49; x++) if (g[idx(x, 3)] === 0 && U.hash(x, tick, 11) < 0.55) n[idx(x, 3)] = 2;
      const neigh = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let y = CH - 1; y >= 0; y--) for (let x = 0; x < CW; x++) {
        const v = g[idx(x, y)];
        if (v === 4) { // fire spreads to wood, boils water into rising steam, drifts with wind
          if (U.hash(x + tick, y, 3) < 0.16) n[idx(x, y)] = 0;
          else if (y > 1 && g[idx(x, y - 1)] === 0 && U.hash(x, y, tick) < 0.28) n[idx(x, y - 1)] = 4;
          for (const [dx, dy] of neigh) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= CW || ny < 0 || ny >= CH) continue;
            const nv = g[idx(nx, ny)];
            if (nv === 1 && U.hash(nx, ny, tick + 5) < 0.36) { n[idx(nx, ny)] = 4; S.rxns++; }
            if (nv === 2) { n[idx(nx, ny)] = 6; n[idx(x, y)] = 6; S.rxns++; }
          }
          const wx = x + P.wind;
          if (wx >= 0 && wx < CW && g[idx(wx, y)] === 0 && U.hash(x, y, tick + 13) < 0.16) n[idx(wx, y)] = 4;
        } else if (v === 5) { // spark races through water & metal and ignites wood
          n[idx(x, y)] = g[idx(x, y)] === 5 ? (y >= 17 && x >= 37 && x <= 63 ? 2 : (x >= 59 && x <= 75 && y >= 12 && y <= 17 ? 3 : 0)) : 0;
          for (const [dx, dy] of neigh) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= CW || ny < 0 || ny >= CH) continue;
            const nv = g[idx(nx, ny)];
            if ((nv === 2 || nv === 3) && U.hash(nx, ny, tick + 2) < 0.72) { n[idx(nx, ny)] = 5; S.rxns++; }
            if (nv === 1) { n[idx(nx, ny)] = 4; S.rxns++; }
          }
        } else if (v === 6) { // steam rises & billows gently
          n[idx(x, y)] = 0;
          const sx = U.clamp(x + P.wind + (U.hash(x, y, tick) < 0.33 ? -1 : U.hash(x, y, tick) > 0.66 ? 1 : 0), 0, CW - 1);
          if (y > 1 && g[idx(sx, y - 1)] === 0 && U.hash(x, y, tick + 9) < 0.88) n[idx(sx, y - 1)] = 6;
        } else if (v === 2) { // water falls & levels
          if (y < CH - 1 && g[idx(x, y + 1)] === 0) { n[idx(x, y)] = 0; n[idx(x, y + 1)] = 2; }
          else if (y < CH - 1) {
            const d = ((x + tick) & 1) ? 1 : -1;
            if (x + d >= 0 && x + d < CW && g[idx(x + d, y + 1)] === 0) { n[idx(x, y)] = 0; n[idx(x + d, y + 1)] = 2; }
            else if (x + d >= 0 && x + d < CW && g[idx(x + d, y)] === 0 && y >= 16) { n[idx(x, y)] = 0; n[idx(x + d, y)] = 2; }
          }
        }
      }
      S.grid = n;
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      U.lanes(ctx, H, [
        { label: 'scripted: only the key opens the door', good: false, verdict: '1 solution', caption: 'fire, water and metal are scenery; nobody wrote a reaction for them' },
        { label: 'rules: every material reacts', good: true, verdict: `${S.rxns} reactions so far`, caption: 'wood burns, water turns to steam, water and metal carry sparks' },
      ], (c, w, h, i) => {
        if (i === 0) {
          const ground = h - 34, tries = [[130, 'chest'], [270, 'flask'], [410, 'crate']], leg = (S.t * 0.5) % 4, stop = Math.min(3, Math.floor(leg)), part = leg - stop;
          const spots = [40, ...tries.map(([x]) => x - 30), 520], x = U.lerp(spots[stop], spots[stop + 1], Math.min(1, part * 1.6)), resting = part * 1.6 >= 1;
          U.world(c, 0, 28, w, h - 28, { theme: 'castle', line: ground - 28, ground: true });
          U.torch(c, 130, ground, S.t, 1.6); U.prop(c, 'flask', 270, ground, 32); U.prop(c, 'crate', 410, ground, 34); U.prop(c, 'door', 570, ground, 72);
          U.shadow(c, x, ground, 0, 22);
          U.hero(c, x, ground, { h: 34, color: C.bad, ...(!resting && { run: S.t * 11 }) });
          if (resting) U.tag(c, x, ground - 48, stop < 3 ? 'nothing happens' : 'needs the key', C.bad);
          return;
        }
        const top = 28, cw = w / CW, ch = (h - 40) / CH, fires = [], sparks = [], flicker = Math.floor(S.t * 10);
        c.fillStyle = '#141b24'; c.fillRect(0, top, w, h - 40);
        c.fillStyle = '#1b2530'; for (let k = 0; k < 5; k++) c.fillRect(40 + k * 128, top, 48, h - 40);
        for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
          const value = S.grid[y * CW + x];
          if (!value) continue;
          const open = y > 0 && S.grid[(y - 1) * CW + x] === 0;
          c.fillStyle = value === 4 ? ['#ffe9a8', '#ffb454', '#e8703a'][(x * 3 + y + flicker) % 3] : value === 2 ? (open ? '#a9dcec' : '#3f8fae') : open && value !== 6 ? ELEMENTS[value][1] : ELEMENTS[value][0];
          c.fillRect(Math.floor(x * cw), Math.floor(top + y * ch), Math.ceil(cw), Math.ceil(ch));
          if (value === 4 && (x + y) % 5 === 0) fires.push([x, y]);
          if (value === 5 && (x + y) % 3 === 0) sparks.push([x, y]);
        }
        fires.forEach(([x, y]) => U.glow(c, x * cw, top + y * ch, 30, '#ff9d42', 0.22));
        sparks.forEach(([x, y]) => U.glow(c, x * cw, top + y * ch, 20, '#fff3b0', 0.4));
      });
    },
  });

  // ---------- 5. Divergence, convergence & incubation ----------
  define('divergence-and-incubation', {
    h: 400,
    hint: 'The higher the ground, the better the idea. Top: judging from the start only climbs the nearest hill. Bottom: many sketches spread out, breaks let them jump valleys, and then the best one climbs.',
    params: [
      { k: 'ideas', label: 'Divergent sketches', min: 2, max: 14, step: 1, v: 8 },
      { k: 'breaks', label: 'Incubation breaks (walks)', min: 0, max: 4, step: 1, v: 2 },
    ],
    land(x) {
      // Rugged landscape in x in [0,1]: mediocre peak at 0.22 (0.52), decent hill at 0.52 (0.66), breakout peak at 0.83 (0.96)
      return U.clamp(
        0.18 +
        0.38 * Math.exp(-((x - 0.22) ** 2) / 0.012) +
        0.48 * Math.exp(-((x - 0.50) ** 2) / 0.014) +
        0.78 * Math.exp(-((x - 0.83) ** 2) / 0.010) +
        0.04 * Math.sin(x * 38),
        0.05, 0.98
      );
    },
    init: () => ({ t: 0, a: null, b: null, key: '' }),
    resetSim(S, P) {
      const r = U.rng(41);
      S.a = [{ x: 0.14, best: this.land(0.14), trail: [0.14] }];
      S.b = Array.from({ length: P.ideas }, (_, k) => {
        const x = 0.08 + (k / Math.max(1, P.ideas - 1)) * 0.45 + (r() - 0.5) * 0.04;
        return { x: U.clamp(x, 0.04, 0.96), trail: [x], jumped: 0 };
      });
      S.t = 0; S.key = `${P.ideas}|${P.breaks}`; S.r = U.rng(99);
    },
    update(S, dt, P) {
      if (`${P.ideas}|${P.breaks}` !== S.key || S.t > 10) this.resetSim(S, P);
      S.t += dt;
      // Hill-climb step
      const step = (w, speed) => {
        const eps = 0.015, g = this.land(w.x + eps) - this.land(w.x - eps);
        w.x = U.clamp(w.x + Math.sign(g) * speed * dt, 0.03, 0.97);
        if (w.trail.length < 40 && Math.abs(w.x - w.trail[w.trail.length - 1]) > 0.01) w.trail.push(w.x);
      };
      S.a.forEach((w) => step(w, 0.08));
      // Bottom lane: diverge (0..3s), incubate jumps (at intervals), converge (after 6s)
      S.b.forEach((w, k) => {
        if (S.t < 2.6) { // diverge outward
          w.x = U.clamp(w.x + (k % 2 ? 0.06 : -0.03) * dt, 0.03, 0.97);
        } else if (S.t < 6.2 && P.breaks > 0) {
          const slot = Math.floor((S.t - 2.6) / (3.6 / P.breaks));
          if (slot >= w.jumped && w.jumped < P.breaks) {
            w.jumped++;
            // Incubation leap across valleys toward novel territory
            const leap = (U.hash(k, w.jumped, 7) - 0.18) * 0.55;
            w.x = U.clamp(w.x + leap, 0.04, 0.96);
          }
          step(w, 0.07);
        } else {
          step(w, 0.14);
        }
      });
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      if (!S.a) return;
      const lanes = [S.a, S.b].map((ideas) => ideas.reduce((best, idea) => (this.land(idea.x) > this.land(best.x) ? idea : best))), score = lanes.map((idea) => Math.round(this.land(idea.x) * 100));
      const phase = S.t < 2.6 ? 'spreading out' : S.t < 6.2 && P.breaks ? 'taking a break' : 'climbing';
      U.lanes(ctx, H, [
        { label: 'one idea, judged from the start', good: false, verdict: `best so far ${score[0]}%`, caption: 'it stops on the first hill, because every way out goes down' },
        { label: `${P.ideas} ideas, ${phase}`, good: true, verdict: `best so far ${score[1]}%`, verdictGood: score[1] >= 85, caption: 'quantity first, a break, and only then judgement' },
      ], (c, w, h, i) => {
        const base = h - 20, top = 64, Y = (u) => base - this.land(u) * (base - top);
        U.world(c, 0, 28, w, h - 28, { theme: 'dusk', line: h - 28, seed: 4, sun: i === 1 });
        for (let x = 0; x < w; x += 4) {
          const y = Math.round(Y(x / w) / 2) * 2;
          c.fillStyle = '#3c5f4a'; c.fillRect(x, y, 4, h - y);
          c.fillStyle = '#b9cf6d'; c.fillRect(x, y, 4, 4);
          c.fillStyle = '#6f9a4f'; c.fillRect(x, y + 4, 4, 2);
        }
        U.prop(c, 'flag', w * 0.83, Y(0.83), 24, { color: C.accent });
        (i ? S.b : S.a).forEach((idea) => { const best = idea === lanes[i]; U.hero(c, idea.x * w, Y(idea.x) + 2, { h: best ? 28 : 18, color: best ? (i ? C.good : C.bad) : C.info, run: S.t * 8 }); });
      });
    },
  });

  // ---------- 6. Playtesting & killing your darlings ----------
  define('playtesting-and-kill-your-darlings', {
    h: 400,
    hint: 'New players look for the exit. Top: a shiny side room the designer loves pulls them away. Bottom: the side room is cut and the exit is lit. Click the bottom room to place a signpost.',
    params: [
      { k: 'cut', label: 'Bottom: cut the side room', type: 'bool', v: true },
      { k: 'cue', label: 'Bottom: light the real exit', type: 'bool', v: true },
      { k: 'n', label: 'Playtesters', min: 10, max: 40, step: 5, v: 25, reset: true },
    ],
    init(P) {
      const make = () => Array.from({ length: P.n }, (_, k) => ({
        x: 42, y: 74 + (U.hash(k, 1) - 0.5) * 44, vx: 65, vy: 0, state: 'go', wait: 0, seed: k,
      }));
      return { t: 0, testers: [make(), make()], heat: [new Float32Array(30), new Float32Array(30)], done: [0, 0], stuck: [0, 0], beacon: null };
    },
    update(S, dt, P, I) {
      S.t += dt;
      if (I.mouse.clicked && I.mouse.y > 200) {
        S.beacon = [U.clamp(I.mouse.x, 80, 560), U.clamp(I.mouse.y - 200, 42, 150)];
      }
      S.testers.forEach((list, i) => {
        const hasDarling = i === 0 || !P.cut;
        const hasCue = i === 1 && P.cue;
        list.forEach((p) => {
          if (p.state === 'done') {
            p.wait += dt;
            if (p.wait > 1.2) { p.x = 42; p.y = 74 + (U.hash(p.seed + Math.floor(S.t), 5) - 0.5) * 44; p.state = 'go'; p.wait = 0; }
            return;
          }
          // Target: without visual cue or with shiny darling trap, many testers veer into the dead-end room at (290, 48)
          const fooled = hasDarling && p.x > 130 && p.x < 340 && U.hash(p.seed, 11) < (hasCue ? 0.18 : 0.68);
          let tx = 580, ty = 128;
          if (fooled) { tx = 290; ty = 48; }
          else if (i === 1 && S.beacon && p.x < S.beacon[0]) { tx = S.beacon[0]; ty = S.beacon[1]; }
          else if (!hasCue && p.x > 360 && p.x < 480 && U.hash(p.seed, 19) < 0.4) { tx = 430; ty = 64; } // wall confusion
          const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
          const sp = fooled && d < 28 ? 14 : 95;
          p.vx = U.lerp(p.vx, (dx / d) * sp + (U.hash(p.seed, Math.floor(S.t * 4)) - 0.5) * 30, Math.min(1, dt * 5));
          p.vy = U.lerp(p.vy, (dy / d) * sp + (U.hash(p.seed + 7, Math.floor(S.t * 4)) - 0.5) * 30, Math.min(1, dt * 5));
          p.x = U.clamp(p.x + p.vx * dt, 24, 595); p.y = U.clamp(p.y + p.vy * dt, 34, 152);
          // Record confusion heat where testers stall
          if (Math.hypot(p.vx, p.vy) < 35) {
            const bin = U.clamp(Math.floor((p.x / 640) * 30), 0, 29);
            S.heat[i][bin] = Math.min(1, S.heat[i][bin] + dt * 0.45);
            if (p.wait < 2.2) p.wait += dt;
            else { S.stuck[i]++; p.x = 42; p.wait = 0; }
          }
          if (Math.hypot(p.x - 580, p.y - 128) < 22) { S.done[i]++; p.state = 'done'; p.wait = 0; }
        });
      });
    },
    draw(ctx, S, P, W, H) {
      const total = [0, 1].map((i) => S.done[i] + S.stuck[i]), rate = total.map((count, i) => (count ? Math.round((S.done[i] / count) * 100) : null));
      const verdict = (i) => (rate[i] == null ? 'playtest running' : `${rate[i]}% find the exit`);
      U.clear(ctx, H);
      U.lanes(ctx, H, [
        { label: 'keep the side room the designer loves', good: false, verdict: verdict(0), verdictGood: rate[0] >= 75, caption: 'the exit is obvious to the designer, but new players follow the shiny thing' },
        { label: `watch, then fix${P.cut ? ': side room cut' : ''}${P.cue ? ', exit lit' : ''}`, good: true, verdict: verdict(1), verdictGood: rate[1] >= 75, caption: 'watch in silence, find where players stop, and fix that spot' },
      ], (c, w, h, i) => {
        const lure = i === 0 || !P.cut, lit = i === 1 && P.cue;
        U.field(c, 0, 28, w, h - 40, { kind: 'stone', seed: 7 });
        U.wall(c, 0, 28, w, 14); U.wall(c, 0, h - 26, w, 14);
        U.wall(c, 226, 42, 10, 34); U.wall(c, 344, 42, 10, 34);
        if (lure) { U.glow(c, 290, 62, 56, C.yellow, 0.6); U.prop(c, 'chest', 290, 74, 24); }
        if (lit) U.glow(c, 590, 128, 70, C.good, 0.8);
        U.prop(c, 'doorOpen', 600, 146, 40);
        if (i === 1 && S.beacon) { U.glow(c, S.beacon[0], S.beacon[1] - 10, 36, C.accent, 0.5); U.prop(c, 'flag', S.beacon[0], S.beacon[1], 26, { color: C.accent }); }
        [...S.testers[i]].sort((a, b) => a.y - b.y).forEach((tester) => {
          const lost = tester.state !== 'done' && Math.hypot(tester.vx, tester.vy) < 35;
          U.hero(c, tester.x, tester.y + 8, { h: 18, color: lost ? C.bad : C.info, face: tester.vx < 0 ? -1 : 1, ...(!lost && { run: S.t * 11 + tester.seed }) });
        });
      });
    },
  });
})();
