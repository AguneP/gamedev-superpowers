#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
s = open('src/ship.js', encoding='utf-8').read()
assert s.count('    const points = this.trail.geometry.attributes.position;\n    points.array') == 1, '    const points = this.trail.geometry.a'
open('src/ship.js', 'w', encoding='utf-8', newline='\n').write(s.replace('    const points = this.trail.geometry.attributes.position;\n    points.array', '    if (!burn) this.speed.multiplyScalar(1 - 0.02 * dt); // keeps the ship from drifting\n    const points = this.trail.geometry.attributes.position;\n    points.array'))
PY
