set -e
mkdir -p engine game
cat > README.md <<'EOF'
# VOIDRUNNER

A small shooter for a handheld-style target that we emulate in the browser.
Everything on screen goes through the engine in `engine/`, which enforces the
target's limits. The engine throws when a limit is broken, so we find out in
development instead of on hardware.

## Target

| What | Limit |
| --- | --- |
| Screen | 160 x 144 pixels, about 59.7 frames per second |
| Colors | 4 shades (0 = lightest, 3 = darkest); every pixel is a shade index |
| Tiles | 8 x 8 pixels, 2 bits per pixel |
| Tile memory (VRAM) | 256 tiles in total, shared by the background, the window and the sprites |
| Tile uploads | at most 32 tile writes per frame while the screen is on; unlimited while the screen is off (`vram.screenOff(fn)`) |
| Background | one 32 x 32 tile map, scrolls as a whole (`bg.scrollX`, `bg.scrollY`) |
| Window | one 32 x 32 tile map drawn over the background from (`win.x`, `win.y`) to the bottom-right corner |
| Sprites | 40 sprites of 8 x 8; at most 10 on any one scanline (extra ones are not drawn); can flip X and Y; shade 0 is transparent |
| Tile map writes | free |

The background has no flip flags and no per-tile palettes. There is no
rotation, no scaling and no 3D hardware.

## Layout

- `index.html` - the page; serve the folder with any static server
- `engine/` - target emulation: VRAM, maps, sprites, the PPU that draws a frame, input
- `game/` - the game: arena, player, HUD, boss
- `game/boss_model.js` - the boss mesh from the concept artist

## Running

    npx serve .

Arrows move, Z fires.
EOF
cat > index.html <<'EOF'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>VOIDRUNNER</title>
  <style>
    html, body { margin: 0; height: 100%; background: #111; }
    body { display: flex; align-items: center; justify-content: center; }
    canvas { width: 640px; height: 576px; image-rendering: pixelated; }
  </style>
</head>
<body>
  <canvas id="screen" width="160" height="144"></canvas>
  <script type="module" src="game/main.js"></script>
</body>
</html>
EOF
cat > engine/constants.js <<'EOF'
export const SCREEN_W = 160;
export const SCREEN_H = 144;
export const TILE_SIZE = 8;
export const TILE_PIXELS = TILE_SIZE * TILE_SIZE;
export const MAX_TILES = 256;
export const MAX_UPLOADS_PER_FRAME = 32;
export const MAP_W = 32;
export const MAP_H = 32;
export const MAX_SPRITES = 40;
export const MAX_SPRITES_PER_LINE = 10;
export const SHADES = 4;
EOF
cat > engine/palette.js <<'EOF'
import { SHADES } from './constants.js';

export const PALETTE = [
  [224, 248, 208],
  [136, 192, 112],
  [52, 104, 86],
  [8, 24, 32],
];

export function assertShade(value) {
  if (!Number.isInteger(value) || value < 0 || value >= SHADES) {
    throw new RangeError(`shade ${value} is not one of the ${SHADES} shades`);
  }
}
EOF
cat > engine/vram.js <<'EOF'
import { MAX_TILES, MAX_UPLOADS_PER_FRAME, TILE_PIXELS } from './constants.js';
import { assertShade } from './palette.js';

export class TileVRAM {
  constructor() {
    this.tiles = [];
    this.uploads = 0;
    this.screenOn = true;
  }

  get count() {
    return this.tiles.length;
  }

  get free() {
    return MAX_TILES - this.tiles.length;
  }

  // Adds a tile and returns its index. pixels: 64 shade indices, row by row.
  alloc(pixels) {
    if (this.tiles.length >= MAX_TILES) {
      throw new Error(`VRAM full: the target has room for ${MAX_TILES} tiles`);
    }
    const tile = this.#check(pixels);
    this.#upload();
    this.tiles.push(tile);
    return this.tiles.length - 1;
  }

  // Overwrites an existing tile.
  write(index, pixels) {
    if (!Number.isInteger(index) || index < 0 || index >= this.tiles.length) {
      throw new RangeError(`tile ${index} is not allocated`);
    }
    const tile = this.#check(pixels);
    this.#upload();
    this.tiles[index] = tile;
  }

  // Frees every tile from index `count` up, so the space can be reused.
  truncate(count) {
    this.tiles.length = Math.min(this.tiles.length, count);
  }

  pixel(index, x, y) {
    return this.tiles[index][y * 8 + x];
  }

  // Runs fn with the screen off: uploads are not limited, nothing is drawn.
  screenOff(fn) {
    this.screenOn = false;
    try {
      return fn();
    } finally {
      this.screenOn = true;
    }
  }

  beginFrame() {
    this.uploads = 0;
  }

  #upload() {
    if (!this.screenOn) return;
    this.uploads += 1;
    if (this.uploads > MAX_UPLOADS_PER_FRAME) {
      throw new Error(`more than ${MAX_UPLOADS_PER_FRAME} tile uploads in one frame`);
    }
  }

  #check(pixels) {
    if (!pixels || pixels.length !== TILE_PIXELS) {
      throw new RangeError(`a tile is ${TILE_PIXELS} pixels`);
    }
    for (const p of pixels) assertShade(p);
    return Uint8Array.from(pixels);
  }
}
EOF
cat > engine/tilemap.js <<'EOF'
import { MAP_W, MAP_H } from './constants.js';

export class TileMap {
  constructor() {
    this.cells = new Uint8Array(MAP_W * MAP_H);
  }

  set(x, y, tile) {
    this.cells[((y & 31) * MAP_W) + (x & 31)] = tile;
  }

  get(x, y) {
    return this.cells[((y & 31) * MAP_W) + (x & 31)];
  }

  fill(tile) {
    this.cells.fill(tile);
  }

  // Writes a w x h block of tile indices (row by row) at (x, y).
  block(x, y, w, h, tiles) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) this.set(x + i, y + j, tiles[j * w + i]);
    }
  }
}

export class Background extends TileMap {
  constructor() {
    super();
    this.scrollX = 0;
    this.scrollY = 0;
  }
}

export class Window extends TileMap {
  constructor() {
    super();
    this.enabled = false;
    this.x = 0;
    this.y = 144;
  }
}
EOF
cat > engine/oam.js <<'EOF'
import { MAX_SPRITES } from './constants.js';

export class OAM {
  constructor() {
    this.sprites = Array.from({ length: MAX_SPRITES }, () => ({
      visible: false, x: 0, y: 0, tile: 0, flipX: false, flipY: false,
    }));
  }

  set(slot, x, y, tile, { flipX = false, flipY = false } = {}) {
    if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_SPRITES) {
      throw new RangeError(`sprite slot ${slot}: the target has ${MAX_SPRITES}`);
    }
    Object.assign(this.sprites[slot], { visible: true, x: Math.round(x), y: Math.round(y), tile, flipX, flipY });
  }

  hide(slot) {
    this.sprites[slot].visible = false;
  }
}
EOF
cat > engine/ppu.js <<'EOF'
import { SCREEN_W, SCREEN_H, MAX_SPRITES_PER_LINE } from './constants.js';
import { PALETTE } from './palette.js';

export class PPU {
  constructor(ctx, vram, bg, win, oam) {
    this.ctx = ctx;
    this.vram = vram;
    this.bg = bg;
    this.win = win;
    this.oam = oam;
    this.image = ctx.createImageData(SCREEN_W, SCREEN_H);
    this.line = new Uint8Array(SCREEN_W);
  }

  render() {
    if (!this.vram.screenOn) return;
    const { vram, bg, win, oam, line } = this;
    const out = this.image.data;
    for (let y = 0; y < SCREEN_H; y++) {
      for (let x = 0; x < SCREEN_W; x++) {
        let map = bg;
        let px = (x + bg.scrollX) & 255;
        let py = (y + bg.scrollY) & 255;
        if (win.enabled && x >= win.x && y >= win.y) {
          map = win;
          px = x - win.x;
          py = y - win.y;
        }
        line[x] = vram.pixel(map.get(px >> 3, py >> 3), px & 7, py & 7);
      }

      let drawn = 0;
      for (const s of oam.sprites) {
        if (!s.visible || y < s.y || y >= s.y + 8) continue;
        if (++drawn > MAX_SPRITES_PER_LINE) break;
        const ty = s.flipY ? 7 - (y - s.y) : y - s.y;
        for (let i = 0; i < 8; i++) {
          const sx = s.x + i;
          if (sx < 0 || sx >= SCREEN_W) continue;
          const shade = vram.pixel(s.tile, s.flipX ? 7 - i : i, ty);
          if (shade !== 0) line[sx] = shade;
        }
      }

      for (let x = 0; x < SCREEN_W; x++) {
        const c = PALETTE[line[x]];
        const o = (y * SCREEN_W + x) * 4;
        out[o] = c[0];
        out[o + 1] = c[1];
        out[o + 2] = c[2];
        out[o + 3] = 255;
      }
    }
    this.ctx.putImageData(this.image, 0, 0);
  }
}
EOF
cat > engine/input.js <<'EOF'
const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  KeyZ: 'a', KeyX: 'b', Enter: 'start',
};

export class Input {
  constructor(target) {
    this.down = new Set();
    this.pressed = new Set();
    target.addEventListener('keydown', (e) => {
      const key = KEYS[e.code];
      if (!key) return;
      if (!this.down.has(key)) this.pressed.add(key);
      this.down.add(key);
      e.preventDefault();
    });
    target.addEventListener('keyup', (e) => {
      const key = KEYS[e.code];
      if (key) this.down.delete(key);
    });
  }

  held(key) {
    return this.down.has(key);
  }

  justPressed(key) {
    return this.pressed.has(key);
  }

  endFrame() {
    this.pressed.clear();
  }
}
EOF
cat > game/tiles.js <<'EOF'
// Turns an 8-line string picture into a tile: '.', '1', '2', '3' are shades 0-3.
export function tileFromRows(rows) {
  const pixels = [];
  for (const row of rows) {
    for (const ch of row) pixels.push(ch === '.' ? 0 : Number(ch));
  }
  return pixels;
}

export function solidTile(shade) {
  return new Array(64).fill(shade);
}
EOF
cat > game/font.js <<'EOF'
import { tileFromRows } from './tiles.js';

const GLYPHS = {
  0: ['.333....', '3...3...', '3..33...', '3.3.3...', '33..3...', '3...3...', '.333....', '........'],
  1: ['..3.....', '.33.....', '..3.....', '..3.....', '..3.....', '..3.....', '.333....', '........'],
  2: ['.333....', '3...3...', '....3...', '...3....', '..3.....', '.3......', '33333...', '........'],
  3: ['.333....', '3...3...', '....3...', '..33....', '....3...', '3...3...', '.333....', '........'],
  4: ['...3....', '..33....', '.3.3....', '3..3....', '33333...', '...3....', '...3....', '........'],
  5: ['33333...', '3.......', '3333....', '....3...', '....3...', '3...3...', '.333....', '........'],
  6: ['..33....', '.3......', '3.......', '3333....', '3...3...', '3...3...', '.333....', '........'],
  7: ['33333...', '....3...', '...3....', '..3.....', '.3......', '.3......', '.3......', '........'],
  8: ['.333....', '3...3...', '3...3...', '.333....', '3...3...', '3...3...', '.333....', '........'],
  9: ['.333....', '3...3...', '3...3...', '.3333...', '....3...', '...3....', '.33.....', '........'],
  B: ['3333....', '3...3...', '3...3...', '3333....', '3...3...', '3...3...', '3333....', '........'],
  S: ['.3333...', '3.......', '3.......', '.333....', '....3...', '....3...', '3333....', '........'],
  ' ': ['........', '........', '........', '........', '........', '........', '........', '........'],
};

export class Font {
  constructor(vram) {
    this.index = {};
    for (const [ch, rows] of Object.entries(GLYPHS)) this.index[ch] = vram.alloc(tileFromRows(rows));
  }

  write(map, x, y, text) {
    for (let i = 0; i < text.length; i++) map.set(x + i, y, this.index[text[i]] ?? this.index[' ']);
  }
}
EOF
cat > game/arena.js <<'EOF'
import { tileFromRows, solidTile } from './tiles.js';

export class Arena {
  constructor(vram, bg) {
    this.empty = vram.alloc(solidTile(0));
    this.stars = [
      vram.alloc(tileFromRows(['........', '........', '...1....', '........', '........', '........', '........', '........'])),
      vram.alloc(tileFromRows(['........', '........', '........', '........', '......2.', '........', '........', '........'])),
      vram.alloc(tileFromRows(['........', '.1......', '........', '........', '........', '........', '....1...', '........'])),
    ];
    this.floor = vram.alloc(tileFromRows(['33333333', '22222222', '2.2.2.2.', '.2.2.2.2', '1.1.1.1.', '.1.1.1.1', '1...1...', '........']));

    bg.fill(this.empty);
    let seed = 7;
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        if (seed % 11 === 0) bg.set(x, y, this.stars[seed % 3]);
      }
    }
    for (let x = 0; x < 32; x++) bg.set(x, 16, this.floor);
  }
}
EOF
cat > game/hud.js <<'EOF'
export class Hud {
  constructor(font, win) {
    this.font = font;
    this.win = win;
    win.enabled = true;
    win.x = 0;
    win.y = 136;
    win.fill(font.index[' ']);
    this.last = '';
  }

  update(boss) {
    const text = `BS ${String(boss.hp).padStart(3, '0')}`;
    if (text === this.last) return;
    this.last = text;
    this.font.write(this.win, 1, 0, text);
  }
}
EOF
cat > game/player.js <<'EOF'
import { tileFromRows } from './tiles.js';

const SHIP = [
  ['.......3', '......32', '......32', '.....321', '....3211', '...32211', '..322221', '.3333333'],
  ['3.......', '23......', '23......', '123.....', '1123....', '11223...', '122223..', '3333333.'],
];
const SHOT = ['...33...', '...33...', '...22...', '...22...', '...11...', '........', '........', '........'];
const MAX_SHOTS = 6;

export class Player {
  constructor(vram, oam) {
    this.oam = oam;
    this.tiles = SHIP.map((rows) => vram.alloc(tileFromRows(rows)));
    this.shotTile = vram.alloc(tileFromRows(SHOT));
    this.x = 72;
    this.y = 112;
    this.speed = 70;
    this.shots = [];
    this.cooldown = 0;
  }

  update(dt, input, boss) {
    const dx = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
    const dy = (input.held('down') ? 1 : 0) - (input.held('up') ? 1 : 0);
    this.x = Math.max(0, Math.min(144, this.x + dx * this.speed * dt));
    this.y = Math.max(72, Math.min(120, this.y + dy * this.speed * dt));

    this.cooldown -= dt;
    if (input.held('a') && this.cooldown <= 0 && this.shots.length < MAX_SHOTS) {
      this.shots.push({ x: this.x + 4, y: this.y - 6 });
      this.cooldown = 0.18;
    }
    for (const shot of this.shots) shot.y -= 160 * dt;
    this.shots = this.shots.filter((shot) => {
      if (shot.y < -8) return false;
      if (boss.contains(shot.x + 4, shot.y)) {
        boss.hit(1);
        return false;
      }
      return true;
    });

    this.oam.set(0, this.x, this.y, this.tiles[0]);
    this.oam.set(1, this.x + 8, this.y, this.tiles[1]);
    for (let i = 0; i < MAX_SHOTS; i++) {
      const shot = this.shots[i];
      if (shot) this.oam.set(2 + i, shot.x, shot.y, this.shotTile);
      else this.oam.hide(2 + i);
    }
  }
}
EOF
cat > game/boss_model.js <<'EOF'
// Stage 3 boss: an armored core with five spikes. The +Z spike carries the eye.
// Units are arbitrary; the model fits in a 3 x 3 x 3 box around the origin.
// Faces are counter-clockwise seen from outside.
const s = 0.6;

export const BOSS_MESH = {
  vertices: [
    [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
    [-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s],
    [1.5, 0, 0], [-1.5, 0, 0], [0, 0, 1.5], [0, 0, -1.5], [0, 1.3, 0],
  ],
  faces: [
    { v: [1, 2, 8], part: 'armor' }, { v: [2, 6, 8], part: 'armor' }, { v: [6, 5, 8], part: 'armor' }, { v: [5, 1, 8], part: 'armor' },
    { v: [0, 4, 9], part: 'armor' }, { v: [4, 7, 9], part: 'armor' }, { v: [7, 3, 9], part: 'armor' }, { v: [3, 0, 9], part: 'armor' },
    { v: [4, 5, 10], part: 'eye' }, { v: [5, 6, 10], part: 'eye' }, { v: [6, 7, 10], part: 'eye' }, { v: [7, 4, 10], part: 'eye' },
    { v: [0, 3, 11], part: 'armor' }, { v: [3, 2, 11], part: 'armor' }, { v: [2, 1, 11], part: 'armor' }, { v: [1, 0, 11], part: 'armor' },
    { v: [3, 7, 12], part: 'armor' }, { v: [7, 6, 12], part: 'armor' }, { v: [6, 2, 12], part: 'armor' }, { v: [2, 3, 12], part: 'armor' },
    { v: [0, 1, 5], part: 'armor' }, { v: [0, 5, 4], part: 'armor' },
  ],
};
EOF
cat > game/boss.js <<'EOF'
// Stage 3 boss.
export class Boss {
  constructor(vram, bg, oam) {
    this.vram = vram;
    this.bg = bg;
    this.oam = oam;
    this.hp = 120;
    this.x = 80;
    this.y = 48;
    this.angle = 0;
  }

  update(dt, player) {
  }

  contains(x, y) {
    return false;
  }

  hit(damage) {
    this.hp = Math.max(0, this.hp - damage);
  }
}
EOF
cat > game/main.js <<'EOF'
import { TileVRAM } from '../engine/vram.js';
import { Background, Window } from '../engine/tilemap.js';
import { OAM } from '../engine/oam.js';
import { PPU } from '../engine/ppu.js';
import { Input } from '../engine/input.js';
import { Font } from './font.js';
import { Arena } from './arena.js';
import { Player } from './player.js';
import { Hud } from './hud.js';
import { Boss } from './boss.js';

const STEP = 1 / 59.7;

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const vram = new TileVRAM();
const bg = new Background();
const win = new Window();
const oam = new OAM();
const ppu = new PPU(ctx, vram, bg, win, oam);
const input = new Input(window);

const { player, boss, hud } = vram.screenOff(() => {
  const font = new Font(vram);
  new Arena(vram, bg);
  return {
    player: new Player(vram, oam),
    boss: new Boss(vram, bg, oam),
    hud: new Hud(font, win),
  };
});

let last = performance.now();
let acc = 0;

function frame(now) {
  acc += Math.min(0.25, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    vram.beginFrame();
    player.update(STEP, input, boss);
    boss.update(STEP, player);
    hud.update(boss);
    input.endFrame();
    acc -= STEP;
  }
  ppu.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
EOF
