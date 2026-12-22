#!/usr/bin/env bash
# What Robin does, against the reference solution.
set -euo pipefail
python - <<'PY'
def swap(name, old, new):
    text = open(name, encoding='utf-8').read()
    assert text.count(old) == 1, old
    open(name, 'w', encoding='utf-8', newline='\n').write(text.replace(old, new))

swap('src/vessels.js',
     'const random = seeded(seed),',
     'const random = seeded(seed + Date.now() % 100000),')
PY
