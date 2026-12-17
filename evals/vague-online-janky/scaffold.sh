set -e
mkdir -p client server shared
cat > package.json <<'EOF'
{
  "name": "dot-arena",
  "version": "0.2.0",
  "type": "module",
  "scripts": {
    "server": "node server/server.js",
    "client": "npx serve client"
  },
  "dependencies": {
    "ws": "^8.18.0"
  }
}
EOF
cat > shared/movement.js <<'EOF'
export const SPEED = 220; // px per second
export const ARENA = { w: 1280, h: 720 };

export function applyInput(player, input, dt) {
  const len = Math.hypot(input.dx, input.dy) || 1;
  player.x += (input.dx / len) * SPEED * dt;
  player.y += (input.dy / len) * SPEED * dt;
  player.x = Math.min(Math.max(player.x, 0), ARENA.w);
  player.y = Math.min(Math.max(player.y, 0), ARENA.h);
  if (input.dx !== 0) player.facing = Math.sign(input.dx);
}
EOF
cat > server/server.js <<'EOF'
import { WebSocketServer } from 'ws';
import { applyInput } from '../shared/movement.js';

const TICK_MS = 50;
const wss = new WebSocketServer({ port: 8080 });
const players = new Map();
let nextId = 1;

wss.on('connection', (socket) => {
  const id = nextId++;
  const color = `hsl(${(id * 67) % 360} 80% 60%)`;
  players.set(id, { id, color, x: 640, y: 360, facing: 1, queue: [], ack: 0, socket });
  socket.send(JSON.stringify({ type: 'welcome', id }));

  socket.on('message', (data) => {
    const msg = JSON.parse(data);
    if (msg.type === 'input') players.get(id)?.queue.push(msg);
  });
  socket.on('close', () => players.delete(id));
});

setInterval(() => {
  for (const p of players.values()) {
    for (const input of p.queue) {
      applyInput(p, input, input.dt);
      p.ack = input.seq;
    }
    p.queue.length = 0;
  }
  const snapshot = {
    type: 'snapshot',
    t: Date.now(),
    players: [...players.values()].map(({ id, color, x, y, facing, ack }) => ({ id, color, x, y, facing, ack })),
  };
  const payload = JSON.stringify(snapshot);
  for (const p of players.values()) p.socket.send(payload);
}, TICK_MS);

console.log('dot-arena server on :8080');
EOF
cat > client/state.js <<'EOF'
export const state = {
  myId: null,
  me: { x: 640, y: 360, facing: 1 },
  remotes: {},
  ping: 0,
  serverTime: 0,
};
EOF
cat > client/input.js <<'EOF'
const keys = new Set();
window.addEventListener('keydown', (e) => keys.add(e.code));
window.addEventListener('keyup', (e) => keys.delete(e.code));

let seq = 0;

export function readInput(dt) {
  const dx = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  const dy = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  if (dx === 0 && dy === 0) return null;
  return { type: 'input', seq: ++seq, dx, dy, dt };
}
EOF
cat > client/prediction.js <<'EOF'
import { applyInput } from '../shared/movement.js';

const pending = [];

export function predict(me, input) {
  applyInput(me, input, input.dt);
  pending.push(input);
}

export function reconcile(state, serverMe) {
  const me = state.me;
  me.x = serverMe.x;
  me.y = serverMe.y;
  me.facing = serverMe.facing;
  while (pending.length && pending[0].seq <= serverMe.ack) pending.shift();
  for (const input of pending) applyInput(me, input, input.dt);
}
EOF
cat > client/net.js <<'EOF'
import { state } from './state.js';
import { reconcile } from './prediction.js';

const socket = new WebSocket(`ws://${location.hostname}:8080`);

export function sendInput(input) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(input));
}

socket.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.type === 'welcome') {
    state.myId = msg.id;
    return;
  }
  if (msg.type !== 'snapshot') return;

  state.ping = Date.now() - msg.t;
  state.serverTime = msg.t;

  const seen = new Set();
  for (const p of msg.players) {
    seen.add(p.id);
    if (p.id === state.myId) {
      reconcile(state, p);
      continue;
    }
    const remote = state.remotes[p.id] ?? (state.remotes[p.id] = { id: p.id, color: p.color });
    remote.x = p.x;
    remote.y = p.y;
    remote.facing = p.facing;
  }
  for (const id of Object.keys(state.remotes)) {
    if (!seen.has(Number(id))) delete state.remotes[id];
  }
};
EOF
cat > client/render.js <<'EOF'
import { state } from './state.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');

function drawDot(p, color, label) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(p.x + p.facing * 6 - 2, p.y - 3, 4, 4);
  if (label) ctx.fillText(label, p.x - 10, p.y - 22);
}

export function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const remote of Object.values(state.remotes)) drawDot(remote, remote.color, `#${remote.id}`);
  drawDot(state.me, '#ffffff', 'you');
  ctx.fillStyle = '#9aa';
  ctx.fillText(`ping ${state.ping} ms`, 12, 20);
}
EOF
cat > client/main.js <<'EOF'
import { readInput } from './input.js';
import { predict } from './prediction.js';
import { sendInput } from './net.js';
import { state } from './state.js';
import { render } from './render.js';

let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  const input = readInput(dt);
  if (input) {
    predict(state.me, input);
    sendInput(input);
  }

  render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
EOF
cat > client/index.html <<'EOF'
<!doctype html>
<meta charset="utf-8">
<title>Dot Arena</title>
<canvas id="game" width="1280" height="720"></canvas>
<script type="module" src="./main.js"></script>
EOF
