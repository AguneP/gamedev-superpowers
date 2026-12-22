// Accessibility and localization demos: text size and contrast, subtitles, cues that do not rest on color,
// flash limits, plurals and word order, and pseudolocalization. Each one runs the published rule on what it draws.
(() => {
  const { define, U } = window.Demo; const { C } = U;

  // ---------- shared: color math and text ----------
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const toScreen = (v) => { const c = U.clamp(v, 0, 1); return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255); };
  const luminance = (color) => { const [r, g, b] = color.map(toLinear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // WCAG contrast ratio of two colors, from 1:1 to 21:1
  const contrast = (a, b) => { const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };
  // break a text into lines with a test for "does this line still fit"
  function wrap(text, fits) {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (!line || fits(longer)) line = longer; else { lines.push(line); line = word; }
    }
    return [...lines, line];
  }
  function write(ctx, text, x, y, size, color, align = 'left') {
    ctx.font = U.font(size, 600); ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  // ---------- Text people can read ----------
  const MIN_TEXT = { 'TV from the couch': 26, 'PC monitor': 18 }; // XAG 101, pixels at 1080p
  const MIN_CONTRAST = 4.5; // XAG 102 and WCAG 1.4.3 for standard-sized text
  const QUEST = 'Bring the lantern to the old bridge before dark.';
  define('readable-text', {
    h: 320,
    hint: 'This is a piece of a 1080p screen at its real pixels. Raise the size until it passes for the screen, then darken the box until the contrast passes too.',
    params: [
      { k: 'screen', label: 'Played on', type: 'select', options: Object.keys(MIN_TEXT), v: 'TV from the couch' },
      { k: 'size', label: 'Font size', min: 10, max: 40, step: 1, v: 14, unit: ' px' },
      { k: 'box', label: 'Dark box behind it', min: 0, max: 100, step: 5, v: 0, unit: '%' },
    ],
    init: () => ({ t: 0 }),
    update(S, dt) { S.t += dt; },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      ctx.font = U.font(P.size, 600);
      const m = ctx.measureText('Hpg'), tall = Math.round(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
      const sky = rgb(U.themes.snow.sky[3]), dark = rgb(C.bg), behind = sky.map((v, k) => U.lerp(v, dark[k], P.box / 100));
      const ratio = contrast(rgb(C.ink), behind), need = MIN_TEXT[P.screen], big = tall >= need, clear = ratio >= MIN_CONTRAST;
      const lane = {
        label: `letters ${tall} px tall, ${need} px needed`, good: big && clear, verdict: `contrast over the palest sky ${ratio.toFixed(1)}:1, ${MIN_CONTRAST}:1 needed`, verdictGood: clear,
        caption: big && clear ? 'large enough for this screen, and readable even over the brightest part of the sky'
          : big ? 'large enough, but pale letters vanish over a pale sky: text needs its own background' : clear ? 'the box fixed the contrast, but the letters are still too small for this screen' : 'too small and too pale: two separate problems, and each needs its own fix',
      };
      U.lanes(ctx, H, [lane], (c, w, h) => {
        U.world(c, 0, 0, w, h, { theme: 'snow', line: 258 });
        U.platform(c, -4, 258, w + 8, 70);
        U.prop(c, 'tree', 560, 258, 92); U.hero(c, 470, 258, { h: 44, color: C.accent, face: -1 });
        const size = P.size, room = 390, step = Math.round(size * 1.35);
        c.font = U.font(size, 600);
        const lines = wrap(QUEST, (line) => c.measureText(line).width <= room), wide = Math.max(...lines.map((line) => c.measureText(line).width));
        if (P.box) { c.globalAlpha = P.box / 100; c.fillStyle = C.bg; c.fillRect(24, 122, wide + 28, lines.length * step + 18); c.globalAlpha = 1; }
        lines.forEach((line, k) => write(c, line, 38, 122 + 9 + size + k * step, size, C.ink));
      });
    },
  });

  // ---------- Subtitles and captions ----------
  const MAX_CHARS = 40, MAX_LINES = 2; // XAG 104
  const TALK = [
    { from: 0, to: 3.6, who: 'Mara', color: C.yellow, text: 'Did you lock the gate before we left the village tonight?' },
    { from: 3.6, to: 6.2, who: 'Ivo', color: C.info, text: 'No. I thought you had the key.' },
    { from: 6.6, to: 9, sound: 'heavy footsteps' },
  ];
  define('subtitles-and-captions', {
    h: 320,
    hint: 'There is no sound here on purpose. Fix the subtitles until you can tell who speaks, read every line and know what is coming from the right.',
    params: [
      { k: 'chars', label: 'Longest line', min: 16, max: 72, step: 2, v: 72, unit: ' characters' },
      { k: 'names', label: 'Speaker names', type: 'bool', v: false },
      { k: 'box', label: 'Dark box', type: 'bool', v: false },
      { k: 'sounds', label: 'Caption the sounds', type: 'bool', v: false },
    ],
    init: () => ({ t: 0 }),
    update(S, dt) { S.t = (S.t + dt) % 9.8; },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const broken = (text) => wrap(text, (line) => line.length <= P.chars);
      const longest = Math.max(...TALK.filter((l) => l.text).map((l) => broken(l.text).length));
      const wrong = [P.chars > MAX_CHARS && 'lines too long', longest > MAX_LINES && `${longest} lines at once`, !P.names && 'no speaker', !P.box && 'no background', !P.sounds && 'a sound is missing'].filter(Boolean);
      const now = TALK.find((l) => S.t >= l.from && S.t < l.to);
      const lane = {
        label: 'the scene with the sound off', good: !wrong.length, verdict: wrong.length ? wrong.slice(0, 2).join(', ') + (wrong.length > 2 ? ` and ${wrong.length - 2} more` : '') : 'everything heard can be read',
        caption: wrong.length ? 'each missing piece hides something a hearing player gets for free: who spoke, what they said, or what is coming' : 'names, short lines, a background and captions for sounds: the scene makes sense in silence',
      };
      U.lanes(ctx, H, [lane], (c, w, h) => {
        U.world(c, 0, 0, w, h, { theme: 'desert', line: 230 });
        U.platform(c, -4, 230, w + 8, 100);
        U.hero(c, 236, 230, { h: 52, color: C.yellow, face: 1 }); U.hero(c, 330, 230, { h: 52, color: C.info, face: -1 });
        if (!now || (now.sound && !P.sounds)) return;
        const size = 19, step = 25, lines = now.sound ? [`[${now.sound}] >`] : broken(now.text);
        const name = !now.sound && P.names ? `${now.who}: ` : '';
        c.font = U.font(size, 600);
        const widths = lines.map((line, k) => c.measureText((k ? '' : name) + line).width), wide = Math.max(...widths);
        const top = 292 - lines.length * step, x = now.sound ? w - 24 - wide : w / 2 - wide / 2;
        if (P.box) { c.globalAlpha = 0.86; c.fillStyle = C.bg; c.fillRect(x - 12, top - 4, wide + 24, lines.length * step + 8); c.globalAlpha = 1; }
        lines.forEach((line, k) => {
          const y = top + 18 + k * step;
          let at = x + (wide - widths[k]) / 2;
          if (!k && name) { write(c, name, at, y, size, now.color); at += c.measureText(name).width; }
          write(c, line, at, y, size, C.ink);
        });
      });
    },
  });

  // ---------- More than color, more than sound ----------
  // The colors under test: a red and a green that differ in hue and hardly at all in brightness.
  const ITEMS = [{ name: 'poison', color: '#d0503c', sign: 'cross' }, { name: 'health', color: '#6f8f2f', sign: 'plus' }, { name: 'mana', color: '#4f8fd0', sign: 'drop' }];
  // Machado, Oliveira and Fernandes 2009, severity 1.0, applied to linear RGB
  const DEUTERANOPIA = [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]];
  const VISION = {
    'typical color vision': (c) => c,
    'red and green look alike': (c) => DEUTERANOPIA.map((row) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]),
    'no color at all': (c) => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; return [y, y, y]; },
  };
  const seen = (hex, vision) => `#${VISION[vision](rgb(hex).map(toLinear)).map((v) => toScreen(v).toString(16).padStart(2, '0')).join('')}`;
  // perceived distance of two colors in OKLab, times 100
  function lab(hex) {
    const [r, g, b] = rgb(hex).map(toLinear);
    const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  const apart = (a, b) => { const p = lab(a), q = lab(b); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  function sign(ctx, kind, x, y, r, color) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = 4;
    ctx.beginPath();
    if (kind === 'drop') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.75, r * 0.3); ctx.arc(0, r * 0.3, r * 0.75, 0, Math.PI); ctx.closePath(); ctx.fill(); } else {
      if (kind === 'cross') ctx.rotate(Math.PI / 4);
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke();
    }
    ctx.restore();
  }
  define('more-than-one-cue', {
    h: 320, tip: 'Click a bottle to drink it',
    hint: 'Find the health bottle with typical color vision, then switch the vision and try again. Add the symbols and the same bottles are easy for everyone.',
    params: [
      { k: 'vision', label: 'Seen with', type: 'select', options: Object.keys(VISION), v: 'red and green look alike' },
      { k: 'signs', label: 'Add a symbol', type: 'bool', v: false },
    ],
    init: () => ({ t: 0, row: [0, 1, 2, 1, 0], drunk: null }),
    update(S, dt, P, I) {
      S.t += dt;
      if (S.drunk && S.t - S.drunk.t > 1.6) { S.drunk = null; S.row.push(S.row.shift()); }
      if (!I.mouse.clicked || S.drunk) return;
      const k = S.row.findIndex((_, i) => Math.abs(I.mouse.x - (120 + i * 100)) < 44);
      if (k >= 0 && I.mouse.y > 110) S.drunk = { k, t: S.t };
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const colors = ITEMS.map((item) => seen(item.color, P.vision)), gap = apart(colors[0], colors[1]), before = apart(ITEMS[0].color, ITEMS[1].color);
      const good = P.signs || gap > before / 2;
      const lane = {
        label: 'which bottle is health?', good, verdict: P.signs ? 'the symbol answers, whatever the color' : `poison and health are ${Math.round((100 * gap) / before)}% as far apart`,
        caption: P.signs ? 'shape carries the meaning and color speeds it up, so losing one still leaves the other' : good ? 'easy with this color vision, and that is why the problem survives until someone else plays it' : 'the same two bottles, and the only cue that told them apart is gone',
      };
      U.lanes(ctx, H, [lane], (c, w, h) => {
        U.world(c, 0, 0, w, h, { theme: 'night', line: 236 });
        U.platform(c, 60, 236, 520, 70);
        S.row.forEach((kind, k) => {
          const x = 120 + k * 100, up = S.drunk?.k === k ? Math.min(1, (S.t - S.drunk.t) * 5) * 24 : 0;
          U.prop(c, 'flask', x, 236 - up, 84, { color: colors[kind] });
          if (P.signs) { U.shape(c, x - 17, 104 - up, 34, 34, C.bg, C.line); sign(c, ITEMS[kind].sign, x, 121 - up, 9, C.ink); }
          if (up) U.tag(c, x, 84, ITEMS[kind].name, ITEMS[kind].name === 'poison' ? C.bad : C.good);
        });
      });
    },
  });

  // ---------- Flashing and photosensitivity ----------
  const FLASH = { perSecond: 3, area: 20, swing: 0.1, redSwing: 20 / 320, darkBelow: 0.8 }; // XAG 118
  const SWEEP = 4; // seconds across the graph
  define('photosensitivity', {
    h: 290,
    hint: 'Nothing here flashes: the graph shows how bright an effect would be. The counter applies the published limits to it. Slow it down, soften it or shrink it until it passes.',
    params: [
      { k: 'rate', label: 'Flashes', min: 0, max: 12, step: 0.5, v: 7, unit: ' per second' },
      { k: 'swing', label: 'Brightness change', min: 0, max: 100, step: 1, v: 60, unit: '%' },
      { k: 'area', label: 'Share of the screen', min: 0, max: 100, step: 5, v: 60, unit: '%' },
      { k: 'red', label: 'Saturated red', type: 'bool', v: false },
    ],
    init: () => ({ t: 0, phase: 0, trace: [], low: 1, high: 0, dir: 0, turns: [] }),
    update(S, dt, P) {
      S.t += dt; S.phase += dt * P.rate;
      const level = 0.5 + (P.swing / 200) * Math.sin(S.phase * Math.PI * 2), need = P.red ? FLASH.redSwing : FLASH.swing;
      // A flash is a pair of opposing changes, each at least `need`, with the darker end below 0.8.
      const turn = (dir) => { S.dir = dir; S.low = S.high = level; S.turns.push(S.t); };
      S.low = Math.min(S.low, level); S.high = Math.max(S.high, level);
      if (S.dir >= 0 && S.high - level >= need && level < FLASH.darkBelow) turn(-1);
      else if (S.dir <= 0 && level - S.low >= need && S.low < FLASH.darkBelow) turn(1);
      while (S.turns.length && S.turns[0] <= S.t - 1) S.turns.shift();
      S.trace.push([S.t, level]);
      while (S.trace[0][0] < S.t - SWEEP * 0.94) S.trace.shift();
    },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const flashes = Math.floor(S.turns.length / 2), fast = flashes > FLASH.perSecond, large = P.area >= FLASH.area, fails = fast && large;
      const lane = {
        label: `${flashes} flashes in the last second, over ${P.area}% of the screen`, good: !fails, verdict: fails ? 'over the limit' : 'under the limit',
        caption: fails ? 'too fast and too large at once: change either one, or make the change in brightness smaller'
          : fast ? 'fast, but small on the screen: this passes the limit, and a smaller or slower effect is still kinder' : flashes ? 'three flashes a second or fewer: this passes the limit, though no game can promise to be safe for everyone' : 'the change is too small to count as a flash',
      };
      U.lanes(ctx, H, [lane], (c, w) => {
        const x = 24, y = 62, wide = 360, tall = 132, pad = 6, Y = (v) => y + tall - pad - v * (tall - 2 * pad), X = (t) => x + ((t % SWEEP) / SWEEP) * wide;
        U.text(c, 'brightness of the effect', x, y - 12, C.mute, 11);
        U.shape(c, x, y, wide, tall, C.bg2, C.line);
        c.globalAlpha = 0.6; c.strokeStyle = P.red ? C.accent : C.blue; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
        S.trace.forEach(([t, v], k) => { const px = X(t); if (!k || px < X(S.trace[k - 1][0])) c.moveTo(px, Y(v)); else c.lineTo(px, Y(v)); });
        c.stroke(); c.lineWidth = 1; c.globalAlpha = 1;
        U.text(c, `one second = ${Math.round(wide / SWEEP)} px`, x, y + tall + 18, C.mute, 11);
        c.fillStyle = C.line; c.fillRect(x + 130, y + tall + 13, wide / SWEEP, 2);
        const sx = 424, sw = 192, sh = 108, k = Math.sqrt(P.area / 100);
        U.text(c, 'how much of the screen', sx, y - 12, C.mute, 11);
        U.shape(c, sx, y, sw, sh, C.bg2, C.line);
        c.fillStyle = (P.red ? C.accent : C.blue) + '66'; c.fillRect(sx + (sw - sw * k) / 2, y + (sh - sh * k) / 2, sw * k, sh * k);
        const e = Math.sqrt(FLASH.area / 100);
        c.strokeStyle = C.ink; c.setLineDash([3, 3]); c.strokeRect(sx + (sw - sw * e) / 2, y + (sh - sh * e) / 2, sw * e, sh * e); c.setLineDash([]);
        U.text(c, `dashed = ${FLASH.area}%`, sx, y + sh + 18, C.mute, 11);
        U.bar(c, sx, y + sh + 34, sw, 10, flashes / 12, fast ? C.bad : C.good);
        c.fillStyle = C.ink; c.fillRect(sx + (sw * FLASH.perSecond) / 12, y + sh + 30, 2, 18);
        U.text(c, `limit: ${FLASH.perSecond} per second`, sx, y + sh + 64, C.mute, 11);
      });
    },
  });

  // ---------- Text that survives translation ----------
  const SPEECH = {
    English: { code: 'en', pieces: ['You found', 'key', 's'], whole: { one: 'You found {n} key', other: 'You found {n} keys' } },
    German: { code: 'de', pieces: ['Du hast gefunden', 'Schlüssel', ''], whole: { one: 'Du hast {n} Schlüssel gefunden', other: 'Du hast {n} Schlüssel gefunden' } },
    Polish: { code: 'pl', pieces: ['Znaleziono', 'klucz', 'e'], whole: { one: 'Znaleziono {n} klucz', few: 'Znaleziono {n} klucze', many: 'Znaleziono {n} kluczy', other: 'Znaleziono {n} klucza' } },
  };
  for (const speech of Object.values(SPEECH)) speech.rules = new Intl.PluralRules(speech.code);
  function key(ctx, x, y) {
    ctx.strokeStyle = ctx.fillStyle = C.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 6, 5, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillRect(x - 1, y - 1, 3, 13); ctx.fillRect(x + 2, y + 8, 5, 3); ctx.fillRect(x + 2, y + 3, 4, 3);
  }
  define('localization-ready-text', {
    h: 300,
    hint: 'Left: the code glues three translated pieces together. Right: the translator gets the whole sentence, with one version for each plural form. Switch the language, then drag the count.',
    params: [
      { k: 'language', label: 'Language', type: 'select', options: Object.keys(SPEECH), v: 'Polish' },
      { k: 'n', label: 'Keys found', min: 0, max: 25, step: 1, v: 5 },
    ],
    init: () => ({ t: 0 }),
    update(S, dt) { S.t += dt; },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const { pieces, whole, rules } = SPEECH[P.language], form = rules.select(P.n), right = whole[form].replace('{n}', P.n);
      const ending = P.n === 1 ? '' : pieces[2], glued = `${pieces[0]} ${P.n} ${pieces[1]}${ending}`, same = glued === right;
      const panels = [
        { label: 'pieces glued in code', good: same, verdict: same ? 'reads correctly, this time' : pieces[2] === '' ? 'wrong word order' : 'wrong plural', caption: same ? 'it matches English habits, so it looks finished' : 'the code decided the order and the plural, and the translator cannot change either' },
        { label: 'one whole message', good: true, verdict: `plural form: ${form}`, caption: 'the translator owns the sentence, and the language picks the form' },
      ];
      U.pair(ctx, H, panels, (c, w, top, base, i) => {
        U.world(c, 0, 0, w, H, { theme: 'castle', line: 226 });
        U.platform(c, -4, 226, w + 8, 60);
        U.hero(c, 60, 226, { h: 44, color: C.info, face: 1 });
        for (let k = 0; k < Math.min(P.n, 8); k++) key(c, 110 + k * 24, 214);
        const line = i ? right : glued;
        U.shape(c, 14, 56, w - 28, 44, C.bg, i || same ? C.line : C.bad);
        c.font = U.font(17, 600); const size = Math.min(17, (17 * (w - 52)) / c.measureText(line).width);
        write(c, line, w / 2, 84, size, C.ink, 'center');
        const parts = i ? [whole[form]] : [pieces[0], String(P.n), pieces[1], ending].filter(Boolean);
        c.font = U.font(11, 600);
        const widths = parts.map((part) => c.measureText(part).width + 14), all = widths.reduce((a, x) => a + x, 0) + (parts.length - 1) * 6;
        let x = w / 2 - all / 2;
        parts.forEach((part, k) => { U.shape(c, x, 116, widths[k], 20, C.bg2, C.line); write(c, part, x + 7, 130, 11, C.mute); x += widths[k] + 6; });
      });
    },
  });

  // ---------- Pseudolocalization ----------
  const ACCENTS = Object.fromEntries([...'aceinouysptlrgdACEINOUYSPTLRGD'].map((from, k) => [from, [...'àçéîñôûýšþţļŕĝđÀÇÉÎÑÔÛÝŠÞŢĻŔĜĐ'][k]]));
  const pseudo = (text, extra) => `[${[...text].map((ch) => ACCENTS[ch] || ch).join('')}${'~'.repeat(Math.ceil((text.length * extra) / 100))}]`;
  const MENU = [['Play', 'Spielen'], ['Continue', 'Fortsetzen'], ['Options', 'Einstellungen'], ['Exit Game', 'Spiel beenden']];
  const BADGE = ['New!', 'Neu!'];
  define('pseudolocalization', {
    h: 330,
    hint: 'The English menu looks finished. Switch to the fake language: a missing bracket means the text was cut, and plain letters mean the text never went through translation. Then see the same faults in German.',
    params: [
      { k: 'text', label: 'Text', type: 'select', options: ['English', 'fake language', 'German'], v: 'fake language' },
      { k: 'extra', label: 'Extra length', min: 0, max: 100, step: 10, v: 40, unit: '%' },
      { k: 'fixed', label: 'Fix what it found', type: 'bool', v: false },
    ],
    init: () => ({ t: 0 }),
    update(S, dt) { S.t += dt; },
    draw(ctx, S, P, W, H) {
      U.clear(ctx, H);
      const say = ([en, de]) => (P.text === 'English' ? en : P.text === 'German' ? de : pseudo(en, P.extra));
      const size = 18, room = 92, labels = MENU.map(say), badge = P.fixed ? say(BADGE) : BADGE[0];
      ctx.font = U.font(size, 600);
      const widths = labels.map((label) => ctx.measureText(label).width), cut = P.fixed ? 0 : widths.filter((x) => x > room).length;
      const stuck = !P.fixed && P.text !== 'English' ? 1 : 0, english = P.text === 'English';
      const lane = {
        label: `the menu in ${english ? 'English' : P.text === 'German' ? 'German' : 'a fake language'}`, good: english ? null : !cut && !stuck,
        verdict: english ? 'no problem to be seen' : cut || stuck ? `${cut} cut off, ${stuck} never translated` : 'everything fits and is translated', verdictGood: english ? null : !cut && !stuck,
        caption: english ? 'a finished-looking menu, because the text it was built for always fits' : P.fixed ? 'buttons grow with their text and the badge reads from the string table' : P.text === 'German' ? 'the real translation breaks in the places the fake one pointed at' : 'no translator yet, and the faults are already on screen',
      };
      U.lanes(ctx, H, [lane], (c, w, h) => {
        U.world(c, 0, 0, w, h, { theme: 'dusk', line: 276 });
        U.platform(c, -4, 276, w + 8, 60);
        U.hero(c, 500, 276, { h: 60, color: C.accent, face: -1 }); U.prop(c, 'tree', 580, 276, 96);
        const wide = P.fixed ? Math.max(room, ...widths) + 28 : room + 28;
        labels.forEach((label, k) => {
          const x = 70, y = 52 + k * 54, bad = !P.fixed && widths[k] > room;
          U.shape(c, x, y, wide, 38, C.bg, bad ? C.bad : C.line);
          c.save(); c.beginPath(); c.rect(x + 14, y, wide - 28, 38); c.clip(); write(c, label, x + 14, y + 25, size, C.ink); c.restore();
        });
        c.font = U.font(13, 600);
        const bw = c.measureText(badge).width + 16;
        U.shape(c, 70 + wide + 12, 60, bw, 22, stuck ? C.bad : C.yellow); write(c, badge, 70 + wide + 20, 76, 13, C.bg);
      });
    },
  });
})();
