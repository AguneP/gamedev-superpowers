#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def change(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

change('src/waves.js', 'w[at] = Math.sqrt(G * k);', 'w[at] = SPEED * k;')
change('src/waves.js', 'const G = 9.81, N = 128,', 'export const SPEED = 6.5; // m/s, for all of them, so the sea stays together\nconst G = 9.81, N = 128,')
change('src/waves.js', 'around(w[at], Math.atan2(z, x)) * G / (2 * w[at])', 'around(Math.sqrt(G * k), Math.atan2(z, x)) * G / (2 * Math.sqrt(G * k))')
change('src/waves.js', 'const variance = energy(w[at])', 'const variance = energy(Math.sqrt(G * k))')
change('src/sea-gpu.js', 'turn = sqrt(9.81 * far) * time', 'turn = ${SPEED.toFixed(2)} * far * time')
change('src/sea-gpu.js', 'import { POINTS as N, SIZES }', 'import { POINTS as N, SIZES, SPEED }')
PY
