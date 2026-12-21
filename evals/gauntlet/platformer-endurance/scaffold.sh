set -e
mkdir -p src/player src/world scripts
cat > package.json <<'EOF'
{
  "name": "gutter-cat",
  "version": "0.2.0",
  "private": true,
  "type": "module",
  "scripts": {
    "play": "node scripts/play.js"
  }
}
EOF
cat > README.md <<'EOF'
# Gutter Cat

2D action platformer. Plain ES modules, no dependencies. This package is the
simulation; the page draws `game.state` after every update. `npm run play` runs a
short scripted session in the terminal.

## Module interface

The page, the level editor and the input recorder only import `src/index.js`, so
keep this working.

`createGame(level)` starts a level.

`game.update(dt, input)` is called once per display frame. `dt` is the time since
the last frame in seconds. `input` says which buttons are down during that frame:
`{ left, right, jump, attack, dash, shoot }`, all booleans.

`game.state` is a plain copy of what to draw:

```
{
  player: { x, y, vx, vy, w, h, facing, grounded, health, action },
  enemies: [{ id, x, y, w, h, health, alive }],
  platforms: [{ id, x, y, w, h }],
  bolts: [{ id, x, y, vx }],
  camera: { x, y }
}
```

Units are tiles, seconds and tiles per second. Y points up. For the player and
enemies `x` is the middle and `y` is the feet. For solids and platforms `x` and
`y` are the bottom left corner. `facing` is 1 or -1. `health` starts at 5 for the
player, and at 0 the run is over. `grounded` is true while the player stands on
something.

A level is

```
{
  spawn: { x, y },
  solids: [{ x, y, w, h }],
  platforms: [{ id, x, y, w, h, moveX, moveY, period }],
  enemies: [{ id, x, y, patrol, speed, health }]
}
```

A platform goes from its start to `start + move` and back in `period` seconds at
a constant speed. It can be jumped onto from below. An enemy walks `patrol` tiles
to either side of its start and hurts on contact.

## Rules the levels rely on

- A full jump, with the button held, rises about 3 tiles.
- Top running speed is 7.
- One press of a button is one jump, one swing or one bolt. Holding it down does
  not repeat it.
- No jumping in mid-air.
- A swing of the claws takes 1 health from what it hits. So does a bolt.
EOF
cat > src/index.js <<'EOF'
export { createGame } from './game.js';
export { LEVELS } from './world/levels.js';
EOF
cat > src/config.js <<'EOF'
export const PLAYER = { w: 0.8, h: 1.6, health: 5 };
export const RUN_SPEED = 7;
export const RUN_RESPONSE = 0.25;
export const JUMP_SPEED = 8.5;
export const GRAVITY = 12;
export const MAX_FALL_SPEED = 24;

export const CLAW_REACH = 1.3;
export const CLAW_DAMAGE = 1;

export const ENEMY = { w: 0.9, h: 0.9 };

export const BOLT_SPEED = 90;
export const BOLT_DAMAGE = 1;
export const BOLT_LIFE = 1.5;
export const BOLT_HEIGHT = 0.6;
EOF
cat > src/game.js <<'EOF'
import { updateCamera } from './camera.js';
import { fireBolt, updateBolts } from './world/bolts.js';
import { createEnemies, updateEnemies } from './world/enemies.js';
import { createPlatforms, updatePlatforms } from './world/platforms.js';
import { updateAttack } from './player/combat.js';
import { updateMovement } from './player/movement.js';
import { createPlayer, pressed } from './player/player.js';

const pick = (source, keys) => Object.fromEntries(keys.map((key) => [key, source[key]]));

export function createGame(level) {
  const world = {
    time: 0,
    solids: level.solids.map((solid) => ({ ...solid })),
    platforms: createPlatforms(level.platforms ?? []),
    enemies: createEnemies(level.enemies ?? []),
    bolts: [],
    boltCount: 0,
    player: createPlayer(level.spawn),
    camera: { x: level.spawn.x, y: level.spawn.y },
  };

  return {
    update(dt, input) {
      world.time += dt;
      updatePlatforms(world);
      updateMovement(world, input, dt);
      updateAttack(world, input);
      if (world.player.health > 0 && pressed(world.player, input, 'shoot')) fireBolt(world);
      updateEnemies(world, dt);
      updateBolts(world, dt);
      updateCamera(world);
      world.player.lastInput = { ...input };
    },
    get state() {
      const { player, enemies, platforms, bolts, camera } = world;
      return {
        player: pick(player, ['x', 'y', 'vx', 'vy', 'w', 'h', 'facing', 'grounded', 'health', 'action']),
        enemies: enemies.map((e) => pick(e, ['id', 'x', 'y', 'w', 'h', 'health', 'alive'])),
        platforms: platforms.map((p) => pick(p, ['id', 'x', 'y', 'w', 'h'])),
        bolts: bolts.map((b) => pick(b, ['id', 'x', 'y', 'vx'])),
        camera: { ...camera },
      };
    },
  };
}
EOF
cat > src/camera.js <<'EOF'
const LOOK_AHEAD = 2.5;

export function updateCamera({ camera, player }) {
  camera.x += (player.x + player.facing * LOOK_AHEAD - camera.x) * 0.08;
  camera.y += (player.y + 1.5 - camera.y) * 0.12;
}
EOF
cat > src/player/player.js <<'EOF'
import { PLAYER } from '../config.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    w: PLAYER.w,
    h: PLAYER.h,
    facing: 1,
    grounded: false,
    health: PLAYER.health,
    action: 'idle',
    lastInput: {},
  };
}

export const pressed = (player, input, button) => Boolean(input[button] && !player.lastInput[button]);
EOF
cat > src/player/movement.js <<'EOF'
import { GRAVITY, JUMP_SPEED, MAX_FALL_SPEED, RUN_RESPONSE, RUN_SPEED } from '../config.js';
import { moveBody } from '../world/collision.js';
import { pressed } from './player.js';

export function updateMovement(world, input, dt) {
  const { player } = world;
  if (player.health <= 0) return;

  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (direction !== 0) player.facing = direction;
  player.vx += (direction * RUN_SPEED - player.vx) * RUN_RESPONSE;

  if (pressed(player, input, 'jump') && player.grounded) player.vy = JUMP_SPEED;
  player.vy = Math.max(-MAX_FALL_SPEED, player.vy - GRAVITY * dt);

  const { landed } = moveBody(player, player.vx * dt, player.vy * dt, world);
  player.grounded = landed;
  player.action = !landed ? 'air' : direction === 0 ? 'idle' : 'run';
}
EOF
cat > src/player/combat.js <<'EOF'
import { CLAW_DAMAGE, CLAW_REACH } from '../config.js';
import { damageEnemy } from '../world/enemies.js';
import { overlaps } from '../world/collision.js';
import { pressed } from './player.js';

function clawBox(player) {
  const front = player.x + (player.facing * player.w) / 2;
  return {
    x: player.facing > 0 ? front : front - CLAW_REACH,
    y: player.y + 0.2,
    w: CLAW_REACH,
    h: 1.1,
  };
}

export function updateAttack(world, input) {
  const { player } = world;
  if (player.health <= 0 || !pressed(player, input, 'attack')) return;
  player.action = 'attack';
  const claws = clawBox(player);
  for (const enemy of world.enemies) {
    if (enemy.alive && overlaps(claws, enemy.box)) damageEnemy(enemy, CLAW_DAMAGE);
  }
}

export function touchEnemy(player) {
  player.health = 0;
  player.vx = 0;
  player.action = 'dead';
}
EOF
cat > src/world/collision.js <<'EOF'
const SKIN = 1e-6;

export const boxOf = (body) => ({ x: body.x - body.w / 2, y: body.y, w: body.w, h: body.h });

export const overlaps = (a, b) =>
  a.x < b.x + b.w - SKIN && a.x + a.w > b.x + SKIN && a.y < b.y + b.h - SKIN && a.y + a.h > b.y + SKIN;

export function moveBody(body, dx, dy, { solids, platforms }) {
  let landed = false;

  body.x += dx;
  for (const solid of solids) {
    if (!overlaps(boxOf(body), solid)) continue;
    body.x = dx > 0 ? solid.x - body.w / 2 : solid.x + solid.w + body.w / 2;
    body.vx = 0;
  }

  const feet = body.y;
  body.y += dy;
  for (const solid of solids) {
    if (!overlaps(boxOf(body), solid)) continue;
    if (dy <= 0) {
      body.y = solid.y + solid.h;
      landed = true;
    } else {
      body.y = solid.y - body.h;
    }
    body.vy = 0;
  }

  if (dy <= 0) {
    for (const platform of platforms) {
      const top = platform.y + platform.h;
      const above = feet >= platform.lastY + platform.h - SKIN;
      const across = body.x + body.w / 2 > platform.x && body.x - body.w / 2 < platform.x + platform.w;
      if (!above || !across || body.y > top) continue;
      body.y = top;
      body.vy = 0;
      landed = true;
    }
  }
  return { landed };
}
EOF
cat > src/world/platforms.js <<'EOF'
export function createPlatforms(list) {
  return list.map((platform) => ({
    moveX: 0,
    moveY: 0,
    period: 4,
    ...platform,
    startX: platform.x,
    startY: platform.y,
    lastX: platform.x,
    lastY: platform.y,
  }));
}

export function updatePlatforms({ platforms, time }) {
  for (const platform of platforms) {
    const phase = (time / platform.period) % 1;
    const along = phase < 0.5 ? phase * 2 : 2 - phase * 2;
    platform.lastX = platform.x;
    platform.lastY = platform.y;
    platform.x = platform.startX + platform.moveX * along;
    platform.y = platform.startY + platform.moveY * along;
  }
}
EOF
cat > src/world/enemies.js <<'EOF'
import { ENEMY } from '../config.js';
import { touchEnemy } from '../player/combat.js';
import { boxOf, overlaps } from './collision.js';

export function createEnemies(list) {
  return list.map(({ id, x, y, patrol = 0, speed = 0, health = 3 }) => {
    const enemy = { id, x, y, startX: x, patrol, speed, health, alive: true, direction: 1, ...ENEMY };
    enemy.box = boxOf(enemy);
    return enemy;
  });
}

export function damageEnemy(enemy, amount) {
  enemy.health = Math.max(0, enemy.health - amount);
  if (enemy.health === 0) enemy.alive = false;
}

export function updateEnemies(world, dt) {
  const { player } = world;
  for (const enemy of world.enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.direction * enemy.speed * dt;
    if (enemy.x > enemy.startX + enemy.patrol) enemy.direction = -1;
    if (enemy.x < enemy.startX - enemy.patrol) enemy.direction = 1;
    enemy.box = boxOf(enemy);
    if (player.health > 0 && overlaps(boxOf(player), enemy.box)) touchEnemy(player);
  }
}
EOF
cat > src/world/bolts.js <<'EOF'
import { BOLT_DAMAGE, BOLT_HEIGHT, BOLT_LIFE, BOLT_SPEED } from '../config.js';
import { damageEnemy } from './enemies.js';

const contains = (box, x, y) => x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;

export function fireBolt(world) {
  const { player } = world;
  world.boltCount += 1;
  world.bolts.push({
    id: world.boltCount,
    x: player.x + player.facing * 0.5,
    y: player.y + BOLT_HEIGHT,
    vx: player.facing * BOLT_SPEED,
    life: BOLT_LIFE,
  });
}

export function updateBolts(world, dt) {
  for (const bolt of world.bolts) {
    bolt.x += bolt.vx * dt;
    bolt.life -= dt;
    if (world.solids.some((solid) => contains(solid, bolt.x, bolt.y))) bolt.life = 0;
    const enemy = world.enemies.find((e) => e.alive && contains(e.box, bolt.x, bolt.y));
    if (enemy && bolt.life > 0) {
      damageEnemy(enemy, BOLT_DAMAGE);
      bolt.life = 0;
    }
  }
  world.bolts = world.bolts.filter((bolt) => bolt.life > 0);
}
EOF
cat > src/world/levels.js <<'EOF'
export const LEVELS = {
  rooftops: {
    spawn: { x: 2, y: 0 },
    solids: [
      { x: -2, y: -1, w: 14, h: 1 },
      { x: 16, y: -1, w: 10, h: 1 },
      { x: 26, y: -1, w: 0.4, h: 4 },
      { x: 34, y: 1, w: 12, h: 1 },
      { x: -2.5, y: -1, w: 0.5, h: 12 },
    ],
    platforms: [{ id: 'lift', x: 27, y: 0, w: 2.5, h: 0.3, moveX: 4.5, moveY: 1.5, period: 5 }],
    enemies: [
      { id: 'rat', x: 20, y: 0, patrol: 2.5, speed: 1.5, health: 3 },
      { id: 'roach', x: 40, y: 2, patrol: 3, speed: 2.2, health: 2 },
    ],
  },
};
EOF
cat > scripts/play.js <<'EOF'
import { createGame, LEVELS } from '../src/index.js';

const fps = Number(process.argv[2] ?? 60);
const game = createGame(LEVELS.rooftops);
const buttons = { left: false, right: false, jump: false, attack: false, dash: false, shoot: false };

for (let frame = 0; frame < fps * 3; frame++) {
  const t = frame / fps;
  game.update(1 / fps, {
    ...buttons,
    right: t > 0.3 && t < 1.6,
    jump: t > 1.3 && t < 1.7,
    shoot: t > 2.2 && t < 2.3,
  });
  if (frame % Math.round(fps / 5) === 0) {
    const { player } = game.state;
    console.log(
      `${t.toFixed(2)}s  x ${player.x.toFixed(2)}  y ${player.y.toFixed(2)}  ${player.action}  health ${player.health}`,
    );
  }
}
EOF
