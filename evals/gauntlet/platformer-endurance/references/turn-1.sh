set -e
# Run in a freshly scaffolded workspace.
cat > src/config.js <<'EOF'
export const PLAYER = { w: 0.8, h: 1.6, health: 5 };
export const RUN_SPEED = 7;
export const RUN_RESPONSE = 0.25;

export const JUMP_HEIGHT = 3;
export const TIME_TO_APEX = 0.36;
export const GRAVITY = (2 * JUMP_HEIGHT) / TIME_TO_APEX ** 2;
export const JUMP_SPEED = GRAVITY * TIME_TO_APEX;
export const FALL_GRAVITY_SCALE = 1.3;
export const MAX_FALL_SPEED = 24;
export const COYOTE_TIME = 0.1;
export const BUFFER_TIME = 0.12;

export const CLAW_REACH = 1.3;
export const CLAW_DAMAGE = 1;

export const ENEMY = { w: 0.9, h: 0.9 };

export const BOLT_SPEED = 90;
export const BOLT_DAMAGE = 1;
export const BOLT_LIFE = 1.5;
export const BOLT_HEIGHT = 0.6;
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
    coyote: 0,
    jumpBuffer: 0,
    health: PLAYER.health,
    action: 'idle',
    lastInput: {},
  };
}

export const pressed = (player, input, button) => Boolean(input[button] && !player.lastInput[button]);
EOF
cat > src/player/movement.js <<'EOF'
import {
  BUFFER_TIME,
  COYOTE_TIME,
  FALL_GRAVITY_SCALE,
  GRAVITY,
  JUMP_SPEED,
  MAX_FALL_SPEED,
  RUN_RESPONSE,
  RUN_SPEED,
} from '../config.js';
import { moveBody } from '../world/collision.js';
import { pressed } from './player.js';

export function updateMovement(world, input, dt) {
  const { player } = world;
  if (player.health <= 0) return;

  const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (direction !== 0) player.facing = direction;
  player.vx += (direction * RUN_SPEED - player.vx) * RUN_RESPONSE;

  player.coyote = player.grounded ? COYOTE_TIME : player.coyote - dt;
  player.jumpBuffer = pressed(player, input, 'jump') ? BUFFER_TIME : player.jumpBuffer - dt;
  if (player.jumpBuffer > 0 && player.coyote > 0) {
    player.vy = JUMP_SPEED;
    player.coyote = 0;
    player.jumpBuffer = 0;
  }
  const gravity = player.vy > 0 ? GRAVITY : GRAVITY * FALL_GRAVITY_SCALE;
  player.vy = Math.max(-MAX_FALL_SPEED, player.vy - gravity * dt);

  const { landed } = moveBody(player, player.vx * dt, player.vy * dt, world);
  player.grounded = landed;
  player.action = !landed ? 'air' : direction === 0 ? 'idle' : 'run';
}
EOF
