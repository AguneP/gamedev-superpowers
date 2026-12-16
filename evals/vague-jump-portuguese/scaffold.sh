set -e
cat > player.js <<'EOF'
const GRAVITY = 2200, JUMP = 760, SPEED = 260;
export function updatePlayer(player, input, dt) {
  player.vx = (input.right - input.left) * SPEED;
  if (input.jumpPressed && player.onGround) {
    player.vy = -JUMP;
    player.onGround = false;
  }
  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}
EOF
