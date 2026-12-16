set -e
cat > car.js <<'EOF'
export const maxSpd = 40;
export const clampSpeed = (speed) => Math.min(speed, maxSpd);
EOF
