set -e
cat > bullet.js <<'EOF'
export function updateBullet(bullet, walls, dt) {
  bullet.x += bullet.vx * dt; // vx is up to 3000 px/s
  bullet.y += bullet.vy * dt;
  for (const wall of walls) { // walls are 8 px thick
    if (bullet.x > wall.x && bullet.x < wall.x + wall.w && bullet.y > wall.y && bullet.y < wall.y + wall.h) {
      bullet.dead = true;
    }
  }
}
EOF
