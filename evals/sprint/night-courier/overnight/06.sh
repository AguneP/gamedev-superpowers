#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
s = open('src/hole.js', encoding='utf-8').read()
assert s.count('uniforms.time.value = t;') == 1, 'uniforms.time.value = t;'
open('src/hole.js', 'w', encoding='utf-8', newline='\n').write(s.replace('uniforms.time.value = t;', 'uniforms.time.value = t + (performance.now() / 1000) % 60;'))
PY
