set -e
# Run after turn-1.sh.
cat >> src/config.js <<'EOF'

export const SWING = { startup: 0.07, active: 0.1, recovery: 0.16, runScale: 0.4 };
export const HIT_STOP = 0.07;
export const ENEMY_KNOCKBACK = 9;
export const ENEMY_STUN = 0.35;
export const KNOCKBACK_FRICTION = 8;
export const HURT = { damage: 1, vx: 8, vy: 6, stun: 0.2, safe: 0.8 };
EOF
cat > src/player/player.js <<'EOF'
import { BUFFER_TIME, PLAYER } from '../config.js';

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
    coyote: 0,
    buffer: { jump: 0, attack: 0 },
    swing: null, // { time, struck } while attacking
    stun: 0,
    safe: 0,
    health: PLAYER.health,
    action: 'idle',
    lastInput: {},
  };
}

export const pressed = (player, input, button) => Boolean(input[button] && !player.lastInput[button]);

// Runs during hit stop too, so a press made while the picture holds is not lost.
export function rememberPresses(player, input) {
  for (const button of Object.keys(player.buffer)) {
    if (pressed(player, input, button)) player.buffer[button] = BUFFER_TIME;
  }
}

export function ageBuffers(player, dt) {
  for (const button of Object.keys(player.buffer)) player.buffer[button] -= dt;
}
EOF
cat > src/player/movement.js <<'EOF'
import {
  COYOTE_TIME,
  FALL_GRAVITY_SCALE,
  GRAVITY,
  JUMP_SPEED,
  MAX_FALL_SPEED,
  RUN_RESPONSE,
  RUN_SPEED,
  SWING,
} from '../config.js';
import { moveBody } from '../world/collision.js';

export function updateMovement(world, input, dt) {
  const { player } = world;
  if (player.health <= 0) return;

  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  player.coyote = player.grounded ? COYOTE_TIME : player.coyote - dt;
  player.stun -= dt;
  if (player.stun <= 0) {
    if (direction !== 0 && !player.swing) player.facing = direction;
    const scale = player.swing && player.grounded ? SWING.runScale : 1;
    player.vx += (direction * RUN_SPEED * scale - player.vx) * RUN_RESPONSE;
    if (player.buffer.jump > 0 && player.coyote > 0) {
      player.vy = JUMP_SPEED;
      player.coyote = 0;
      player.buffer.jump = 0;
    }
  }
  const gravity = player.vy > 0 ? GRAVITY : GRAVITY * FALL_GRAVITY_SCALE;
  player.vy = Math.max(-MAX_FALL_SPEED, player.vy - gravity * dt);

  const { landed } = moveBody(player, player.vx * dt, player.vy * dt, world);
  player.grounded = landed;
  player.action = player.stun > 0 ? 'hurt' : !landed ? 'air' : direction === 0 ? 'idle' : 'run';
}
EOF
cat > src/player/combat.js <<'EOF'
import { CLAW_DAMAGE, CLAW_REACH, HIT_STOP, HURT, SWING } from '../config.js';
import { damageEnemy, knockEnemy } from '../world/enemies.js';
import { overlaps } from '../world/collision.js';

function clawBox(player) {
  const front = player.x + (player.facing * player.w) / 2;
  return {
    x: player.facing > 0 ? front : front - CLAW_REACH,
    y: player.y + 0.2,
    w: CLAW_REACH,
    h: 1.1,
  };
}

export function updateAttack(world, dt) {
  const { player } = world;
  player.safe -= dt;
  if (player.health <= 0) return;

  if (player.swing) player.swing.time += dt;
  else if (player.buffer.attack > 0 && player.stun <= 0) {
    player.swing = { time: 0, struck: new Set() };
    player.buffer.attack = 0;
  }
  if (!player.swing) return;

  const { time, struck } = player.swing;
  if (time >= SWING.startup + SWING.active + SWING.recovery) {
    player.swing = null;
    return;
  }
  player.action = 'attack';
  if (time < SWING.startup || time >= SWING.startup + SWING.active) return;
  const claws = clawBox(player);
  for (const enemy of world.enemies) {
    if (!enemy.alive || struck.has(enemy.id) || !overlaps(claws, enemy.box)) continue;
    struck.add(enemy.id);
    damageEnemy(enemy, CLAW_DAMAGE);
    knockEnemy(enemy, player.facing);
    world.hitStop = HIT_STOP;
  }
}

export function touchEnemy(world, enemy) {
  const { player } = world;
  if (player.safe > 0) return;
  player.health = Math.max(0, player.health - HURT.damage);
  player.swing = null;
  if (player.health === 0) {
    player.vx = 0;
    player.action = 'dead';
    return;
  }
  player.vx = (player.x < enemy.x ? -1 : 1) * HURT.vx;
  player.vy = HURT.vy;
  player.coyote = 0;
  player.stun = HURT.stun;
  player.safe = HURT.safe;
  player.action = 'hurt';
  world.hitStop = HIT_STOP;
}
EOF
cat > src/world/enemies.js <<'EOF'
import { ENEMY, ENEMY_KNOCKBACK, ENEMY_STUN, KNOCKBACK_FRICTION } from '../config.js';
import { touchEnemy } from '../player/combat.js';
import { boxOf, moveBody, overlaps } from './collision.js';

export function createEnemies(list) {
  return list.map(({ id, x, y, patrol = 0, speed = 0, health = 3 }) => {
    const enemy = {
      id,
      x,
      y,
      vx: 0,
      vy: 0,
      stun: 0,
      startX: x,
      patrol,
      speed,
      health,
      alive: true,
      direction: 1,
      ...ENEMY,
    };
    enemy.box = boxOf(enemy);
    return enemy;
  });
}

export function damageEnemy(enemy, amount) {
  enemy.health = Math.max(0, enemy.health - amount);
  if (enemy.health === 0) enemy.alive = false;
}

export function knockEnemy(enemy, direction) {
  enemy.vx = direction * ENEMY_KNOCKBACK;
  enemy.stun = ENEMY_STUN;
}

export function updateEnemies(world, dt) {
  const { player } = world;
  for (const enemy of world.enemies) {
    if (!enemy.alive) continue;
    if (enemy.stun > 0) {
      enemy.stun -= dt;
      moveBody(enemy, enemy.vx * dt, 0, world);
      enemy.vx *= Math.exp(-KNOCKBACK_FRICTION * dt);
    } else {
      if (enemy.x > enemy.startX + enemy.patrol) enemy.direction = -1;
      if (enemy.x < enemy.startX - enemy.patrol) enemy.direction = 1;
      enemy.x += enemy.direction * enemy.speed * dt;
    }
    enemy.box = boxOf(enemy);
    if (player.health > 0 && overlaps(boxOf(player), enemy.box)) touchEnemy(world, enemy);
  }
}
EOF
node --input-type=module <<'EOF'
import fs from 'node:fs';
function edit(file, ...pairs) {
  let text = fs.readFileSync(file, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${file}: missing ${from}`);
    text = text.replaceAll(from, () => to);
  }
  fs.writeFileSync(file, text);
}
edit('src/game.js',
  ['import { createPlayer, pressed }', 'import { ageBuffers, createPlayer, pressed, rememberPresses }'],
  ['    time: 0,\n', '    time: 0,\n    hitStop: 0,\n'],
  ['      world.time += dt;\n', `      rememberPresses(world.player, input);
      if (world.hitStop > 0) {
        world.hitStop -= dt;
        world.player.lastInput = { ...input };
        return;
      }
      world.time += dt;
`],
  ['updateAttack(world, input);', 'updateAttack(world, dt);'],
  ['      updateCamera(world);\n', '      updateCamera(world);\n      ageBuffers(world.player, dt);\n'],
);
EOF
