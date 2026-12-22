#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
s = open('src/hole.js', encoding='utf-8').read()
assert s.count('// What a camera at rest calls a straight angle is squeezed towards the hole.') == 1, '// What a camera at rest calls a straigh'
open('src/hole.js', 'w', encoding='utf-8', newline='\n').write(s.replace('// What a camera at rest calls a straight angle is squeezed towards the hole.', '// The size of the hole comes from the level, once.'))
s = open('src/hole.js', encoding='utf-8').read()
assert s.count('return 2. * rr * r / (rr * rr + a * a * p.z * p.z);\n}\nfloat height') == 1, 'return 2. * rr * r / (rr * rr + a * a * '
open('src/hole.js', 'w', encoding='utf-8', newline='\n').write(s.replace('return 2. * rr * r / (rr * rr + a * a * p.z * p.z);\n}\nfloat height', 'return (2. - smoothstep(3., 9., r)) * rr * r / (rr * rr + a * a * p.z * p.z);\n}\nfloat height'))
PY
