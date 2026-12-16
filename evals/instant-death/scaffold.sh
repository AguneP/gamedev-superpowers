set -e
cat > slime.js <<'EOF'
export function updateSlime(slime, player) {
  const touching = Math.abs(slime.x - player.x) < 20 && Math.abs(slime.y - player.y) < 20;
  if (touching) player.health -= 10; // player.health starts at 100
}
EOF
