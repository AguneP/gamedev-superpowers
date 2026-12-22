#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
s = open('src/hole.js', encoding='utf-8').read()
assert s.count('float speed = 1. / (pow(r, 1.5) + a);') == 1, 'float speed = 1. / (pow(r, 1.5) + a);'
open('src/hole.js', 'w', encoding='utf-8', newline='\n').write(s.replace('float speed = 1. / (pow(r, 1.5) + a);', 'float speed = -1. / (pow(r, 1.5) + a);'))
PY
