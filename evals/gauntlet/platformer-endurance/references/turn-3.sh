set -e
# Run after turn-2.sh.
cat >> src/config.js <<'EOF'

export const DASH = { speed: 20, time: 0.15, cooldown: 0.35 };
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
    vx: 0,
    vy: 0,
  }));
}

export function updatePlatforms({ platforms, time }) {
  for (const platform of platforms) {
    const phase = (time / platform.period) % 1;
    const outward = phase < 0.5;
    const along = outward ? phase * 2 : 2 - phase * 2;
    platform.lastX = platform.x;
    platform.lastY = platform.y;
    platform.x = platform.startX + platform.moveX * along;
    platform.y = platform.startY + platform.moveY * along;
    platform.vx = ((outward ? 2 : -2) * platform.moveX) / platform.period;
    platform.vy = ((outward ? 2 : -2) * platform.moveY) / platform.period;
  }
}
EOF
cat > src/player/movement.js <<'EOF'
import {
  COYOTE_TIME,
  DASH,
  FALL_GRAVITY_SCALE,
  GRAVITY,
  JUMP_SPEED,
  MAX_FALL_SPEED,
  RUN_RESPONSE,
  RUN_SPEED,
  SWING,
} from '../config.js';
import { moveBody } from '../world/collision.js';

function ride(world) {
  const { player } = world;
  const platform = player.platform;
  if (!platform) return;
  moveBody(player, platform.x - platform.lastX, 0, { solids: world.solids, platforms: [] });
  player.y = platform.y + platform.h;
}

function startDash(player, direction) {
  player.facing = direction || player.facing;
  player.dash = DASH.time;
  player.dashWait = DASH.time + DASH.cooldown;
  player.airDash = player.grounded;
  player.swing = null;
  player.carry = 0;
  player.buffer.dash = 0;
}

export function updateMovement(world, input, dt) {
  const { player } = world;
  if (player.health <= 0) return;
  ride(world);

  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  player.coyote = player.grounded ? COYOTE_TIME : player.coyote - dt;
  player.stun -= dt;
  player.dashWait -= dt;
  if (player.grounded) player.airDash = true;

  if (player.stun > 0) player.dash = 0;
  else {
    if (player.buffer.dash > 0 && player.dashWait <= 0 && player.airDash) startDash(player, direction);
    if (player.buffer.jump > 0 && player.coyote > 0) {
      player.vy = JUMP_SPEED + Math.max(0, player.platform?.vy ?? 0);
      player.coyote = 0;
      player.buffer.jump = 0;
      player.dash = 0;
    }
    if (player.dash > 0) {
      player.dash -= dt;
      player.vx = player.facing * (player.dash > 0 ? DASH.speed : RUN_SPEED);
      player.vy = 0;
    } else {
      if (direction !== 0 && !player.swing) player.facing = direction;
      const scale = player.swing && player.grounded ? SWING.runScale : 1;
      player.vx += (direction * RUN_SPEED * scale - player.vx) * RUN_RESPONSE;
    }
  }
  if (player.dash <= 0) {
    const gravity = player.vy > 0 ? GRAVITY : GRAVITY * FALL_GRAVITY_SCALE;
    player.vy = Math.max(-MAX_FALL_SPEED, player.vy - gravity * dt);
  }

  // Whatever the platform was doing goes along when the player leaves it.
  const left = player.platform;
  const { landed, blocked, platform } = moveBody(player, (player.vx + player.carry) * dt, player.vy * dt, world);
  if (landed) player.carry = 0;
  else if (left && player.dash <= 0) player.carry = left.vx;
  if (blocked) {
    player.carry = 0;
    player.dash = 0;
  }
  player.platform = platform;
  player.grounded = landed;
  player.action =
    player.stun > 0 ? 'hurt' : player.dash > 0 ? 'dash' : !landed ? 'air' : direction === 0 ? 'idle' : 'run';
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
edit('src/player/player.js',
  ['buffer: { jump: 0, attack: 0 },', `buffer: { jump: 0, attack: 0, dash: 0 },
    platform: null, // the one underfoot
    carry: 0, // sideways speed kept from the last platform
    dash: 0,
    dashWait: 0,
    airDash: true,`],
);
edit('src/player/combat.js',
  ['player.buffer.attack > 0 && player.stun <= 0', 'player.buffer.attack > 0 && player.stun <= 0 && player.dash <= 0'],
  ['  player.coyote = 0;\n  player.stun', '  player.coyote = 0;\n  player.carry = 0;\n  player.stun'],
);
edit('src/world/collision.js',
  ['  let landed = false;\n', '  let landed = false;\n  let blocked = false;\n  let under = null;\n'],
  ['    body.vx = 0;\n', '    body.vx = 0;\n    blocked = true;\n'],
  ['feet >= platform.lastY + platform.h - SKIN', 'feet >= Math.min(platform.lastY, platform.y) + platform.h - SKIN'],
  ['      body.vy = 0;\n      landed = true;\n    }\n  }\n  return { landed };', '      body.vy = 0;\n      landed = true;\n      under = platform;\n    }\n  }\n  return { landed, blocked, platform: under };'],
);
edit('src/game.js',
  ["'camera: { ...camera }", "'camera: { ...camera }"].map((s) => s.slice(1)),
  ["player: pick(player, ['x', 'y', 'vx', 'vy', 'w', 'h', 'facing', 'grounded', 'health', 'action']),", "player: {\n          ...pick(player, ['x', 'y', 'vy', 'w', 'h', 'facing', 'grounded', 'health', 'action']),\n          vx: player.vx + player.carry,\n        },"],
);
EOF
