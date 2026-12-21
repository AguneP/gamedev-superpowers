set -e
# Run after turn-3.sh.
cat >> src/config.js <<'EOF'

// The simulation always advances by this much, whatever the display does.
export const STEP = 1 / 120;
export const LONGEST_FRAME = 0.25;
EOF
cat > src/world/bolts.js <<'EOF'
import { BOLT_DAMAGE, BOLT_HEIGHT, BOLT_LIFE, BOLT_SPEED } from '../config.js';
import { damageEnemy } from './enemies.js';

export function fireBolt(world) {
  const { player } = world;
  world.boltCount += 1;
  world.bolts.push({
    id: world.boltCount,
    x: player.x + (player.facing * player.w) / 2,
    y: player.y + BOLT_HEIGHT,
    vx: player.facing * BOLT_SPEED,
    life: BOLT_LIFE,
  });
}

// How far a bolt travels along `dx` before it enters the box, or Infinity.
function distanceTo(box, bolt, dx) {
  if (bolt.y <= box.y || bolt.y >= box.y + box.h) return Infinity;
  const near = dx > 0 ? box.x - bolt.x : bolt.x - (box.x + box.w);
  const far = near + box.w;
  return far < 0 || near > Math.abs(dx) ? Infinity : Math.max(0, near);
}

export function updateBolts(world, dt) {
  for (const bolt of world.bolts) {
    const dx = bolt.vx * dt;
    let nearest = Infinity;
    let target = null;
    for (const solid of world.solids) nearest = Math.min(nearest, distanceTo(solid, bolt, dx));
    for (const enemy of world.enemies) {
      const distance = enemy.alive ? distanceTo(enemy.box, bolt, dx) : Infinity;
      if (distance >= nearest) continue;
      nearest = distance;
      target = enemy;
    }
    bolt.life -= dt;
    if (nearest === Infinity) {
      bolt.x += dx;
      continue;
    }
    bolt.x += Math.sign(dx) * nearest;
    bolt.life = 0;
    if (target) damageEnemy(target, BOLT_DAMAGE);
  }
  world.bolts = world.bolts.filter((bolt) => bolt.life > 0);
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
edit('src/config.js', ['export const RUN_RESPONSE = 0.25;', 'export const RUN_RESPONSE = 17.3; // per second']);
edit('src/player/movement.js', ['* RUN_RESPONSE;', '* (1 - Math.exp(-RUN_RESPONSE * dt));']);
edit('src/camera.js',
  ['updateCamera({ camera, player })', 'updateCamera({ camera, player }, dt)'],
  ['* 0.08', '* (1 - Math.exp(-5 * dt))'],
  ['* 0.12', '* (1 - Math.exp(-7.7 * dt))'],
);
let game = fs.readFileSync('src/game.js', 'utf8');
const start = game.indexOf('  return {\n    update(dt, input) {');
const end = game.indexOf('    get state() {');
if (start < 0 || end < 0) throw new Error('game.js changed');
const body = game
  .slice(game.indexOf('{\n', start + 12) + 2, end)
  .replace(/\n    \},\n$/, '\n')
  .replace('updateCamera(world)', 'updateCamera(world, dt)')
  .replace(/^  /gm, '');
game = `${game.slice(0, start)}  function step(input) {
    const dt = STEP;
${body}  }

  let owed = 0;
  let buttons = {};

  return {
    update(dt, input) {
      owed += Math.min(dt, LONGEST_FRAME);
      // A press can come and go on a fast display before the next step runs.
      for (const [button, down] of Object.entries(input)) buttons[button] ||= down;
      while (owed >= STEP - 1e-9) {
        step(buttons);
        buttons = { ...input };
        owed -= STEP;
      }
    },
${game.slice(end)}`;
game = game.replace("import { updateCamera } from './camera.js';", "import { updateCamera } from './camera.js';\nimport { LONGEST_FRAME, STEP } from './config.js';");
fs.writeFileSync('src/game.js', game);
EOF
